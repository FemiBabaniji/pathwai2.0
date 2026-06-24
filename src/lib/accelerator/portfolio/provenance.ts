import type { FounderEditableWidgetId } from "@/lib/accelerator/founder-profile-draft";
import {
  readFounderDocumentClassification,
  type FounderDocumentClassification,
} from "@/lib/accelerator/founder-document-classification";
import {
  readAcceleratorDocumentAccessPolicy,
  readAcceleratorDocumentRetentionPolicy,
  readAcceleratorDocumentScanStatus,
  readAcceleratorDocumentSensitivity,
  type AcceleratorDocumentAccessPolicy,
  type AcceleratorDocumentPortalGroup,
  type AcceleratorDocumentRetentionPolicy,
  type AcceleratorDocumentScanStatus,
  type AcceleratorDocumentSensitivity,
} from "@/lib/accelerator/document-metadata";
import {
  normalizePublicRuntimeDocumentPolicyState,
  serializePublicRuntimeDocumentPolicyState,
  type PublicRuntimeDocumentPolicyState,
} from "@/lib/public-runtime/contracts/document-policy-state";
import type {
  PortfolioActivityItem,
  PortfolioContextSubmission,
  PortfolioContextSubmissionActorType,
  PortfolioContextSubmissionKind,
  PortfolioEnrichmentProposal,
  PortfolioEnrichmentProposalStatus,
  PortfolioMatchFeedback,
  PortfolioMatchOutcome,
  PortfolioMutationSource,
  PortfolioWidgetId,
} from "./schema";
import {
  mergePortfolioFieldScopes,
  readPortfolioFieldScopeArray,
  type PortfolioFieldScope,
} from "./field-scopes";
import { resolvePortfolioCanonicalFieldAccessGate } from "@/lib/accelerator/trust-policy/field-policy";
import {
  readPortfolioSourceTrustTier,
  resolvePortfolioSourceTrustTier,
  type PortfolioSourceTrustTier,
} from "./source-policy";

export { formatPortfolioSourceLabel } from "./source-policy";

type JsonRecord = Record<string, unknown>;

export type PortfolioFieldProvenance = {
  source: PortfolioMutationSource;
  trustTier?: PortfolioSourceTrustTier;
  accessGate?: string | null;
  requiredScopes: PortfolioFieldScope[];
  updatedAt: string | null;
  confidence?: number | null;
  eventId?: string | null;
  gatedReason?: string | null;
  gatedAt?: string | null;
  lastValueHash?: string | null;
  ungatedAt?: string | null;
  ungatedUntil?: string | null;
  ungatedReason?: string | null;
  conflictFlag?: "operator_override" | null;
  conflictUpdatedAt?: string | null;
};

export type PortfolioDocumentProcessingStatus =
  | "pending"
  | "processing"
  | "ready"
  | "unsupported"
  | "error";

export type PortfolioDocumentProcessingRecord = {
  status: PortfolioDocumentProcessingStatus;
  processedAt: string | null;
  chunkCount: number | null;
  contentHash: string | null;
  contextId: string | null;
  error: string | null;
  contentType?: string | null;
  sourceKind?: "pdf" | "html" | "text" | "unsupported" | null;
  label?: string | null;
  portalGroup?: AcceleratorDocumentPortalGroup | null;
  documentClassification?: FounderDocumentClassification | null;
  policy: PublicRuntimeDocumentPolicyState | null;
};

export type PortfolioStoredState = {
  updatedAt?: string | null;
  provenance: Record<string, PortfolioFieldProvenance>;
  latestActivity: readonly PortfolioActivityItem[];
  contextSubmissions: readonly PortfolioContextSubmission[];
  proposals: readonly PortfolioEnrichmentProposal[];
  matchFeedback: readonly PortfolioMatchFeedback[];
  documentProcessing?: Record<string, PortfolioDocumentProcessingRecord>;
};

export type PortfolioProvenanceViewer = {
  scopes?: readonly PortfolioFieldScope[] | null;
  accessGates?: readonly string[] | null;
};

function asRecord(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  return Array.isArray(value)
    ? value
      .map((entry) => readString(entry))
      .filter((entry): entry is string => Boolean(entry))
    : [];
}

export function hashPortfolioGatedValue(value: string | null) {
  return hashDeterministicValue(JSON.stringify({ value }));
}

function hashDeterministicValue(value: string) {
  let hashA = 0xdeadbeef ^ value.length;
  let hashB = 0x41c6ce57 ^ value.length;
  let hashC = 0xc0ffee ^ value.length;
  let hashD = 0x9e3779b9 ^ value.length;

  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    hashA = Math.imul(hashA ^ code, 2654435761);
    hashB = Math.imul(hashB ^ code, 1597334677);
    hashC = Math.imul(hashC ^ code, 2246822507);
    hashD = Math.imul(hashD ^ code, 3266489909);
  }

  hashA = Math.imul(hashA ^ (hashA >>> 16), 2246822507) ^ Math.imul(hashB ^ (hashB >>> 13), 3266489909);
  hashB = Math.imul(hashB ^ (hashB >>> 16), 2246822507) ^ Math.imul(hashC ^ (hashC >>> 13), 3266489909);
  hashC = Math.imul(hashC ^ (hashC >>> 16), 2246822507) ^ Math.imul(hashD ^ (hashD >>> 13), 3266489909);
  hashD = Math.imul(hashD ^ (hashD >>> 16), 2246822507) ^ Math.imul(hashA ^ (hashA >>> 13), 3266489909);

  return [hashA, hashB, hashC, hashD]
    .map((part) => (part >>> 0).toString(16).padStart(8, "0"))
    .join("");
}

export function isPortfolioFieldCurrentlyGated(args: {
  provenance: Pick<PortfolioFieldProvenance, "trustTier" | "ungatedAt" | "ungatedUntil">;
  now?: Date;
}) {
  if (args.provenance.trustTier !== "stored_gated") {
    return false;
  }

  const ungatedAt = readString(args.provenance.ungatedAt);
  if (!ungatedAt) {
    return true;
  }

  const ungatedUntil = readString(args.provenance.ungatedUntil);
  if (!ungatedUntil) {
    return false;
  }

  const ungatedUntilMs = Date.parse(ungatedUntil);
  if (!Number.isFinite(ungatedUntilMs)) {
    return false;
  }

  const now = args.now ?? new Date();
  return ungatedUntilMs <= now.getTime();
}

function maxTimestamp(values: ReadonlyArray<string | null | undefined>) {
  let latestValue: string | null = null;
  let latestMs = Number.NEGATIVE_INFINITY;

  for (const value of values) {
    if (!value) continue;
    const parsed = Date.parse(value);
    if (!Number.isFinite(parsed) || parsed <= latestMs) continue;
    latestValue = value;
    latestMs = parsed;
  }

  return latestValue;
}

function resolvePortfolioStoredStateUpdatedAt(args: {
  explicitUpdatedAt?: string | null;
  provenance: Record<string, PortfolioFieldProvenance>;
  latestActivity: readonly PortfolioActivityItem[];
  contextSubmissions: readonly PortfolioContextSubmission[];
  proposals: readonly PortfolioEnrichmentProposal[];
  matchFeedback: readonly PortfolioMatchFeedback[];
  documentProcessing: Record<string, PortfolioDocumentProcessingRecord>;
}) {
  return args.explicitUpdatedAt ?? maxTimestamp([
    ...Object.values(args.provenance).flatMap((item) => [item.updatedAt, item.conflictUpdatedAt]),
    ...args.latestActivity.map((item) => item.at),
    ...args.contextSubmissions.map((item) => item.createdAt),
    ...args.proposals.flatMap((item) => [item.confirmedAt ?? null, item.createdAt]),
    ...args.matchFeedback.flatMap((item) => [
      item.updatedAt,
      item.acceptedAt,
      item.repliedAt,
      item.metAt,
      item.usefulAt,
      item.notUsefulAt,
    ]),
    ...Object.values(args.documentProcessing).map((item) => item.processedAt),
  ]);
}

function isPortfolioMutationSource(value: unknown): value is PortfolioMutationSource {
  return value === "founder_intake"
    || value === "accelerator_intake"
    || value === "airtable_ingestion"
    || value === "founder_portal_update"
    || value === "ai_enrichment"
    || value === "operator_update"
    || value === "controller_context"
    || value === "client_interaction";
}

function isPortfolioContextSubmissionKind(value: unknown): value is PortfolioContextSubmissionKind {
  return value === "text"
    || value === "document"
    || value === "context"
    || value === "update"
    || value === "summary";
}

function isPortfolioContextSubmissionActorType(value: unknown): value is PortfolioContextSubmissionActorType {
  return value === "founder" || value === "operator" || value === "system";
}

function isPortfolioEnrichmentProposalStatus(value: unknown): value is PortfolioEnrichmentProposalStatus {
  return value === "proposed"
    || value === "edited"
    || value === "confirmed"
    || value === "rejected"
    || value === "reverted";
}

function isFounderEditableWidgetId(value: unknown): value is FounderEditableWidgetId {
  return value === "founder_identity"
    || value === "metric_strip"
    || value === "founder_snapshot"
    || value === "venture_summary"
    || value === "program_goals"
    || value === "open_to"
    || value === "contact";
}

function isPortfolioDocumentProcessingStatus(value: unknown): value is PortfolioDocumentProcessingStatus {
  return value === "pending"
    || value === "processing"
    || value === "ready"
    || value === "unsupported"
    || value === "error";
}

function normalizeDocumentProcessingRecord(value: unknown): PortfolioDocumentProcessingRecord | null {
  const record = asRecord(value);
  if (!isPortfolioDocumentProcessingStatus(record.status)) {
    return null;
  }

  return {
    status: record.status,
    processedAt: typeof record.processedAt === "string" ? record.processedAt : null,
    chunkCount: typeof record.chunkCount === "number" && Number.isFinite(record.chunkCount)
      ? record.chunkCount
      : null,
    contentHash: typeof record.contentHash === "string" ? record.contentHash : null,
    contextId: typeof record.contextId === "string" ? record.contextId : null,
    error: typeof record.error === "string" ? record.error : null,
    contentType: typeof record.contentType === "string" ? record.contentType : null,
    sourceKind: record.sourceKind === "pdf" || record.sourceKind === "html" || record.sourceKind === "text" || record.sourceKind === "unsupported"
      ? record.sourceKind
      : null,
    label: typeof record.label === "string" ? record.label : null,
    portalGroup: record.portalGroup === "pitch_investor" || record.portalGroup === "pilot_results" || record.portalGroup === "reference"
      ? record.portalGroup
      : null,
    documentClassification: readFounderDocumentClassification(record.documentClassification),
    policy: normalizePublicRuntimeDocumentPolicyState(record),
  };
}

function normalizeProvenance(value: unknown): PortfolioFieldProvenance | null {
  const record = asRecord(value);
  if (!isPortfolioMutationSource(record.source)) return null;

  return {
    source: record.source,
    trustTier: readPortfolioSourceTrustTier(record.trustTier, resolvePortfolioSourceTrustTier(record.source))
      ?? resolvePortfolioSourceTrustTier(record.source),
    accessGate: readString(record.accessGate),
    requiredScopes: readPortfolioFieldScopeArray(record.requiredScopes),
    updatedAt: typeof record.updatedAt === "string" ? record.updatedAt : null,
    confidence: typeof record.confidence === "number" ? record.confidence : null,
    eventId: typeof record.eventId === "string" ? record.eventId : null,
    gatedReason: typeof record.gatedReason === "string" ? record.gatedReason : null,
    gatedAt: typeof record.gatedAt === "string" ? record.gatedAt : null,
    lastValueHash: typeof record.lastValueHash === "string" ? record.lastValueHash : null,
    ungatedAt: typeof record.ungatedAt === "string" ? record.ungatedAt : null,
    ungatedUntil: typeof record.ungatedUntil === "string" ? record.ungatedUntil : null,
    ungatedReason: typeof record.ungatedReason === "string" ? record.ungatedReason : null,
    conflictFlag: record.conflictFlag === "operator_override" ? record.conflictFlag : null,
    conflictUpdatedAt: typeof record.conflictUpdatedAt === "string" ? record.conflictUpdatedAt : null,
  };
}

function normalizeActivityItem(value: unknown): PortfolioActivityItem | null {
  const record = asRecord(value);
  if (typeof record.summary !== "string" || !isPortfolioMutationSource(record.source)) {
    return null;
  }

  const widgetId = typeof record.widgetId === "string" ? record.widgetId as PortfolioWidgetId : null;
  return {
    summary: record.summary,
    at: typeof record.at === "string" ? record.at : null,
    source: record.source,
    trustTier: readPortfolioSourceTrustTier(record.trustTier, resolvePortfolioSourceTrustTier(record.source))
      ?? resolvePortfolioSourceTrustTier(record.source),
    accessGate: readString(record.accessGate),
    requiredScopes: readPortfolioFieldScopeArray(record.requiredScopes),
    widgetId,
  };
}

function normalizeContextSubmission(value: unknown): PortfolioContextSubmission | null {
  const record = asRecord(value);
  if (
    typeof record.id !== "string"
    || typeof record.portalId !== "string"
    || !isPortfolioContextSubmissionActorType(record.actorType)
    || !isPortfolioContextSubmissionKind(record.kind)
    || typeof record.createdAt !== "string"
  ) {
    return null;
  }

  return {
    id: record.id,
    portalId: record.portalId,
    actorId: typeof record.actorId === "string" ? record.actorId : null,
    actorType: record.actorType,
    kind: record.kind,
    widgetId: isFounderEditableWidgetId(record.widgetId) ? record.widgetId : null,
    text: typeof record.text === "string" ? record.text : null,
    fileRef: typeof record.fileRef === "string" ? record.fileRef : null,
    metadata: record.metadata && typeof record.metadata === "object" && !Array.isArray(record.metadata)
      ? record.metadata as Record<string, unknown>
      : {},
    createdAt: record.createdAt,
  };
}

function normalizeProposal(value: unknown): PortfolioEnrichmentProposal | null {
  const record = asRecord(value);
  if (
    typeof record.id !== "string"
    || typeof record.portalId !== "string"
    || !Array.isArray(record.widgetIds)
    || typeof record.summary !== "string"
    || !isPortfolioContextSubmissionKind(record.inputKind)
    || !Array.isArray(record.changes)
    || !isPortfolioEnrichmentProposalStatus(record.status)
    || typeof record.createdAt !== "string"
  ) {
    return null;
  }

  const widgetIds = record.widgetIds
    .filter((item): item is FounderEditableWidgetId => isFounderEditableWidgetId(item));
  const changes = record.changes
    .map((item) => {
      const change = asRecord(item);
      if (
        typeof change.draftKey !== "string"
        || typeof change.canonicalPath !== "string"
      ) {
        return null;
      }

      return {
        draftKey: change.draftKey,
        canonicalPath: change.canonicalPath,
        widgetId: typeof change.widgetId === "string" ? change.widgetId : null,
        previousValue: typeof change.previousValue === "string" ? change.previousValue : null,
        proposedValue: typeof change.proposedValue === "string" ? change.proposedValue : null,
      };
    })
    .filter((item): item is PortfolioEnrichmentProposal["changes"][number] => Boolean(item));

  return {
    id: record.id,
    portalId: record.portalId,
    widgetIds,
    sourceSubmissionId: typeof record.sourceSubmissionId === "string" ? record.sourceSubmissionId : null,
    summary: record.summary,
    inputKind: record.inputKind,
    activitySummary: typeof record.activitySummary === "string" ? record.activitySummary : null,
    changes,
    status: record.status,
    provider: typeof record.provider === "string" ? record.provider : null,
    model: typeof record.model === "string" ? record.model : null,
    metadata: record.metadata && typeof record.metadata === "object" && !Array.isArray(record.metadata)
      ? record.metadata as Record<string, unknown>
      : {},
    createdAt: record.createdAt,
    confirmedAt: typeof record.confirmedAt === "string" ? record.confirmedAt : null,
  };
}

function normalizeMatchFeedback(value: unknown): PortfolioMatchFeedback | null {
  const record = asRecord(value);
  if (
    typeof record.id !== "string"
    || typeof record.sourcePortalId !== "string"
    || typeof record.targetPortalId !== "string"
    || typeof record.updatedAt !== "string"
  ) {
    return null;
  }

  return {
    id: record.id,
    sourcePortalId: record.sourcePortalId,
    targetPortalId: record.targetPortalId,
    targetFounderName: typeof record.targetFounderName === "string" ? record.targetFounderName : null,
    targetStartupName: typeof record.targetStartupName === "string" ? record.targetStartupName : null,
    acceptedAt: typeof record.acceptedAt === "string" ? record.acceptedAt : null,
    repliedAt: typeof record.repliedAt === "string" ? record.repliedAt : null,
    metAt: typeof record.metAt === "string" ? record.metAt : null,
    usefulAt: typeof record.usefulAt === "string" ? record.usefulAt : null,
    notUsefulAt: typeof record.notUsefulAt === "string" ? record.notUsefulAt : null,
    updatedAt: record.updatedAt,
    note: typeof record.note === "string" ? record.note : null,
  };
}

export function createEmptyPortfolioStoredState(): PortfolioStoredState {
  return {
    updatedAt: null,
    provenance: {},
    latestActivity: [],
    contextSubmissions: [],
    proposals: [],
    matchFeedback: [],
    documentProcessing: {},
  };
}

export function buildPortfolioDocumentProcessingKey(fileRef: string) {
  return fileRef.trim().toLowerCase();
}

export function normalizePortfolioStoredState(value: unknown): PortfolioStoredState | null {
  const record = asRecord(value);
  const provenanceRecord = asRecord(record.provenance);
  const latestActivity = Array.isArray(record.latestActivity)
    ? record.latestActivity.map((item) => normalizeActivityItem(item)).filter((item): item is PortfolioActivityItem => Boolean(item))
    : [];
  const contextSubmissions = Array.isArray(record.contextSubmissions)
    ? record.contextSubmissions
      .map((item) => normalizeContextSubmission(item))
      .filter((item): item is PortfolioContextSubmission => Boolean(item))
    : [];
  const proposals = Array.isArray(record.proposals)
    ? record.proposals
      .map((item) => normalizeProposal(item))
      .filter((item): item is PortfolioEnrichmentProposal => Boolean(item))
    : [];
  const matchFeedback = Array.isArray(record.matchFeedback)
    ? record.matchFeedback
      .map((item) => normalizeMatchFeedback(item))
      .filter((item): item is PortfolioMatchFeedback => Boolean(item))
    : [];
  const documentProcessingRecord = asRecord(record.documentProcessing);
  const documentProcessing = Object.entries(documentProcessingRecord).reduce<Record<string, PortfolioDocumentProcessingRecord>>((accumulator, [fileRef, item]) => {
    const next = normalizeDocumentProcessingRecord(item);
    const normalizedFileRef = typeof fileRef === "string" && fileRef.trim().length > 0
      ? buildPortfolioDocumentProcessingKey(fileRef)
      : null;
    if (next && normalizedFileRef) {
      accumulator[normalizedFileRef] = next;
    }
    return accumulator;
  }, {});

  const provenance = Object.entries(provenanceRecord).reduce<Record<string, PortfolioFieldProvenance>>((accumulator, [path, item]) => {
    const next = normalizeProvenance(item);
    if (next) {
      accumulator[path] = next;
    }
    return accumulator;
  }, {});
  const updatedAt = resolvePortfolioStoredStateUpdatedAt({
    explicitUpdatedAt: readString(record.updatedAt),
    provenance,
    latestActivity,
    contextSubmissions,
    proposals,
    matchFeedback,
    documentProcessing,
  });

  if (
    updatedAt === null
    && Object.keys(provenance).length === 0
    && latestActivity.length === 0
    && contextSubmissions.length === 0
    && proposals.length === 0
    && matchFeedback.length === 0
    && Object.keys(documentProcessing).length === 0
  ) {
    return null;
  }

  return {
    updatedAt,
    provenance,
    latestActivity,
    contextSubmissions,
    proposals,
    matchFeedback,
    documentProcessing,
  };
}

function isPortfolioStoredStateEmpty(state: PortfolioStoredState) {
  return state.updatedAt === null
    && Object.keys(state.provenance).length === 0
    && state.latestActivity.length === 0
    && state.contextSubmissions.length === 0
    && state.proposals.length === 0
    && state.matchFeedback.length === 0
    && Object.keys(state.documentProcessing ?? {}).length === 0;
}

export function viewerHasRequiredScopes(args: {
  viewer?: PortfolioProvenanceViewer | null;
  requiredScopes?: readonly PortfolioFieldScope[] | null;
}) {
  const requiredScopes = mergePortfolioFieldScopes(args.requiredScopes ?? []);
  if (requiredScopes.length === 0) {
    return true;
  }

  const viewerScopes = new Set(mergePortfolioFieldScopes(args.viewer?.scopes ?? []));

  return requiredScopes.every((scope) => viewerScopes.has(scope));
}

function viewerHasAccessGate(args: {
  viewer?: PortfolioProvenanceViewer | null;
  accessGate?: string | null;
}) {
  const accessGate = readString(args.accessGate);
  if (!accessGate) {
    return true;
  }

  const viewerGates = new Set(
    [...(args.viewer?.accessGates ?? [])]
      .map((gate) => readString(gate))
      .filter((gate): gate is string => Boolean(gate)),
  );

  return viewerGates.has(accessGate);
}

export function filterProvenanceForViewer(
  provenance: Record<string, PortfolioFieldProvenance>,
  viewer?: PortfolioProvenanceViewer | null,
) {
  return Object.fromEntries(
    Object.entries(provenance).filter(([path, item]) => (
      viewerHasAccessGate({
        viewer,
        accessGate: readString(item.accessGate) ?? resolvePortfolioCanonicalFieldAccessGate(path),
      })
      && (
        !isPortfolioFieldCurrentlyGated({ provenance: item })
        || viewerHasRequiredScopes({
          viewer,
          requiredScopes: item.requiredScopes,
        })
      )
    )),
  );
}

function readStoredGatedTrustTier(metadata: unknown) {
  return readPortfolioSourceTrustTier(asRecord(metadata).sourceTrustTier, null);
}

function readStoredGatedRequiredScopes(metadata: unknown) {
  return readPortfolioFieldScopeArray(asRecord(metadata).requiredScopes);
}

function readStoredGatedAccessGate(metadata: unknown) {
  return readString(asRecord(metadata).accessGate);
}

export function filterPortfolioStoredStateForViewer(args: {
  storedState?: PortfolioStoredState | null;
  viewer?: PortfolioProvenanceViewer | null;
}) : PortfolioStoredState | null {
  const storedState = normalizePortfolioStoredState(args.storedState) ?? null;
  if (!storedState) {
    return null;
  }

  const filteredProposals = storedState.proposals.filter((proposal) => (
    viewerHasAccessGate({
      viewer: args.viewer,
      accessGate: readStoredGatedAccessGate(proposal.metadata),
    })
    && (
      readStoredGatedTrustTier(proposal.metadata) !== "stored_gated"
      || viewerHasRequiredScopes({
        viewer: args.viewer,
        requiredScopes: readStoredGatedRequiredScopes(proposal.metadata),
      })
    )
  ));
  const allowedProposalIds = new Set(filteredProposals.map((proposal) => proposal.id));
  const proposalBySubmissionId = new Map(
    storedState.proposals
      .filter((proposal) => typeof proposal.sourceSubmissionId === "string" && proposal.sourceSubmissionId.length > 0)
      .map((proposal) => [proposal.sourceSubmissionId as string, proposal] as const),
  );
  const filteredSubmissions = storedState.contextSubmissions.filter((submission) => {
    if (
      !viewerHasAccessGate({
        viewer: args.viewer,
        accessGate: readStoredGatedAccessGate(submission.metadata),
      })
      || (
        readStoredGatedTrustTier(submission.metadata) === "stored_gated"
        && !viewerHasRequiredScopes({
          viewer: args.viewer,
          requiredScopes: readStoredGatedRequiredScopes(submission.metadata),
        })
      )
    ) {
      return false;
    }

    const linkedProposal = proposalBySubmissionId.get(submission.id) ?? null;
    return !linkedProposal || allowedProposalIds.has(linkedProposal.id);
  });
  const filteredState = {
    updatedAt: storedState.updatedAt ?? null,
    provenance: filterProvenanceForViewer(storedState.provenance, args.viewer),
    latestActivity: storedState.latestActivity.filter((item) => (
      viewerHasAccessGate({
        viewer: args.viewer,
        accessGate: readString(item.accessGate),
      })
      && (
        item.trustTier !== "stored_gated"
        || viewerHasRequiredScopes({
          viewer: args.viewer,
          requiredScopes: item.requiredScopes,
        })
      )
    )),
    contextSubmissions: filteredSubmissions,
    proposals: filteredProposals,
    matchFeedback: storedState.matchFeedback,
    documentProcessing: storedState.documentProcessing ?? {},
  } satisfies PortfolioStoredState;

  return isPortfolioStoredStateEmpty(filteredState)
    ? null
    : filteredState;
}

export function extractGatedPortfolioStoredState(
  storedState?: PortfolioStoredState | null,
) : PortfolioStoredState | null {
  const resolved = storedState ?? null;
  if (!resolved) {
    return null;
  }

  const gatedProposals = resolved.proposals.filter((proposal) => (
    readStoredGatedTrustTier(proposal.metadata) === "stored_gated"
    || Boolean(readStoredGatedAccessGate(proposal.metadata))
  ));
  const gatedProposalIds = new Set(gatedProposals.map((proposal) => proposal.id));
  const proposalBySubmissionId = new Map(
    resolved.proposals
      .filter((proposal) => typeof proposal.sourceSubmissionId === "string" && proposal.sourceSubmissionId.length > 0)
      .map((proposal) => [proposal.sourceSubmissionId as string, proposal] as const),
  );
  const gatedSubmissions = resolved.contextSubmissions.filter((submission) => {
    const linkedProposal = proposalBySubmissionId.get(submission.id) ?? null;
    return Boolean(readStoredGatedAccessGate(submission.metadata))
      || readStoredGatedTrustTier(submission.metadata) === "stored_gated"
      || (linkedProposal ? gatedProposalIds.has(linkedProposal.id) : false);
  });
  const gatedState = {
    updatedAt: resolved.updatedAt ?? null,
    provenance: Object.fromEntries(
      Object.entries(resolved.provenance).filter(([path, item]) => (
        Boolean(readString(item.accessGate) ?? resolvePortfolioCanonicalFieldAccessGate(path))
        || item.trustTier === "stored_gated"
      )),
    ),
    latestActivity: resolved.latestActivity.filter((item) => (
      Boolean(readString(item.accessGate)) || item.trustTier === "stored_gated"
    )),
    contextSubmissions: gatedSubmissions,
    proposals: gatedProposals,
    matchFeedback: [],
    documentProcessing: {},
  } satisfies PortfolioStoredState;

  return isPortfolioStoredStateEmpty(gatedState)
    ? null
    : gatedState;
}

function buildMatchFeedbackId(args: {
  sourcePortalId: string;
  targetPortalId: string;
}) {
  return `${args.sourcePortalId}:${args.targetPortalId}`;
}

function buildPortfolioMatchFeedbackSummary(args: {
  outcome: PortfolioMatchOutcome;
  founderName: string | null;
  startupName: string | null;
}) {
  const counterparty = args.founderName && args.startupName
    ? `${args.founderName} at ${args.startupName}`
    : args.founderName
      ? args.founderName
      : args.startupName
        ? args.startupName
        : "this founder match";

  switch (args.outcome) {
    case "accepted":
      return `Founder accepted an intro with ${counterparty}.`;
    case "replied":
      return `Founder got a reply from ${counterparty}.`;
    case "met":
      return `Founder met with ${counterparty}.`;
    case "useful":
      return `Founder marked the match with ${counterparty} as useful.`;
    default:
      return `Founder marked the match with ${counterparty} as not useful.`;
  }
}

export function defaultPortfolioSourceForCanonicalPath(path: string): PortfolioMutationSource {
  if (path.startsWith("meta.")) return "controller_context";
  if (path === "program.cohort") return "accelerator_intake";
  return "founder_intake";
}

export function getPortfolioFieldProvenance(args: {
  storedState?: PortfolioStoredState | null;
  path: string;
}): PortfolioFieldProvenance {
  const storedState = args.storedState ?? null;
  const existing = storedState?.provenance[args.path] ?? null;
  if (existing) {
    return {
      ...existing,
      trustTier: readPortfolioSourceTrustTier(existing.trustTier, resolvePortfolioSourceTrustTier(existing.source))
        ?? resolvePortfolioSourceTrustTier(existing.source),
      accessGate: readString(existing.accessGate) ?? resolvePortfolioCanonicalFieldAccessGate(args.path),
      requiredScopes: mergePortfolioFieldScopes(existing.requiredScopes),
    };
  }

  const accessGate = resolvePortfolioCanonicalFieldAccessGate(args.path);
  return {
    source: defaultPortfolioSourceForCanonicalPath(args.path),
    trustTier: resolvePortfolioSourceTrustTier(defaultPortfolioSourceForCanonicalPath(args.path)),
    accessGate,
    requiredScopes: [],
    updatedAt: null,
    gatedReason: null,
    gatedAt: null,
    lastValueHash: null,
    ungatedAt: null,
    ungatedUntil: null,
    ungatedReason: null,
    conflictFlag: null,
    conflictUpdatedAt: null,
  };
}

export function applyPortfolioStoredStateMutation(args: {
  storedState?: PortfolioStoredState | null;
  source: PortfolioMutationSource;
  changedCanonicalPaths: readonly string[];
  operatorOverrideCanonicalPaths?: readonly string[];
  at: string;
  summary?: string | null;
  widgetId?: FounderEditableWidgetId | null;
}) {
  const previous = args.storedState ?? createEmptyPortfolioStoredState();
  const nextProvenance = { ...previous.provenance };
  const operatorOverridePathSet = new Set(args.operatorOverrideCanonicalPaths ?? []);

  for (const path of args.changedCanonicalPaths) {
    if (!path) continue;
    const previousProvenance = previous.provenance[path];
    const accessGate = resolvePortfolioCanonicalFieldAccessGate(path);
    const shouldSetOperatorOverride = operatorOverridePathSet.has(path);
    const shouldPreserveOperatorOverride = !shouldSetOperatorOverride
      && (args.source === "operator_update" || args.source === "ai_enrichment")
      && previousProvenance?.conflictFlag === "operator_override";
    nextProvenance[path] = {
      source: args.source,
      trustTier: resolvePortfolioSourceTrustTier(args.source),
      accessGate,
      requiredScopes: [],
      updatedAt: args.at,
      eventId: previousProvenance?.eventId ?? null,
      confidence: previousProvenance?.confidence ?? null,
      gatedReason: null,
      gatedAt: null,
      lastValueHash: null,
      ungatedAt: null,
      ungatedUntil: null,
      ungatedReason: null,
      conflictFlag: shouldSetOperatorOverride || shouldPreserveOperatorOverride
        ? "operator_override"
        : null,
      conflictUpdatedAt: shouldSetOperatorOverride
        ? args.at
        : shouldPreserveOperatorOverride
          ? previousProvenance?.conflictUpdatedAt ?? previousProvenance?.updatedAt ?? null
          : null,
    };
  }

  const summary = typeof args.summary === "string" && args.summary.trim().length > 0
    ? args.summary.trim()
    : null;
  const nextActivity = summary
    ? [
        {
          summary,
          at: args.at,
          source: args.source,
          trustTier: resolvePortfolioSourceTrustTier(args.source),
          requiredScopes: [],
          widgetId: args.widgetId ?? null,
        } satisfies PortfolioActivityItem,
        ...previous.latestActivity,
      ].slice(0, 12)
    : previous.latestActivity;

  return {
    updatedAt: args.at,
    provenance: nextProvenance,
    latestActivity: nextActivity,
    contextSubmissions: previous.contextSubmissions,
    proposals: previous.proposals,
    matchFeedback: previous.matchFeedback,
    documentProcessing: previous.documentProcessing ?? {},
  } satisfies PortfolioStoredState;
}

export function applyPortfolioDocumentProcessingMutation(args: {
  storedState?: PortfolioStoredState | null;
  fileRef: string;
  status: PortfolioDocumentProcessingStatus;
  updatedAt?: string | null;
  processedAt?: string | null;
  chunkCount?: number | null;
  contentHash?: string | null;
  contextId?: string | null;
  error?: string | null;
  contentType?: string | null;
  sourceKind?: "pdf" | "html" | "text" | "unsupported" | null;
  label?: string | null;
  portalGroup?: AcceleratorDocumentPortalGroup | null;
  documentClassification?: FounderDocumentClassification | null;
  policy?: PublicRuntimeDocumentPolicyState | null;
}) {
  const previous = args.storedState ?? createEmptyPortfolioStoredState();
  const key = buildPortfolioDocumentProcessingKey(args.fileRef);
  const current = previous.documentProcessing?.[key] ?? null;

  return {
    updatedAt: args.updatedAt ?? args.processedAt ?? previous.updatedAt ?? null,
    provenance: previous.provenance,
    latestActivity: previous.latestActivity,
    contextSubmissions: previous.contextSubmissions,
    proposals: previous.proposals,
    matchFeedback: previous.matchFeedback,
    documentProcessing: {
      ...(previous.documentProcessing ?? {}),
      [key]: {
        status: args.status,
        processedAt: args.processedAt ?? current?.processedAt ?? null,
        chunkCount: typeof args.chunkCount === "number" && Number.isFinite(args.chunkCount)
          ? args.chunkCount
          : current?.chunkCount ?? null,
        contentHash: args.contentHash ?? current?.contentHash ?? null,
        contextId: args.contextId ?? current?.contextId ?? null,
        error: args.error ?? current?.error ?? null,
        contentType: args.contentType ?? current?.contentType ?? null,
        sourceKind: args.sourceKind ?? current?.sourceKind ?? null,
        label: args.label ?? current?.label ?? null,
        portalGroup: args.portalGroup ?? current?.portalGroup ?? null,
        documentClassification: args.documentClassification ?? current?.documentClassification ?? null,
        policy: args.policy ?? current?.policy ?? null,
        ...serializePublicRuntimeDocumentPolicyState(args.policy ?? current?.policy ?? null),
      },
    },
  } satisfies PortfolioStoredState;
}

export function removePortfolioDocumentProcessingMutation(args: {
  storedState?: PortfolioStoredState | null;
  fileRefs: readonly string[];
  updatedAt?: string | null;
}) {
  const previous = args.storedState ?? createEmptyPortfolioStoredState();
  const existing = previous.documentProcessing ?? {};

  if (args.fileRefs.length === 0 || Object.keys(existing).length === 0) {
    return {
      updatedAt: args.updatedAt ?? previous.updatedAt ?? null,
      provenance: previous.provenance,
      latestActivity: previous.latestActivity,
      contextSubmissions: previous.contextSubmissions,
      proposals: previous.proposals,
      matchFeedback: previous.matchFeedback,
      documentProcessing: existing,
    } satisfies PortfolioStoredState;
  }

  const removalKeys = new Set(
    args.fileRefs
      .map((fileRef) => buildPortfolioDocumentProcessingKey(fileRef))
      .filter((fileRef) => fileRef.length > 0),
  );

  const nextDocumentProcessing = Object.fromEntries(
    Object.entries(existing).filter(([key]) => !removalKeys.has(key)),
  );

  return {
    updatedAt: args.updatedAt ?? previous.updatedAt ?? null,
    provenance: previous.provenance,
    latestActivity: previous.latestActivity,
    contextSubmissions: previous.contextSubmissions,
    proposals: previous.proposals,
    matchFeedback: previous.matchFeedback,
    documentProcessing: nextDocumentProcessing,
  } satisfies PortfolioStoredState;
}

export function applyPortfolioMatchFeedbackMutation(args: {
  storedState?: PortfolioStoredState | null;
  sourcePortalId: string;
  targetPortalId: string;
  targetFounderName?: string | null;
  targetStartupName?: string | null;
  outcome: PortfolioMatchOutcome;
  at: string;
  note?: string | null;
}) {
  const previous = args.storedState ?? createEmptyPortfolioStoredState();
  const feedbackId = buildMatchFeedbackId({
    sourcePortalId: args.sourcePortalId,
    targetPortalId: args.targetPortalId,
  });
  const current = previous.matchFeedback.find((item) => item.id === feedbackId) ?? null;
  const nextFeedback = {
    id: feedbackId,
    sourcePortalId: args.sourcePortalId,
    targetPortalId: args.targetPortalId,
    targetFounderName: args.targetFounderName ?? current?.targetFounderName ?? null,
    targetStartupName: args.targetStartupName ?? current?.targetStartupName ?? null,
    acceptedAt: args.outcome === "accepted" ? args.at : current?.acceptedAt ?? null,
    repliedAt: args.outcome === "replied" ? args.at : current?.repliedAt ?? null,
    metAt: args.outcome === "met" ? args.at : current?.metAt ?? null,
    usefulAt: args.outcome === "useful" ? args.at : args.outcome === "not_useful" ? null : current?.usefulAt ?? null,
    notUsefulAt: args.outcome === "not_useful" ? args.at : args.outcome === "useful" ? null : current?.notUsefulAt ?? null,
    updatedAt: args.at,
    note: typeof args.note === "string" && args.note.trim().length > 0 ? args.note.trim() : current?.note ?? null,
  } satisfies PortfolioMatchFeedback;
  const summary = buildPortfolioMatchFeedbackSummary({
    outcome: args.outcome,
    founderName: nextFeedback.targetFounderName,
    startupName: nextFeedback.targetStartupName,
  });

  return {
    updatedAt: args.at,
    provenance: previous.provenance,
    latestActivity: [
      {
        summary,
        at: args.at,
        source: "client_interaction",
        widgetId: null,
      } satisfies PortfolioActivityItem,
      ...previous.latestActivity,
    ].slice(0, 12),
    contextSubmissions: previous.contextSubmissions,
    proposals: previous.proposals,
    matchFeedback: [
      nextFeedback,
      ...previous.matchFeedback.filter((item) => item.id !== nextFeedback.id),
    ].slice(0, 32),
    documentProcessing: previous.documentProcessing ?? {},
  } satisfies PortfolioStoredState;
}

export function getPortfolioMatchFeedback(args: {
  storedState?: PortfolioStoredState | null;
  sourcePortalId: string;
  targetPortalId: string;
}) {
  const feedbackId = buildMatchFeedbackId({
    sourcePortalId: args.sourcePortalId,
    targetPortalId: args.targetPortalId,
  });

  return (args.storedState ?? createEmptyPortfolioStoredState()).matchFeedback.find((item) => item.id === feedbackId) ?? null;
}
