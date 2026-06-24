import type { SupabaseClient } from "@supabase/supabase-js";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import type {
  PortfolioContextSubmission,
  PortfolioEnrichmentProposal,
} from "@/lib/accelerator/portfolio/schema";
import type { PortfolioProvenanceViewer } from "@/lib/accelerator/portfolio/provenance";
import {
  projectAcceleratorRecordSnapshotForViewer,
  resolveAcceleratorPortfolioViewer,
  type ResolvedAcceleratorPortfolioViewer,
} from "@/lib/accelerator/portfolio/viewer-state";
import { loadPortalStateForViewer } from "@/lib/accelerator/portal-state-access";
import { parseAcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import { processAcceleratorDocumentContext } from "@/lib/accelerator/document-context";
import { resolvePortfolioContextSource } from "@/lib/accelerator/portfolio/resolve-context-source";
import {
  loadFounderPublishedRuntimeRowByEngagementId,
  readFounderPublishedRuntimeRecord,
} from "@/lib/founder/published-runtime-repository";
import { ACCELERATOR_RECORD_CANONICAL_FIELD_REGISTRY, ACCELERATOR_RECORD_DOMAIN_OWNERS } from "../canonical-fields";
import type {
  AcceleratorRecordAggregateSnapshot,
  AcceleratorRecordSearchResult,
  AcceleratorRecordAggregateRecord,
  AcceleratorRecordCanonicalFieldSource,
  AcceleratorRecordCrawlSnapshot,
  AcceleratorRecordCrawlSource,
  AcceleratorRecordEvidence,
  AcceleratorRecordEvidenceSourceKind,
  AcceleratorRecordFieldMutation,
  AcceleratorRecordIdentityLink,
  AcceleratorRecordJsonRecord,
  AcceleratorRecordProposal,
  AcceleratorRecordReviewDecision,
} from "../types";
import type { TrustPolicyActorClass } from "@/lib/accelerator/trust-policy/types";
import type { TenantRole } from "@/lib/tenant/auth";

// Founder-bank current_json / gated_json access is intentionally confined to
// this service layer. Callers receive viewer-projected aggregate snapshots, not
// raw current rows.
type AcceleratorRecordDb = Pick<SupabaseClient, "from">;

const ACCELERATOR_RECORD_SCHEMA_VERSION = 1;
const FIELD_GATING_POST_HOC_REASON = "policy_blocked_post_hoc";

type AggregateOwner = "founder" | "venture" | "program" | "relationship";
type CurrentAggregateTable =
  | "accelerator_founder_profiles_current"
  | "accelerator_venture_profiles_current"
  | "accelerator_program_context_current"
  | "accelerator_relationship_context_current";

type FounderRow = {
  id: string;
  tenant_id: string;
  primary_portal_id?: string | null;
  display_name?: string | null;
  email?: string | null;
  last_activity_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type VentureRow = {
  id: string;
  tenant_id: string;
  primary_portal_id?: string | null;
  display_name?: string | null;
  website?: string | null;
  last_activity_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type LinkRow = {
  tenant_id: string;
  portal_id: string;
  portal_slug?: string | null;
  portal_name?: string | null;
  founder_id: string;
  venture_id: string;
  founder_role?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type AggregateRow = {
  tenant_id?: string | null;
  founder_id?: string | null;
  venture_id?: string | null;
  portal_id?: string | null;
  schema_version?: number | null;
  current_json?: unknown;
  gated_json?: unknown;
  created_at?: string | null;
  updated_at?: string | null;
};

type AccessGateRow = {
  id: string;
  tenant_id: string;
  portal_id?: string | null;
  field_path?: string | null;
  aggregate_owner?: string | null;
  reason?: string | null;
  metadata_json?: unknown;
  actor_id?: string | null;
  actor_type?: string | null;
  cleared_at?: string | null;
  cleared_reason?: string | null;
  cleared_by_actor_id?: string | null;
  cleared_by_actor_type?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type EvidenceRow = {
  id: string;
  tenant_id: string;
  portal_id?: string | null;
  founder_id?: string | null;
  venture_id?: string | null;
  source_kind?: string | null;
  external_source_id?: string | null;
  source_label?: string | null;
  source_url?: string | null;
  file_ref?: string | null;
  summary?: string | null;
  content_text?: string | null;
  actor_id?: string | null;
  actor_type?: string | null;
  deterministic?: boolean | null;
  metadata_json?: unknown;
  processed_at?: string | null;
  created_at?: string | null;
};

type MutationRow = {
  id: string;
  tenant_id: string;
  portal_id?: string | null;
  founder_id?: string | null;
  venture_id?: string | null;
  evidence_id?: string | null;
  field_path?: string | null;
  value_json?: unknown;
  previous_value_json?: unknown;
  mutation_source?: string | null;
  mutation_status?: string | null;
  actor_id?: string | null;
  actor_type?: string | null;
  applied_at?: string | null;
  created_at?: string | null;
};

type ProposalRow = {
  id: string;
  tenant_id: string;
  portal_id?: string | null;
  founder_id?: string | null;
  venture_id?: string | null;
  evidence_id?: string | null;
  source_submission_id?: string | null;
  proposal_status?: string | null;
  summary?: string | null;
  proposed_field_paths?: unknown;
  proposed_patch_json?: unknown;
  metadata_json?: unknown;
  provider?: string | null;
  model?: string | null;
  actor_user_id?: string | null;
  reviewed_by_user_id?: string | null;
  reviewed_at?: string | null;
  decision_note?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type CrawlSourceRow = {
  id: string;
  tenant_id: string;
  portal_id?: string | null;
  founder_id?: string | null;
  venture_id?: string | null;
  label?: string | null;
  source_url?: string | null;
  normalized_host?: string | null;
  source_scope?: string | null;
  status?: string | null;
  last_crawled_at?: string | null;
  next_crawl_at?: string | null;
  last_snapshot_at?: string | null;
  last_error?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

type CrawlSnapshotRow = {
  id: string;
  tenant_id: string;
  portal_id?: string | null;
  founder_id?: string | null;
  venture_id?: string | null;
  crawl_source_id: string;
  content_hash?: string | null;
  status?: string | null;
  title?: string | null;
  content_text?: string | null;
  content_type?: string | null;
  fetched_at?: string | null;
  processed_at?: string | null;
  metadata_json?: unknown;
  created_at?: string | null;
};

type DocumentContextRow = {
  id: string;
  tenant_id: string;
  portal_id: string;
  file_ref: string;
  label: string;
  content_type?: string | null;
  document_classification?: string | null;
  portal_group?: string | null;
  content_origin?: string | null;
  uploaded_at?: string | null;
  actor_type?: string | null;
  source_kind?: string | null;
  extracted_title?: string | null;
  extracted_text?: string | null;
  content_hash?: string | null;
  founder_id?: string | null;
  venture_id?: string | null;
  evidence_id?: string | null;
  crawl_source_id?: string | null;
  processed_at?: string | null;
  processing_status?: string | null;
};

type PortalProjectionBundle = {
  founderProfile: AcceleratorRecordJsonRecord;
  ventureProfile: AcceleratorRecordJsonRecord;
  programContext: AcceleratorRecordJsonRecord;
  relationshipContext: AcceleratorRecordJsonRecord;
  crawlTargets: Array<{
    label: string;
    url: string;
    scope: "attached_url" | "founder_domain";
  }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown): AcceleratorRecordJsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as AcceleratorRecordJsonRecord
    : {};
}

function hasOwnEntries(value: AcceleratorRecordJsonRecord | null | undefined) {
  return Boolean(value && Object.keys(value).length > 0);
}

function readBoolean(value: unknown) {
  return typeof value === "boolean" ? value : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [] as string[];
  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

function compact<T>(values: Array<T | null | undefined | false>) {
  return values.filter(Boolean) as T[];
}

function uniqueStrings(values: readonly string[]) {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const normalized = value.trim().toLowerCase();
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(value.trim());
  }
  return result;
}

function mergeJsonRecords(base: AcceleratorRecordJsonRecord, patch: AcceleratorRecordJsonRecord): AcceleratorRecordJsonRecord {
  const merged: AcceleratorRecordJsonRecord = { ...base };
  for (const [key, patchValue] of Object.entries(patch)) {
    const baseValue = merged[key];
    if (
      patchValue
      && typeof patchValue === "object"
      && !Array.isArray(patchValue)
      && baseValue
      && typeof baseValue === "object"
      && !Array.isArray(baseValue)
    ) {
      merged[key] = mergeJsonRecords(baseValue as AcceleratorRecordJsonRecord, patchValue as AcceleratorRecordJsonRecord);
      continue;
    }
    merged[key] = patchValue;
  }
  return merged;
}

function stringifyComparable(value: unknown) {
  return JSON.stringify(value ?? null);
}

function getPathValue(value: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((current, key) => {
    if (!current || typeof current !== "object" || Array.isArray(current)) {
      return undefined;
    }
    return (current as AcceleratorRecordJsonRecord)[key];
  }, value);
}

function setPathValue(record: AcceleratorRecordJsonRecord, path: string, nextValue: unknown) {
  const segments = path.split(".");
  let cursor: AcceleratorRecordJsonRecord = record;
  for (let index = 0; index < segments.length; index += 1) {
    const key = segments[index]!;
    if (index === segments.length - 1) {
      cursor[key] = nextValue;
      return;
    }
    const existing = cursor[key];
    if (!existing || typeof existing !== "object" || Array.isArray(existing)) {
      cursor[key] = {};
    }
    cursor = cursor[key] as AcceleratorRecordJsonRecord;
  }
}

function deletePathValue(record: AcceleratorRecordJsonRecord, path: string) {
  const segments = path.split(".");

  function removeAt(target: AcceleratorRecordJsonRecord, depth: number): boolean {
    const key = segments[depth];
    if (!key) return Object.keys(target).length === 0;

    if (depth === segments.length - 1) {
      delete target[key];
      return Object.keys(target).length === 0;
    }

    const next = target[key];
    if (!next || typeof next !== "object" || Array.isArray(next)) {
      return Object.keys(target).length === 0;
    }

    const shouldDeleteChild = removeAt(next as AcceleratorRecordJsonRecord, depth + 1);
    if (shouldDeleteChild) {
      delete target[key];
    }

    return Object.keys(target).length === 0;
  }

  removeAt(record, 0);
}

function cloneJsonRecord(record: AcceleratorRecordJsonRecord | null | undefined) {
  const source = record ?? {};
  return JSON.parse(JSON.stringify(source)) as AcceleratorRecordJsonRecord;
}

function readMergedAggregateJson(row: AggregateRow | null | undefined) {
  return mergeJsonRecords(
    readRecord(row?.current_json),
    readRecord(row?.gated_json),
  );
}

function buildJsonRecordForPaths(args: {
  source: AcceleratorRecordJsonRecord;
  fieldPaths: readonly string[];
}) {
  const next: AcceleratorRecordJsonRecord = {};

  for (const fieldPath of args.fieldPaths) {
    if (!fieldPath) continue;
    const value = getPathValue(args.source, fieldPath);
    if (typeof value === "undefined") continue;
    setPathValue(next, fieldPath, value);
  }

  return next;
}

function hasMeaningfulCanonicalValue(value: unknown) {
  if (value == null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "object") return Object.keys(value as AcceleratorRecordJsonRecord).length > 0;
  return true;
}

function formatCanonicalSummaryValue(value: unknown) {
  if (typeof value === "string") {
    return JSON.stringify(value.trim());
  }

  const serialized = JSON.stringify(value);
  return serialized ?? JSON.stringify(String(value));
}

function formatIsoDateOnly(value: string | null | undefined) {
  if (!value) return "unknown date";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value.slice(0, 10) || "unknown date";
  }
  return parsed.toISOString().slice(0, 10);
}

function readDateValue(value: string | null | undefined) {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatAcceleratorRecordMutationSourceLabel(source: AcceleratorRecordEvidenceSourceKind | string) {
  switch (source) {
    case "portal_profile_update":
      return "founder";
    case "questionnaire_submission":
      return "founder questionnaire";
    case "context_submission":
      return "founder context";
    case "proposal_review":
      return "operator review";
    case "manual_crud":
      return "operator";
    case "projection_refresh":
      return "published runtime";
    case "crawl_snapshot":
      return "crawl";
    case "field_gating_apply":
      return "policy gate";
    case "field_gating_revoke":
      return "policy ungate";
    default:
      return source.replace(/_/g, " ").trim() || "source unknown";
  }
}

function resolveAcceleratorRecordVerificationStatus(source: AcceleratorRecordEvidenceSourceKind | string): "verified" | "unverified" {
  switch (source) {
    case "proposal_review":
    case "manual_crud":
    case "projection_refresh":
    case "field_gating_apply":
    case "field_gating_revoke":
      return "verified";
    default:
      return "unverified";
  }
}

function getSnapshotAggregateValue(snapshot: AcceleratorRecordAggregateSnapshot, path: string): unknown {
  const domain = path.split(".")[0];
  const aggregate = ACCELERATOR_RECORD_DOMAIN_OWNERS[domain as keyof typeof ACCELERATOR_RECORD_DOMAIN_OWNERS];

  switch (aggregate) {
    case "founder":
      return getPathValue(snapshot.founder?.current?.currentJson, path);
    case "venture":
      return getPathValue(snapshot.venture?.current?.currentJson, path);
    case "program":
      return getPathValue(snapshot.program?.currentJson, path);
    case "relationship":
      return getPathValue(snapshot.relationship?.currentJson, path);
    default:
      return undefined;
  }
}

function readSnapshotCanonicalValue(snapshot: AcceleratorRecordAggregateSnapshot, path: string) {
  const currentValue = getSnapshotAggregateValue(snapshot, path);
  if (hasMeaningfulCanonicalValue(currentValue)) {
    return currentValue;
  }

  switch (path) {
    case "identity.name":
      return snapshot.founder?.displayName ?? currentValue;
    case "venture.startupName":
      return snapshot.venture?.displayName ?? currentValue;
    case "venture.website":
    case "contact.website":
      return snapshot.venture?.website ?? currentValue;
    default:
      return currentValue;
  }
}

function buildLatestAppliedFieldSources(args: {
  mutations: readonly AcceleratorRecordFieldMutation[];
}): Record<string, AcceleratorRecordCanonicalFieldSource> {
  const latestByFieldPath: Record<string, AcceleratorRecordCanonicalFieldSource> = {};
  const orderedMutations = [...args.mutations]
    .filter((mutation) => mutation.mutationStatus === "applied")
    .sort((left, right) => (
      readDateValue(right.appliedAt ?? right.createdAt)
      - readDateValue(left.appliedAt ?? left.createdAt)
    ));

  for (const mutation of orderedMutations) {
    if (!mutation.fieldPath || latestByFieldPath[mutation.fieldPath]) continue;
    latestByFieldPath[mutation.fieldPath] = {
      mutationSource: mutation.mutationSource,
      appliedAt: mutation.appliedAt ?? mutation.createdAt,
      verificationStatus: resolveAcceleratorRecordVerificationStatus(mutation.mutationSource),
    };
  }

  return latestByFieldPath;
}

function normalizeEmail(value: string | null) {
  return value?.trim().toLowerCase() ?? null;
}

function normalizeUrl(value: string | null) {
  if (!value) return null;
  try {
    const parsed = new URL(value.trim());
    parsed.hash = "";
    return parsed.toString().replace(/\/+$/, "");
  } catch {
    return value.trim().replace(/\/+$/, "");
  }
}

function readUrlHostname(value: string | null) {
  if (!value) return null;
  try {
    return new URL(value).hostname.toLowerCase();
  } catch {
    return null;
  }
}

function normalizeName(value: string | null) {
  return value?.trim().toLowerCase().replace(/\s+/g, " ") ?? null;
}

function mapAggregateRow(row: AggregateRow | null | undefined): AcceleratorRecordAggregateRecord | null {
  if (!row) return null;
  return {
    schemaVersion: typeof row.schema_version === "number" && Number.isFinite(row.schema_version)
      ? row.schema_version
      : ACCELERATOR_RECORD_SCHEMA_VERSION,
    currentJson: readMergedAggregateJson(row),
    updatedAt: readString(row.updated_at),
  };
}

function mapIdentityLink(row: LinkRow | null | undefined): AcceleratorRecordIdentityLink | null {
  if (!row) return null;
  return {
    tenantId: row.tenant_id,
    portalId: row.portal_id,
    portalSlug: readString(row.portal_slug),
    portalName: readString(row.portal_name),
    founderId: row.founder_id,
    ventureId: row.venture_id,
    founderRole: readString(row.founder_role),
    createdAt: readString(row.created_at),
    updatedAt: readString(row.updated_at),
  };
}

function mapEvidence(row: EvidenceRow): AcceleratorRecordEvidence {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    portalId: readString(row.portal_id),
    founderId: readString(row.founder_id),
    ventureId: readString(row.venture_id),
    sourceKind: (readString(row.source_kind) ?? "manual_crud") as AcceleratorRecordEvidenceSourceKind,
    externalSourceId: readString(row.external_source_id),
    sourceLabel: readString(row.source_label),
    sourceUrl: readString(row.source_url),
    fileRef: readString(row.file_ref),
    summary: readString(row.summary),
    contentText: readString(row.content_text),
    actorId: readString(row.actor_id),
    actorType: row.actor_type === "user" || row.actor_type === "system" || row.actor_type === "operator"
      ? row.actor_type
      : null,
    deterministic: row.deterministic === true,
    metadataJson: readRecord(row.metadata_json),
    processedAt: readString(row.processed_at),
    createdAt: readString(row.created_at),
  };
}

function mapMutation(row: MutationRow): AcceleratorRecordFieldMutation {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    portalId: readString(row.portal_id),
    founderId: readString(row.founder_id),
    ventureId: readString(row.venture_id),
    evidenceId: readString(row.evidence_id),
    fieldPath: readString(row.field_path) ?? "",
    valueJson: row.value_json ?? null,
    previousValueJson: row.previous_value_json ?? null,
    mutationSource: readString(row.mutation_source) ?? "manual_crud",
    mutationStatus: row.mutation_status === "reverted" ? "reverted" : "applied",
    actorId: readString(row.actor_id),
    actorType: row.actor_type === "user" || row.actor_type === "system" || row.actor_type === "operator"
      ? row.actor_type
      : null,
    appliedAt: readString(row.applied_at),
    createdAt: readString(row.created_at),
  };
}

function mapAccessGate(row: AccessGateRow) {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    portalId: readString(row.portal_id),
    fieldPath: readString(row.field_path),
    aggregateOwner: row.aggregate_owner === "founder" || row.aggregate_owner === "venture" || row.aggregate_owner === "program" || row.aggregate_owner === "relationship"
      ? row.aggregate_owner
      : null,
    reason: readString(row.reason),
    metadataJson: readRecord(row.metadata_json),
    actorId: readString(row.actor_id),
    actorType: row.actor_type === "user" || row.actor_type === "system" || row.actor_type === "operator"
      ? row.actor_type
      : null,
    clearedAt: readString(row.cleared_at),
    clearedReason: readString(row.cleared_reason),
    clearedByActorId: readString(row.cleared_by_actor_id),
    clearedByActorType: row.cleared_by_actor_type === "user" || row.cleared_by_actor_type === "system" || row.cleared_by_actor_type === "operator"
      ? row.cleared_by_actor_type
      : null,
    createdAt: readString(row.created_at),
    updatedAt: readString(row.updated_at),
  };
}

function resolveAggregateOwnerForFieldPath(fieldPath: string): AggregateOwner | null {
  const domain = fieldPath.split(".")[0]?.trim();
  if (!domain) return null;
  return ACCELERATOR_RECORD_DOMAIN_OWNERS[domain as keyof typeof ACCELERATOR_RECORD_DOMAIN_OWNERS] ?? null;
}

function resolveCurrentAggregateTableForOwner(owner: AggregateOwner): CurrentAggregateTable {
  switch (owner) {
    case "founder":
      return "accelerator_founder_profiles_current";
    case "venture":
      return "accelerator_venture_profiles_current";
    case "program":
      return "accelerator_program_context_current";
    case "relationship":
      return "accelerator_relationship_context_current";
  }
}

function mapProposal(row: ProposalRow): AcceleratorRecordProposal {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    portalId: readString(row.portal_id),
    founderId: readString(row.founder_id),
    ventureId: readString(row.venture_id),
    evidenceId: readString(row.evidence_id),
    sourceSubmissionId: readString(row.source_submission_id),
    proposalStatus: row.proposal_status === "draft"
      || row.proposal_status === "edited"
      || row.proposal_status === "confirmed"
      || row.proposal_status === "rejected"
      || row.proposal_status === "reverted"
      ? row.proposal_status
      : "proposed",
    summary: readString(row.summary),
    proposedFieldPaths: readStringArray(row.proposed_field_paths),
    proposedPatchJson: readRecord(row.proposed_patch_json),
    metadataJson: readRecord(row.metadata_json),
    provider: readString(row.provider),
    model: readString(row.model),
    actorUserId: readString(row.actor_user_id),
    reviewedByUserId: readString(row.reviewed_by_user_id),
    reviewedAt: readString(row.reviewed_at),
    decisionNote: readString(row.decision_note),
    createdAt: readString(row.created_at),
    updatedAt: readString(row.updated_at),
  };
}

function mapCrawlSource(row: CrawlSourceRow): AcceleratorRecordCrawlSource {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    portalId: readString(row.portal_id),
    founderId: readString(row.founder_id),
    ventureId: readString(row.venture_id),
    label: readString(row.label) ?? "Source",
    sourceUrl: readString(row.source_url) ?? "",
    normalizedHost: readString(row.normalized_host),
    sourceScope: row.source_scope === "founder_domain" ? "founder_domain" : "attached_url",
    status: row.status === "paused" || row.status === "error" ? row.status : "active",
    lastCrawledAt: readString(row.last_crawled_at),
    nextCrawlAt: readString(row.next_crawl_at),
    lastSnapshotAt: readString(row.last_snapshot_at),
    lastError: readString(row.last_error),
    createdAt: readString(row.created_at),
    updatedAt: readString(row.updated_at),
  };
}

function mapCrawlSnapshot(row: CrawlSnapshotRow): AcceleratorRecordCrawlSnapshot {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    portalId: readString(row.portal_id),
    founderId: readString(row.founder_id),
    ventureId: readString(row.venture_id),
    crawlSourceId: row.crawl_source_id,
    contentHash: readString(row.content_hash),
    status: row.status === "unsupported" || row.status === "error" ? row.status : "ready",
    title: readString(row.title),
    contentText: readString(row.content_text),
    contentType: readString(row.content_type),
    fetchedAt: readString(row.fetched_at),
    processedAt: readString(row.processed_at),
    metadataJson: readRecord(row.metadata_json),
    createdAt: readString(row.created_at),
  };
}

function summarizeResource(resource: Record<string, unknown>) {
  return {
    label: readString(resource.label),
    description: readString(resource.description),
    href: readString(resource.href),
    kind: readString(resource.kind),
    documentClassification: readString(resource.documentClassification),
    portalGroup: readString(resource.portalGroup),
  };
}

function buildPortalProjectionBundle(args: {
  portalId: string;
  portalSlug?: string | null;
  portalName?: string | null;
  founderClaimed?: boolean | null;
  dataPack: AcceleratorDataPack;
  updatedAt?: string | null;
}) : PortalProjectionBundle {
  const founderSocials = compact([
    args.dataPack.founder.link,
    ...args.dataPack.startup.socialHandles,
  ]);
  const resourceSummaries = args.dataPack.documents.resources.map((resource) => summarizeResource(resource as unknown as Record<string, unknown>));
  const latestDocumentRefs = uniqueStrings(compact([
    args.dataPack.documents.deck?.href ?? null,
    ...args.dataPack.documents.resources.map((resource) => resource.href ?? null),
  ]));

  return {
    founderProfile: {
      identity: {
        name: args.dataPack.founder.name,
        role: args.dataPack.founder.role,
        image: args.dataPack.founder.imageUrl,
        gradientKey: args.dataPack.founder.identityGradientKey,
        location: args.dataPack.founder.location ?? args.dataPack.startup.location,
        primaryLink: args.dataPack.founder.link,
        socials: uniqueStrings(founderSocials),
        summary: args.dataPack.pitch.summary,
      },
      contact: {
        phone: args.dataPack.founder.phone,
        email: args.dataPack.founder.email,
        website: args.dataPack.startup.website,
        scheduleUrl: args.dataPack.startup.demoUrl,
      },
      snapshot: {
        bio: args.dataPack.founder.bio,
        strengths: args.dataPack.networking.strengths,
        growthAreas: args.dataPack.networking.growthAreas,
      },
      interaction: {
        lastActivityAt: args.updatedAt ?? null,
        lastUpdatedAt: args.updatedAt ?? null,
        sourcePortalId: args.portalId,
      },
    },
    ventureProfile: {
      venture: {
        startupName: args.dataPack.startup.name,
        logoUrl: args.dataPack.startup.logoUrl,
        stage: args.dataPack.startup.stage,
        revenueStatus: args.dataPack.traction.revenueStatus,
        oneLiner: args.dataPack.startup.oneLiner ?? args.dataPack.startup.overview,
        businessModel: args.dataPack.startup.businessModel,
        industries: args.dataPack.startup.industries,
        companyName: args.dataPack.startup.companyName,
        market: args.dataPack.startup.market,
        location: args.dataPack.startup.location,
        website: args.dataPack.startup.website,
        demoUrl: args.dataPack.startup.demoUrl,
        problem: args.dataPack.startup.problem,
        solution: args.dataPack.startup.solution,
        vision: args.dataPack.startup.vision,
        founded: args.dataPack.startup.founded,
        teamSize: args.dataPack.startup.teamSize,
        incorporated: args.dataPack.startup.incorporated,
        socialHandles: args.dataPack.startup.socialHandles,
      },
      traction: {
        summary: args.dataPack.traction.summary,
        metrics: args.dataPack.traction.metrics,
      },
      fundraising: {
        ask: args.dataPack.pitch.ask,
        externalFunding: args.dataPack.startup.externalFunding,
      },
    },
    programContext: {
      program: {
        cohort: args.dataPack.program.cohort,
        goals: args.dataPack.program.goals,
        milestones: args.dataPack.program.milestones,
        challenges: args.dataPack.program.challenges,
        successDefinition: args.dataPack.program.successDefinition,
        expectations: args.dataPack.program.expectations,
      },
      networkIntent: {
        openTo: args.dataPack.networking.openTo,
        supportAreas: args.dataPack.networking.supportAreas,
        supportQuestions: args.dataPack.networking.supportQuestions,
        mentorExpertise: args.dataPack.networking.mentorExpertise,
        expertiseOffered: args.dataPack.networking.expertiseOffered,
        peerTopics: args.dataPack.networking.peerTopics,
        strengths: args.dataPack.networking.strengths,
        growthAreas: args.dataPack.networking.growthAreas,
        qualitiesSought: args.dataPack.networking.qualitiesSought,
        qualitiesContext: args.dataPack.networking.qualitiesContext,
        personalDevelopmentGoals: args.dataPack.networking.personalDevelopmentGoals,
        currentTools: args.dataPack.networking.currentTools,
        resourceGaps: args.dataPack.networking.resourceGaps,
        biggestHurdle: args.dataPack.networking.biggestHurdle,
        learningPreference: args.dataPack.networking.learningPreference,
        giveHelpStyle: args.dataPack.networking.giveHelpStyle,
        workingStyle: args.dataPack.networking.workingStyle,
        feedbackApproach: args.dataPack.networking.feedbackApproach,
      },
    },
    relationshipContext: {
      evidence: {
        deck: args.dataPack.documents.deck ? summarizeResource(args.dataPack.documents.deck as unknown as Record<string, unknown>) : null,
        resources: resourceSummaries,
        latestDocumentRefs,
        questionnaireResponses: args.dataPack.questionnaires?.responses ?? [],
      },
      team: {
        founders: args.dataPack.team.founders,
        members: args.dataPack.team.members,
        advisors: args.dataPack.team.advisors,
      },
      portal: {
        portalSlug: args.portalSlug ?? null,
        portalName: args.portalName ?? null,
        founderClaimed: args.founderClaimed ?? false,
      },
      questionnaires: {
        responses: args.dataPack.questionnaires?.responses ?? [],
        drafts: args.dataPack.questionnaires?.drafts ?? [],
      },
    },
    crawlTargets: uniqueStrings(compact([
      args.dataPack.startup.website,
      args.dataPack.founder.link,
      args.dataPack.documents.deck?.href ?? null,
      ...args.dataPack.documents.resources.map((resource) => resource.href ?? null),
    ])).map((url) => ({
      label: url === args.dataPack.startup.website
        ? `${args.dataPack.startup.name} website`
        : url === args.dataPack.founder.link
          ? `${args.dataPack.founder.name ?? args.dataPack.startup.name} profile`
          : "Founder attached source",
      url,
      scope: url === args.dataPack.startup.website ? "founder_domain" : "attached_url",
    })),
  };
}

function buildCombinedCurrentSnapshot(bundle: PortalProjectionBundle) {
  return mergeJsonRecords(
    mergeJsonRecords(bundle.founderProfile, bundle.ventureProfile),
    mergeJsonRecords(bundle.programContext, bundle.relationshipContext),
  );
}

function splitAggregatePatchByOwner(patch: AcceleratorRecordJsonRecord) {
  const founder: AcceleratorRecordJsonRecord = {};
  const venture: AcceleratorRecordJsonRecord = {};
  const program: AcceleratorRecordJsonRecord = {};
  const relationship: AcceleratorRecordJsonRecord = {};

  for (const [domain, value] of Object.entries(patch)) {
    const owner = ACCELERATOR_RECORD_DOMAIN_OWNERS[domain as keyof typeof ACCELERATOR_RECORD_DOMAIN_OWNERS];
    if (!owner) continue;
    if (owner === "founder") founder[domain] = value;
    if (owner === "venture") venture[domain] = value;
    if (owner === "program") program[domain] = value;
    if (owner === "relationship") relationship[domain] = value;
  }

  return { founder, venture, program, relationship };
}

async function loadIdentityLink(args: {
  db: AcceleratorRecordDb;
  portalId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_portal_identity_links")
    .select("*")
    .eq("portal_id", args.portalId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load records portal link.");
  }

  return data as LinkRow | null;
}

async function loadIdentityLinkByFounderId(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  founderId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_portal_identity_links")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .eq("founder_id", args.founderId)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load records identity link.");
  }

  return data as LinkRow | null;
}

async function loadIdentityLinkByVentureId(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  ventureId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_portal_identity_links")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .eq("venture_id", args.ventureId)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load records identity link.");
  }

  return data as LinkRow | null;
}

async function findExistingFounderId(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  email: string | null;
}) {
  const normalizedEmail = normalizeEmail(args.email);
  if (normalizedEmail) {
    const { data, error } = await args.db
      .from("accelerator_founders")
      .select("id")
      .eq("tenant_id", args.tenantId)
      .eq("normalized_email", normalizedEmail)
      .limit(1)
      .maybeSingle();
    if (error) {
      throw new Error(error.message || "Failed to match founder identity.");
    }
    if (readString(data?.id)) {
      return String(data!.id);
    }
  }

  return null;
}

async function findExistingVentureId(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  website: string | null;
}) {
  const normalizedWebsite = normalizeUrl(args.website);
  if (normalizedWebsite) {
    const { data, error } = await args.db
      .from("accelerator_ventures")
      .select("id")
      .eq("tenant_id", args.tenantId)
      .eq("normalized_website", normalizedWebsite)
      .limit(1)
      .maybeSingle();
    if (error) {
      throw new Error(error.message || "Failed to match venture identity.");
    }
    if (readString(data?.id)) {
      return String(data!.id);
    }
  }

  return null;
}

async function loadFounderRoot(args: {
  db: AcceleratorRecordDb;
  founderId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_founders")
    .select("*")
    .eq("id", args.founderId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load records founder.");
  }

  return data as FounderRow | null;
}

async function loadVentureRoot(args: {
  db: AcceleratorRecordDb;
  ventureId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_ventures")
    .select("*")
    .eq("id", args.ventureId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load records venture.");
  }

  return data as VentureRow | null;
}

async function loadCurrentRows(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  founderId: string;
  ventureId: string;
  portalId: string;
}) {
  const [
    founderProfileResult,
    ventureProfileResult,
    programResult,
    relationshipResult,
  ] = await Promise.all([
    args.db
      .from("accelerator_founder_profiles_current")
      .select("*")
      .eq("tenant_id", args.tenantId)
      .eq("founder_id", args.founderId)
      .maybeSingle(),
    args.db
      .from("accelerator_venture_profiles_current")
      .select("*")
      .eq("tenant_id", args.tenantId)
      .eq("venture_id", args.ventureId)
      .maybeSingle(),
    args.db
      .from("accelerator_program_context_current")
      .select("*")
      .eq("tenant_id", args.tenantId)
      .eq("portal_id", args.portalId)
      .maybeSingle(),
    args.db
      .from("accelerator_relationship_context_current")
      .select("*")
      .eq("tenant_id", args.tenantId)
      .eq("portal_id", args.portalId)
      .maybeSingle(),
  ]);

  if (founderProfileResult.error) throw new Error(founderProfileResult.error.message || "Failed to load founder current profile.");
  if (ventureProfileResult.error) throw new Error(ventureProfileResult.error.message || "Failed to load venture current profile.");
  if (programResult.error) throw new Error(programResult.error.message || "Failed to load records program context.");
  if (relationshipResult.error) throw new Error(relationshipResult.error.message || "Failed to load records relationship context.");

  return {
    founder: founderProfileResult.data as AggregateRow | null,
    venture: ventureProfileResult.data as AggregateRow | null,
    program: programResult.data as AggregateRow | null,
    relationship: relationshipResult.data as AggregateRow | null,
  };
}

type CurrentRows = Awaited<ReturnType<typeof loadCurrentRows>>;
type AggregateWriteState = Record<AggregateOwner, {
  current: AcceleratorRecordJsonRecord;
  gated: AcceleratorRecordJsonRecord;
}>;

function buildAggregateWriteState(args: {
  currentRows: CurrentRows;
  nextFounder: AcceleratorRecordJsonRecord;
  nextVenture: AcceleratorRecordJsonRecord;
  nextProgram: AcceleratorRecordJsonRecord;
  nextRelationship: AcceleratorRecordJsonRecord;
}) : AggregateWriteState {
  return {
    founder: {
      current: cloneJsonRecord(args.nextFounder),
      gated: cloneJsonRecord(readRecord(args.currentRows.founder?.gated_json)),
    },
    venture: {
      current: cloneJsonRecord(args.nextVenture),
      gated: cloneJsonRecord(readRecord(args.currentRows.venture?.gated_json)),
    },
    program: {
      current: cloneJsonRecord(args.nextProgram),
      gated: cloneJsonRecord(readRecord(args.currentRows.program?.gated_json)),
    },
    relationship: {
      current: cloneJsonRecord(args.nextRelationship),
      gated: cloneJsonRecord(readRecord(args.currentRows.relationship?.gated_json)),
    },
  };
}

async function loadActiveFieldAccessGates(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  portalId?: string | null;
  fieldPath?: string | null;
}) {
  let query = args.db
    .from("accelerator_field_access_gates")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .is("cleared_at", null);

  if (readString(args.portalId)) {
    query = query.eq("portal_id", readString(args.portalId)!);
  }

  if (readString(args.fieldPath)) {
    query = query.eq("field_path", readString(args.fieldPath)!);
  }

  const { data, error } = await query.order("created_at", { ascending: false });
  if (error) {
    throw new Error(error.message || "Failed to load active field access gates.");
  }

  return ((data ?? []) as AccessGateRow[]).map(mapAccessGate);
}

function applyFieldAccessGatesToWriteState(args: {
  writeState: AggregateWriteState;
  accessGates: readonly ReturnType<typeof mapAccessGate>[];
}) {
  for (const accessGate of args.accessGates) {
    const fieldPath = readString(accessGate.fieldPath);
    const owner = (accessGate.aggregateOwner ?? (fieldPath ? resolveAggregateOwnerForFieldPath(fieldPath) : null)) as AggregateOwner | null;
    if (!fieldPath || !owner) {
      continue;
    }

    const state = args.writeState[owner];
    const currentValue = getPathValue(state.current, fieldPath);
    if (hasMeaningfulCanonicalValue(currentValue)) {
      setPathValue(state.gated, fieldPath, currentValue);
    }
    deletePathValue(state.current, fieldPath);
  }
}

async function prepareCurrentAggregateWritePlan(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  portalId?: string | null;
  currentRows: CurrentRows;
  nextFounder: AcceleratorRecordJsonRecord;
  nextVenture: AcceleratorRecordJsonRecord;
  nextProgram: AcceleratorRecordJsonRecord;
  nextRelationship: AcceleratorRecordJsonRecord;
  excludedFieldPaths?: readonly string[] | null;
}) {
  const accessGates = readString(args.portalId)
    ? await loadActiveFieldAccessGates({
        db: args.db,
        tenantId: args.tenantId,
        portalId: args.portalId ?? null,
      })
    : [];
  const excluded = new Set(compact((args.excludedFieldPaths ?? []).map((fieldPath) => readString(fieldPath))));
  const writeState = buildAggregateWriteState({
    currentRows: args.currentRows,
    nextFounder: args.nextFounder,
    nextVenture: args.nextVenture,
    nextProgram: args.nextProgram,
    nextRelationship: args.nextRelationship,
  });

  applyFieldAccessGatesToWriteState({
    writeState,
    accessGates: accessGates.filter((gate) => {
      const fieldPath = readString(gate.fieldPath);
      return !fieldPath || !excluded.has(fieldPath);
    }),
  });

  return {
    accessGates,
    nextFounder: writeState.founder.current,
    nextFounderGated: writeState.founder.gated,
    nextVenture: writeState.venture.current,
    nextVentureGated: writeState.venture.gated,
    nextProgram: writeState.program.current,
    nextProgramGated: writeState.program.gated,
    nextRelationship: writeState.relationship.current,
    nextRelationshipGated: writeState.relationship.gated,
  };
}

function buildCurrentAggregateUpsertRow(args: {
  owner: AggregateOwner;
  tenantId: string;
  founderId: string;
  ventureId: string;
  portalId: string;
  currentJson: AcceleratorRecordJsonRecord;
  gatedJson: AcceleratorRecordJsonRecord;
}) {
  switch (args.owner) {
    case "founder":
      return {
        table: "accelerator_founder_profiles_current" as const,
        row: {
          founder_id: args.founderId,
          tenant_id: args.tenantId,
          portal_id: args.portalId,
          schema_version: ACCELERATOR_RECORD_SCHEMA_VERSION,
          current_json: args.currentJson,
          gated_json: args.gatedJson,
        },
      };
    case "venture":
      return {
        table: "accelerator_venture_profiles_current" as const,
        row: {
          venture_id: args.ventureId,
          tenant_id: args.tenantId,
          portal_id: args.portalId,
          schema_version: ACCELERATOR_RECORD_SCHEMA_VERSION,
          current_json: args.currentJson,
          gated_json: args.gatedJson,
        },
      };
    case "program":
      return {
        table: "accelerator_program_context_current" as const,
        row: {
          portal_id: args.portalId,
          tenant_id: args.tenantId,
          founder_id: args.founderId,
          venture_id: args.ventureId,
          schema_version: ACCELERATOR_RECORD_SCHEMA_VERSION,
          current_json: args.currentJson,
          gated_json: args.gatedJson,
        },
      };
    case "relationship":
      return {
        table: "accelerator_relationship_context_current" as const,
        row: {
          portal_id: args.portalId,
          tenant_id: args.tenantId,
          founder_id: args.founderId,
          venture_id: args.ventureId,
          schema_version: ACCELERATOR_RECORD_SCHEMA_VERSION,
          current_json: args.currentJson,
          gated_json: args.gatedJson,
        },
      };
  }
}

async function persistCurrentAggregateWritePlan(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  founderId: string;
  ventureId: string;
  portalId: string;
  nextFounder: AcceleratorRecordJsonRecord;
  nextFounderGated: AcceleratorRecordJsonRecord;
  nextVenture: AcceleratorRecordJsonRecord;
  nextVentureGated: AcceleratorRecordJsonRecord;
  nextProgram: AcceleratorRecordJsonRecord;
  nextProgramGated: AcceleratorRecordJsonRecord;
  nextRelationship: AcceleratorRecordJsonRecord;
  nextRelationshipGated: AcceleratorRecordJsonRecord;
}) {
  const writes = [
    buildCurrentAggregateUpsertRow({
      owner: "founder",
      tenantId: args.tenantId,
      founderId: args.founderId,
      ventureId: args.ventureId,
      portalId: args.portalId,
      currentJson: args.nextFounder,
      gatedJson: args.nextFounderGated,
    }),
    buildCurrentAggregateUpsertRow({
      owner: "venture",
      tenantId: args.tenantId,
      founderId: args.founderId,
      ventureId: args.ventureId,
      portalId: args.portalId,
      currentJson: args.nextVenture,
      gatedJson: args.nextVentureGated,
    }),
    buildCurrentAggregateUpsertRow({
      owner: "program",
      tenantId: args.tenantId,
      founderId: args.founderId,
      ventureId: args.ventureId,
      portalId: args.portalId,
      currentJson: args.nextProgram,
      gatedJson: args.nextProgramGated,
    }),
    buildCurrentAggregateUpsertRow({
      owner: "relationship",
      tenantId: args.tenantId,
      founderId: args.founderId,
      ventureId: args.ventureId,
      portalId: args.portalId,
      currentJson: args.nextRelationship,
      gatedJson: args.nextRelationshipGated,
    }),
  ];

  await Promise.all(writes.map((write) => upsertCurrentAggregate({
    db: args.db,
    table: write.table,
    row: write.row,
  })));
}

async function upsertFounderRoot(args: {
  db: AcceleratorRecordDb;
  founderId: string;
  tenantId: string;
  portalId: string;
  founderName: string | null;
  email: string | null;
  lastActivityAt?: string | null;
}) {
  const { error } = await args.db
    .from("accelerator_founders")
    .upsert({
      id: args.founderId,
      tenant_id: args.tenantId,
      primary_portal_id: args.portalId,
      display_name: args.founderName,
      normalized_display_name: normalizeName(args.founderName),
      email: args.email,
      normalized_email: normalizeEmail(args.email),
      last_activity_at: args.lastActivityAt ?? null,
    }, {
      onConflict: "id",
    });

  if (error) {
    throw new Error(error.message || "Failed to upsert records founder.");
  }
}

async function upsertVentureRoot(args: {
  db: AcceleratorRecordDb;
  ventureId: string;
  tenantId: string;
  portalId: string;
  startupName: string | null;
  website: string | null;
  lastActivityAt?: string | null;
}) {
  const { error } = await args.db
    .from("accelerator_ventures")
    .upsert({
      id: args.ventureId,
      tenant_id: args.tenantId,
      primary_portal_id: args.portalId,
      display_name: args.startupName,
      normalized_display_name: normalizeName(args.startupName),
      website: args.website,
      normalized_website: normalizeUrl(args.website),
      last_activity_at: args.lastActivityAt ?? null,
    }, {
      onConflict: "id",
    });

  if (error) {
    throw new Error(error.message || "Failed to upsert records venture.");
  }
}

async function upsertFounderRole(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  founderId: string;
  ventureId: string;
  role: string | null;
}) {
  const { error } = await args.db
    .from("accelerator_founder_venture_roles")
    .upsert({
      tenant_id: args.tenantId,
      founder_id: args.founderId,
      venture_id: args.ventureId,
      role: args.role,
      is_primary: true,
      status: "active",
    }, {
      onConflict: "tenant_id,founder_id,venture_id",
    });

  if (error) {
    throw new Error(error.message || "Failed to upsert founder venture role.");
  }
}

async function upsertIdentityLink(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  portalId: string;
  portalSlug?: string | null;
  portalName?: string | null;
  founderId: string;
  ventureId: string;
  founderRole?: string | null;
}) {
  const { data, error } = await args.db
    .from("accelerator_portal_identity_links")
    .upsert({
      tenant_id: args.tenantId,
      portal_id: args.portalId,
      portal_slug: args.portalSlug ?? null,
      portal_name: args.portalName ?? null,
      founder_id: args.founderId,
      venture_id: args.ventureId,
      founder_role: args.founderRole ?? null,
    }, {
      onConflict: "portal_id",
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to link portal to records identities.");
  }

  return mapIdentityLink(data as LinkRow)!;
}

async function upsertCurrentAggregate(args: {
  db: AcceleratorRecordDb;
  table: "accelerator_founder_profiles_current" | "accelerator_venture_profiles_current" | "accelerator_program_context_current" | "accelerator_relationship_context_current";
  row: Record<string, unknown>;
}) {
  const conflictTarget = args.table === "accelerator_founder_profiles_current"
    ? "founder_id"
    : args.table === "accelerator_venture_profiles_current"
      ? "venture_id"
      : "portal_id";
  const { error } = await args.db
    .from(args.table)
    .upsert(args.row, {
      onConflict: conflictTarget,
    });

  if (error) {
    throw new Error(error.message || `Failed to upsert ${args.table}.`);
  }
}

function deriveChangedFieldPaths(args: {
  previousSnapshot: AcceleratorRecordJsonRecord;
  nextSnapshot: AcceleratorRecordJsonRecord;
  explicitChangedPaths?: readonly string[] | null;
}) {
  const explicitPaths = compact((args.explicitChangedPaths ?? []).map((path) => readString(path)));
  const candidates = explicitPaths.length > 0
    ? explicitPaths
    : ACCELERATOR_RECORD_CANONICAL_FIELD_REGISTRY.map((field) => field.path);

  return uniqueStrings(
    candidates.filter((path) => (
      stringifyComparable(getPathValue(args.previousSnapshot, path))
      !== stringifyComparable(getPathValue(args.nextSnapshot, path))
    )),
  );
}

async function insertFieldMutations(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  portalId: string;
  founderId: string;
  ventureId: string;
  evidenceId: string | null;
  source: AcceleratorRecordEvidenceSourceKind | string;
  actorId?: string | null;
  actorType?: "user" | "system" | "operator" | null;
  appliedAt?: string | null;
  previousSnapshot: AcceleratorRecordJsonRecord;
  nextSnapshot: AcceleratorRecordJsonRecord;
  explicitChangedPaths?: readonly string[] | null;
  mutationStatus?: "applied" | "reverted";
}) {
  const changedPaths = deriveChangedFieldPaths({
    previousSnapshot: args.previousSnapshot,
    nextSnapshot: args.nextSnapshot,
    explicitChangedPaths: args.explicitChangedPaths,
  });

  if (changedPaths.length === 0) {
    return [] as AcceleratorRecordFieldMutation[];
  }

  const rows = changedPaths.map((path) => ({
    id: crypto.randomUUID(),
    tenant_id: args.tenantId,
    portal_id: args.portalId,
    founder_id: args.founderId,
    venture_id: args.ventureId,
    evidence_id: args.evidenceId,
    field_path: path,
    value_json: getPathValue(args.nextSnapshot, path) ?? null,
    previous_value_json: getPathValue(args.previousSnapshot, path) ?? null,
    mutation_source: args.source,
    mutation_status: args.mutationStatus ?? "applied",
    actor_id: args.actorId ?? null,
    actor_type: args.actorType ?? null,
    applied_at: args.appliedAt ?? new Date().toISOString(),
  }));

  const { data, error } = await args.db
    .from("accelerator_field_mutations")
    .insert(rows)
    .select("*");

  if (error) {
    throw new Error(error.message || "Failed to record records field mutations.");
  }

  return ((data ?? []) as MutationRow[]).map(mapMutation);
}

async function insertFieldMutationsForPaths(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  portalId: string;
  founderId: string;
  ventureId: string;
  evidenceId: string | null;
  source: AcceleratorRecordEvidenceSourceKind | string;
  actorId?: string | null;
  actorType?: "user" | "system" | "operator" | null;
  appliedAt?: string | null;
  previousSnapshot: AcceleratorRecordJsonRecord;
  nextSnapshot: AcceleratorRecordJsonRecord;
  fieldPaths: readonly string[];
  mutationStatus?: "applied" | "reverted";
}) {
  const changedPaths = uniqueStrings(compact(args.fieldPaths.map((path) => readString(path))));
  if (changedPaths.length === 0) {
    return [] as AcceleratorRecordFieldMutation[];
  }

  const rows = changedPaths.map((path) => ({
    id: crypto.randomUUID(),
    tenant_id: args.tenantId,
    portal_id: args.portalId,
    founder_id: args.founderId,
    venture_id: args.ventureId,
    evidence_id: args.evidenceId,
    field_path: path,
    value_json: getPathValue(args.nextSnapshot, path) ?? null,
    previous_value_json: getPathValue(args.previousSnapshot, path) ?? null,
    mutation_source: args.source,
    mutation_status: args.mutationStatus ?? "applied",
    actor_id: args.actorId ?? null,
    actor_type: args.actorType ?? null,
    applied_at: args.appliedAt ?? new Date().toISOString(),
  }));

  const { data, error } = await args.db
    .from("accelerator_field_mutations")
    .insert(rows)
    .select("*");

  if (error) {
    throw new Error(error.message || "Failed to record records field mutations.");
  }

  return ((data ?? []) as MutationRow[]).map(mapMutation);
}

async function loadLatestAppliedMutationsByPortalForField(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  fieldPath: string;
  portalId?: string | null;
}) {
  let query = args.db
    .from("accelerator_field_mutations")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .eq("field_path", args.fieldPath)
    .eq("mutation_status", "applied")
    .order("applied_at", { ascending: false });

  if (readString(args.portalId)) {
    query = query.eq("portal_id", readString(args.portalId)!);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message || "Failed to load field provenance for access gate migration.");
  }

  const latestByPortalId = new Map<string, MutationRow>();
  for (const row of (data ?? []) as MutationRow[]) {
    const portalId = readString(row.portal_id);
    if (!portalId || latestByPortalId.has(portalId)) continue;
    latestByPortalId.set(portalId, row);
  }
  return latestByPortalId;
}

async function upsertFieldAccessGate(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  portalId: string;
  fieldPath: string;
  aggregateOwner: AggregateOwner;
  actorId?: string | null;
  actorType?: "user" | "system" | "operator" | null;
  metadataJson?: AcceleratorRecordJsonRecord | null;
}) {
  const { data, error } = await args.db
    .from("accelerator_field_access_gates")
    .upsert({
      tenant_id: args.tenantId,
      portal_id: args.portalId,
      field_path: args.fieldPath,
      aggregate_owner: args.aggregateOwner,
      reason: FIELD_GATING_POST_HOC_REASON,
      metadata_json: args.metadataJson ?? {},
      actor_id: args.actorId ?? null,
      actor_type: args.actorType ?? null,
      cleared_at: null,
      cleared_reason: null,
      cleared_by_actor_id: null,
      cleared_by_actor_type: null,
    }, {
      onConflict: "tenant_id,portal_id,field_path",
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to upsert field access gate.");
  }

  return mapAccessGate(data as AccessGateRow);
}

async function clearFieldAccessGate(args: {
  db: AcceleratorRecordDb;
  accessGateId: string;
  clearedReason?: string | null;
  actorId?: string | null;
  actorType?: "user" | "system" | "operator" | null;
}) {
  const { data, error } = await args.db
    .from("accelerator_field_access_gates")
    .update({
      cleared_at: new Date().toISOString(),
      cleared_reason: args.clearedReason ?? null,
      cleared_by_actor_id: args.actorId ?? null,
      cleared_by_actor_type: args.actorType ?? null,
    })
    .eq("id", args.accessGateId)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to clear field access gate.");
  }

  return mapAccessGate(data as AccessGateRow);
}

async function resolveFieldGatingLinkage(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  owner: AggregateOwner;
  aggregateRow: AggregateRow;
}) {
  const founderId = readString(args.aggregateRow.founder_id);
  const ventureId = readString(args.aggregateRow.venture_id);
  const portalId = readString(args.aggregateRow.portal_id);

  if (portalId && founderId && ventureId) {
    return {
      portalId,
      founderId,
      ventureId,
    };
  }

  if (portalId) {
    const link = await loadIdentityLink({
      db: args.db,
      portalId,
    });
    if (link) {
      return {
        portalId,
        founderId: founderId ?? readString(link.founder_id),
        ventureId: ventureId ?? readString(link.venture_id),
      };
    }
  }

  if (args.owner === "founder" && founderId) {
    const link = await loadIdentityLinkByFounderId({
      db: args.db,
      tenantId: args.tenantId,
      founderId,
    });
    if (link) {
      return {
        portalId: readString(link.portal_id),
        founderId,
        ventureId: readString(link.venture_id),
      };
    }
  }

  if (args.owner === "venture" && ventureId) {
    const link = await loadIdentityLinkByVentureId({
      db: args.db,
      tenantId: args.tenantId,
      ventureId,
    });
    if (link) {
      return {
        portalId: readString(link.portal_id),
        founderId: readString(link.founder_id),
        ventureId,
      };
    }
  }

  return {
    portalId,
    founderId,
    ventureId,
  };
}

async function updateDocumentContextLinks(args: {
  db: AcceleratorRecordDb;
  contextId: string;
  founderId: string;
  ventureId: string;
  evidenceId: string | null;
  crawlSourceId?: string | null;
}) {
  const { error } = await args.db
    .from("accelerator_document_contexts")
    .update({
      founder_id: args.founderId,
      venture_id: args.ventureId,
      evidence_id: args.evidenceId,
      crawl_source_id: args.crawlSourceId ?? null,
    })
    .eq("id", args.contextId);

  if (error) {
    throw new Error(error.message || "Failed to link document context to records.");
  }
}

async function loadProposalReviewMutationRows(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  evidenceId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_field_mutations")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .eq("evidence_id", args.evidenceId)
    .eq("mutation_source", "proposal_review")
    .eq("mutation_status", "applied")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message || "Failed to load records proposal review mutations.");
  }

  return (data ?? []) as MutationRow[];
}

function buildRollbackPatchFromMutationRows(args: {
  mutationRows: readonly MutationRow[];
  fieldPaths: readonly string[];
}) {
  const rollbackPatch: AcceleratorRecordJsonRecord = {};
  for (const fieldPath of args.fieldPaths) {
    const mutationRow = args.mutationRows.find((row) => readString(row.field_path) === fieldPath);
    if (!mutationRow) continue;
    setPathValue(rollbackPatch, fieldPath, mutationRow.previous_value_json ?? null);
  }
  return rollbackPatch;
}

export async function ensureAcceleratorRecordIdentityLink(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  portalId: string;
  portalSlug?: string | null;
  portalName?: string | null;
  dataPack: AcceleratorDataPack;
  lastActivityAt?: string | null;
}) {
  const existing = await loadIdentityLink({
    db: args.db,
    portalId: args.portalId,
  });

  const founderId = existing?.founder_id
    ?? await findExistingFounderId({
      db: args.db,
      tenantId: args.tenantId,
      email: args.dataPack.founder.email,
    })
    ?? crypto.randomUUID();
  const ventureId = existing?.venture_id
    ?? await findExistingVentureId({
      db: args.db,
      tenantId: args.tenantId,
      website: args.dataPack.startup.website,
    })
    ?? crypto.randomUUID();

  await upsertFounderRoot({
    db: args.db,
    founderId,
    tenantId: args.tenantId,
    portalId: args.portalId,
    founderName: args.dataPack.founder.name,
    email: args.dataPack.founder.email,
    lastActivityAt: args.lastActivityAt ?? null,
  });
  await upsertVentureRoot({
    db: args.db,
    ventureId,
    tenantId: args.tenantId,
    portalId: args.portalId,
    startupName: args.dataPack.startup.name,
    website: args.dataPack.startup.website,
    lastActivityAt: args.lastActivityAt ?? null,
  });
  await upsertFounderRole({
    db: args.db,
    tenantId: args.tenantId,
    founderId,
    ventureId,
    role: args.dataPack.founder.role,
  });

  return upsertIdentityLink({
    db: args.db,
    tenantId: args.tenantId,
    portalId: args.portalId,
    portalSlug: args.portalSlug ?? null,
    portalName: args.portalName ?? args.dataPack.startup.name ?? null,
    founderId,
    ventureId,
    founderRole: args.dataPack.founder.role,
  });
}

export async function recordAcceleratorRecordEvidence(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  portalId?: string | null;
  founderId?: string | null;
  ventureId?: string | null;
  sourceKind: AcceleratorRecordEvidenceSourceKind;
  externalSourceId?: string | null;
  sourceLabel?: string | null;
  sourceUrl?: string | null;
  fileRef?: string | null;
  summary?: string | null;
  contentText?: string | null;
  actorId?: string | null;
  actorType?: "user" | "system" | "operator" | null;
  deterministic?: boolean;
  metadataJson?: AcceleratorRecordJsonRecord | null;
  processedAt?: string | null;
}) {
  const evidenceId = (
    args.externalSourceId
    && /^[0-9a-fA-F-]{36}$/.test(args.externalSourceId)
  )
    ? args.externalSourceId
    : crypto.randomUUID();

  const { data, error } = await args.db
    .from("accelerator_context_evidence")
    .upsert({
      id: evidenceId,
      tenant_id: args.tenantId,
      portal_id: args.portalId ?? null,
      founder_id: args.founderId ?? null,
      venture_id: args.ventureId ?? null,
      source_kind: args.sourceKind,
      external_source_id: args.externalSourceId ?? null,
      source_label: args.sourceLabel ?? null,
      source_url: normalizeUrl(args.sourceUrl ?? null),
      file_ref: args.fileRef ?? null,
      summary: args.summary ?? null,
      content_text: args.contentText ?? null,
      actor_id: args.actorId ?? null,
      actor_type: args.actorType ?? null,
      deterministic: args.deterministic ?? false,
      metadata_json: args.metadataJson ?? {},
      processed_at: args.processedAt ?? null,
    }, {
      onConflict: "id",
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to record records evidence.");
  }

  return mapEvidence(data as EvidenceRow);
}

export async function createAcceleratorRecordProposal(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  portalId?: string | null;
  founderId?: string | null;
  ventureId?: string | null;
  proposalId?: string | null;
  evidenceId?: string | null;
  sourceSubmissionId?: string | null;
  proposalStatus?: AcceleratorRecordProposal["proposalStatus"];
  summary?: string | null;
  proposedPatchJson?: AcceleratorRecordJsonRecord | null;
  proposedFieldPaths?: readonly string[] | null;
  metadataJson?: AcceleratorRecordJsonRecord | null;
  provider?: string | null;
  model?: string | null;
  actorUserId?: string | null;
}) {
  const proposalId = args.proposalId ?? crypto.randomUUID();
  const { data, error } = await args.db
    .from("accelerator_field_proposals")
    .upsert({
      id: proposalId,
      tenant_id: args.tenantId,
      portal_id: args.portalId ?? null,
      founder_id: args.founderId ?? null,
      venture_id: args.ventureId ?? null,
      evidence_id: args.evidenceId ?? null,
      source_submission_id: args.sourceSubmissionId ?? null,
      proposal_status: args.proposalStatus ?? "proposed",
      summary: args.summary ?? null,
      proposed_field_paths: args.proposedFieldPaths ?? [],
      proposed_patch_json: args.proposedPatchJson ?? {},
      metadata_json: args.metadataJson ?? {},
      provider: args.provider ?? null,
      model: args.model ?? null,
      actor_user_id: args.actorUserId ?? null,
    }, {
      onConflict: "id",
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to create records proposal.");
  }

  return mapProposal(data as ProposalRow);
}

export async function upsertAcceleratorRecordProposalFromPortfolioProposal(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  portalId: string;
  portalSlug?: string | null;
  portalName?: string | null;
  dataPack: AcceleratorDataPack;
  proposal: PortfolioEnrichmentProposal;
  actorUserId?: string | null;
  evidenceId?: string | null;
}) {
  const link = await ensureAcceleratorRecordIdentityLink({
    db: args.db,
    tenantId: args.tenantId,
    portalId: args.portalId,
    portalSlug: args.portalSlug ?? null,
    portalName: args.portalName ?? null,
    dataPack: args.dataPack,
  });

  const patch: AcceleratorRecordJsonRecord = {};
  const fieldPaths: string[] = [];
  for (const change of args.proposal.changes) {
    const path = readString(change.canonicalPath);
    if (!path) continue;
    setPathValue(patch, path, change.proposedValue);
    fieldPaths.push(path);
  }

  return createAcceleratorRecordProposal({
    db: args.db,
    tenantId: args.tenantId,
    portalId: args.portalId,
    founderId: link.founderId,
    ventureId: link.ventureId,
    proposalId: args.proposal.id,
    evidenceId: args.evidenceId ?? null,
    sourceSubmissionId: args.proposal.sourceSubmissionId,
    proposalStatus: args.proposal.status === "edited"
      ? "edited"
      : args.proposal.status === "confirmed"
        ? "confirmed"
        : args.proposal.status === "rejected"
          ? "rejected"
          : args.proposal.status === "reverted"
            ? "reverted"
            : "proposed",
    summary: args.proposal.summary,
    proposedPatchJson: patch,
    proposedFieldPaths: fieldPaths,
    metadataJson: readRecord(args.proposal.metadata),
    provider: args.proposal.provider ?? null,
    model: args.proposal.model ?? null,
    actorUserId: args.actorUserId ?? null,
  });
}

async function loadAggregateRowsForOwner(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  owner: AggregateOwner;
  portalId?: string | null;
  maxRecords?: number | null;
}) {
  let query = args.db
    .from(resolveCurrentAggregateTableForOwner(args.owner))
    .select("*")
    .eq("tenant_id", args.tenantId);

  if (readString(args.portalId)) {
    query = query.eq("portal_id", readString(args.portalId)!);
  }

  const { data, error } = await query.order("updated_at", { ascending: false });
  if (error) {
    throw new Error(error.message || "Failed to load aggregate rows for field gating.");
  }

  const rows = ((data ?? []) as AggregateRow[])
    .filter((row) => Boolean(readString(row.portal_id) || readString(row.founder_id) || readString(row.venture_id)));
  if (typeof args.maxRecords === "number" && Number.isFinite(args.maxRecords) && args.maxRecords > 0) {
    return rows.slice(0, args.maxRecords);
  }
  return rows;
}

export async function applyAcceleratorFieldAccessGate(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  fieldPath: string;
  portalId?: string | null;
  actorId?: string | null;
  actorType?: "user" | "system" | "operator" | null;
  reason?: string | null;
  maxRecords?: number | null;
}) {
  const fieldPath = readString(args.fieldPath);
  if (!fieldPath) {
    throw new Error("A canonical field path is required to apply a field access gate.");
  }

  const owner = resolveAggregateOwnerForFieldPath(fieldPath);
  if (!owner) {
    throw new Error(`Cannot apply field access gate for unsupported field path ${fieldPath}.`);
  }

  const [rows, latestMutationByPortalId] = await Promise.all([
    loadAggregateRowsForOwner({
      db: args.db,
      tenantId: args.tenantId,
      owner,
      portalId: args.portalId ?? null,
      maxRecords: args.maxRecords ?? null,
    }),
    loadLatestAppliedMutationsByPortalForField({
      db: args.db,
      tenantId: args.tenantId,
      fieldPath,
      portalId: args.portalId ?? null,
    }),
  ]);

  const operations: Array<{
    portalId: string;
    founderId: string;
    ventureId: string;
    accessGateId: string;
    moved: boolean;
  }> = [];
  let skippedCount = 0;

  for (const row of rows) {
    const linkage = await resolveFieldGatingLinkage({
      db: args.db,
      tenantId: args.tenantId,
      owner,
      aggregateRow: row,
    });
    if (!linkage.portalId || !linkage.founderId || !linkage.ventureId) {
      skippedCount += 1;
      continue;
    }

    const currentRows = await loadCurrentRows({
      db: args.db,
      tenantId: args.tenantId,
      founderId: linkage.founderId,
      ventureId: linkage.ventureId,
      portalId: linkage.portalId,
    });

    const currentRecord = owner === "founder"
      ? readRecord(currentRows.founder?.current_json)
      : owner === "venture"
        ? readRecord(currentRows.venture?.current_json)
        : owner === "program"
          ? readRecord(currentRows.program?.current_json)
          : readRecord(currentRows.relationship?.current_json);
    const currentValue = getPathValue(currentRecord, fieldPath);
    if (!hasMeaningfulCanonicalValue(currentValue)) {
      skippedCount += 1;
      continue;
    }

    const previousSnapshot = buildCombinedCurrentSnapshot({
      founderProfile: readRecord(currentRows.founder?.current_json),
      ventureProfile: readRecord(currentRows.venture?.current_json),
      programContext: readRecord(currentRows.program?.current_json),
      relationshipContext: readRecord(currentRows.relationship?.current_json),
      crawlTargets: [],
    });

    const nextFounder = cloneJsonRecord(readRecord(currentRows.founder?.current_json));
    const nextVenture = cloneJsonRecord(readRecord(currentRows.venture?.current_json));
    const nextProgram = cloneJsonRecord(readRecord(currentRows.program?.current_json));
    const nextRelationship = cloneJsonRecord(readRecord(currentRows.relationship?.current_json));

    if (owner === "founder") deletePathValue(nextFounder, fieldPath);
    if (owner === "venture") deletePathValue(nextVenture, fieldPath);
    if (owner === "program") deletePathValue(nextProgram, fieldPath);
    if (owner === "relationship") deletePathValue(nextRelationship, fieldPath);

    const writePlan = await prepareCurrentAggregateWritePlan({
      db: args.db,
      tenantId: args.tenantId,
      portalId: linkage.portalId,
      currentRows,
      nextFounder,
      nextVenture,
      nextProgram,
      nextRelationship,
    });

    if (owner === "founder") {
      setPathValue(writePlan.nextFounderGated, fieldPath, currentValue);
    }
    if (owner === "venture") {
      setPathValue(writePlan.nextVentureGated, fieldPath, currentValue);
    }
    if (owner === "program") {
      setPathValue(writePlan.nextProgramGated, fieldPath, currentValue);
    }
    if (owner === "relationship") {
      setPathValue(writePlan.nextRelationshipGated, fieldPath, currentValue);
    }

    const latestMutation = latestMutationByPortalId.get(linkage.portalId) ?? null;
    const accessGate = await upsertFieldAccessGate({
      db: args.db,
      tenantId: args.tenantId,
      portalId: linkage.portalId,
      fieldPath,
      aggregateOwner: owner,
      actorId: args.actorId ?? null,
      actorType: args.actorType ?? "system",
      metadataJson: {
        note: args.reason ?? null,
        latestMutationId: latestMutation?.id ?? null,
        latestEvidenceId: readString(latestMutation?.evidence_id),
        latestMutationSource: readString(latestMutation?.mutation_source),
        latestAppliedAt: readString(latestMutation?.applied_at) ?? readString(latestMutation?.created_at),
        latestVerificationStatus: latestMutation
          ? resolveAcceleratorRecordVerificationStatus(readString(latestMutation.mutation_source) ?? "manual_crud")
          : null,
      },
    });

    await persistCurrentAggregateWritePlan({
      db: args.db,
      tenantId: args.tenantId,
      founderId: linkage.founderId,
      ventureId: linkage.ventureId,
      portalId: linkage.portalId,
      nextFounder: writePlan.nextFounder,
      nextFounderGated: writePlan.nextFounderGated,
      nextVenture: writePlan.nextVenture,
      nextVentureGated: writePlan.nextVentureGated,
      nextProgram: writePlan.nextProgram,
      nextProgramGated: writePlan.nextProgramGated,
      nextRelationship: writePlan.nextRelationship,
      nextRelationshipGated: writePlan.nextRelationshipGated,
    });

    const evidence = await recordAcceleratorRecordEvidence({
      db: args.db,
      tenantId: args.tenantId,
      portalId: linkage.portalId,
      founderId: linkage.founderId,
      ventureId: linkage.ventureId,
      sourceKind: "field_gating_apply",
      sourceLabel: fieldPath,
      summary: "Canonical field retroactively gated by policy.",
      actorId: args.actorId ?? null,
      actorType: args.actorType ?? "system",
      deterministic: true,
      metadataJson: {
        fieldPath,
        accessGateId: accessGate.id,
        reason: FIELD_GATING_POST_HOC_REASON,
        note: args.reason ?? null,
      },
      processedAt: new Date().toISOString(),
    });

    const nextSnapshot = buildCombinedCurrentSnapshot({
      founderProfile: writePlan.nextFounder,
      ventureProfile: writePlan.nextVenture,
      programContext: writePlan.nextProgram,
      relationshipContext: writePlan.nextRelationship,
      crawlTargets: [],
    });

    await insertFieldMutationsForPaths({
      db: args.db,
      tenantId: args.tenantId,
      portalId: linkage.portalId,
      founderId: linkage.founderId,
      ventureId: linkage.ventureId,
      evidenceId: evidence.id,
      source: "field_gating_apply",
      actorId: args.actorId ?? null,
      actorType: args.actorType ?? "system",
      previousSnapshot,
      nextSnapshot,
      fieldPaths: [fieldPath],
    });

    operations.push({
      portalId: linkage.portalId,
      founderId: linkage.founderId,
      ventureId: linkage.ventureId,
      accessGateId: accessGate.id,
      moved: true,
    });
  }

  return {
    tenantId: args.tenantId,
    fieldPath,
    aggregateOwner: owner,
    processedCount: rows.length,
    gatedCount: operations.length,
    skippedCount,
    operations,
  };
}

export async function revokeAcceleratorFieldAccessGate(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  fieldPath: string;
  portalId?: string | null;
  actorId?: string | null;
  actorType?: "user" | "system" | "operator" | null;
  reason?: string | null;
  maxRecords?: number | null;
}) {
  const fieldPath = readString(args.fieldPath);
  if (!fieldPath) {
    throw new Error("A canonical field path is required to revoke a field access gate.");
  }

  const accessGates = await loadActiveFieldAccessGates({
    db: args.db,
    tenantId: args.tenantId,
    portalId: args.portalId ?? null,
    fieldPath,
  });
  const scopedAccessGates = typeof args.maxRecords === "number" && Number.isFinite(args.maxRecords) && args.maxRecords > 0
    ? accessGates.slice(0, args.maxRecords)
    : accessGates;
  const operations: Array<{
    portalId: string;
    founderId: string;
    ventureId: string;
    accessGateId: string;
    restored: boolean;
  }> = [];
  let skippedCount = 0;

  for (const accessGate of scopedAccessGates) {
    const portalId = readString(accessGate.portalId);
    const owner = accessGate.aggregateOwner ?? resolveAggregateOwnerForFieldPath(fieldPath);
    if (!portalId || !owner || !readString(accessGate.id)) {
      skippedCount += 1;
      continue;
    }

    const link = await loadIdentityLink({
      db: args.db,
      portalId,
    });
    const founderId = readString(link?.founder_id);
    const ventureId = readString(link?.venture_id);
    if (!founderId || !ventureId) {
      skippedCount += 1;
      continue;
    }

    const currentRows = await loadCurrentRows({
      db: args.db,
      tenantId: args.tenantId,
      founderId,
      ventureId,
      portalId,
    });

    const gatedValue = owner === "founder"
      ? getPathValue(readRecord(currentRows.founder?.gated_json), fieldPath)
      : owner === "venture"
        ? getPathValue(readRecord(currentRows.venture?.gated_json), fieldPath)
        : owner === "program"
          ? getPathValue(readRecord(currentRows.program?.gated_json), fieldPath)
          : getPathValue(readRecord(currentRows.relationship?.gated_json), fieldPath);

    const nextFounder = cloneJsonRecord(readRecord(currentRows.founder?.current_json));
    const nextVenture = cloneJsonRecord(readRecord(currentRows.venture?.current_json));
    const nextProgram = cloneJsonRecord(readRecord(currentRows.program?.current_json));
    const nextRelationship = cloneJsonRecord(readRecord(currentRows.relationship?.current_json));

    if (owner === "founder" && hasMeaningfulCanonicalValue(gatedValue)) {
      setPathValue(nextFounder, fieldPath, gatedValue);
    }
    if (owner === "venture" && hasMeaningfulCanonicalValue(gatedValue)) {
      setPathValue(nextVenture, fieldPath, gatedValue);
    }
    if (owner === "program" && hasMeaningfulCanonicalValue(gatedValue)) {
      setPathValue(nextProgram, fieldPath, gatedValue);
    }
    if (owner === "relationship" && hasMeaningfulCanonicalValue(gatedValue)) {
      setPathValue(nextRelationship, fieldPath, gatedValue);
    }

    const writePlan = await prepareCurrentAggregateWritePlan({
      db: args.db,
      tenantId: args.tenantId,
      portalId,
      currentRows,
      nextFounder,
      nextVenture,
      nextProgram,
      nextRelationship,
      excludedFieldPaths: [fieldPath],
    });

    if (owner === "founder") {
      deletePathValue(writePlan.nextFounderGated, fieldPath);
    }
    if (owner === "venture") {
      deletePathValue(writePlan.nextVentureGated, fieldPath);
    }
    if (owner === "program") {
      deletePathValue(writePlan.nextProgramGated, fieldPath);
    }
    if (owner === "relationship") {
      deletePathValue(writePlan.nextRelationshipGated, fieldPath);
    }

    const previousSnapshot = buildCombinedCurrentSnapshot({
      founderProfile: readRecord(currentRows.founder?.current_json),
      ventureProfile: readRecord(currentRows.venture?.current_json),
      programContext: readRecord(currentRows.program?.current_json),
      relationshipContext: readRecord(currentRows.relationship?.current_json),
      crawlTargets: [],
    });
    const nextSnapshot = buildCombinedCurrentSnapshot({
      founderProfile: writePlan.nextFounder,
      ventureProfile: writePlan.nextVenture,
      programContext: writePlan.nextProgram,
      relationshipContext: writePlan.nextRelationship,
      crawlTargets: [],
    });

    await persistCurrentAggregateWritePlan({
      db: args.db,
      tenantId: args.tenantId,
      founderId,
      ventureId,
      portalId,
      nextFounder: writePlan.nextFounder,
      nextFounderGated: writePlan.nextFounderGated,
      nextVenture: writePlan.nextVenture,
      nextVentureGated: writePlan.nextVentureGated,
      nextProgram: writePlan.nextProgram,
      nextProgramGated: writePlan.nextProgramGated,
      nextRelationship: writePlan.nextRelationship,
      nextRelationshipGated: writePlan.nextRelationshipGated,
    });

    const evidence = await recordAcceleratorRecordEvidence({
      db: args.db,
      tenantId: args.tenantId,
      portalId,
      founderId,
      ventureId,
      sourceKind: "field_gating_revoke",
      sourceLabel: fieldPath,
      summary: "Previously gated field published back to canonical state.",
      actorId: args.actorId ?? null,
      actorType: args.actorType ?? "operator",
      deterministic: true,
      metadataJson: {
        fieldPath,
        accessGateId: accessGate.id,
        reason: args.reason ?? null,
      },
      processedAt: new Date().toISOString(),
    });

    if (hasMeaningfulCanonicalValue(gatedValue)) {
      await insertFieldMutationsForPaths({
        db: args.db,
        tenantId: args.tenantId,
        portalId,
        founderId,
        ventureId,
        evidenceId: evidence.id,
        source: "field_gating_revoke",
        actorId: args.actorId ?? null,
        actorType: args.actorType ?? "operator",
        previousSnapshot,
        nextSnapshot,
        fieldPaths: [fieldPath],
      });
    }

    await clearFieldAccessGate({
      db: args.db,
      accessGateId: accessGate.id,
      clearedReason: args.reason ?? null,
      actorId: args.actorId ?? null,
      actorType: args.actorType ?? "operator",
    });

    operations.push({
      portalId,
      founderId,
      ventureId,
      accessGateId: accessGate.id,
      restored: hasMeaningfulCanonicalValue(gatedValue),
    });
  }

  return {
    tenantId: args.tenantId,
    fieldPath,
    processedCount: scopedAccessGates.length,
    revokedCount: operations.length,
    skippedCount,
    operations,
  };
}

export async function syncAcceleratorRecordFromPortalSnapshot(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  portalId: string;
  portalSlug?: string | null;
  portalName?: string | null;
  founderClaimed?: boolean | null;
  updatedAt?: string | null;
  actorId?: string | null;
  actorType?: "user" | "system" | "operator" | null;
  source: AcceleratorRecordEvidenceSourceKind;
  summary?: string | null;
  metadataJson?: AcceleratorRecordJsonRecord | null;
  externalSourceId?: string | null;
  createCrawlSources?: boolean;
  writeAudit?: boolean;
  explicitChangedPaths?: readonly string[] | null;
  dataPack?: AcceleratorDataPack | null;
  portalState?: unknown;
  portalStateGated?: unknown;
}) {
  const basePublishedSnapshot = args.dataPack
    ? null
    : parseAcceleratorPublishedSnapshot(args.portalState);
  const mergedPortalState = args.dataPack
    ? null
    : loadPortalStateForViewer({
        portalState: args.portalState,
        portalStateGated: args.portalStateGated,
        viewer: {
          actorClass: "operator_owner",
        },
      });
  const mergedPublishedSnapshot = args.dataPack || !mergedPortalState
    ? null
    : parseAcceleratorPublishedSnapshot(mergedPortalState);
  const baseDataPack = args.dataPack ?? basePublishedSnapshot?.acceleratorDataPack ?? null;
  const mergedDataPack = args.dataPack ?? mergedPublishedSnapshot?.acceleratorDataPack ?? baseDataPack ?? null;
  if (!baseDataPack || !mergedDataPack) {
    return null;
  }

  const link = await ensureAcceleratorRecordIdentityLink({
    db: args.db,
    tenantId: args.tenantId,
    portalId: args.portalId,
    portalSlug: args.portalSlug ?? mergedPublishedSnapshot?.template.slug ?? basePublishedSnapshot?.template.slug ?? null,
    portalName: args.portalName ?? mergedDataPack.startup.name,
    dataPack: mergedDataPack,
    lastActivityAt: args.updatedAt ?? null,
  });
  const previousRows = await loadCurrentRows({
    db: args.db,
    tenantId: args.tenantId,
    founderId: link.founderId,
    ventureId: link.ventureId,
    portalId: args.portalId,
  });
  const baseBundle = buildPortalProjectionBundle({
    portalId: args.portalId,
    portalSlug: args.portalSlug ?? link.portalSlug,
    portalName: args.portalName ?? link.portalName,
    founderClaimed: args.founderClaimed ?? readBoolean(getPathValue(readMergedAggregateJson(previousRows.relationship), "portal.founderClaimed")) ?? false,
    dataPack: baseDataPack,
    updatedAt: args.updatedAt ?? new Date().toISOString(),
  });
  const mergedBundle = buildPortalProjectionBundle({
    portalId: args.portalId,
    portalSlug: args.portalSlug ?? link.portalSlug,
    portalName: args.portalName ?? link.portalName,
    founderClaimed: args.founderClaimed ?? readBoolean(getPathValue(readMergedAggregateJson(previousRows.relationship), "portal.founderClaimed")) ?? false,
    dataPack: mergedDataPack,
    updatedAt: args.updatedAt ?? new Date().toISOString(),
  });
  const previousSnapshot = buildCombinedCurrentSnapshot({
    founderProfile: readMergedAggregateJson(previousRows.founder),
    ventureProfile: readMergedAggregateJson(previousRows.venture),
    programContext: readMergedAggregateJson(previousRows.program),
    relationshipContext: readMergedAggregateJson(previousRows.relationship),
    crawlTargets: [],
  });
  const baseSnapshot = buildCombinedCurrentSnapshot({
    founderProfile: baseBundle.founderProfile,
    ventureProfile: baseBundle.ventureProfile,
    programContext: baseBundle.programContext,
    relationshipContext: baseBundle.relationshipContext,
    crawlTargets: [],
  });
  const mergedSnapshot = buildCombinedCurrentSnapshot({
    founderProfile: mergedBundle.founderProfile,
    ventureProfile: mergedBundle.ventureProfile,
    programContext: mergedBundle.programContext,
    relationshipContext: mergedBundle.relationshipContext,
    crawlTargets: [],
  });
  const gatedFieldPaths = deriveChangedFieldPaths({
    previousSnapshot: baseSnapshot,
    nextSnapshot: mergedSnapshot,
  });
  const gatedPatch = buildJsonRecordForPaths({
    source: mergedSnapshot,
    fieldPaths: gatedFieldPaths,
  });
  const gatedAggregates = splitAggregatePatchByOwner(gatedPatch);
  const writePlan = await prepareCurrentAggregateWritePlan({
    db: args.db,
    tenantId: args.tenantId,
    portalId: args.portalId,
    currentRows: previousRows,
    nextFounder: baseBundle.founderProfile,
    nextVenture: baseBundle.ventureProfile,
    nextProgram: baseBundle.programContext,
    nextRelationship: baseBundle.relationshipContext,
  });
  writePlan.nextFounderGated = mergeJsonRecords(writePlan.nextFounderGated, gatedAggregates.founder);
  writePlan.nextVentureGated = mergeJsonRecords(writePlan.nextVentureGated, gatedAggregates.venture);
  writePlan.nextProgramGated = mergeJsonRecords(writePlan.nextProgramGated, gatedAggregates.program);
  writePlan.nextRelationshipGated = mergeJsonRecords(writePlan.nextRelationshipGated, gatedAggregates.relationship);
  const nextSnapshot = mergedSnapshot;

  await Promise.all([
    persistCurrentAggregateWritePlan({
      db: args.db,
      tenantId: args.tenantId,
      founderId: link.founderId,
      ventureId: link.ventureId,
      portalId: args.portalId,
      nextFounder: writePlan.nextFounder,
      nextFounderGated: writePlan.nextFounderGated,
      nextVenture: writePlan.nextVenture,
      nextVentureGated: writePlan.nextVentureGated,
      nextProgram: writePlan.nextProgram,
      nextProgramGated: writePlan.nextProgramGated,
      nextRelationship: writePlan.nextRelationship,
      nextRelationshipGated: writePlan.nextRelationshipGated,
    }),
    upsertFounderRoot({
      db: args.db,
      founderId: link.founderId,
      tenantId: args.tenantId,
      portalId: args.portalId,
      founderName: mergedDataPack.founder.name,
      email: mergedDataPack.founder.email,
      lastActivityAt: args.updatedAt ?? null,
    }),
    upsertVentureRoot({
      db: args.db,
      ventureId: link.ventureId,
      tenantId: args.tenantId,
      portalId: args.portalId,
      startupName: mergedDataPack.startup.name,
      website: mergedDataPack.startup.website,
      lastActivityAt: args.updatedAt ?? null,
    }),
  ]);

  let evidence: AcceleratorRecordEvidence | null = null;
  if (args.writeAudit !== false) {
    evidence = await recordAcceleratorRecordEvidence({
      db: args.db,
      tenantId: args.tenantId,
      portalId: args.portalId,
      founderId: link.founderId,
      ventureId: link.ventureId,
      sourceKind: args.source,
      externalSourceId: args.externalSourceId ?? null,
      summary: args.summary ?? "Records synced from portal state.",
      sourceLabel: args.portalName ?? mergedDataPack.startup.name,
      sourceUrl: mergedDataPack.startup.website ?? mergedDataPack.founder.link ?? null,
      actorId: args.actorId ?? null,
      actorType: args.actorType ?? null,
      deterministic: args.source !== "context_submission" && args.source !== "crawl_snapshot",
      metadataJson: args.metadataJson ?? {},
      processedAt: args.updatedAt ?? new Date().toISOString(),
    });
    await insertFieldMutations({
      db: args.db,
      tenantId: args.tenantId,
      portalId: args.portalId,
      founderId: link.founderId,
      ventureId: link.ventureId,
      evidenceId: evidence.id,
      source: args.source,
      actorId: args.actorId ?? null,
      actorType: args.actorType ?? null,
      appliedAt: args.updatedAt ?? null,
      previousSnapshot,
      nextSnapshot,
      explicitChangedPaths: args.explicitChangedPaths ?? null,
      mutationStatus: args.source === "proposal_review" ? "applied" : "applied",
    });
  }

  if (args.createCrawlSources !== false) {
    await Promise.all(mergedBundle.crawlTargets.map((target) => createAcceleratorRecordCrawlSource({
      db: args.db,
      tenantId: args.tenantId,
      portalId: args.portalId,
      founderId: link.founderId,
      ventureId: link.ventureId,
      label: target.label,
      sourceUrl: target.url,
      sourceScope: target.scope,
    }).catch(() => null)));
  }

  return loadAcceleratorRecordSnapshotForPortal({
    db: args.db,
    tenantId: args.tenantId,
    portalId: args.portalId,
  });
}

export async function patchAcceleratorRecordFounderAggregate(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  founderId: string;
  actorUserId: string;
  portalId?: string | null;
  patch: AcceleratorRecordJsonRecord;
  summary?: string | null;
}) {
  const founderRoot = await loadFounderRoot({
    db: args.db,
    founderId: args.founderId,
  });
  if (!founderRoot || founderRoot.tenant_id !== args.tenantId) {
    throw new Error("Records founder not found.");
  }

  const { data: currentRow, error } = await args.db
    .from("accelerator_founder_profiles_current")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .eq("founder_id", args.founderId)
    .maybeSingle();
  if (error) {
    throw new Error(error.message || "Failed to load founder aggregate.");
  }

  const previousCurrent = readRecord((currentRow as AggregateRow | null)?.current_json);
  const identityLink = await loadIdentityLinkByFounderId({
    db: args.db,
    tenantId: args.tenantId,
    founderId: args.founderId,
  });
  const resolvedPortalId = args.portalId ?? founderRoot.primary_portal_id ?? readString(identityLink?.portal_id);
  const resolvedVentureId = readString(identityLink?.venture_id);
  if (!resolvedPortalId || !resolvedVentureId) {
    throw new Error("Records founder aggregate cannot be updated without a linked portal and venture.");
  }

  const currentRows = await loadCurrentRows({
    db: args.db,
    tenantId: args.tenantId,
    founderId: args.founderId,
    ventureId: resolvedVentureId,
    portalId: resolvedPortalId,
  });
  const writePlan = await prepareCurrentAggregateWritePlan({
    db: args.db,
    tenantId: args.tenantId,
    portalId: resolvedPortalId,
    currentRows,
    nextFounder: mergeJsonRecords(previousCurrent, splitAggregatePatchByOwner(args.patch).founder),
    nextVenture: readRecord(currentRows.venture?.current_json),
    nextProgram: readRecord(currentRows.program?.current_json),
    nextRelationship: readRecord(currentRows.relationship?.current_json),
  });
  const mutationSnapshotBefore = buildCombinedCurrentSnapshot({
    founderProfile: readRecord(currentRows.founder?.current_json),
    ventureProfile: readRecord(currentRows.venture?.current_json),
    programContext: readRecord(currentRows.program?.current_json),
    relationshipContext: readRecord(currentRows.relationship?.current_json),
    crawlTargets: [],
  });
  const mutationSnapshotAfter = buildCombinedCurrentSnapshot({
    founderProfile: writePlan.nextFounder,
    ventureProfile: writePlan.nextVenture,
    programContext: writePlan.nextProgram,
    relationshipContext: writePlan.nextRelationship,
    crawlTargets: [],
  });
  await persistCurrentAggregateWritePlan({
    db: args.db,
    tenantId: args.tenantId,
    founderId: args.founderId,
    ventureId: resolvedVentureId,
    portalId: resolvedPortalId,
    nextFounder: writePlan.nextFounder,
    nextFounderGated: writePlan.nextFounderGated,
    nextVenture: writePlan.nextVenture,
    nextVentureGated: writePlan.nextVentureGated,
    nextProgram: writePlan.nextProgram,
    nextProgramGated: writePlan.nextProgramGated,
    nextRelationship: writePlan.nextRelationship,
    nextRelationshipGated: writePlan.nextRelationshipGated,
  });

  const evidence = await recordAcceleratorRecordEvidence({
    db: args.db,
    tenantId: args.tenantId,
    portalId: resolvedPortalId,
    founderId: args.founderId,
    sourceKind: "manual_crud",
    actorId: args.actorUserId,
    actorType: "operator",
    deterministic: true,
    summary: args.summary ?? "Operator updated founder canonical profile.",
    metadataJson: {
      aggregateOwner: "founder",
      patch: args.patch,
    },
    processedAt: new Date().toISOString(),
  });
  await insertFieldMutations({
    db: args.db,
    tenantId: args.tenantId,
    portalId: resolvedPortalId,
    founderId: args.founderId,
    ventureId: resolvedVentureId,
    evidenceId: evidence.id,
    source: "manual_crud",
    actorId: args.actorUserId,
    actorType: "operator",
    previousSnapshot: mutationSnapshotBefore,
    nextSnapshot: mutationSnapshotAfter,
  });

  return loadAcceleratorRecordSnapshotByFounderId({
    db: args.db,
    tenantId: args.tenantId,
    founderId: args.founderId,
  });
}

export async function patchAcceleratorRecordVentureAggregate(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  ventureId: string;
  actorUserId: string;
  portalId?: string | null;
  patch: AcceleratorRecordJsonRecord;
  summary?: string | null;
}) {
  const ventureRoot = await loadVentureRoot({
    db: args.db,
    ventureId: args.ventureId,
  });
  if (!ventureRoot || ventureRoot.tenant_id !== args.tenantId) {
    throw new Error("Records venture not found.");
  }

  const { data: currentRow, error } = await args.db
    .from("accelerator_venture_profiles_current")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .eq("venture_id", args.ventureId)
    .maybeSingle();
  if (error) {
    throw new Error(error.message || "Failed to load venture aggregate.");
  }

  const previousCurrent = readRecord((currentRow as AggregateRow | null)?.current_json);
  const identityLink = await loadIdentityLinkByVentureId({
    db: args.db,
    tenantId: args.tenantId,
    ventureId: args.ventureId,
  });
  const resolvedPortalId = args.portalId ?? ventureRoot.primary_portal_id ?? readString(identityLink?.portal_id);
  const resolvedFounderId = readString(identityLink?.founder_id);
  if (!resolvedPortalId || !resolvedFounderId) {
    throw new Error("Records venture aggregate cannot be updated without a linked portal and founder.");
  }

  const currentRows = await loadCurrentRows({
    db: args.db,
    tenantId: args.tenantId,
    founderId: resolvedFounderId,
    ventureId: args.ventureId,
    portalId: resolvedPortalId,
  });
  const writePlan = await prepareCurrentAggregateWritePlan({
    db: args.db,
    tenantId: args.tenantId,
    portalId: resolvedPortalId,
    currentRows,
    nextFounder: readRecord(currentRows.founder?.current_json),
    nextVenture: mergeJsonRecords(previousCurrent, splitAggregatePatchByOwner(args.patch).venture),
    nextProgram: readRecord(currentRows.program?.current_json),
    nextRelationship: readRecord(currentRows.relationship?.current_json),
  });
  const previousSnapshot = buildCombinedCurrentSnapshot({
    founderProfile: readRecord(currentRows.founder?.current_json),
    ventureProfile: readRecord(currentRows.venture?.current_json),
    programContext: readRecord(currentRows.program?.current_json),
    relationshipContext: readRecord(currentRows.relationship?.current_json),
    crawlTargets: [],
  });
  const nextSnapshot = buildCombinedCurrentSnapshot({
    founderProfile: writePlan.nextFounder,
    ventureProfile: writePlan.nextVenture,
    programContext: writePlan.nextProgram,
    relationshipContext: writePlan.nextRelationship,
    crawlTargets: [],
  });
  await persistCurrentAggregateWritePlan({
    db: args.db,
    tenantId: args.tenantId,
    founderId: resolvedFounderId,
    ventureId: args.ventureId,
    portalId: resolvedPortalId,
    nextFounder: writePlan.nextFounder,
    nextFounderGated: writePlan.nextFounderGated,
    nextVenture: writePlan.nextVenture,
    nextVentureGated: writePlan.nextVentureGated,
    nextProgram: writePlan.nextProgram,
    nextProgramGated: writePlan.nextProgramGated,
    nextRelationship: writePlan.nextRelationship,
    nextRelationshipGated: writePlan.nextRelationshipGated,
  });

  const evidence = await recordAcceleratorRecordEvidence({
    db: args.db,
    tenantId: args.tenantId,
    portalId: resolvedPortalId,
    ventureId: args.ventureId,
    sourceKind: "manual_crud",
    actorId: args.actorUserId,
    actorType: "operator",
    deterministic: true,
    summary: args.summary ?? "Operator updated venture canonical profile.",
    metadataJson: {
      aggregateOwner: "venture",
      patch: args.patch,
    },
    processedAt: new Date().toISOString(),
  });

  await insertFieldMutations({
    db: args.db,
    tenantId: args.tenantId,
    portalId: resolvedPortalId,
    founderId: resolvedFounderId,
    ventureId: args.ventureId,
    evidenceId: evidence.id,
    source: "manual_crud",
    actorId: args.actorUserId,
    actorType: "operator",
    previousSnapshot,
    nextSnapshot,
  });

  return loadAcceleratorRecordSnapshotByVentureId({
    db: args.db,
    tenantId: args.tenantId,
    ventureId: args.ventureId,
  });
}

export async function reviewAcceleratorRecordProposal(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  proposalId: string;
  decision: AcceleratorRecordReviewDecision;
}) {
  const { data, error } = await args.db
    .from("accelerator_field_proposals")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .eq("id", args.proposalId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load records proposal.");
  }

  const proposal = data as ProposalRow | null;
  if (!proposal) {
    throw new Error("Records proposal not found.");
  }

  const approvedPatch = readRecord(args.decision.approvedPatchJson);
  const normalizedPatch = args.decision.action === "save_edit" && hasOwnEntries(approvedPatch)
    ? approvedPatch
    : readRecord(proposal.proposed_patch_json);
  const nextStatus = args.decision.action === "confirm"
    ? "confirmed"
    : args.decision.action === "reject"
      ? "rejected"
      : args.decision.action === "revert"
        ? "reverted"
        : "edited";

  let aggregateUpdatePlan: null | {
    founderId: string;
    ventureId: string;
    portalId: string;
    fieldPaths: readonly string[];
    currentRows: CurrentRows;
    writePlan: Awaited<ReturnType<typeof prepareCurrentAggregateWritePlan>>;
  } = null;

  if (args.decision.action === "confirm" || args.decision.action === "revert") {
    const founderId = readString(proposal.founder_id);
    const ventureId = readString(proposal.venture_id);
    const portalId = readString(proposal.portal_id);
    if (!founderId || !ventureId || !portalId) {
      throw new Error("Proposal cannot be applied because its identity linkage is incomplete.");
    }

    const fieldPaths = readStringArray(proposal.proposed_field_paths);
    let effectivePatch = normalizedPatch;
    if (args.decision.action === "revert") {
      const proposalReviewMutationRows = await loadProposalReviewMutationRows({
        db: args.db,
        tenantId: args.tenantId,
        evidenceId: args.proposalId,
      });
      const fallbackMutationRows = proposalReviewMutationRows.length === 0 && readString(proposal.evidence_id)
        ? await loadProposalReviewMutationRows({
            db: args.db,
            tenantId: args.tenantId,
            evidenceId: readString(proposal.evidence_id)!,
          })
        : [];
      const rollbackPatch = buildRollbackPatchFromMutationRows({
        mutationRows: proposalReviewMutationRows.length > 0 ? proposalReviewMutationRows : fallbackMutationRows,
        fieldPaths,
      });
      if (!hasOwnEntries(rollbackPatch)) {
        throw new Error("Proposal cannot be reverted because no prior review mutation history was found.");
      }
      effectivePatch = rollbackPatch;
    }

    const splitPatch = splitAggregatePatchByOwner(effectivePatch);
    const currentRows = await loadCurrentRows({
      db: args.db,
      tenantId: args.tenantId,
      founderId,
      ventureId,
      portalId,
    });
    aggregateUpdatePlan = {
      founderId,
      ventureId,
      portalId,
      fieldPaths,
      currentRows,
      writePlan: await prepareCurrentAggregateWritePlan({
        db: args.db,
        tenantId: args.tenantId,
        portalId,
        currentRows,
        nextFounder: mergeJsonRecords(readRecord(currentRows.founder?.current_json), splitPatch.founder),
        nextVenture: mergeJsonRecords(readRecord(currentRows.venture?.current_json), splitPatch.venture),
        nextProgram: mergeJsonRecords(readRecord(currentRows.program?.current_json), splitPatch.program),
        nextRelationship: mergeJsonRecords(readRecord(currentRows.relationship?.current_json), splitPatch.relationship),
      }),
    };
  }

  const { error: updateError } = await args.db
    .from("accelerator_field_proposals")
    .update({
      proposal_status: nextStatus,
      proposed_patch_json: args.decision.action === "save_edit"
        ? (hasOwnEntries(approvedPatch) ? approvedPatch : proposal.proposed_patch_json)
        : proposal.proposed_patch_json,
      proposed_field_paths: args.decision.action === "save_edit" && hasOwnEntries(approvedPatch)
        ? uniqueStrings(ACCELERATOR_RECORD_CANONICAL_FIELD_REGISTRY
            .map((field) => field.path)
            .filter((fieldPath) => stringifyComparable(getPathValue(approvedPatch, fieldPath)) !== stringifyComparable(undefined)))
        : proposal.proposed_field_paths,
      reviewed_by_user_id: args.decision.actorUserId,
      reviewed_at: new Date().toISOString(),
      decision_note: args.decision.decisionNote ?? null,
    })
    .eq("tenant_id", args.tenantId)
    .eq("id", args.proposalId);

  if (updateError) {
    throw new Error(updateError.message || "Failed to update records proposal.");
  }

  if (aggregateUpdatePlan) {
    const previousSnapshot = buildCombinedCurrentSnapshot({
      founderProfile: readRecord(aggregateUpdatePlan.currentRows.founder?.current_json),
      ventureProfile: readRecord(aggregateUpdatePlan.currentRows.venture?.current_json),
      programContext: readRecord(aggregateUpdatePlan.currentRows.program?.current_json),
      relationshipContext: readRecord(aggregateUpdatePlan.currentRows.relationship?.current_json),
      crawlTargets: [],
    });
    const nextSnapshot = buildCombinedCurrentSnapshot({
      founderProfile: aggregateUpdatePlan.writePlan.nextFounder,
      ventureProfile: aggregateUpdatePlan.writePlan.nextVenture,
      programContext: aggregateUpdatePlan.writePlan.nextProgram,
      relationshipContext: aggregateUpdatePlan.writePlan.nextRelationship,
      crawlTargets: [],
    });
    const reviewEvidence = await recordAcceleratorRecordEvidence({
      db: args.db,
      tenantId: args.tenantId,
      portalId: aggregateUpdatePlan.portalId,
      founderId: aggregateUpdatePlan.founderId,
      ventureId: aggregateUpdatePlan.ventureId,
      sourceKind: "proposal_review",
      externalSourceId: args.proposalId,
      sourceLabel: proposal.summary ?? "Records proposal review",
      summary: args.decision.action === "revert"
        ? "Records proposal reverted."
        : "Records proposal confirmed.",
      actorId: args.decision.actorUserId,
      actorType: "operator",
      deterministic: true,
      metadataJson: {
        proposalId: args.proposalId,
        decisionAction: args.decision.action,
        sourceSubmissionId: readString(proposal.source_submission_id),
      },
      processedAt: new Date().toISOString(),
    });
    await Promise.all([
      persistCurrentAggregateWritePlan({
        db: args.db,
        tenantId: args.tenantId,
        founderId: aggregateUpdatePlan.founderId,
        ventureId: aggregateUpdatePlan.ventureId,
        portalId: aggregateUpdatePlan.portalId,
        nextFounder: aggregateUpdatePlan.writePlan.nextFounder,
        nextFounderGated: aggregateUpdatePlan.writePlan.nextFounderGated,
        nextVenture: aggregateUpdatePlan.writePlan.nextVenture,
        nextVentureGated: aggregateUpdatePlan.writePlan.nextVentureGated,
        nextProgram: aggregateUpdatePlan.writePlan.nextProgram,
        nextProgramGated: aggregateUpdatePlan.writePlan.nextProgramGated,
        nextRelationship: aggregateUpdatePlan.writePlan.nextRelationship,
        nextRelationshipGated: aggregateUpdatePlan.writePlan.nextRelationshipGated,
      }),
    ]);
    await insertFieldMutationsForPaths({
      db: args.db,
      tenantId: args.tenantId,
      portalId: aggregateUpdatePlan.portalId,
      founderId: aggregateUpdatePlan.founderId,
      ventureId: aggregateUpdatePlan.ventureId,
      evidenceId: reviewEvidence.id,
      source: "proposal_review",
      actorId: args.decision.actorUserId,
      actorType: "operator",
      previousSnapshot,
      nextSnapshot,
      fieldPaths: aggregateUpdatePlan.fieldPaths,
      mutationStatus: args.decision.action === "revert" ? "reverted" : "applied",
    });
  }

  const refreshed = await args.db
    .from("accelerator_field_proposals")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .eq("id", args.proposalId)
    .single();

  if (refreshed.error || !refreshed.data) {
    throw new Error(refreshed.error?.message || "Failed to reload records proposal.");
  }

  return mapProposal(refreshed.data as ProposalRow);
}

export async function createAcceleratorRecordCrawlSource(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  portalId?: string | null;
  founderId?: string | null;
  ventureId?: string | null;
  label: string;
  sourceUrl: string;
  sourceScope: "attached_url" | "founder_domain";
}) {
  const normalizedUrl = normalizeUrl(args.sourceUrl);
  if (!normalizedUrl) {
    throw new Error("A crawl source URL is required.");
  }

  const { data, error } = await args.db
    .from("accelerator_crawl_sources")
    .upsert({
      tenant_id: args.tenantId,
      portal_id: args.portalId ?? null,
      founder_id: args.founderId ?? null,
      venture_id: args.ventureId ?? null,
      label: args.label,
      source_url: normalizedUrl,
      normalized_host: readUrlHostname(normalizedUrl),
      source_scope: args.sourceScope,
      status: "active",
    }, {
      onConflict: "tenant_id,portal_id,source_url",
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to upsert records crawl source.");
  }

  return mapCrawlSource(data as CrawlSourceRow);
}

export async function linkAcceleratorRecordDocumentContext(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  portalId: string;
  portalSlug?: string | null;
  portalName?: string | null;
  dataPack?: AcceleratorDataPack | null;
  contextId?: string | null;
  fileRef?: string | null;
  label?: string | null;
  crawlSourceId?: string | null;
}) {
  if (typeof (args.db as { from?: unknown }).from !== "function") {
    return null;
  }

  const contextId = readString(args.contextId);
  const fileRef = readString(args.fileRef);
  if (!contextId && !fileRef) {
    return null;
  }

  let contextQuery = args.db
    .from("accelerator_document_contexts")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .eq("portal_id", args.portalId);

  contextQuery = contextId
    ? contextQuery.eq("id", contextId)
    : contextQuery.eq("file_ref", fileRef);

  const { data: contextRow, error } = await contextQuery.maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load founder document context.");
  }

  const documentContext = contextRow as DocumentContextRow | null;
  if (!documentContext) {
    return null;
  }

  let dataPack = args.dataPack ?? null;
  if (!dataPack) {
    const link = await loadIdentityLink({
      db: args.db,
      portalId: args.portalId,
    });
    if (!link) {
      return null;
    }

    const snapshot = await loadAcceleratorRecordSnapshotForPortal({
      db: args.db,
      tenantId: args.tenantId,
      portalId: args.portalId,
    });
    const founderJson = snapshot?.founder?.current?.currentJson ?? {};
    const ventureJson = snapshot?.venture?.current?.currentJson ?? {};
    dataPack = {
      founder: {
        name: readString(getPathValue(founderJson, "identity.name")),
        role: readString(getPathValue(founderJson, "identity.role")),
        email: readString(getPathValue(founderJson, "contact.email")),
        phone: readString(getPathValue(founderJson, "contact.phone")),
        bio: readString(getPathValue(founderJson, "snapshot.bio")),
        experience: [],
        education: [],
        location: readString(getPathValue(founderJson, "identity.location")),
        link: readString(getPathValue(founderJson, "identity.primaryLink")),
        imageUrl: readString(getPathValue(founderJson, "identity.image")),
        identityGradientKey: readString(getPathValue(founderJson, "identity.gradientKey")),
      },
      startup: {
        name: readString(getPathValue(ventureJson, "venture.startupName")) ?? "Startup",
        companyName: readString(getPathValue(ventureJson, "venture.companyName")),
        oneLiner: readString(getPathValue(ventureJson, "venture.oneLiner")),
        overview: null,
        problem: readString(getPathValue(ventureJson, "venture.problem")),
        solution: readString(getPathValue(ventureJson, "venture.solution")),
        market: readString(getPathValue(ventureJson, "venture.market")),
        stage: readString(getPathValue(ventureJson, "venture.stage")),
        location: readString(getPathValue(ventureJson, "venture.location")),
        founded: readString(getPathValue(ventureJson, "venture.founded")),
        teamSize: readString(getPathValue(ventureJson, "venture.teamSize")),
        website: readString(getPathValue(ventureJson, "venture.website")),
        demoUrl: readString(getPathValue(ventureJson, "venture.demoUrl")),
        logoUrl: readString(getPathValue(ventureJson, "venture.logoUrl")),
        vision: readString(getPathValue(ventureJson, "venture.vision")),
        businessModel: readString(getPathValue(ventureJson, "venture.businessModel")),
        industries: readStringArray(getPathValue(ventureJson, "venture.industries")),
        socialHandles: readStringArray(getPathValue(ventureJson, "venture.socialHandles")),
        incorporated: readString(getPathValue(ventureJson, "venture.incorporated")),
        externalFunding: readString(getPathValue(ventureJson, "fundraising.externalFunding")),
      },
      pitch: {
        summary: readString(getPathValue(founderJson, "identity.summary")),
        ask: readString(getPathValue(ventureJson, "fundraising.ask")),
        deckSummary: null,
      },
      traction: {
        summary: readString(getPathValue(ventureJson, "traction.summary")),
        revenueStatus: readString(getPathValue(ventureJson, "venture.revenueStatus")),
        metrics: [],
      },
      program: {
        cohort: null,
        goals: [],
        milestones: [],
        challenges: null,
        successDefinition: null,
        expectations: null,
      },
      networking: {
        openTo: [],
        supportAreas: [],
        supportQuestions: [],
        biggestHurdle: null,
        mentorExpertise: [],
        learningPreference: null,
        resourceGaps: null,
        strengths: [],
        growthAreas: [],
        expertiseOffered: [],
        peerTopics: [],
        giveHelpStyle: null,
        qualitiesSought: [],
        qualitiesContext: null,
        workingStyle: null,
        personalDevelopmentGoals: [],
        feedbackApproach: null,
        currentTools: [],
      },
      team: {
        founders: [],
        members: [],
        advisors: [],
      },
      documents: {
        deck: null,
        resources: [],
      },
      fleet: {
        id: null,
        slug: null,
        name: null,
        cohort: null,
        program: null,
      },
      branding: {
        tenantName: null,
        accentColor: null,
        logoUrl: null,
      },
    } satisfies AcceleratorDataPack;
  }
  if (!dataPack) {
    return null;
  }

  const link = await ensureAcceleratorRecordIdentityLink({
    db: args.db,
    tenantId: args.tenantId,
    portalId: args.portalId,
    portalSlug: args.portalSlug ?? null,
    portalName: args.portalName ?? null,
    dataPack,
  });
  const evidence = await recordAcceleratorRecordEvidence({
    db: args.db,
    tenantId: args.tenantId,
    portalId: args.portalId,
    founderId: link.founderId,
    ventureId: link.ventureId,
    sourceKind: args.crawlSourceId ? "crawl_snapshot" : "document_context",
    externalSourceId: documentContext.id,
    sourceLabel: args.label ?? documentContext.label,
    sourceUrl: /^https?:\/\//i.test(documentContext.file_ref) ? documentContext.file_ref : null,
    fileRef: documentContext.file_ref,
    summary: documentContext.extracted_title ?? args.label ?? documentContext.label,
    contentText: documentContext.extracted_text ?? null,
    actorType: documentContext.actor_type === "user" || documentContext.actor_type === "system" || documentContext.actor_type === "operator"
      ? documentContext.actor_type
      : null,
    deterministic: false,
    metadataJson: {
      contextId: documentContext.id,
      sourceKind: documentContext.source_kind ?? null,
      contentOrigin: documentContext.content_origin ?? null,
      uploadedAt: documentContext.uploaded_at ?? null,
      actorType: documentContext.actor_type ?? null,
      processingStatus: documentContext.processing_status ?? null,
      contentHash: documentContext.content_hash ?? null,
      crawlSourceId: args.crawlSourceId ?? null,
    },
    processedAt: documentContext.processed_at ?? new Date().toISOString(),
  });

  await updateDocumentContextLinks({
    db: args.db,
    contextId: documentContext.id,
    founderId: link.founderId,
    ventureId: link.ventureId,
    evidenceId: evidence.id,
    crawlSourceId: args.crawlSourceId ?? null,
  });

  return evidence;
}

export async function processAcceleratorRecordCrawlSource(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  crawlSourceId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_crawl_sources")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .eq("id", args.crawlSourceId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load records crawl source.");
  }

  const source = data as CrawlSourceRow | null;
  if (!source) {
    return null;
  }
  const sourceUrl = readString(source.source_url);
  const portalId = readString(source.portal_id);
  if (!sourceUrl || !portalId) {
    throw new Error("Records crawl source is missing a portal or URL.");
  }

  const resolved = await resolvePortfolioContextSource(sourceUrl);
  if (!resolved) {
    throw new Error("Crawl source could not be resolved.");
  }

  const result = await processAcceleratorDocumentContext({
    db: args.db as SupabaseClient,
    tenantId: args.tenantId,
    portalId,
    fileRef: sourceUrl,
    label: readString(source.label) ?? "Records crawl source",
    contentType: resolved.contentType ?? null,
    documentClassification: null,
    portalGroup: "reference",
    contentOrigin: "external",
    uploadedAt: readString(source.last_snapshot_at) ?? readString(source.last_crawled_at) ?? readString(source.created_at),
    actorType: "system",
  });

  const crawlSnapshotId = crypto.randomUUID();
  const { data: contextRow, error: contextError } = await args.db
    .from("accelerator_document_contexts")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .eq("portal_id", portalId)
    .eq("file_ref", sourceUrl)
    .maybeSingle();
  if (contextError) {
    throw new Error(contextError.message || "Failed to load crawled document context.");
  }
  const context = contextRow as DocumentContextRow | null;

  const contentHash = context?.content_hash ?? result.contentHash ?? null;
  let snapshotData: CrawlSnapshotRow | null = null;
  if (contentHash) {
    const { data: existingSnapshot, error: existingSnapshotError } = await args.db
      .from("accelerator_crawl_snapshots")
      .select("*")
      .eq("tenant_id", args.tenantId)
      .eq("crawl_source_id", source.id)
      .eq("content_hash", contentHash)
      .maybeSingle();
    if (existingSnapshotError) {
      throw new Error(existingSnapshotError.message || "Failed to load records crawl snapshot.");
    }
    snapshotData = existingSnapshot as CrawlSnapshotRow | null;
  }

  if (!snapshotData) {
    const insertedSnapshot = await args.db
      .from("accelerator_crawl_snapshots")
      .insert({
        id: crawlSnapshotId,
        tenant_id: args.tenantId,
        portal_id: source.portal_id ?? null,
        founder_id: source.founder_id ?? null,
        venture_id: source.venture_id ?? null,
        crawl_source_id: source.id,
        content_hash: contentHash,
        status: result.status,
        title: context?.extracted_title ?? readString(source.label),
        content_text: context?.extracted_text ?? null,
        content_type: context?.content_type ?? resolved.contentType ?? null,
        fetched_at: new Date().toISOString(),
        processed_at: new Date().toISOString(),
        metadata_json: {
          contextId: context?.id ?? result.contextId,
          sourceKind: result.sourceKind,
        },
      })
      .select("*")
      .single();
    if (insertedSnapshot.error || !insertedSnapshot.data) {
      throw new Error(insertedSnapshot.error?.message || "Failed to store records crawl snapshot.");
    }
    snapshotData = insertedSnapshot.data as CrawlSnapshotRow;
  }

  const sourceUpdate = await args.db
    .from("accelerator_crawl_sources")
    .update({
      last_crawled_at: new Date().toISOString(),
      last_snapshot_at: new Date().toISOString(),
      next_crawl_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      last_error: null,
      status: "active",
    })
    .eq("id", source.id);
  if (sourceUpdate.error) {
    throw new Error(sourceUpdate.error.message || "Failed to update records crawl source.");
  }

  if (context && readString(source.founder_id) && readString(source.venture_id)) {
    const evidence = await recordAcceleratorRecordEvidence({
      db: args.db,
      tenantId: args.tenantId,
      portalId,
      founderId: readString(source.founder_id),
      ventureId: readString(source.venture_id),
      sourceKind: "crawl_snapshot",
      externalSourceId: context.id,
      sourceLabel: readString(source.label) ?? context.label,
      sourceUrl,
      fileRef: context.file_ref,
      summary: context.extracted_title ?? readString(source.label) ?? context.label,
      contentText: context.extracted_text ?? null,
      deterministic: false,
      metadataJson: {
        contextId: context.id,
        crawlSourceId: source.id,
        contentHash,
        sourceKind: result.sourceKind,
      },
      processedAt: context.processed_at ?? new Date().toISOString(),
    });

    await updateDocumentContextLinks({
      db: args.db,
      contextId: context.id,
      founderId: readString(source.founder_id)!,
      ventureId: readString(source.venture_id)!,
      evidenceId: evidence.id,
      crawlSourceId: source.id,
    });
  } else {
    await linkAcceleratorRecordDocumentContext({
      db: args.db,
      tenantId: args.tenantId,
      portalId,
      fileRef: sourceUrl,
      label: readString(source.label),
      crawlSourceId: source.id,
    });
  }

  return mapCrawlSnapshot(snapshotData as CrawlSnapshotRow);
}

export async function processAcceleratorRecordEvidence(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  evidenceId?: string | null;
  portalId?: string | null;
}) {
  let query = args.db
    .from("accelerator_context_evidence")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .is("processed_at", null)
    .order("created_at", { ascending: true })
    .limit(25);

  if (args.evidenceId) {
    query = query.eq("id", args.evidenceId);
  } else if (args.portalId) {
    query = query.eq("portal_id", args.portalId);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message || "Failed to load records evidence.");
  }

  const evidenceRows = ((data ?? []) as EvidenceRow[]).map(mapEvidence);
  const processed: AcceleratorRecordEvidence[] = [];

  for (const evidence of evidenceRows) {
    const sourceUrl = normalizeUrl(evidence.sourceUrl);
    if (sourceUrl && evidence.portalId) {
      try {
        const crawlSource = await createAcceleratorRecordCrawlSource({
          db: args.db,
          tenantId: args.tenantId,
          portalId: evidence.portalId,
          founderId: evidence.founderId,
          ventureId: evidence.ventureId,
          label: evidence.sourceLabel ?? evidence.summary ?? "Evidence source",
          sourceUrl,
          sourceScope: "attached_url",
        });
        await args.db
          .from("accelerator_context_evidence")
          .update({
            processed_at: new Date().toISOString(),
            metadata_json: mergeJsonRecords(evidence.metadataJson, {
              crawlSourceId: crawlSource.id,
            }),
          })
          .eq("id", evidence.id);
      } catch {
        await args.db
          .from("accelerator_context_evidence")
          .update({
            processed_at: new Date().toISOString(),
          })
          .eq("id", evidence.id);
      }
    } else {
      await args.db
        .from("accelerator_context_evidence")
        .update({
          processed_at: new Date().toISOString(),
        })
        .eq("id", evidence.id);
    }
    processed.push({
      ...evidence,
      processedAt: new Date().toISOString(),
    });
  }

  return processed;
}

async function loadSnapshotIngredients(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  portalIds?: readonly string[];
  founderId?: string | null;
  ventureId?: string | null;
}) {
  const [linksResult, foundersResult, venturesResult, founderProfilesResult, ventureProfilesResult, programResult, relationshipResult, evidenceResult, mutationsResult, proposalsResult, crawlSourcesResult] = await Promise.all([
    args.portalIds && args.portalIds.length > 0
      ? args.db
          .from("accelerator_portal_identity_links")
          .select("*")
          .eq("tenant_id", args.tenantId)
          .in("portal_id", [...args.portalIds])
      : args.founderId
        ? args.db
            .from("accelerator_portal_identity_links")
            .select("*")
            .eq("tenant_id", args.tenantId)
            .eq("founder_id", args.founderId)
        : args.ventureId
          ? args.db
              .from("accelerator_portal_identity_links")
              .select("*")
              .eq("tenant_id", args.tenantId)
              .eq("venture_id", args.ventureId)
          : args.db
              .from("accelerator_portal_identity_links")
              .select("*")
              .eq("tenant_id", args.tenantId),
    args.founderId
      ? args.db.from("accelerator_founders").select("*").eq("tenant_id", args.tenantId).eq("id", args.founderId)
      : args.db.from("accelerator_founders").select("*").eq("tenant_id", args.tenantId),
    args.ventureId
      ? args.db.from("accelerator_ventures").select("*").eq("tenant_id", args.tenantId).eq("id", args.ventureId)
      : args.db.from("accelerator_ventures").select("*").eq("tenant_id", args.tenantId),
    args.founderId
      ? args.db.from("accelerator_founder_profiles_current").select("*").eq("tenant_id", args.tenantId).eq("founder_id", args.founderId)
      : args.db.from("accelerator_founder_profiles_current").select("*").eq("tenant_id", args.tenantId),
    args.ventureId
      ? args.db.from("accelerator_venture_profiles_current").select("*").eq("tenant_id", args.tenantId).eq("venture_id", args.ventureId)
      : args.db.from("accelerator_venture_profiles_current").select("*").eq("tenant_id", args.tenantId),
    args.portalIds && args.portalIds.length > 0
      ? args.db.from("accelerator_program_context_current").select("*").eq("tenant_id", args.tenantId).in("portal_id", [...args.portalIds])
      : args.db.from("accelerator_program_context_current").select("*").eq("tenant_id", args.tenantId),
    args.portalIds && args.portalIds.length > 0
      ? args.db.from("accelerator_relationship_context_current").select("*").eq("tenant_id", args.tenantId).in("portal_id", [...args.portalIds])
      : args.db.from("accelerator_relationship_context_current").select("*").eq("tenant_id", args.tenantId),
    args.portalIds && args.portalIds.length > 0
      ? args.db.from("accelerator_context_evidence").select("*").eq("tenant_id", args.tenantId).in("portal_id", [...args.portalIds]).order("created_at", { ascending: false })
      : args.db.from("accelerator_context_evidence").select("*").eq("tenant_id", args.tenantId).order("created_at", { ascending: false }),
    args.portalIds && args.portalIds.length > 0
      ? args.db.from("accelerator_field_mutations").select("*").eq("tenant_id", args.tenantId).in("portal_id", [...args.portalIds]).order("applied_at", { ascending: false })
      : args.db.from("accelerator_field_mutations").select("*").eq("tenant_id", args.tenantId).order("applied_at", { ascending: false }),
    args.portalIds && args.portalIds.length > 0
      ? args.db.from("accelerator_field_proposals").select("*").eq("tenant_id", args.tenantId).in("portal_id", [...args.portalIds]).order("created_at", { ascending: false })
      : args.db.from("accelerator_field_proposals").select("*").eq("tenant_id", args.tenantId).order("created_at", { ascending: false }),
    args.portalIds && args.portalIds.length > 0
      ? args.db.from("accelerator_crawl_sources").select("*").eq("tenant_id", args.tenantId).in("portal_id", [...args.portalIds]).order("updated_at", { ascending: false })
      : args.db.from("accelerator_crawl_sources").select("*").eq("tenant_id", args.tenantId).order("updated_at", { ascending: false }),
  ]);

  for (const result of [linksResult, foundersResult, venturesResult, founderProfilesResult, ventureProfilesResult, programResult, relationshipResult, evidenceResult, mutationsResult, proposalsResult, crawlSourcesResult]) {
    if (result.error) {
      throw new Error(result.error.message || "Failed to load records workspace.");
    }
  }

  return {
    links: (linksResult.data ?? []) as LinkRow[],
    founders: (foundersResult.data ?? []) as FounderRow[],
    ventures: (venturesResult.data ?? []) as VentureRow[],
    founderProfiles: (founderProfilesResult.data ?? []) as AggregateRow[],
    ventureProfiles: (ventureProfilesResult.data ?? []) as AggregateRow[],
    programContexts: (programResult.data ?? []) as AggregateRow[],
    relationshipContexts: (relationshipResult.data ?? []) as AggregateRow[],
    evidence: (evidenceResult.data ?? []) as EvidenceRow[],
    mutations: (mutationsResult.data ?? []) as MutationRow[],
    proposals: (proposalsResult.data ?? []) as ProposalRow[],
    crawlSources: (crawlSourcesResult.data ?? []) as CrawlSourceRow[],
  };
}

function buildSnapshotsFromIngredients(args: {
  tenantId: string;
  links: readonly LinkRow[];
  founders: readonly FounderRow[];
  ventures: readonly VentureRow[];
  founderProfiles: readonly AggregateRow[];
  ventureProfiles: readonly AggregateRow[];
  programContexts: readonly AggregateRow[];
  relationshipContexts: readonly AggregateRow[];
  evidence: readonly EvidenceRow[];
  mutations: readonly MutationRow[];
  proposals: readonly ProposalRow[];
  crawlSources: readonly CrawlSourceRow[];
}) {
  const foundersById = new Map(args.founders.map((row) => [row.id, row] as const));
  const venturesById = new Map(args.ventures.map((row) => [row.id, row] as const));
  const founderProfilesById = new Map(args.founderProfiles.map((row) => [readString(row.founder_id) ?? "", row] as const));
  const ventureProfilesById = new Map(args.ventureProfiles.map((row) => [readString(row.venture_id) ?? "", row] as const));
  const programByPortalId = new Map(args.programContexts.map((row) => [readString(row.portal_id) ?? "", row] as const));
  const relationshipByPortalId = new Map(args.relationshipContexts.map((row) => [readString(row.portal_id) ?? "", row] as const));
  const evidenceByPortalId = new Map<string, AcceleratorRecordEvidence[]>();
  const mutationsByPortalId = new Map<string, AcceleratorRecordFieldMutation[]>();
  const proposalsByPortalId = new Map<string, AcceleratorRecordProposal[]>();
  const crawlSourcesByPortalId = new Map<string, AcceleratorRecordCrawlSource[]>();

  for (const row of args.evidence) {
    const portalId = readString(row.portal_id);
    if (!portalId) continue;
    const bucket = evidenceByPortalId.get(portalId) ?? [];
    bucket.push(mapEvidence(row));
    evidenceByPortalId.set(portalId, bucket);
  }
  for (const row of args.mutations) {
    const portalId = readString(row.portal_id);
    if (!portalId) continue;
    const bucket = mutationsByPortalId.get(portalId) ?? [];
    bucket.push(mapMutation(row));
    mutationsByPortalId.set(portalId, bucket);
  }
  for (const row of args.proposals) {
    const portalId = readString(row.portal_id);
    if (!portalId) continue;
    const bucket = proposalsByPortalId.get(portalId) ?? [];
    bucket.push(mapProposal(row));
    proposalsByPortalId.set(portalId, bucket);
  }
  for (const row of args.crawlSources) {
    const portalId = readString(row.portal_id);
    if (!portalId) continue;
    const bucket = crawlSourcesByPortalId.get(portalId) ?? [];
    bucket.push(mapCrawlSource(row));
    crawlSourcesByPortalId.set(portalId, bucket);
  }

  return args.links.map((linkRow) => {
    const link = mapIdentityLink(linkRow)!;
    const founder = foundersById.get(link.founderId) ?? null;
    const venture = venturesById.get(link.ventureId) ?? null;
    const portalMutations = mutationsByPortalId.get(link.portalId) ?? [];
    return {
      tenantId: args.tenantId,
      portalId: link.portalId,
      portalSlug: link.portalSlug,
      portalName: link.portalName,
      link,
      founder: founder
        ? {
            id: founder.id,
            displayName: readString(founder.display_name),
            email: readString(founder.email),
            lastActivityAt: readString(founder.last_activity_at),
            current: mapAggregateRow(founderProfilesById.get(founder.id) ?? null),
          }
        : null,
      venture: venture
        ? {
            id: venture.id,
            displayName: readString(venture.display_name),
            website: readString(venture.website),
            lastActivityAt: readString(venture.last_activity_at),
            current: mapAggregateRow(ventureProfilesById.get(venture.id) ?? null),
          }
        : null,
      program: mapAggregateRow(programByPortalId.get(link.portalId) ?? null),
      relationship: mapAggregateRow(relationshipByPortalId.get(link.portalId) ?? null),
      evidence: (evidenceByPortalId.get(link.portalId) ?? []).slice(0, 10),
      acceptedMutations: portalMutations
        .filter((mutation) => mutation.mutationStatus === "applied")
        .slice(0, 25),
      latestAppliedFieldSources: buildLatestAppliedFieldSources({
        mutations: portalMutations,
      }),
      proposals: (proposalsByPortalId.get(link.portalId) ?? []).slice(0, 10),
      crawlSources: (crawlSourcesByPortalId.get(link.portalId) ?? []).slice(0, 10),
    } satisfies AcceleratorRecordAggregateSnapshot;
  });
}

export async function loadAcceleratorRecordSnapshotsForTenant(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
}) {
  const ingredients = await loadSnapshotIngredients({
    db: args.db,
    tenantId: args.tenantId,
  });
  return buildSnapshotsFromIngredients({
    tenantId: args.tenantId,
    ...ingredients,
  });
}

export async function loadAcceleratorRecordSnapshotForPortal(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  portalId: string;
}) {
  const ingredients = await loadSnapshotIngredients({
    db: args.db,
    tenantId: args.tenantId,
    portalIds: [args.portalId],
  });
  return buildSnapshotsFromIngredients({
    tenantId: args.tenantId,
    ...ingredients,
  })[0] ?? null;
}

export async function loadAcceleratorRecordSnapshotByFounderId(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  founderId: string;
}) {
  const ingredients = await loadSnapshotIngredients({
    db: args.db,
    tenantId: args.tenantId,
    founderId: args.founderId,
  });
  const snapshots = buildSnapshotsFromIngredients({
    tenantId: args.tenantId,
    ...ingredients,
  });
  return snapshots.find((snapshot) => snapshot.founder?.id === args.founderId) ?? null;
}

export async function loadAcceleratorRecordSnapshotByVentureId(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  ventureId: string;
}) {
  const ingredients = await loadSnapshotIngredients({
    db: args.db,
    tenantId: args.tenantId,
    ventureId: args.ventureId,
  });
  const snapshots = buildSnapshotsFromIngredients({
    tenantId: args.tenantId,
    ...ingredients,
  });
  return snapshots.find((snapshot) => snapshot.venture?.id === args.ventureId) ?? null;
}

export async function searchAcceleratorRecordSnapshots(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  query?: string | null;
  viewer?: ResolvedAcceleratorPortfolioViewer | PortfolioProvenanceViewer | null;
  actorClass?: TrustPolicyActorClass | null;
  tenantRole?: TenantRole | null;
  includeAllScopes?: boolean;
}) {
  const viewer = "provenanceViewer" in (args.viewer ?? {})
    ? args.viewer as ResolvedAcceleratorPortfolioViewer
    : resolveAcceleratorPortfolioViewer({
        viewer: args.viewer as PortfolioProvenanceViewer | null | undefined,
        actorClass: args.actorClass,
        tenantRole: args.tenantRole,
        includeAllScopes: args.includeAllScopes,
      });
  const snapshots = await loadAcceleratorRecordSnapshotsForTenant({
    db: args.db,
    tenantId: args.tenantId,
  });
  const visibleSnapshots: AcceleratorRecordAggregateSnapshot[] = [];
  for (const snapshot of snapshots) {
    const projected = projectAcceleratorRecordSnapshotForViewer({
      snapshot,
      viewer,
    }).snapshot;
    if (projected) visibleSnapshots.push(projected as AcceleratorRecordAggregateSnapshot);
  }
  const normalizedQuery = readString(args.query)?.toLowerCase() ?? null;
  const filtered = !normalizedQuery
    ? visibleSnapshots
    : visibleSnapshots.filter((snapshot) => {
        const haystack = [
          snapshot.founder?.displayName,
          snapshot.venture?.displayName,
          readString(getPathValue(snapshot.venture?.current?.currentJson, "venture.stage")),
          readString(getPathValue(snapshot.program?.currentJson, "program.cohort")),
          snapshot.venture?.website,
          ...snapshot.evidence.map((evidence) => evidence.summary ?? evidence.sourceLabel),
        ].filter(Boolean).join(" ").toLowerCase();
        return haystack.includes(normalizedQuery);
      });

  return filtered.map((snapshot) => ({
    portalId: snapshot.portalId,
    founderId: snapshot.founder?.id ?? null,
    ventureId: snapshot.venture?.id ?? null,
    founderName: snapshot.founder?.displayName ?? null,
    startupName: snapshot.venture?.displayName ?? null,
    stage: readString(getPathValue(snapshot.venture?.current?.currentJson, "venture.stage")),
    cohort: readString(getPathValue(snapshot.program?.currentJson, "program.cohort")),
    website: snapshot.venture?.website ?? null,
    summary: buildAcceleratorRecordCanonicalSummary(snapshot),
    pendingProposalCount: snapshot.proposals.filter((proposal) => proposal.proposalStatus === "proposed" || proposal.proposalStatus === "edited").length,
    recentEvidenceCount: snapshot.evidence.length,
    snapshot,
  })) satisfies AcceleratorRecordSearchResult[];
}

export async function refreshAcceleratorRecordPortalProjection(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  portalId: string;
}) {
  const { data, error } = await loadFounderPublishedRuntimeRowByEngagementId({
    db: args.db as SupabaseClient,
    engagementId: args.portalId,
  });

  if (error) {
    throw new Error(error.message || "Failed to load published runtime for records refresh.");
  }

  const portal = (data ?? null) as {
    id?: string | null;
    tenant_id?: string | null;
    slug?: string | null;
    name?: string | null;
    published_runtime_family?: unknown;
    published_runtime_json?: unknown;
    portal_state?: unknown;
    portal_state_gated?: unknown;
  } | null;
  const founderRuntime = readFounderPublishedRuntimeRecord(portal as never, {
    actorClass: "operator_owner",
  });

  if (!portal || !founderRuntime || founderRuntime.tenantId !== args.tenantId) {
    return null;
  }

  return syncAcceleratorRecordFromPortalSnapshot({
    db: args.db,
    tenantId: args.tenantId,
    portalId: args.portalId,
    portalSlug: readString(portal.slug),
    portalName: readString(portal.name),
    portalState: founderRuntime.snapshot,
    source: "projection_refresh",
    summary: "Records projection refreshed from published runtime authority.",
    writeAudit: false,
  });
}

const ACCELERATOR_RECORD_MODEL_SUMMARY_PATHS = [
  "identity.name",
  "identity.role",
  "venture.startupName",
  "venture.stage",
  "venture.oneLiner",
  "traction.summary",
  "program.cohort",
  "venture.website",
  "networkIntent.supportAreas",
  "networkIntent.openTo",
] as const;

export type AcceleratorRecordCanonicalAiContext = {
  summaryText: string;
  canonSyncedAt: string | null;
};

type AcceleratorRecordCanonicalProjectionArgs = {
  viewer?: ResolvedAcceleratorPortfolioViewer | PortfolioProvenanceViewer | null;
  actorClass?: TrustPolicyActorClass | null;
  tenantRole?: TenantRole | null;
  includeAllScopes?: boolean;
};

function resolveCanonicalProjectionSnapshot(
  snapshot: AcceleratorRecordAggregateSnapshot | null,
  projection?: AcceleratorRecordCanonicalProjectionArgs,
): AcceleratorRecordAggregateSnapshot | null {
  if (
    !snapshot
    || !projection
    || (
      !projection.viewer
      && !projection.actorClass
      && !projection.tenantRole
      && !projection.includeAllScopes
    )
  ) {
    return snapshot;
  }

  return projectAcceleratorRecordSnapshotForViewer({
    snapshot,
    viewer: projection.viewer,
    actorClass: projection.actorClass,
    tenantRole: projection.tenantRole,
    includeAllScopes: projection.includeAllScopes,
  }).snapshot as AcceleratorRecordAggregateSnapshot | null;
}

function readLatestCanonicalAppliedAt(snapshot: AcceleratorRecordAggregateSnapshot) {
  let latestAppliedAt: string | null = null;
  let latestAppliedAtMs = Number.NEGATIVE_INFINITY;

  for (const source of Object.values(snapshot.latestAppliedFieldSources)) {
    if (!source?.appliedAt) continue;
    const appliedAtMs = Date.parse(source.appliedAt);
    if (!Number.isFinite(appliedAtMs) || appliedAtMs <= latestAppliedAtMs) continue;
    latestAppliedAt = source.appliedAt;
    latestAppliedAtMs = appliedAtMs;
  }

  return latestAppliedAt;
}

export function buildAcceleratorRecordCanonicalAiContext(
  snapshot: AcceleratorRecordAggregateSnapshot | null,
  projection?: AcceleratorRecordCanonicalProjectionArgs,
): AcceleratorRecordCanonicalAiContext {
  const visibleSnapshot = resolveCanonicalProjectionSnapshot(snapshot, projection);
  if (!visibleSnapshot) {
    return {
      summaryText: "",
      canonSyncedAt: null,
    };
  }

  return {
    summaryText: ACCELERATOR_RECORD_MODEL_SUMMARY_PATHS
      .flatMap((path) => {
        const value = readSnapshotCanonicalValue(visibleSnapshot, path);
        if (!hasMeaningfulCanonicalValue(value)) {
          return [];
        }

        const source = visibleSnapshot.latestAppliedFieldSources[path];
        const sourceLabel = source
          ? formatAcceleratorRecordMutationSourceLabel(source.mutationSource)
          : "source unknown";
        const appliedAt = source?.appliedAt ?? null;
        const verificationStatus = source?.verificationStatus ?? "unverified";

        return [
          `"${path}": ${formatCanonicalSummaryValue(value)} [${sourceLabel}, ${formatIsoDateOnly(appliedAt)}, ${verificationStatus}]`,
        ];
      })
      .join("\n"),
    canonSyncedAt: readLatestCanonicalAppliedAt(visibleSnapshot),
  };
}

export function buildAcceleratorRecordCanonicalAiSummary(
  snapshot: AcceleratorRecordAggregateSnapshot | null,
  projection?: AcceleratorRecordCanonicalProjectionArgs,
) {
  return buildAcceleratorRecordCanonicalAiContext(snapshot, projection).summaryText;
}

export function buildAcceleratorRecordCanonicalSummary(
  snapshot: AcceleratorRecordAggregateSnapshot | null,
  projection?: AcceleratorRecordCanonicalProjectionArgs,
) {
  const visibleSnapshot = resolveCanonicalProjectionSnapshot(snapshot, projection);
  if (!visibleSnapshot) {
    return "";
  }

  const founderName = visibleSnapshot.founder?.displayName ?? readString(getPathValue(visibleSnapshot.founder?.current?.currentJson, "identity.name"));
  const founderRole = readString(getPathValue(visibleSnapshot.founder?.current?.currentJson, "identity.role"));
  const startupName = visibleSnapshot.venture?.displayName ?? readString(getPathValue(visibleSnapshot.venture?.current?.currentJson, "venture.startupName"));
  const stage = readString(getPathValue(visibleSnapshot.venture?.current?.currentJson, "venture.stage"));
  const oneLiner = readString(getPathValue(visibleSnapshot.venture?.current?.currentJson, "venture.oneLiner"));
  const tractionSummary = readString(getPathValue(visibleSnapshot.venture?.current?.currentJson, "traction.summary"));
  const cohort = readString(getPathValue(visibleSnapshot.program?.currentJson, "program.cohort"));
  const supportAreas = readStringArray(getPathValue(visibleSnapshot.program?.currentJson, "networkIntent.supportAreas"));
  const openTo = readStringArray(getPathValue(visibleSnapshot.program?.currentJson, "networkIntent.openTo"));
  const website = visibleSnapshot.venture?.website ?? readString(getPathValue(visibleSnapshot.venture?.current?.currentJson, "venture.website"));

  return [
    founderName ? `Founder: ${founderName}` : null,
    founderRole ? `Role: ${founderRole}` : null,
    startupName ? `Startup: ${startupName}` : null,
    stage ? `Stage: ${stage}` : null,
    oneLiner ? `One-liner: ${oneLiner}` : null,
    tractionSummary ? `Traction: ${tractionSummary}` : null,
    cohort ? `Cohort: ${cohort}` : null,
    website ? `Website: ${website}` : null,
    supportAreas.length > 0 ? `Support areas: ${supportAreas.join(", ")}` : null,
    openTo.length > 0 ? `Open to: ${openTo.join(", ")}` : null,
  ].filter(Boolean).join("\n");
}

export function buildAcceleratorRecordEvidenceSummary(args: {
  snapshot: AcceleratorRecordAggregateSnapshot | null;
  includeProvisional?: boolean;
  maxEvidence?: number;
  maxProposals?: number;
}) {
  if (!args.snapshot) {
    return "";
  }

  const evidenceText = args.snapshot.evidence
    .slice(0, args.maxEvidence ?? 4)
    .map((evidence, index) => (
      `${index + 1}. ${evidence.summary ?? evidence.sourceLabel ?? evidence.fileRef ?? evidence.id}\nSource kind: ${evidence.sourceKind}\n${evidence.contentText?.slice(0, 420) ?? "No extracted text."}`
    ))
    .join("\n\n");

  const proposalText = args.includeProvisional
    ? args.snapshot.proposals
        .filter((proposal) => proposal.proposalStatus === "proposed" || proposal.proposalStatus === "edited")
        .slice(0, args.maxProposals ?? 3)
        .map((proposal, index) => (
          `${index + 1}. ${proposal.summary ?? "Unconfirmed proposal"}\nStatus: ${proposal.proposalStatus}\nFields: ${proposal.proposedFieldPaths.join(", ") || "n/a"}`
        ))
        .join("\n\n")
    : "";

  return [
    evidenceText ? "[Records Evidence]\n" + evidenceText : null,
    proposalText ? "[Unconfirmed Records Proposals]\n" + proposalText : null,
  ].filter(Boolean).join("\n\n");
}

export async function createAcceleratorRecordEvidenceFromSubmission(args: {
  db: AcceleratorRecordDb;
  tenantId: string;
  portalId: string;
  portalSlug?: string | null;
  portalName?: string | null;
  dataPack: AcceleratorDataPack;
  submission: PortfolioContextSubmission;
  actorId: string;
}) {
  const link = await ensureAcceleratorRecordIdentityLink({
    db: args.db,
    tenantId: args.tenantId,
    portalId: args.portalId,
    portalSlug: args.portalSlug ?? null,
    portalName: args.portalName ?? null,
    dataPack: args.dataPack,
  });

  return recordAcceleratorRecordEvidence({
    db: args.db,
    tenantId: args.tenantId,
    portalId: args.portalId,
    founderId: link.founderId,
    ventureId: link.ventureId,
    sourceKind: "context_submission",
    externalSourceId: args.submission.id,
    summary: args.submission.text?.trim() || "Founder submitted new context.",
    sourceLabel: args.submission.kind,
    sourceUrl: args.submission.fileRef ?? null,
    fileRef: args.submission.fileRef ?? null,
    contentText: args.submission.text ?? null,
    actorId: args.actorId,
    actorType: "user",
    deterministic: false,
    metadataJson: {
      submissionId: args.submission.id,
      widgetId: args.submission.widgetId ?? null,
      kind: args.submission.kind,
      metadata: args.submission.metadata ?? {},
    },
  });
}
