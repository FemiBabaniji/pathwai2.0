import type {
  FounderEditableWidgetId,
  FounderProfileDraft,
} from "@/lib/accelerator/founder-profile-draft";
import { summarizeFounderWidgetLabel } from "@/lib/accelerator/founder-profile-draft";
import type {
  PortfolioEnrichmentProposal,
  PortfolioEnrichmentProposalChange,
} from "./schema";
import { createEmptyPortfolioStoredState, type PortfolioStoredState } from "./provenance";
import {
  buildProposalSummary,
  normalizeStringValue,
} from "./contextualization-helpers";

function buildProposalChangeMap(changes: readonly PortfolioEnrichmentProposalChange[]) {
  return new Map(changes.map((change) => [`${change.draftKey}:${change.canonicalPath}`, change]));
}

export function getPortfolioProposalById(args: {
  storedState?: PortfolioStoredState | null;
  proposalId: string;
}) {
  return (args.storedState ?? createEmptyPortfolioStoredState()).proposals.find((proposal) => proposal.id === args.proposalId) ?? null;
}

export function buildFounderDraftUpdatesFromProposal(args: {
  proposal: PortfolioEnrichmentProposal;
  mode: "proposed" | "reverted";
}) : Partial<FounderProfileDraft> {
  const next: Partial<FounderProfileDraft> = {};

  for (const change of args.proposal.changes) {
    const value = args.mode === "reverted" ? change.previousValue : change.proposedValue;
    Object.assign(next, { [change.draftKey]: value ?? "" });
  }

  return next;
}

export function buildPortfolioProposalMutationSummary(args: {
  proposal: PortfolioEnrichmentProposal;
  action: "confirm" | "revert";
}) {
  if (args.action === "confirm" && args.proposal.inputKind === "update" && args.proposal.activitySummary) {
    return args.proposal.activitySummary;
  }

  const widgetLabels = args.proposal.widgetIds.map((widgetId) => summarizeFounderWidgetLabel(widgetId));
  const label = widgetLabels[0] ?? "founder profile";
  if (args.action === "revert") {
    return `Founder reverted AI proposal for ${label}.`;
  }

  if (widgetLabels.length > 1) {
    return `Founder confirmed AI proposal across ${widgetLabels.length} widgets.`;
  }

  return `Founder confirmed AI proposal for ${label}.`;
}

export function applyPortfolioProposalReviewAction(args: {
  storedState?: PortfolioStoredState | null;
  proposalId: string;
  action: "save_edit" | "confirm" | "reject" | "revert";
  at: string;
  changes?: readonly Pick<PortfolioEnrichmentProposalChange, "draftKey" | "canonicalPath" | "proposedValue">[];
  selectedWidgetIds?: readonly FounderEditableWidgetId[];
}) {
  const previous = args.storedState ?? createEmptyPortfolioStoredState();
  const currentProposal = getPortfolioProposalById({
    storedState: previous,
    proposalId: args.proposalId,
  });

  if (!currentProposal) {
    throw new Error("Proposal not found");
  }

  const proposalChangeMap = buildProposalChangeMap(currentProposal.changes);
  const nextChanges = currentProposal.changes.map((currentChange) => {
    const incomingChange = args.changes?.find((change) => (
      change.draftKey === currentChange.draftKey
      && change.canonicalPath === currentChange.canonicalPath
    ));

    if (!incomingChange) {
      return currentChange;
    }

    const stableChange = proposalChangeMap.get(`${currentChange.draftKey}:${currentChange.canonicalPath}`) ?? currentChange;
    return {
      ...stableChange,
      proposedValue: normalizeStringValue(incomingChange.proposedValue) ?? "",
    } satisfies PortfolioEnrichmentProposalChange;
  });
  const selectedWidgetIds = args.selectedWidgetIds?.filter((widgetId, index, collection) => (
    collection.indexOf(widgetId) === index
  )) ?? [];
  const confirmedChanges = args.action === "confirm" && selectedWidgetIds.length > 0
    ? nextChanges.filter((change) => (
        change.widgetId ? selectedWidgetIds.includes(change.widgetId) : false
      ))
    : nextChanges;
  const confirmedWidgetIds = args.action === "confirm" && selectedWidgetIds.length > 0
    ? currentProposal.widgetIds.filter((widgetId) => selectedWidgetIds.includes(widgetId))
    : currentProposal.widgetIds;

  if (args.action === "confirm" && selectedWidgetIds.length > 0 && confirmedWidgetIds.length === 0) {
    throw new Error("Select at least one widget to confirm.");
  }

  const proposal = {
    ...currentProposal,
    widgetIds: confirmedWidgetIds,
    changes: confirmedChanges,
    summary:
      args.action === "confirm"
        ? buildProposalSummary({
            widgetIds: confirmedWidgetIds,
            changeCount: confirmedChanges.length,
            kind: currentProposal.inputKind,
          })
        : currentProposal.summary,
    status:
      args.action === "save_edit"
        ? "edited"
        : args.action === "reject"
          ? "rejected"
          : args.action === "revert"
            ? "reverted"
            : "confirmed",
    confirmedAt:
      args.action === "confirm"
        ? args.at
        : currentProposal.confirmedAt ?? null,
    metadata:
      args.action === "confirm" && selectedWidgetIds.length > 0 && confirmedWidgetIds.length < currentProposal.widgetIds.length
        ? {
            ...(currentProposal.metadata ?? {}),
            partialApproval: {
              confirmedWidgetIds,
              rejectedWidgetIds: currentProposal.widgetIds.filter((widgetId) => !confirmedWidgetIds.includes(widgetId)),
              reviewedAt: args.at,
            },
          }
        : currentProposal.metadata,
  } satisfies PortfolioEnrichmentProposal;

  return {
    proposal,
    nextStoredState: {
      updatedAt: args.at,
      provenance: previous.provenance,
      latestActivity: previous.latestActivity,
      contextSubmissions: previous.contextSubmissions,
      proposals: [
        proposal,
        ...previous.proposals.filter((item) => item.id !== proposal.id),
      ],
      matchFeedback: previous.matchFeedback,
      documentProcessing: previous.documentProcessing ?? {},
    } satisfies PortfolioStoredState,
  };
}
