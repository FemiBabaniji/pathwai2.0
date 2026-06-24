import type {
  FounderEditableWidgetId,
  FounderProfileDraft,
} from "@/lib/accelerator/founder-profile-draft";
import type {
  PortfolioContextSubmission,
  PortfolioContextSubmissionActorType,
  PortfolioActivityItem,
  PortfolioEnrichmentProposal,
  PortfolioEnrichmentProposalChange,
} from "./schema";
import { readPortfolioFieldScopeArray } from "./field-scopes";
import {
  createEmptyPortfolioStoredState,
  hashPortfolioGatedValue,
  type PortfolioStoredState,
} from "./provenance";
import { FOUNDER_DRAFT_KEY_TO_CANONICAL_PATHS } from "./reducer";
import {
  readPortfolioSourceTrustTier,
  resolvePortfolioSourceTrustTier,
} from "./source-policy";
import {
  buildContextSubmissionActivitySummary,
  buildProposalSummary,
  buildUpdateActivitySummary,
  draftValueChanged,
  filterAiEnrichmentDraftUpdates,
  isAiEnrichmentWidgetId,
  normalizeStringValue,
  resolveProposalWidgetIdsForDraftKeys,
  unique,
} from "./contextualization-helpers";

function readMeaningfulMetadataString(value: unknown) {
  return typeof value === "string"
    ? normalizeStringValue(value)
    : null;
}

function readGatedReason(args: {
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal;
}) {
  return readMeaningfulMetadataString(args.proposal.metadata?.gatedReason)
    ?? readMeaningfulMetadataString(args.submission.metadata?.gatedReason)
    ?? readMeaningfulMetadataString(args.submission.metadata?.reason)
    ?? null;
}

export function buildPortfolioContextSubmission(args: {
  portalId: string;
  actorId: string | null;
  actorType: PortfolioContextSubmissionActorType;
  kind: PortfolioContextSubmission["kind"];
  widgetId?: FounderEditableWidgetId | null;
  text?: string | null;
  fileRef?: string | null;
  metadata?: Record<string, unknown>;
  at?: string | null;
}) : PortfolioContextSubmission {
  return {
    id: crypto.randomUUID(),
    portalId: args.portalId,
    actorId: args.actorId,
    actorType: args.actorType,
    kind: args.kind,
    widgetId: args.widgetId ?? null,
    text: normalizeStringValue(args.text),
    fileRef: normalizeStringValue(args.fileRef),
    metadata: args.metadata ?? {},
    createdAt: args.at ?? new Date().toISOString(),
  };
}

export function buildPortfolioEnrichmentProposal(args: {
  portalId: string;
  submission: PortfolioContextSubmission;
  currentDraft: FounderProfileDraft;
  updates: Partial<FounderProfileDraft>;
  provider?: string | null;
  model?: string | null;
  metadata?: Record<string, unknown>;
}) : PortfolioEnrichmentProposal {
  const filteredUpdates = filterAiEnrichmentDraftUpdates(args.updates);
  const changeEntries = Object.entries(filteredUpdates)
    .flatMap(([draftKey, proposedValue]) => (
      typeof proposedValue === "string"
        ? [[draftKey as keyof FounderProfileDraft, proposedValue] as const]
        : []
    ))
    .sort(([left], [right]) => left.localeCompare(right));

  const changes = changeEntries.flatMap(([draftKey, proposedValue]) => {
    const previousValue = args.currentDraft[draftKey];
    const previousText = typeof previousValue === "string" ? previousValue : null;
    if (!draftValueChanged(previousText ?? "", proposedValue)) return [];

    return (FOUNDER_DRAFT_KEY_TO_CANONICAL_PATHS[draftKey] ?? [])
      .map((canonicalPath) => ({
        draftKey,
        canonicalPath,
        widgetId: resolveProposalWidgetIdsForDraftKeys([draftKey])[0] ?? args.submission.widgetId ?? null,
        previousValue: normalizeStringValue(previousText),
        proposedValue: normalizeStringValue(proposedValue),
      } satisfies PortfolioEnrichmentProposalChange));
  });
  const widgetIds = unique([
    ...(args.submission.widgetId && isAiEnrichmentWidgetId(args.submission.widgetId) ? [args.submission.widgetId] : []),
    ...resolveProposalWidgetIdsForDraftKeys(changeEntries.map(([draftKey]) => draftKey)),
  ]);

  return {
    id: crypto.randomUUID(),
    portalId: args.portalId,
    widgetIds,
    sourceSubmissionId: args.submission.id,
    summary: buildProposalSummary({
      widgetIds,
      changeCount: changes.length,
      kind: args.submission.kind,
    }),
    inputKind: args.submission.kind,
    activitySummary: args.submission.kind === "update"
      ? buildUpdateActivitySummary(args.submission.text)
      : null,
    changes,
    status: "proposed",
    provider: args.provider ?? null,
    model: args.model ?? null,
    metadata: args.metadata ?? {},
    createdAt: args.submission.createdAt,
    confirmedAt: null,
  };
}

export function applyPortfolioContextualizationState(args: {
  storedState?: PortfolioStoredState | null;
  submission: PortfolioContextSubmission;
  proposal: PortfolioEnrichmentProposal;
}) : PortfolioStoredState {
  const previous = args.storedState ?? createEmptyPortfolioStoredState();
  const activityWidgetId = args.submission.widgetId ?? args.proposal.widgetIds[0] ?? null;
  const proposalTrustTier = readPortfolioSourceTrustTier(
    args.proposal.metadata?.sourceTrustTier,
    resolvePortfolioSourceTrustTier("founder_portal_update"),
  ) ?? resolvePortfolioSourceTrustTier("founder_portal_update");
  const requiredScopes = readPortfolioFieldScopeArray(args.proposal.metadata?.requiredScopes);
  const accessGate = readMeaningfulMetadataString(args.proposal.metadata?.accessGate);
  const nextProvenance = { ...previous.provenance };

  if (proposalTrustTier === "stored_gated") {
    const gatedReason = readGatedReason({
      submission: args.submission,
      proposal: args.proposal,
    });
    for (const change of args.proposal.changes) {
      if (!change.canonicalPath) continue;
      nextProvenance[change.canonicalPath] = {
        source: "ai_enrichment",
        trustTier: "stored_gated",
        accessGate,
        requiredScopes,
        updatedAt: args.submission.createdAt,
        confidence: null,
        eventId: null,
        gatedReason,
        gatedAt: args.submission.createdAt,
        lastValueHash: hashPortfolioGatedValue(change.proposedValue ?? null),
        ungatedAt: null,
        ungatedUntil: null,
        ungatedReason: null,
        conflictFlag: null,
        conflictUpdatedAt: null,
      };
    }
  }

  const activityItem: PortfolioActivityItem = {
    summary: buildContextSubmissionActivitySummary(args),
    at: args.submission.createdAt,
    source: "founder_portal_update",
    trustTier: proposalTrustTier,
    accessGate,
    requiredScopes,
    widgetId: activityWidgetId,
  };

  return {
    updatedAt: args.submission.createdAt,
    provenance: nextProvenance,
    latestActivity: [
      activityItem,
      ...previous.latestActivity,
    ].slice(0, 12),
    contextSubmissions: [
      args.submission,
      ...previous.contextSubmissions.filter((submission) => submission.id !== args.submission.id),
    ].slice(0, 24),
    proposals: [
      args.proposal,
      ...previous.proposals.filter((proposal) => proposal.id !== args.proposal.id),
    ].slice(0, 16),
    matchFeedback: previous.matchFeedback,
    documentProcessing: previous.documentProcessing ?? {},
  };
}
