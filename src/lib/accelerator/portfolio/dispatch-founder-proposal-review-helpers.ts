import type { SupabaseClient } from "@supabase/supabase-js";
import { reviewAcceleratorRecordProposal } from "@/lib/accelerator/records/service";
import {
  readPortfolioContextVisibilityScope,
  type PortfolioEnrichmentProposal,
} from "./schema";

export type FounderProposalReviewAction = "save_edit" | "confirm" | "reject" | "revert";

export type FounderProposalReviewChange = {
  draftKey: string;
  canonicalPath: string;
  proposedValue: string | null;
};

export function eventTypeForFounderProposalReviewAction(action: FounderProposalReviewAction) {
  switch (action) {
    case "save_edit":
      return "founder_ai_enrichment_edited";
    case "reject":
      return "founder_ai_enrichment_rejected";
    case "revert":
      return "founder_ai_enrichment_reverted";
    default:
      return "founder_ai_enrichment_confirmed";
  }
}

export function ensureFounderProposalActionAllowed(action: FounderProposalReviewAction, status: string) {
  if (action === "confirm" && (status === "rejected" || status === "reverted")) {
    throw new Error("This proposal can no longer be confirmed");
  }

  if (action === "save_edit" && (status === "confirmed" || status === "rejected" || status === "reverted")) {
    throw new Error("This proposal can no longer be edited");
  }

  if (action === "reject" && (status === "confirmed" || status === "rejected" || status === "reverted")) {
    throw new Error("This proposal can no longer be rejected");
  }

  if (action === "revert" && status !== "confirmed") {
    throw new Error("Only confirmed proposals can be reverted");
  }
}

export function ensureFounderProposalScopeAllowsAction(
  action: FounderProposalReviewAction,
  proposal: PortfolioEnrichmentProposal,
) {
  const visibilityScope = readPortfolioContextVisibilityScope(proposal.metadata?.visibilityScope);
  if ((action === "confirm" || action === "revert") && visibilityScope !== "publishable_to_portal") {
    throw new Error("This submission is not publishable to the portal.");
  }
}

export function buildAcceleratorRecordProposalPatch(changes: readonly FounderProposalReviewChange[] | undefined) {
  const patch: Record<string, unknown> = {};

  for (const change of changes ?? []) {
    if (!change.canonicalPath) continue;
    const segments = change.canonicalPath.split(".");
    let cursor: Record<string, unknown> = patch;

    for (let index = 0; index < segments.length; index += 1) {
      const segment = segments[index]!;
      if (index === segments.length - 1) {
        cursor[segment] = change.proposedValue;
        break;
      }

      const next = cursor[segment];
      if (!next || typeof next !== "object" || Array.isArray(next)) {
        cursor[segment] = {};
      }
      cursor = cursor[segment] as Record<string, unknown>;
    }
  }

  return patch;
}

export async function syncAcceleratorRecordProposalReview(args: {
  db: SupabaseClient;
  tenantId: string;
  proposalId: string;
  action: FounderProposalReviewAction;
  actorId: string;
  changes?: readonly FounderProposalReviewChange[];
}) {
  try {
    await reviewAcceleratorRecordProposal({
      db: args.db,
      tenantId: args.tenantId,
      proposalId: args.proposalId,
      decision: {
        action: args.action,
        actorUserId: args.actorId,
        approvedPatchJson: args.action === "save_edit" && (args.changes?.length ?? 0) > 0
          ? buildAcceleratorRecordProposalPatch(args.changes)
          : null,
      },
    });
  } catch (error) {
    console.error("[dispatch-founder-proposal-review] records review sync failed:", error);
  }
}

export function buildFounderProposalPersistBackgroundJob(args: {
  tenantId: string;
  portalId: string;
  proposalId: string;
  updatedAt: string;
  action: FounderProposalReviewAction;
}) {
  const eventType = eventTypeForFounderProposalReviewAction(args.action);

  return {
    jobType: "accelerator.proposal.persist" as const,
    payload: {
      tenantId: args.tenantId,
      portalId: args.portalId,
      proposalId: args.proposalId,
      reason: eventType,
      triggerEventType: eventType,
    },
    tenantId: args.tenantId,
    idempotencyKey: `accelerator.proposal.persist:${args.portalId}:${args.proposalId}:${args.updatedAt}:${eventType}`,
  };
}

export function buildAnalyticsHealthRefreshBackgroundJob(args: {
  tenantId: string;
  portalId: string;
  updatedAt: string;
  action: FounderProposalReviewAction;
}) {
  const eventType = eventTypeForFounderProposalReviewAction(args.action);

  return {
    jobType: "accelerator.analytics-health.refresh" as const,
    payload: {
      tenantId: args.tenantId,
      portalId: args.portalId,
      reason: eventType,
      triggerEventType: eventType,
    },
    tenantId: args.tenantId,
    idempotencyKey: `accelerator.analytics-health.refresh:${args.portalId}:${args.updatedAt}:${eventType}`,
  };
}

export function buildFounderProposalReviewEventPayload(args: {
  proposal: PortfolioEnrichmentProposal;
  trustPolicy: unknown;
  changedCanonicalPaths?: readonly string[];
  founderName?: string | null;
  startupName?: string | null;
}) {
  return {
    proposalId: args.proposal.id,
    sourceSubmissionId: args.proposal.sourceSubmissionId,
    widgetIds: args.proposal.widgetIds,
    inputKind: args.proposal.inputKind,
    summary: args.proposal.summary,
    activitySummary: args.proposal.activitySummary ?? null,
    changes: args.proposal.changes,
    status: args.proposal.status,
    metadata: args.proposal.metadata ?? {},
    trustPolicy: args.trustPolicy,
    ...(args.changedCanonicalPaths ? { changedCanonicalPaths: args.changedCanonicalPaths } : {}),
    ...(typeof args.founderName !== "undefined" ? { founderName: args.founderName } : {}),
    ...(typeof args.startupName !== "undefined" ? { startupName: args.startupName } : {}),
  };
}
