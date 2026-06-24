import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createLiveDealRoom } from "../src/lib/live-deal-room/commands/create-room";
import { hydrateHospitalityRoom } from "../src/lib/hospitality/automation-room";
import { loadHospitalityTemplateForTenant } from "../src/lib/hospitality/repositories/template-repository";
import {
  normalizeQualificationProgram,
  sortDomainsByPriority,
  type QualificationDecision,
  type QualificationDomain,
} from "../src/lib/lifecycle/qualification/types";

type JsonObject = Record<string, unknown>;

type CleanupState = {
  tenantId: string | null;
  userId: string | null;
  engagementId: string | null;
};

function loadEnvFile(filePath: string) {
  if (!fs.existsSync(filePath)) return;

  const contents = fs.readFileSync(filePath, "utf8");
  for (const rawLine of contents.split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const equalsIndex = line.indexOf("=");
    if (equalsIndex <= 0) continue;

    const key = line.slice(0, equalsIndex).trim();
    let value = line.slice(equalsIndex + 1).trim();

    if (
      (value.startsWith("\"") && value.endsWith("\""))
      || (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function loadLocalEnv() {
  const root = process.cwd();
  loadEnvFile(path.join(root, ".env"));
  loadEnvFile(path.join(root, ".env.local"));
}

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function readArg(flag: string, fallback: string) {
  const index = process.argv.indexOf(flag);
  if (index >= 0 && process.argv[index + 1]) {
    return process.argv[index + 1];
  }
  return fallback;
}

function readCookieHeader(response: Response) {
  const setCookies = typeof response.headers.getSetCookie === "function"
    ? response.headers.getSetCookie()
    : [];

  if (setCookies.length === 0) {
    throw new Error("Auth callback did not return any session cookies");
  }

  return setCookies.map((entry) => entry.split(";", 1)[0]).join("; ");
}

async function chooseSmokeTenant(admin: SupabaseClient) {
  const { data: definitionRows, error: definitionError } = await admin
    .from("lifecycle_definitions")
    .select("tenant_id, slug, active_version_id")
    .eq("slug", "owner")
    .not("active_version_id", "is", null)
    .order("tenant_id", { ascending: true });

  if (definitionError) {
    throw new Error(definitionError.message || "Failed to load candidate lifecycle definitions");
  }

  for (const row of definitionRows ?? []) {
    if (typeof row.tenant_id !== "string") continue;
    const template = await loadHospitalityTemplateForTenant(admin as never, row.tenant_id, "owner");
    if (template?.versionId) {
      return {
        tenantId: row.tenant_id,
        template,
      };
    }
  }

  throw new Error("Could not find a tenant with an active owner lifecycle definition and template version");
}

async function createDisposableOperator(admin: SupabaseClient, tenantId: string) {
  const email = `qualification-smoke+${Date.now()}-${randomUUID().slice(0, 8)}@example.com`;
  const password = `Smoke!${randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: {
      name: "Qualification Smoke Operator",
    },
  });

  if (error || !data.user) {
    throw new Error(error?.message || "Failed to create disposable smoke user");
  }

  const userId = data.user.id;
  const joinedAt = new Date().toISOString();

  const { error: workspaceError } = await admin
    .from("workspace_members")
    .upsert({
      workspace_owner_id: userId,
      user_id: userId,
      role: "owner",
    }, {
      onConflict: "workspace_owner_id,user_id",
    });

  if (workspaceError) {
    throw new Error(workspaceError.message || "Failed to create disposable workspace membership");
  }

  const { error: tenantError } = await admin
    .from("tenant_members")
    .upsert({
      tenant_id: tenantId,
      user_id: userId,
      role: "editor",
      joined_at: joinedAt,
    }, {
      onConflict: "tenant_id,user_id",
    });

  if (tenantError) {
    throw new Error(tenantError.message || "Failed to create disposable tenant membership");
  }

  return {
    email,
    password,
    userId,
  };
}

async function createDisposablePortal(args: {
  admin: SupabaseClient;
  tenantId: string;
  actorId: string;
  actorEmail: string;
}) {
  const template = await loadHospitalityTemplateForTenant(args.admin as never, args.tenantId, "owner");
  if (!template?.versionId) {
    throw new Error("Owner hospitality template version is required for smoke portal creation");
  }

  const created = await createLiveDealRoom({
    db: args.admin as never,
    supabase: args.admin as never,
    tenantId: args.tenantId,
    actorId: args.actorId,
    actorEmail: args.actorEmail,
    name: `Qualification Smoke ${new Date().toISOString().slice(0, 19)}`,
    ownerName: "Qualification Smoke Operator",
    ownerEmail: args.actorEmail,
    source: "qualification_smoke",
    initialPhase: "proposal",
    enforceActiveEngagementLimit: false,
  });

  if (created.kind !== "ok") {
    throw new Error(`Failed to create smoke engagement: ${created.kind}`);
  }

  const hydration = await hydrateHospitalityRoom({
    db: args.admin as never,
    tenantId: args.tenantId,
    engagementId: created.engagement.id,
    template,
    roomName: created.room.name,
    currentPhase: created.room.phase,
    actorId: args.actorId,
    actorEmail: args.actorEmail,
    ownerName: "Qualification Smoke Operator",
    seedData: {
      owner_name: "Smoke Test Owner",
      owner_email: "smoke.owner@example.com",
      property_address: "1 Smoke Test Way, Toronto",
      unit_size: "2 bed / 2 bath",
      furnishings: "Fully furnished",
      target_yield: "$7,500/mo",
    },
  });

  const { data: lifecycleRecord, error: lifecycleRecordError } = await args.admin
    .from("lifecycle_records")
    .select("id, current_stage_key, lifecycle_definition_version_id")
    .eq("engagement_id", created.engagement.id)
    .maybeSingle();

  if (lifecycleRecordError || !lifecycleRecord) {
    throw new Error(lifecycleRecordError?.message || "Smoke engagement did not create a lifecycle record");
  }

  const { data: portalInstance, error: portalInstanceError } = await args.admin
    .from("portal_instances")
    .select("id, lifecycle_record_id, status")
    .eq("engagement_id", created.engagement.id)
    .eq("status", "published")
    .maybeSingle();

  if (portalInstanceError || !portalInstance) {
    throw new Error(portalInstanceError?.message || "Smoke engagement did not create a published portal instance");
  }

  return {
    engagementId: created.engagement.id as string,
    lifecycleRecordId: lifecycleRecord.id as string,
    lifecycleDefinitionVersionId: lifecycleRecord.lifecycle_definition_version_id as string,
    slug: created.room.slug as string,
    shareToken: hydration.shareToken,
  };
}

async function chooseBlockingDecision(admin: SupabaseClient, lifecycleDefinitionVersionId: string) {
  const { data: definitionRow, error: definitionError } = await admin
    .from("lifecycle_definition_versions")
    .select("definition_json")
    .eq("id", lifecycleDefinitionVersionId)
    .maybeSingle();

  if (definitionError || !definitionRow) {
    throw new Error(definitionError?.message || "Failed to load lifecycle definition for smoke decision");
  }

  const program = normalizeQualificationProgram((definitionRow.definition_json ?? {}) as Record<string, unknown>);
  if (!program) {
    throw new Error("Lifecycle definition did not expose a qualification program");
  }

  const domain = sortDomainsByPriority(program, program.domains).find((candidate) =>
    candidate.key === "legal_viability"
      && candidate.decisions.some((decision) => decision.key === "needs_compliance_docs"),
  ) ?? sortDomainsByPriority(program, program.domains).find((candidate) =>
    candidate.decisions.some((decision) => decision.blocks === true && decision.terminal !== true),
  ) ?? sortDomainsByPriority(program, program.domains).find((candidate) =>
    candidate.decisions.some((decision) => decision.blocks === true),
  );

  if (!domain) {
    throw new Error("Could not find a blocking qualification domain for smoke test");
  }

  const decision = domain.decisions.find((candidate) => candidate.key === "needs_compliance_docs")
    ?? domain.decisions.find((candidate) => candidate.blocks === true && candidate.terminal !== true)
    ?? domain.decisions.find((candidate) => candidate.blocks === true);

  if (!decision) {
    throw new Error("Could not find a blocking qualification decision for smoke test");
  }

  return {
    domain,
    decision,
    expectedStage: decision.terminal === true
      ? program.gate?.stageOnAnyTerminal ?? null
      : program.gate?.stageOnAnyBlocking ?? null,
  };
}

async function createSessionCookie(args: {
  admin: SupabaseClient;
  email: string;
  baseUrl: string;
}) {
  const { data, error } = await args.admin.auth.admin.generateLink({
    type: "magiclink",
    email: args.email,
    options: {
      redirectTo: `${args.baseUrl}/auth/callback?next=/workspace`,
    },
  });

  if (error) {
    throw new Error(error.message || "Failed to generate smoke magic link");
  }

  const tokenHash = data.properties?.hashed_token
    ?? (() => {
      const actionLink = data.properties?.action_link;
      if (!actionLink) return null;
      return new URL(actionLink).searchParams.get("token_hash");
    })();

  if (!tokenHash) {
    throw new Error("Smoke magic link did not include a token hash");
  }

  const callbackResponse = await fetch(
    `${args.baseUrl}/auth/callback?token_hash=${encodeURIComponent(tokenHash)}&type=magiclink&next=/workspace`,
    { redirect: "manual" },
  );

  const location = callbackResponse.headers.get("location") ?? "";
  if (callbackResponse.status < 300 || callbackResponse.status >= 400 || location.includes("/auth/error")) {
    throw new Error(`Auth callback failed with status ${callbackResponse.status} and location "${location}"`);
  }

  return readCookieHeader(callbackResponse);
}

async function fetchJson(url: string, init?: RequestInit) {
  const response = await fetch(url, init);
  const json = await response.json().catch(() => null);
  return { response, json };
}

function readCustomerQualificationDomain(payload: JsonObject, domainKey: string) {
  const engagement = payload.engagement as JsonObject | undefined;
  const portalState = engagement?.portalState as JsonObject | undefined;
  const qualifications = portalState?.qualifications as JsonObject | undefined;
  const domains = Array.isArray(qualifications?.domains) ? qualifications?.domains as JsonObject[] : [];
  return domains.find((entry) => entry.domain === domainKey) ?? null;
}

function readCustomerStage(payload: JsonObject) {
  const engagement = payload.engagement as JsonObject | undefined;
  const portalState = engagement?.portalState as JsonObject | undefined;
  const hospitalityLifecycle = portalState?.hospitalityLifecycle as JsonObject | undefined;
  const record = hospitalityLifecycle?.record as JsonObject | undefined;
  return typeof record?.stage === "string" ? record.stage : null;
}

function readCustomerNextActionLabel(payload: JsonObject) {
  const engagement = payload.engagement as JsonObject | undefined;
  const portalState = engagement?.portalState as JsonObject | undefined;
  const hospitalityLifecycle = portalState?.hospitalityLifecycle as JsonObject | undefined;
  const record = hospitalityLifecycle?.record as JsonObject | undefined;
  const nextAction = record?.nextAction as JsonObject | undefined;
  return typeof nextAction?.label === "string" ? nextAction.label : null;
}

async function cleanupSmokeData(admin: SupabaseClient, state: CleanupState) {
  if (state.engagementId) {
    const { data: lifecycleRecords } = await admin
      .from("lifecycle_records")
      .select("id")
      .eq("engagement_id", state.engagementId);
    const lifecycleRecordIds = (lifecycleRecords ?? [])
      .map((row) => (typeof row.id === "string" ? row.id : null))
      .filter((value): value is string => value !== null);

    const { data: rooms } = await admin
      .from("engagement_rooms")
      .select("id")
      .eq("engagement_id", state.engagementId);
    const roomIds = (rooms ?? [])
      .map((row) => (typeof row.id === "string" ? row.id : null))
      .filter((value): value is string => value !== null);

    if (lifecycleRecordIds.length > 0) {
      await admin.from("qualification_assessments").delete().in("lifecycle_record_id", lifecycleRecordIds);
    }
    if (roomIds.length > 0) {
      await admin.from("engagement_blocks").delete().in("room_id", roomIds);
    }

    await admin.from("portal_views").delete().eq("engagement_id", state.engagementId);
    await admin.from("engagement_events").delete().eq("engagement_id", state.engagementId);
    await admin.from("engagement_phase_transitions").delete().eq("engagement_id", state.engagementId);
    await admin.from("engagement_participants").delete().eq("engagement_id", state.engagementId);
    await admin.from("engagement_observation_sources").delete().eq("engagement_id", state.engagementId);
    await admin.from("consent_grants").delete().eq("engagement_id", state.engagementId);
    await admin.from("portal_instances").delete().eq("engagement_id", state.engagementId);
    await admin.from("lifecycle_records").delete().eq("engagement_id", state.engagementId);
    await admin.from("engagement_rooms").delete().eq("engagement_id", state.engagementId);
    await admin.from("engagements").delete().eq("id", state.engagementId);
  }

  if (state.userId) {
    await admin.from("workspace_members").delete().eq("user_id", state.userId);
    await admin.from("workspace_members").delete().eq("workspace_owner_id", state.userId);
    if (state.tenantId) {
      await admin.from("tenant_members").delete().eq("tenant_id", state.tenantId).eq("user_id", state.userId);
    }
    await admin.auth.admin.deleteUser(state.userId);
  }
}

async function main() {
  loadLocalEnv();

  const baseUrl = readArg("--base-url", "http://127.0.0.1:3000");
  const admin = createClient(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
  );

  const cleanupState: CleanupState = {
    tenantId: null,
    userId: null,
    engagementId: null,
  };

  try {
    const tenant = await chooseSmokeTenant(admin);
    cleanupState.tenantId = tenant.tenantId;

    const operator = await createDisposableOperator(admin, tenant.tenantId);
    cleanupState.userId = operator.userId;

    const portal = await createDisposablePortal({
      admin,
      tenantId: tenant.tenantId,
      actorId: operator.userId,
      actorEmail: operator.email,
    });
    cleanupState.engagementId = portal.engagementId;

    const blocking = await chooseBlockingDecision(admin, portal.lifecycleDefinitionVersionId);
    const cookieHeader = await createSessionCookie({
      admin,
      email: operator.email,
      baseUrl,
    });

    const qualificationBefore = await fetchJson(
      `${baseUrl}/api/records/${portal.lifecycleRecordId}/qualification`,
      {
        headers: {
          cookie: cookieHeader,
        },
      },
    );
    if (!qualificationBefore.response.ok || !qualificationBefore.json) {
      throw new Error(`Qualification GET failed before PATCH with status ${qualificationBefore.response.status}`);
    }

    const portalBefore = await fetchJson(
      `${baseUrl}/api/portal/${portal.slug}?token=${encodeURIComponent(portal.shareToken)}`,
    );
    if (!portalBefore.response.ok || !portalBefore.json) {
      throw new Error(`Public portal GET failed before PATCH with status ${portalBefore.response.status}`);
    }

    const rationale = `Smoke test applied ${new Date().toISOString()}`;
    const patchPayload = {
      domain: blocking.domain.key,
      decision: blocking.decision.key,
      rationale,
      evidenceRefs: [
        {
          type: "intake_field",
          id: "property_address",
          label: "Property address",
        },
      ],
    };

    const qualificationAfterPatch = await fetchJson(
      `${baseUrl}/api/records/${portal.lifecycleRecordId}/qualification`,
      {
        method: "PATCH",
        headers: {
          cookie: cookieHeader,
          "content-type": "application/json",
        },
        body: JSON.stringify(patchPayload),
      },
    );

    if (!qualificationAfterPatch.response.ok || !qualificationAfterPatch.json) {
      throw new Error(`Qualification PATCH failed with status ${qualificationAfterPatch.response.status}`);
    }

    const portalAfter = await fetchJson(
      `${baseUrl}/api/portal/${portal.slug}?token=${encodeURIComponent(portal.shareToken)}`,
    );
    if (!portalAfter.response.ok || !portalAfter.json) {
      throw new Error(`Public portal GET failed after PATCH with status ${portalAfter.response.status}`);
    }

    const afterDomain = readCustomerQualificationDomain(portalAfter.json as JsonObject, blocking.domain.key);
    const afterStage = readCustomerStage(portalAfter.json as JsonObject);
    const afterNextActionLabel = readCustomerNextActionLabel(portalAfter.json as JsonObject);
    const beforeStage = readCustomerStage(portalBefore.json as JsonObject);
    const beforeNextActionLabel = readCustomerNextActionLabel(portalBefore.json as JsonObject);
    const expectedCustomerLabel = blocking.decision.customerLabel ?? blocking.decision.label ?? blocking.domain.label;
    const afterPatchStage = typeof (qualificationAfterPatch.json as JsonObject).stage === "string"
      ? String((qualificationAfterPatch.json as JsonObject).stage)
      : null;
    const gateState = typeof (qualificationAfterPatch.json as JsonObject).gateState === "string"
      ? String((qualificationAfterPatch.json as JsonObject).gateState)
      : null;

    if (!afterDomain) {
      throw new Error(`Customer portal did not render qualification domain ${blocking.domain.key}`);
    }
    if (afterDomain.decision !== blocking.decision.key) {
      throw new Error(`Customer portal rendered decision ${String(afterDomain.decision)} instead of ${blocking.decision.key}`);
    }
    if (afterDomain.blocking !== true) {
      throw new Error("Customer portal did not render the qualification as blocking");
    }
    if (afterPatchStage && afterStage !== afterPatchStage) {
      throw new Error(`Customer portal stage ${afterStage} does not match PATCH response stage ${afterPatchStage}`);
    }
    if (blocking.expectedStage && afterPatchStage !== blocking.expectedStage) {
      throw new Error(`PATCH response stage ${afterPatchStage} did not match expected stage ${blocking.expectedStage}`);
    }
    if (gateState !== `blocked:${blocking.domain.key}`) {
      throw new Error(`PATCH response gateState ${gateState} did not block on ${blocking.domain.key}`);
    }
    if (typeof afterNextActionLabel !== "string" || afterNextActionLabel !== expectedCustomerLabel) {
      throw new Error(`Customer next action label ${afterNextActionLabel} did not render expected label ${expectedCustomerLabel}`);
    }

    console.log(JSON.stringify({
      ok: true,
      tenantId: tenant.tenantId,
      engagementId: portal.engagementId,
      lifecycleRecordId: portal.lifecycleRecordId,
      slug: portal.slug,
      domain: blocking.domain.key,
      decision: blocking.decision.key,
      beforeStage,
      afterStage,
      beforeNextActionLabel,
      afterNextActionLabel,
      expectedCustomerLabel,
      gateState,
    }, null, 2));
  } finally {
    await cleanupSmokeData(admin, cleanupState);
  }
}

main().catch((error) => {
  console.error("[qualification-route-smoke]", error);
  process.exit(1);
});
