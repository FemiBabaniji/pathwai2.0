import type {
  PortfolioEnrichmentProposalStatus,
  PortfolioFounderRequestPurpose,
  PortfolioFounderRequestStatus,
} from "@/lib/accelerator/portfolio/schema";

export type FounderRequestLifecycleState = {
  status: PortfolioFounderRequestStatus;
  dueAt: string | null;
  fulfilledBy:
    | "portal_ready"
    | "questionnaire_response"
    | "publishable_proposal"
    | "context_submission"
    | "pending";
  reviewRequired: boolean;
};

function isPublishableProposalPending(status: PortfolioEnrichmentProposalStatus | null | undefined) {
  return status === "proposed" || status === "edited";
}

export function resolveFounderRequestLifecycleState(args: {
  purpose: PortfolioFounderRequestPurpose;
  dueAt: string | null;
  latestQuestionnaireResponse?: unknown;
  matchedSubmissionId?: string | null;
  publishableProposalStatus?: PortfolioEnrichmentProposalStatus | null;
  now?: number;
}): FounderRequestLifecycleState {
  const now = args.now ?? Date.now();
  const dueAt = args.dueAt;

  if (args.purpose === "portal_ready") {
    return {
      status: "done",
      dueAt,
      fulfilledBy: "portal_ready",
      reviewRequired: false,
    };
  }

  if (args.latestQuestionnaireResponse) {
    return {
      status: "done",
      dueAt,
      fulfilledBy: "questionnaire_response",
      reviewRequired: false,
    };
  }

  if (args.publishableProposalStatus) {
    const reviewRequired = isPublishableProposalPending(args.publishableProposalStatus);
    return {
      status: reviewRequired ? "review_needed" : "done",
      dueAt,
      fulfilledBy: "publishable_proposal",
      reviewRequired,
    };
  }

  if (args.matchedSubmissionId) {
    return {
      status: "submitted",
      dueAt,
      fulfilledBy: "context_submission",
      reviewRequired: false,
    };
  }

  return {
    status: dueAt && Date.parse(dueAt) <= now ? "due" : "requested",
    dueAt,
    fulfilledBy: "pending",
    reviewRequired: false,
  };
}
