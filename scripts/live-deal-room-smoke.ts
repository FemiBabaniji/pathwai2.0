import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import {
  buildDocumentGenerationInputSnapshot,
  computeObservationHash,
  ensureLiveDealRoomPortalState,
} from "@/lib/live-deal-room/api";
import { processLiveDealRoomRuntime } from "@/lib/live-deal-room/runtime";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const DOCUMENT_PROVIDER_KIND = process.env.LIVE_DEAL_ROOM_SMOKE_DOCUMENT_PROVIDER_KIND || "mock";
const FIXTURE_TENANT_SLUG = process.env.LIVE_DEAL_ROOM_SMOKE_TENANT_SLUG || "live-deal-room-smoke";
const FIXTURE_CLIENT_SLUG = process.env.LIVE_DEAL_ROOM_SMOKE_CLIENT_SLUG || "live-deal-room-smoke-client";
const FIXTURE_ENGAGEMENT_SLUG = process.env.LIVE_DEAL_ROOM_SMOKE_ENGAGEMENT_SLUG || "live-deal-room-smoke";
const FIXTURE_ENGAGEMENT_NAME = process.env.LIVE_DEAL_ROOM_SMOKE_ENGAGEMENT_NAME || "Live Deal Room Smoke";

type Db = ReturnType<typeof createAdminClient>;

type FixtureEngagement = {
  id: string;
  tenant_id: string | null;
  client_id: string | null;
  slug: string;
  name: string;
  phase: string;
};

function createAdminClient() {
  return createClient<Database>(supabaseUrl!, serviceRoleKey!);
}

async function ensureFixtureEngagement(db: Db): Promise<FixtureEngagement> {
  const explicitEngagementId = process.env.LIVE_DEAL_ROOM_SMOKE_ENGAGEMENT_ID;
  if (explicitEngagementId) {
    const { data, error } = await db
      .from("engagements")
      .select("id, tenant_id, client_id, slug, name, phase")
      .eq("id", explicitEngagementId)
      .single();

    if (error || !data) {
      throw new Error(`Fixture engagement ${explicitEngagementId} was not found`);
    }

    return data as FixtureEngagement;
  }

  let { data: tenant } = await db
    .from("tenants")
    .select("id, slug")
    .eq("slug", FIXTURE_TENANT_SLUG)
    .maybeSingle();

  if (!tenant) {
    const { data, error } = await db
      .from("tenants")
      .insert({
        slug: FIXTURE_TENANT_SLUG,
        name: "Live Deal Room Smoke Tenant",
        status: "active",
      })
      .select("id, slug")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Failed to create fixture tenant");
    }

    tenant = data;
  }

  let { data: client } = await db
    .from("clients")
    .select("id, slug")
    .eq("tenant_id", tenant.id)
    .eq("slug", FIXTURE_CLIENT_SLUG)
    .maybeSingle();

  if (!client) {
    const { data, error } = await db
      .from("clients")
      .insert({
        tenant_id: tenant.id,
        type: "organization",
        name: "Live Deal Room Smoke Client",
        slug: FIXTURE_CLIENT_SLUG,
      })
      .select("id, slug")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Failed to create fixture client");
    }

    client = data;
  }

  let { data: engagement } = await db
    .from("engagements")
    .select("id, tenant_id, client_id, slug, name, phase")
    .eq("tenant_id", tenant.id)
    .eq("slug", FIXTURE_ENGAGEMENT_SLUG)
    .maybeSingle();

  if (!engagement) {
    const { data, error } = await db
      .from("engagements")
      .insert({
        tenant_id: tenant.id,
        client_id: client.id,
        slug: FIXTURE_ENGAGEMENT_SLUG,
        name: FIXTURE_ENGAGEMENT_NAME,
        phase: "proposal",
        currency: "USD",
        theme: "light",
        room_schema: [],
        portal_state: {},
      })
      .select("id, tenant_id, client_id, slug, name, phase")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Failed to create fixture engagement");
    }

    engagement = data;
  }

  await ensureFixtureRooms(db, engagement.id);

  return engagement as FixtureEngagement;
}

async function ensureFixtureRooms(db: Db, engagementId: string) {
  const desiredRooms = [
    {
      key: "meetings",
      label: "Meetings & Decisions",
      room_type: "meetings",
      visibility: "consultant_only",
      required: false,
      order_index: 0,
    },
    {
      key: "documents",
      label: "Documents",
      room_type: "documents",
      visibility: "client_view",
      required: false,
      order_index: 1,
    },
  ];

  for (const room of desiredRooms) {
    const { data: existing } = await db
      .from("engagement_rooms")
      .select("id")
      .eq("engagement_id", engagementId)
      .eq("key", room.key)
      .maybeSingle();

    if (!existing) {
      const { error } = await db
        .from("engagement_rooms")
        .insert({
          engagement_id: engagementId,
          ...room,
        });

      if (error) {
        throw new Error(error.message || `Failed to create room ${room.key}`);
      }
    }
  }

  const { data: documentsRoom, error: documentsRoomError } = await db
    .from("engagement_rooms")
    .select("id")
    .eq("engagement_id", engagementId)
    .eq("key", "documents")
    .single();

  if (documentsRoomError || !documentsRoom) {
    throw new Error(documentsRoomError?.message || "Documents room missing");
  }

  const { data: existingBlock } = await db
    .from("engagement_blocks")
    .select("id")
    .eq("room_id", documentsRoom.id)
    .limit(1)
    .maybeSingle();

  if (!existingBlock) {
    const { error } = await db
      .from("engagement_blocks")
      .insert({
        room_id: documentsRoom.id,
        block_type: "text",
        content: "Baseline proposal context for live deal room smoke validation.",
        order_index: 0,
      });

    if (error) {
      throw new Error(error.message || "Failed to seed documents room block");
    }
  }
}

async function resetFixture(db: Db, engagement: FixtureEngagement) {
  await db.from("intelligence_signals").delete().eq("engagement_id", engagement.id);
  await db.from("document_generation_runs").delete().eq("engagement_id", engagement.id);
  await db.from("raw_observations").delete().eq("engagement_id", engagement.id);
  await db.from("consent_grants").delete().eq("engagement_id", engagement.id);
  await db.from("engagement_observation_sources").delete().eq("engagement_id", engagement.id);
  await db.from("engagement_phase_transitions").delete().eq("engagement_id", engagement.id);

  const normalizedPortalState = ensureLiveDealRoomPortalState({});
  const { error } = await db
    .from("engagements")
    .update({
      phase: "proposal",
      portal_state: normalizedPortalState,
    })
    .eq("id", engagement.id);

  if (error) {
    throw new Error(error.message || "Failed to reset fixture portal state");
  }
}

async function createObservationSource(db: Db, engagement: FixtureEngagement) {
  const { data, error } = await db
    .from("engagement_observation_sources")
    .insert({
      tenant_id: engagement.tenant_id!,
      engagement_id: engagement.id,
      source_kind: "meeting_transcript",
      provider: "manual_upload",
      status: "active",
      config_json: {},
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to create observation source");
  }

  return data.id as string;
}

async function createConsentGrant(db: Db, engagement: FixtureEngagement) {
  const { data, error } = await db
    .from("consent_grants")
    .insert({
      tenant_id: engagement.tenant_id!,
      engagement_id: engagement.id,
      source_kind: "meeting_transcript",
      status: "active",
      scope_json: {
        provider: "manual_upload",
        channel: "smoke",
      },
      retention_policy_json: {
        mode: "test",
        deleteAfterDays: 7,
      },
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to create consent grant");
  }

  return data.id as string;
}

async function insertObservation(args: {
  db: Db;
  engagement: FixtureEngagement;
  sourceId: string;
  consentGrantId: string;
  occurredAt: string;
  content: Record<string, unknown>;
  externalId: string;
}) {
  const rawContentHash = computeObservationHash({
    sourceKind: "meeting_transcript",
    observationType: "meeting_transcript",
    provider: "manual_upload",
    externalId: args.externalId,
    occurredAt: args.occurredAt,
    content: args.content,
  });

  return args.db
    .from("raw_observations")
    .insert({
      tenant_id: args.engagement.tenant_id!,
      engagement_id: args.engagement.id,
      source_id: args.sourceId,
      consent_grant_id: args.consentGrantId,
      observation_type: "meeting_transcript",
      provider: "manual_upload",
      external_id: args.externalId,
      occurred_at: args.occurredAt,
      raw_content_json: args.content,
      raw_content_hash: rawContentHash,
      status: "received",
    })
    .select("*")
    .single();
}

async function loadSignals(db: Db, engagementId: string) {
  const { data, error } = await db
    .from("intelligence_signals")
    .select("*")
    .eq("engagement_id", engagementId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message || "Failed to load signals");
  }

  return data ?? [];
}

async function loadPortalState(db: Db, engagementId: string) {
  const { data, error } = await db
    .from("engagements")
    .select("portal_state")
    .eq("id", engagementId)
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to load portal state");
  }

  return ensureLiveDealRoomPortalState(data.portal_state);
}

async function insertDocumentRun(db: Db, engagement: FixtureEngagement) {
  const inputSnapshot = await buildDocumentGenerationInputSnapshot(db, engagement.id, [
    "summary",
    "decision",
    "risk",
    "action_item",
  ]);

  const { data, error } = await db
    .from("document_generation_runs")
    .insert({
      tenant_id: engagement.tenant_id!,
      engagement_id: engagement.id,
      recipe_key: "smoke-check",
      status: "queued",
      provider_kind: DOCUMENT_PROVIDER_KIND,
      output_kind: "summary",
      input_snapshot_json: inputSnapshot,
      instructions: "Focus on next steps and commercial risk.",
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to create smoke document run");
  }

  return data;
}

async function main() {
  process.env.LIVE_DEAL_ROOM_FORCE_FALLBACK_ANALYSIS = "1";

  const primaryDb = createAdminClient();
  const workerDbA = createAdminClient();
  const workerDbB = createAdminClient();

  console.log("live-deal-room-smoke: preparing fixture");
  const engagement = await ensureFixtureEngagement(primaryDb);
  assert.ok(engagement.tenant_id, "Fixture engagement must be tenant-scoped");

  await resetFixture(primaryDb, engagement);
  const sourceId = await createObservationSource(primaryDb, engagement);
  const consentGrantId = await createConsentGrant(primaryDb, engagement);

  const occurredAt = new Date().toISOString();
  const observationContent = {
    transcript: [
      "We approved the commercial approach and agreed the proposal is in good shape.",
      "Legal review and pricing redlines are the next step before we move forward.",
      "Please send the revised scope and schedule a follow-up meeting tomorrow.",
      "Risk: procurement timing could delay sign-off by a week.",
    ].join("\n"),
    title: "Smoke meeting transcript",
  };

  console.log("live-deal-room-smoke: inserting observation");
  const { data: observation, error: observationError } = await insertObservation({
    db: primaryDb,
    engagement,
    sourceId,
    consentGrantId,
    occurredAt,
    content: observationContent,
    externalId: "smoke-observation-1",
  });

  if (observationError || !observation) {
    throw new Error(observationError?.message || "Failed to insert smoke observation");
  }

  console.log("live-deal-room-smoke: verifying duplicate observation is rejected");
  const duplicateInsert = await insertObservation({
    db: primaryDb,
    engagement,
    sourceId,
    consentGrantId,
    occurredAt,
    content: observationContent,
    externalId: "smoke-observation-1",
  });
  assert.equal(duplicateInsert.error?.code, "23505", "Duplicate observation should be rejected by unique key");

  console.log("live-deal-room-smoke: running concurrent workers");
  const [runA, runB] = await Promise.all([
    processLiveDealRoomRuntime(workerDbA, {
      engagementId: engagement.id,
      maxObservations: 1,
      maxDocumentRuns: 0,
      staleMinutes: 1,
      workerId: "smoke-worker-a",
    }),
    processLiveDealRoomRuntime(workerDbB, {
      engagementId: engagement.id,
      maxObservations: 1,
      maxDocumentRuns: 0,
      staleMinutes: 1,
      workerId: "smoke-worker-b",
    }),
  ]);

  assert.equal(
    runA.processedObservations + runB.processedObservations,
    1,
    "Exactly one worker should claim and process the pending observation",
  );

  const signals = await loadSignals(primaryDb, engagement.id);
  assert.ok(signals.length >= 3, "Observation should produce multiple signals");
  assert.ok(signals.some((signal) => signal.signal_type === "summary"), "Summary signal should exist");
  assert.ok(signals.some((signal) => signal.signal_type === "action_item"), "Action-item signal should exist");
  assert.ok(signals.some((signal) => signal.signal_type === "risk"), "Risk signal should exist");
  assert.ok(signals.some((signal) => signal.signal_type === "stage_suggestion"), "Stage-suggestion signal should exist");

  const portalState = await loadPortalState(primaryDb, engagement.id);
  assert.equal(portalState.liveSignals.processingState, "idle", "Portal projection should return to idle after processing");
  assert.ok(portalState.liveSignals.summarySignalIds.length >= 1, "Projected summary signal IDs should be populated");
  assert.ok(
    typeof portalState.liveSignals.latestStageSuggestionSignalId === "string" && portalState.liveSignals.latestStageSuggestionSignalId.length > 0,
    "Projected latest stage suggestion should be populated",
  );

  console.log("live-deal-room-smoke: verifying stale observation lease recovery");
  const { data: staleObservation, error: staleObservationError } = await insertObservation({
    db: primaryDb,
    engagement,
    sourceId,
    consentGrantId,
    occurredAt: new Date(Date.now() + 1_000).toISOString(),
    content: {
      transcript: "Please confirm the revised deck and schedule follow-up. Risk remains the approval timeline.",
    },
    externalId: "smoke-observation-stale",
  });

  if (staleObservationError || !staleObservation) {
    throw new Error(staleObservationError?.message || "Failed to insert stale smoke observation");
  }

  const { error: staleStatusError } = await primaryDb
    .from("raw_observations")
    .update({
      status: "processing",
    })
    .eq("id", staleObservation.id);

  if (staleStatusError) {
    throw new Error(staleStatusError.message || "Failed to mark stale observation");
  }

  const staleRecovery = await processLiveDealRoomRuntime(primaryDb, {
    engagementId: engagement.id,
    maxObservations: 1,
    maxDocumentRuns: 0,
    // Use a future stale threshold so the runtime must recycle the fresh processing lease.
    staleMinutes: -1,
    workerId: "smoke-worker-stale",
  });

  assert.ok(staleRecovery.resetObservations >= 1, "Stale observation lease should be reset");
  assert.ok(staleRecovery.processedObservations >= 1, "Reset observation should be processed");

  console.log("live-deal-room-smoke: creating queued document run");
  const createdRun = await insertDocumentRun(primaryDb, engagement);
  const docResult = await processLiveDealRoomRuntime(primaryDb, {
    engagementId: engagement.id,
    maxObservations: 0,
    maxDocumentRuns: 1,
    staleMinutes: 1,
    workerId: "smoke-worker-docs",
  });

  assert.equal(docResult.completedDocumentRuns, 1, "Queued document run should complete");

  const { data: completedRun, error: completedRunError } = await primaryDb
    .from("document_generation_runs")
    .select("*")
    .eq("id", createdRun.id)
    .single();

  if (completedRunError || !completedRun) {
    throw new Error(completedRunError?.message || "Failed to reload completed document run");
  }

  assert.equal(completedRun.status, "completed", "Document run should be completed");
  assert.ok(completedRun.output_json, "Completed document run should have output");

  console.log(JSON.stringify({
    ok: true,
    engagementId: engagement.id,
    observationId: observation.id,
    signalCount: signals.length,
    documentRunId: createdRun.id,
    documentProviderKind: DOCUMENT_PROVIDER_KIND,
    workerResults: {
      concurrent: [runA, runB],
      staleRecovery,
      document: docResult,
    },
  }, null, 2));
}

main().catch((error) => {
  console.error("live-deal-room-smoke: failed");
  console.error(error);
  process.exit(1);
});
