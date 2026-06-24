import {
  buildAcceleratorFounderStartupIdentityFingerprint,
} from "@/lib/accelerator/discovery-identity";
import { loadPortalStateForViewer } from "@/lib/accelerator/portal-state-access";
import type {
  AcceleratorPortalIntakeReviewStatus,
} from "@/lib/accelerator/intake-review";
import { buildTenantPortfolioIndexRecordFromPortalState } from "@/lib/accelerator/tenant-controller/build-tenant-portfolio-index-record";
import type { TenantPortfolioIndexRecord } from "@/lib/accelerator/tenant-controller/schema";

export const BFN_DATA_QUALITY_CLEANUP_REASON = "bfn_data_quality_cleanup_v1";
export const BFN_DATA_QUALITY_CLEANUP_EVENT_TYPE = "bfn_data_quality_cleanup_applied";
export const DEMO_PORTAL_SOURCE = "bfn_demo_seed_v1";

export type CleanupTenant = {
  id: string;
  slug: string;
  name: string;
  hostname: string | null;
  ownerUserId: string | null;
};

export type EngagementRow = {
  id: string;
  slug?: string | null;
  name?: string | null;
  source?: string | null;
  phase?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
  portal_state?: unknown;
  portal_state_gated?: unknown;
};

export type BfnDirectoryDataQualityRecord = TenantPortfolioIndexRecord & {
  phase: string | null;
  createdAt: string | null;
};

export type BfnDirectoryDataQualityDecisionAction = "keep" | "archive" | "skip";

export type BfnDirectoryDataQualityDecision = {
  action: BfnDirectoryDataQualityDecisionAction;
  reason: string;
  fingerprint: string;
  canonicalPortalId: string | null;
  portalId: string;
  portalSlug: string;
  founderName: string | null;
  startupName: string;
  portalSource: string | null;
  phase: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  publishedAt: string | null;
  intakeReviewStatus: AcceleratorPortalIntakeReviewStatus | null;
};

export type BfnDirectoryDataQualityPreview = {
  tenant: CleanupTenant;
  records: BfnDirectoryDataQualityRecord[];
  decisions: BfnDirectoryDataQualityDecision[];
};

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function normalizeValue(value: string | null | undefined) {
  return readString(value)
    ?.toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ")
    ?? null;
}

export function asCleanupTenant(value: unknown): CleanupTenant | null {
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
    ownerUserId: readString(record.ownerUserId),
  };
}

function buildFallbackRecord(args: {
  tenantId: string;
  row: EngagementRow;
  intakeReviewStatus: AcceleratorPortalIntakeReviewStatus | null;
}): BfnDirectoryDataQualityRecord {
  const startupName = readString(args.row.name) ?? "Startup";

  return {
    tenantId: args.tenantId,
    portalId: args.row.id,
    portalSlug: readString(args.row.slug) ?? args.row.id,
    packetId: args.row.id,
    portalSource: readString(args.row.source) ?? null,
    founderName: null,
    founderEmail: null,
    founderRole: null,
    founderLocation: null,
    founderBio: null,
    startupName,
    headline: null,
    stage: null,
    revenueStatus: null,
    industries: [],
    cohort: null,
    openTo: [],
    supportAreas: [],
    supportQuestions: [],
    mentorExpertise: [],
    expertiseOffered: [],
    peerTopics: [],
    strengths: [],
    growthAreas: [],
    goals: [],
    qualitiesSought: [],
    currentTools: [],
    links: [],
    readinessScore: null,
    readinessLabel: null,
    founderClaimed: false,
    status: args.row.phase === "archived" ? "archived" : "published",
    updatedAt: readString(args.row.updated_at),
    publishedAt: readString(args.row.created_at),
    lastActivityAt: readString(args.row.updated_at),
    intakeReviewStatus: args.intakeReviewStatus,
    rawDataPack: undefined,
    fieldSources: undefined,
    phase: readString(args.row.phase),
    createdAt: readString(args.row.created_at),
  };
}

export function buildRecordFromRow(args: {
  tenantId: string;
  row: EngagementRow;
  intakeReviewStatus: AcceleratorPortalIntakeReviewStatus | null;
}) {
  const parsed = buildTenantPortfolioIndexRecordFromPortalState({
    tenantId: args.tenantId,
    portalId: args.row.id,
    portalSlug: readString(args.row.slug),
    packetId: args.row.id,
    portalName: readString(args.row.name),
    portalState: loadPortalStateForViewer({
      portalState: args.row.portal_state,
      portalStateGated: args.row.portal_state_gated,
      viewer: {
        actorClass: "operator_owner",
      },
    }),
    updatedAt: readString(args.row.updated_at),
    status: args.row.phase === "archived" ? "archived" : "published",
    includeRawDataPack: false,
  });

  if (!parsed) {
    return buildFallbackRecord(args);
  }

  return {
    ...parsed,
    intakeReviewStatus: args.intakeReviewStatus,
    phase: readString(args.row.phase),
    createdAt: readString(args.row.created_at),
  } satisfies BfnDirectoryDataQualityRecord;
}

export function isDemoRecord(record: BfnDirectoryDataQualityRecord) {
  return normalizeValue(record.portalSource) === DEMO_PORTAL_SOURCE;
}

export function isArchivedRecord(record: BfnDirectoryDataQualityRecord) {
  return normalizeValue(record.phase) === "archived";
}

export function isPlaceholderRecord(record: BfnDirectoryDataQualityRecord) {
  return normalizeValue(record.portalSlug) === "idk"
    || normalizeValue(record.startupName) === "startup";
}

export function isSoraHealthRecord(record: BfnDirectoryDataQualityRecord) {
  return normalizeValue(record.portalSlug)?.startsWith("sora health") ?? false;
}

export function buildDecision(args: {
  record: BfnDirectoryDataQualityRecord;
  action: BfnDirectoryDataQualityDecisionAction;
  reason: string;
  canonicalPortalId?: string | null;
}): BfnDirectoryDataQualityDecision {
  return {
    action: args.action,
    reason: args.reason,
    fingerprint: buildAcceleratorFounderStartupIdentityFingerprint({
      founderName: args.record.founderName,
      startupName: args.record.startupName,
      fallbackId: args.record.portalId,
    }),
    canonicalPortalId: args.canonicalPortalId ?? null,
    portalId: args.record.portalId,
    portalSlug: args.record.portalSlug,
    founderName: args.record.founderName,
    startupName: args.record.startupName,
    portalSource: args.record.portalSource ?? null,
    phase: args.record.phase,
    createdAt: args.record.createdAt,
    updatedAt: args.record.updatedAt,
    publishedAt: args.record.publishedAt,
    intakeReviewStatus: args.record.intakeReviewStatus ?? null,
  };
}
