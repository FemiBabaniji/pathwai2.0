import type { SupabaseClient } from "@supabase/supabase-js";
import { buildFounderNetworkMatchesForPortal } from "@/lib/accelerator/founder-network";
import { syncAcceleratorTenantProjectionsNow } from "@/lib/accelerator/background-jobs/sync-tenant-projections";
import {
  DEFAULT_FOUNDER_INTAKE_PORTAL_SOURCE,
  submitFounderIntake,
  type FounderIntakeSeedMetadata,
  type SubmitFounderIntakeResult,
} from "@/lib/accelerator/intake/submit-founder-intake";
import { buildAcceleratorNetworkDirectoryRuleMatches } from "@/lib/accelerator/network-directory/build-surface-matches";
import { mapTenantPortfolioIndexRecordToNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/load";
import { isMissingSupabaseRelationError } from "@/lib/accelerator/schema-fallback";
import { requestTenantIndexRefresh } from "@/lib/accelerator/background-jobs/request-tenant-index-refresh";
import { loadTenantPortfolioIndexFromPublishedPortals } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import type { TenantPortfolioIndexRecord } from "@/lib/accelerator/tenant-controller/schema";
import { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { resolveTenantBySlug } from "@/lib/tenant/resolve";
import {
  assertBfnDemoFounderPayloadRecordsValid,
  buildBfnDemoFounderPayloadRecords,
  BFN_DEMO_COHORT_LABEL,
  BFN_DEMO_SEED_SOURCE,
  type BfnDemoFounderPayloadRecord,
  type BfnDemoFounderPayloadValidation,
} from "./bfn-demo-founders";

type DemoAdminClient = NonNullable<ReturnType<typeof getDemoAdminClient>>;

const DEFAULT_DEMO_TENANT_SLUG = "bfn-uoft";
const DEFAULT_RANK_QUERY = "founders open to mentorship, pilot partners, and fundraising conversations";

type JsonRecord = Record<string, unknown>;

type DemoTenant = {
  id: string;
  slug: string;
  name: string;
  hostname: string | null;
};

type DemoSeedEngagementRow = {
  id: string;
  slug: string | null;
  name: string | null;
  clientId: string | null;
};

export type BfnDemoFounderSeedPreview = {
  tenant: DemoTenant;
  records: BfnDemoFounderPayloadRecord[];
  validation: BfnDemoFounderPayloadValidation[];
};

export type BfnDemoFounderSeedCreatedPortal = {
  demoId: string;
  founderName: string;
  startupName: string;
  engagementId: string;
  portalSlug: string | null;
  portalToken: string | null;
  portalUrl: string;
  observationId: string;
  portalReadyStatus: string;
};

export type BfnDemoFounderSeedFailure = {
  demoId: string;
  founderName: string;
  startupName: string;
  index: number;
  message: string;
};

export type BfnDemoFounderSeedProgressEvent =
  | {
      type: "success";
      index: number;
      total: number;
      record: BfnDemoFounderPayloadRecord;
      result: SubmitFounderIntakeResult;
    }
  | {
      type: "failure";
      index: number;
      total: number;
      record: BfnDemoFounderPayloadRecord;
      error: Error;
    };

export type BfnDemoFounderReadinessRank = {
  rank: number;
  engagementId: string;
  portalSlug: string;
  founderName: string;
  startupName: string;
  stage: string | null;
  readinessScore: number | null;
  readinessLabel: string | null;
};

export type BfnDemoFounderQueryRank = {
  rank: number;
  engagementId: string;
  portalSlug: string;
  founderName: string;
  startupName: string;
  stage: string | null;
  score: number;
  confidence: number | null;
  reasons: string[];
  relationshipSummary: string | null;
};

export type BfnDemoFounderPeerMatch = {
  engagementId: string;
  portalSlug: string;
  founderName: string;
  startupName: string;
  matches: Array<{
    rank: number;
    engagementId: string;
    founderName: string;
    startupName: string;
    score: number;
    reasons: string[];
  }>;
};

export type BfnDemoFounderSeedRanking = {
  generatedAt: string;
  rankQuery: string;
  readiness: BfnDemoFounderReadinessRank[];
  queryMatches: BfnDemoFounderQueryRank[];
  peerMatches: BfnDemoFounderPeerMatch[];
};

export type BfnDemoFounderSeedApplyResult = {
  tenant: DemoTenant;
  batchId: string;
  records: BfnDemoFounderPayloadRecord[];
  validation: BfnDemoFounderPayloadValidation[];
  created: BfnDemoFounderSeedCreatedPortal[];
  ranking: BfnDemoFounderSeedRanking | null;
  rankingError: string | null;
};

export type BfnDemoFounderSeedCleanupResult = {
  tenant: DemoTenant;
  engagementCount: number;
  deletedClientCount: number;
  batchIds: string[];
  engagementIds: string[];
  portalSlugs: string[];
};

export class BfnDemoFounderSeedConflictError extends Error {
  existing: DemoSeedEngagementRow[];

  constructor(existing: DemoSeedEngagementRow[]) {
    super(`Demo founders already exist for this tenant (${existing.length} found). Run cleanup before applying again.`);
    this.existing = existing;
  }
}

export class BfnDemoFounderSeedApplyError extends Error {
  batchId: string;
  created: BfnDemoFounderSeedCreatedPortal[];
  failure: BfnDemoFounderSeedFailure;

  constructor(args: {
    batchId: string;
    created: BfnDemoFounderSeedCreatedPortal[];
    failure: BfnDemoFounderSeedFailure;
  }) {
    super(
      `Failed while seeding founder ${args.failure.index}/${args.created.length + 1}: `
      + `${args.failure.founderName} (${args.failure.startupName})`,
    );
    this.batchId = args.batchId;
    this.created = args.created;
    this.failure = args.failure;
  }
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function toError(value: unknown) {
  return value instanceof Error ? value : new Error(typeof value === "string" ? value : "Unknown error");
}

function asDemoTenant(value: unknown): DemoTenant | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const id = readString(record.id);
  const slug = readString(record.slug);
  if (!id || !slug) return null;

  return {
    id,
    slug,
    name: readString(record.name) ?? slug,
    hostname: readString(record.hostname),
  };
}

function compareNames(left: { founderName: string; startupName: string; engagementId: string }, right: { founderName: string; startupName: string; engagementId: string }) {
  return left.founderName.localeCompare(right.founderName)
    || left.startupName.localeCompare(right.startupName)
    || left.engagementId.localeCompare(right.engagementId);
}

function compareReadiness(left: TenantPortfolioIndexRecord, right: TenantPortfolioIndexRecord) {
  const leftScore = typeof left.readinessScore === "number" ? left.readinessScore : -1;
  const rightScore = typeof right.readinessScore === "number" ? right.readinessScore : -1;
  if (rightScore !== leftScore) {
    return rightScore - leftScore;
  }

  return compareNames({
    founderName: left.founderName ?? left.startupName,
    startupName: left.startupName,
    engagementId: left.portalId,
  }, {
    founderName: right.founderName ?? right.startupName,
    startupName: right.startupName,
    engagementId: right.portalId,
  });
}

function buildCreatedPortalRecord(args: {
  record: BfnDemoFounderPayloadRecord;
  result: SubmitFounderIntakeResult;
}) {
  return {
    demoId: args.record.demoId,
    founderName: args.record.founderName,
    startupName: args.record.startupName,
    engagementId: args.result.engagementId,
    portalSlug: args.result.portalSlug,
    portalToken: args.result.portalToken,
    portalUrl: args.result.portalUrl,
    observationId: args.result.observationId,
    portalReadyStatus: args.result.portalReady.status,
  } satisfies BfnDemoFounderSeedCreatedPortal;
}

function buildSeedMetadata(args: {
  batchId: string;
  founderIndex: number;
  founderCount: number;
  founderDemoId: string;
  generatedAt: string;
}): FounderIntakeSeedMetadata {
  return {
    seedKind: BFN_DEMO_SEED_SOURCE,
    batchId: args.batchId,
    founderDemoId: args.founderDemoId,
    founderIndex: args.founderIndex,
    founderCount: args.founderCount,
    cohortLabel: BFN_DEMO_COHORT_LABEL,
    generatedAt: args.generatedAt,
  };
}

function buildSourceMetadata(tenantSlug: string) {
  return {
    origin: "seed_bfn_demo_founders_script",
    tenantSlug,
    defaultPortalSource: DEFAULT_FOUNDER_INTAKE_PORTAL_SOURCE,
  } satisfies JsonRecord;
}

async function requireDemoAdminClient(providedDb?: DemoAdminClient | null) {
  const db = providedDb ?? getDemoAdminClient();
  if (!db) {
    throw new Error("Supabase service role not configured.");
  }
  return db;
}

async function resolveDemoTenant(args: {
  db: DemoAdminClient;
  tenantSlug?: string | null;
}) {
  const tenantSlug = readString(args.tenantSlug)?.toLowerCase() ?? DEFAULT_DEMO_TENANT_SLUG;
  const tenant = asDemoTenant(await resolveTenantBySlug(tenantSlug));
  if (!tenant) {
    throw new Error(`Tenant "${tenantSlug}" could not be found.`);
  }

  const vertical = await loadTenantVertical(args.db, tenant.id);
  if (vertical !== "accelerator") {
    throw new Error(`Tenant "${tenant.slug}" is not configured for accelerator founder intake.`);
  }

  return tenant;
}

async function listExistingDemoSeedEngagements(args: {
  db: DemoAdminClient;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("engagements")
    .select("id, slug, name, client_id")
    .eq("tenant_id", args.tenantId)
    .eq("source", BFN_DEMO_SEED_SOURCE)
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(error.message || "Failed to inspect existing demo founder seeds.");
  }

  return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id),
    slug: readString(row.slug),
    name: readString(row.name),
    clientId: readString(row.client_id),
  })) satisfies DemoSeedEngagementRow[];
}

async function deleteWhereIn(args: {
  db: DemoAdminClient;
  table: string;
  column: string;
  ids: readonly string[];
  optional?: boolean;
}) {
  if (args.ids.length === 0) {
    return;
  }

  const { error } = await args.db
    .from(args.table)
    .delete()
    .in(args.column, [...args.ids]);

  if (!error) {
    return;
  }

  if (args.optional && isMissingSupabaseRelationError(error, args.table)) {
    return;
  }

  throw new Error(error.message || `Failed to delete rows from ${args.table}.`);
}

async function maybeSelectIds(args: {
  db: DemoAdminClient;
  table: string;
  column: string;
  filterColumn: string;
  filterIds: readonly string[];
  optional?: boolean;
}) {
  if (args.filterIds.length === 0) {
    return [] as string[];
  }

  const { data, error } = await args.db
    .from(args.table)
    .select(args.column)
    .in(args.filterColumn, [...args.filterIds]);

  if (error) {
    if (args.optional && isMissingSupabaseRelationError(error, args.table)) {
      return [] as string[];
    }

    throw new Error(error.message || `Failed to load ${args.table} ids.`);
  }

  const rows = Array.isArray(data)
    ? data as unknown as Array<Record<string, unknown>>
    : [];

  return rows
    .map((row) => readString(row[args.column]))
    .filter((value): value is string => Boolean(value));
}

async function loadSeedBatchIds(args: {
  db: DemoAdminClient;
  engagementIds: readonly string[];
}) {
  if (args.engagementIds.length === 0) {
    return [] as string[];
  }

  const { data, error } = await args.db
    .from("raw_observations")
    .select("raw_content_json")
    .in("engagement_id", [...args.engagementIds]);

  if (error) {
    throw new Error(error.message || "Failed to load raw observation metadata for cleanup.");
  }

  const rows = Array.isArray(data)
    ? data as unknown as Array<Record<string, unknown>>
    : [];

  return rows
    .map((row) => {
      const payload = row.raw_content_json;
      if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        return null;
      }

      const meta = (payload as Record<string, unknown>)._coarrayIntakeMeta;
      if (!meta || typeof meta !== "object" || Array.isArray(meta)) {
        return null;
      }

      const seed = (meta as Record<string, unknown>).seed;
      if (!seed || typeof seed !== "object" || Array.isArray(seed)) {
        return null;
      }

      return readString((seed as Record<string, unknown>).batchId);
    })
    .filter((value): value is string => Boolean(value));
}

async function findOrphanClientIds(args: {
  db: DemoAdminClient;
  clientIds: readonly string[];
}) {
  if (args.clientIds.length === 0) {
    return [] as string[];
  }

  const { data, error } = await args.db
    .from("engagements")
    .select("client_id")
    .in("client_id", [...args.clientIds]);

  if (error) {
    throw new Error(error.message || "Failed to inspect remaining client engagements.");
  }

  const usedClientIds = new Set(
    ((data ?? []) as Array<Record<string, unknown>>)
      .map((row) => readString(row.client_id))
      .filter((value): value is string => Boolean(value)),
  );

  return args.clientIds.filter((clientId) => !usedClientIds.has(clientId));
}

async function syncTenantIndexProjectionNow(args: {
  db: DemoAdminClient;
  tenantSlug: string;
  reason: string;
  triggerEventType: string;
  portalId?: string | null;
}) {
  return syncAcceleratorTenantProjectionsNow({
    db: args.db as SupabaseClient,
    tenantSlug: args.tenantSlug,
    reason: args.reason,
    triggerEventType: args.triggerEventType,
    portalId: args.portalId ?? null,
  });
}

export async function previewBfnDemoFounderSeed(args?: {
  db?: DemoAdminClient | null;
  tenantSlug?: string | null;
}) {
  const db = await requireDemoAdminClient(args?.db);
  const tenant = await resolveDemoTenant({
    db,
    tenantSlug: args?.tenantSlug,
  });
  const records = buildBfnDemoFounderPayloadRecords();
  const validation = assertBfnDemoFounderPayloadRecordsValid(records);

  return {
    tenant,
    records,
    validation,
  } satisfies BfnDemoFounderSeedPreview;
}

export async function rankBfnDemoFounderSeedResults(args: {
  db?: DemoAdminClient | null;
  tenantSlug?: string | null;
  portalIds: readonly string[];
  rankQuery?: string | null;
}) {
  const db = await requireDemoAdminClient(args.db);
  const tenant = await resolveDemoTenant({
    db,
    tenantSlug: args.tenantSlug,
  });
  const index = await loadTenantPortfolioIndexFromPublishedPortals({
    db: db as SupabaseClient,
    tenantId: tenant.id,
  });

  if (!index) {
    throw new Error(`Could not build a tenant portfolio index for "${tenant.slug}".`);
  }

  const targetPortalIds = new Set(args.portalIds);
  const records = index.records
    .filter((record) => targetPortalIds.has(record.portalId))
    .sort(compareReadiness);

  const profiles = records.map((record) => mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(record));
  const queryMatches = buildAcceleratorNetworkDirectoryRuleMatches({
    profiles,
    query: readString(args.rankQuery) ?? DEFAULT_RANK_QUERY,
    limit: profiles.length,
  });

  return {
    generatedAt: index.generatedAt ?? new Date().toISOString(),
    rankQuery: readString(args.rankQuery) ?? DEFAULT_RANK_QUERY,
    readiness: records.map((record, indexPosition) => ({
      rank: indexPosition + 1,
      engagementId: record.portalId,
      portalSlug: record.portalSlug,
      founderName: record.founderName ?? record.startupName,
      startupName: record.startupName,
      stage: record.stage,
      readinessScore: record.readinessScore,
      readinessLabel: record.readinessLabel,
    })),
    queryMatches: queryMatches.map((match, indexPosition) => ({
      rank: indexPosition + 1,
      engagementId: match.profile.id,
      portalSlug: match.profile.slug,
      founderName: match.profile.founderName,
      startupName: match.profile.startupName,
      stage: match.profile.stage,
      score: match.score,
      confidence: match.confidence ?? null,
      reasons: [...match.reasons],
      relationshipSummary: match.relationshipSummary,
    })),
    peerMatches: records.map((record) => ({
      engagementId: record.portalId,
      portalSlug: record.portalSlug,
      founderName: record.founderName ?? record.startupName,
      startupName: record.startupName,
      matches: buildFounderNetworkMatchesForPortal({
        sourcePortalId: record.portalId,
        index: records,
        limit: 3,
      }).map((match, indexPosition) => ({
        rank: indexPosition + 1,
        engagementId: match.id,
        founderName: match.founderName,
        startupName: match.startupName,
        score: match.score,
        reasons: [...match.reasons],
      })),
    })),
  } satisfies BfnDemoFounderSeedRanking;
}

export async function applyBfnDemoFounderSeed(args?: {
  db?: DemoAdminClient | null;
  tenantSlug?: string | null;
  currentHost?: string | null;
  rankQuery?: string | null;
  onProgress?: ((event: BfnDemoFounderSeedProgressEvent) => void | Promise<void>) | null;
}) {
  const db = await requireDemoAdminClient(args?.db);
  const tenant = await resolveDemoTenant({
    db,
    tenantSlug: args?.tenantSlug,
  });
  const existing = await listExistingDemoSeedEngagements({
    db,
    tenantId: tenant.id,
  });

  if (existing.length > 0) {
    throw new BfnDemoFounderSeedConflictError(existing);
  }

  const records = buildBfnDemoFounderPayloadRecords();
  const validation = assertBfnDemoFounderPayloadRecordsValid(records);
  const batchId = `bfn-demo-seed-${new Date().toISOString()}`;
  const generatedAt = new Date().toISOString();
  const created: BfnDemoFounderSeedCreatedPortal[] = [];

  for (const [index, record] of records.entries()) {
    try {
      const result = await submitFounderIntake({
        db,
        payload: record.payload,
        requestedTenantSlug: tenant.slug,
        currentHost: readString(args?.currentHost),
        portalSource: BFN_DEMO_SEED_SOURCE,
        initialIntakeReviewStatus: "approved",
        sourceMetadata: buildSourceMetadata(tenant.slug),
        seedMetadata: buildSeedMetadata({
          batchId,
          founderCount: records.length,
          founderDemoId: record.demoId,
          founderIndex: index + 1,
          generatedAt,
        }),
      });

      created.push(buildCreatedPortalRecord({
        record,
        result,
      }));

      if (args?.onProgress) {
        await args.onProgress({
          type: "success",
          index: index + 1,
          total: records.length,
          record,
          result,
        });
      }
    } catch (error) {
      const normalizedError = toError(error);

      if (args?.onProgress) {
        await args.onProgress({
          type: "failure",
          index: index + 1,
          total: records.length,
          record,
          error: normalizedError,
        });
      }

      throw new BfnDemoFounderSeedApplyError({
        batchId,
        created,
        failure: {
          demoId: record.demoId,
          founderName: record.founderName,
          startupName: record.startupName,
          index: index + 1,
          message: normalizedError.message,
        },
      });
    }
  }

  let ranking: BfnDemoFounderSeedRanking | null = null;
  let rankingError: string | null = null;
  try {
    await syncTenantIndexProjectionNow({
      db,
      tenantSlug: tenant.slug,
      reason: "bfn_demo_seed_apply",
      triggerEventType: "bfn_demo_seed_apply",
      portalId: created[created.length - 1]?.engagementId ?? null,
    });

    ranking = await rankBfnDemoFounderSeedResults({
      db,
      tenantSlug: tenant.slug,
      portalIds: created.map((entry) => entry.engagementId),
      rankQuery: args?.rankQuery,
    });
  } catch (error) {
    rankingError = toError(error).message;
  }

  return {
    tenant,
    batchId,
    records,
    validation,
    created,
    ranking,
    rankingError,
  } satisfies BfnDemoFounderSeedApplyResult;
}

export async function cleanupBfnDemoFounderSeed(args?: {
  db?: DemoAdminClient | null;
  tenantSlug?: string | null;
}) {
  const db = await requireDemoAdminClient(args?.db);
  const tenant = await resolveDemoTenant({
    db,
    tenantSlug: args?.tenantSlug,
  });
  const demoEngagements = await listExistingDemoSeedEngagements({
    db,
    tenantId: tenant.id,
  });

  if (demoEngagements.length === 0) {
    return {
      tenant,
      engagementCount: 0,
      deletedClientCount: 0,
      batchIds: [],
      engagementIds: [],
      portalSlugs: [],
    } satisfies BfnDemoFounderSeedCleanupResult;
  }

  const engagementIds = demoEngagements.map((row) => row.id);
  const portalSlugs = demoEngagements
    .map((row) => row.slug)
    .filter((value): value is string => Boolean(value));
  const clientIds = demoEngagements
    .map((row) => row.clientId)
    .filter((value): value is string => Boolean(value));

  const roomIds = await maybeSelectIds({
    db,
    table: "engagement_rooms",
    column: "id",
    filterColumn: "engagement_id",
    filterIds: engagementIds,
  });
  const documentContextIds = await maybeSelectIds({
    db,
    table: "accelerator_document_contexts",
    column: "id",
    filterColumn: "portal_id",
    filterIds: engagementIds,
    optional: true,
  });
  const batchIds = await loadSeedBatchIds({
    db,
    engagementIds,
  });

  await deleteWhereIn({
    db,
    table: "accelerator_document_context_chunks",
    column: "context_id",
    ids: documentContextIds,
    optional: true,
  });
  await deleteWhereIn({
    db,
    table: "accelerator_document_contexts",
    column: "portal_id",
    ids: engagementIds,
    optional: true,
  });
  await deleteWhereIn({
    db,
    table: "accelerator_portfolio_proposal_projections",
    column: "portal_id",
    ids: engagementIds,
    optional: true,
  });
  await deleteWhereIn({
    db,
    table: "accelerator_stale_profile_signals",
    column: "portal_id",
    ids: engagementIds,
    optional: true,
  });
  await deleteWhereIn({
    db,
    table: "accelerator_portal_intake_reviews",
    column: "portal_id",
    ids: engagementIds,
    optional: true,
  });
  await deleteWhereIn({
    db,
    table: "accelerator_tenant_mentor_assignments",
    column: "portal_id",
    ids: engagementIds,
    optional: true,
  });
  await deleteWhereIn({
    db,
    table: "engagement_blocks",
    column: "room_id",
    ids: roomIds,
  });
  await deleteWhereIn({
    db,
    table: "portal_views",
    column: "engagement_id",
    ids: engagementIds,
    optional: true,
  });
  await deleteWhereIn({
    db,
    table: "engagement_events",
    column: "engagement_id",
    ids: engagementIds,
    optional: true,
  });
  await deleteWhereIn({
    db,
    table: "engagement_phase_transitions",
    column: "engagement_id",
    ids: engagementIds,
  });
  await deleteWhereIn({
    db,
    table: "engagement_participants",
    column: "engagement_id",
    ids: engagementIds,
  });
  await deleteWhereIn({
    db,
    table: "engagement_integrations",
    column: "engagement_id",
    ids: engagementIds,
    optional: true,
  });
  await deleteWhereIn({
    db,
    table: "engagement_email_scopes",
    column: "engagement_id",
    ids: engagementIds,
    optional: true,
  });
  await deleteWhereIn({
    db,
    table: "document_generation_runs",
    column: "engagement_id",
    ids: engagementIds,
    optional: true,
  });
  await deleteWhereIn({
    db,
    table: "intelligence_signals",
    column: "engagement_id",
    ids: engagementIds,
    optional: true,
  });
  await deleteWhereIn({
    db,
    table: "engagement_renders",
    column: "engagement_id",
    ids: engagementIds,
    optional: true,
  });
  await deleteWhereIn({
    db,
    table: "engagement_references",
    column: "engagement_id",
    ids: engagementIds,
    optional: true,
  });
  await deleteWhereIn({
    db,
    table: "raw_observations",
    column: "engagement_id",
    ids: engagementIds,
  });
  await deleteWhereIn({
    db,
    table: "consent_grants",
    column: "engagement_id",
    ids: engagementIds,
  });
  await deleteWhereIn({
    db,
    table: "engagement_observation_sources",
    column: "engagement_id",
    ids: engagementIds,
  });
  await deleteWhereIn({
    db,
    table: "portal_instances",
    column: "engagement_id",
    ids: engagementIds,
    optional: true,
  });
  await deleteWhereIn({
    db,
    table: "lifecycle_records",
    column: "engagement_id",
    ids: engagementIds,
    optional: true,
  });
  await deleteWhereIn({
    db,
    table: "engagement_rooms",
    column: "engagement_id",
    ids: engagementIds,
  });
  await deleteWhereIn({
    db,
    table: "engagements",
    column: "id",
    ids: engagementIds,
  });

  const orphanClientIds = await findOrphanClientIds({
    db,
    clientIds,
  });

  await deleteWhereIn({
    db,
    table: "client_contacts",
    column: "client_id",
    ids: orphanClientIds,
    optional: true,
  });
  await deleteWhereIn({
    db,
    table: "clients",
    column: "id",
    ids: orphanClientIds,
  });

  await requestTenantIndexRefresh({
    db,
    tenantId: tenant.id,
    reason: "bfn_demo_seed_cleanup",
    triggerEventType: "bfn_demo_seed_cleanup",
    idempotencyKey: `accelerator.tenant-index.refresh:${tenant.id}:bfn-demo-seed-cleanup`,
  });

  await syncTenantIndexProjectionNow({
    db,
    tenantSlug: tenant.slug,
    reason: "bfn_demo_seed_cleanup",
    triggerEventType: "bfn_demo_seed_cleanup",
    portalId: null,
  });

  return {
    tenant,
    engagementCount: engagementIds.length,
    deletedClientCount: orphanClientIds.length,
    batchIds: [...new Set(batchIds)],
    engagementIds,
    portalSlugs,
  } satisfies BfnDemoFounderSeedCleanupResult;
}
