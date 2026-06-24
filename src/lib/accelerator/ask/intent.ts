import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import type {
  AskIntentResolution,
} from "./types";
import {
  buildContext,
  buildResolution,
  detectSupportedIntentMatches,
  findFounderMatch,
  isFounderSummaryQuery,
  normalizeText,
  parseCampaignPurpose,
  parseCohortLabel,
  shouldUseReviewedFounderIntroRouting,
  titleFromQuery,
} from "./intent-helpers";
import { resolveSpecialDeterministicIntent } from "./intent-supported";

export function resolveAskIntent(args: {
  queryText: string;
  snapshot: OperatorWorkspaceSnapshot;
}): AskIntentResolution {
  const queryText = args.queryText.trim();
  const normalizedQuery = normalizeText(queryText);
  const founderMatch = findFounderMatch(queryText, args.snapshot);
  const cohortLabel = parseCohortLabel(
    queryText,
    args.snapshot.founderDetails.flatMap((detail) => (
      detail.record.cohort ? [detail.record.cohort] : []
    )),
  );
  const campaignPurpose = parseCampaignPurpose(queryText);
  const title = titleFromQuery(queryText);
  const context = buildContext({
    cohortLabel,
    campaignPurpose,
    founderMatch,
  });
  const matchedPortalIds = founderMatch ? [founderMatch.founderPortalId] : [];

  const specialDeterministicIntent = resolveSpecialDeterministicIntent({
    queryText,
    normalizedQuery,
    founderMatch,
    title,
    context,
    matchedPortalIds,
  });
  if (specialDeterministicIntent) {
    return specialDeterministicIntent;
  }

  const supportedMatches = detectSupportedIntentMatches({
    queryText,
    normalizedQuery,
    founderMatch,
  });
  if (supportedMatches.length > 1) {
    return buildResolution({
      queryText,
      normalizedQuery,
      intentId: supportedMatches[0] ?? "unsupported",
      status: "supported",
      routing: "agentic",
      routingReason: "The question spans multiple supported Ask intent families, so it should be handled by the reviewed planner-and-specialists path instead of a single deterministic answer builder.",
      resolutionConfidence: "low",
      title,
      reason: "The query matched multiple curated Ask intents and needs reviewed synthesis over bounded evidence.",
      context,
      matchedPortalIds,
    });
  }

  if (founderMatch && isFounderSummaryQuery(queryText)) {
    return buildResolution({
      queryText,
      normalizedQuery,
      intentId: "founder_status_summary",
      status: "supported",
      routing: "deterministic",
      routingReason: "A single founder-summary intent matched with enough confidence for the deterministic Ask engine.",
      resolutionConfidence: "high",
      title,
      context,
      matchedPortalIds,
    });
  }

  if (supportedMatches[0] === "founder_intro_opportunities") {
    const prefersReviewedRouting = shouldUseReviewedFounderIntroRouting({
      founderMatch,
      queryText,
    });
    return buildResolution({
      queryText,
      normalizedQuery,
      intentId: "founder_intro_opportunities",
      status: "supported",
      routing: prefersReviewedRouting ? "agentic" : "deterministic",
      routingReason: prefersReviewedRouting
        ? "This founder-intro question needs retrieval-first relationship ranking over the community graph instead of the canned deterministic intro list."
        : "A single founder-intro intent matched cleanly in the curated Ask registry.",
      resolutionConfidence: prefersReviewedRouting
        ? (founderMatch ? "high" : "medium")
        : "high",
      title,
      reason: prefersReviewedRouting
        ? "The query asks for specific relationship recommendations, so Ask should review structured founder-match evidence before answering."
        : null,
      context,
      matchedPortalIds,
    });
  }

  if (supportedMatches[0] === "pending_founder_responses") {
    return buildResolution({
      queryText,
      normalizedQuery,
      intentId: "pending_founder_responses",
      status: "supported",
      routing: "deterministic",
      routingReason: "A pending-response intent matched cleanly and can be answered from request delivery and response events in the operator snapshot.",
      resolutionConfidence: "high",
      title,
      context,
      matchedPortalIds,
    });
  }

  if (supportedMatches[0] === "mentor_fit_recommendations") {
    return buildResolution({
      queryText,
      normalizedQuery,
      intentId: "mentor_fit_recommendations",
      status: "supported",
      routing: "deterministic",
      routingReason: "A single mentor-fit intent matched cleanly in the curated Ask registry.",
      resolutionConfidence: founderMatch ? "high" : "medium",
      title,
      context,
      matchedPortalIds,
    });
  }

  if (supportedMatches[0] === "campaign_target_suggestions") {
    return buildResolution({
      queryText,
      normalizedQuery,
      intentId: "campaign_target_suggestions",
      status: "supported",
      routing: "deterministic",
      routingReason: "A single campaign-targeting intent matched cleanly in the curated Ask registry.",
      resolutionConfidence: "high",
      title,
      context,
      matchedPortalIds: [],
    });
  }

  if (supportedMatches[0] === "recent_portfolio_changes") {
    return buildResolution({
      queryText,
      normalizedQuery,
      intentId: "recent_portfolio_changes",
      status: "supported",
      routing: "deterministic",
      routingReason: "A single recent-changes intent matched cleanly in the curated Ask registry.",
      resolutionConfidence: "high",
      title,
      context,
      matchedPortalIds: [],
    });
  }

  if (supportedMatches[0] === "cohort_need_clusters") {
    return buildResolution({
      queryText,
      normalizedQuery,
      intentId: "cohort_need_clusters",
      status: "supported",
      routing: "deterministic",
      routingReason: "A single cohort-clusters intent matched cleanly in the curated Ask registry.",
      resolutionConfidence: "high",
      title,
      context,
      matchedPortalIds: [],
    });
  }

  if (supportedMatches[0] === "low_signal_founders") {
    return buildResolution({
      queryText,
      normalizedQuery,
      intentId: "low_signal_founders",
      status: "supported",
      routing: "deterministic",
      routingReason: "A single low-signal intent matched cleanly in the curated Ask registry.",
      resolutionConfidence: "high",
      title,
      context,
      matchedPortalIds: [],
    });
  }

  if (supportedMatches[0] === "stale_founders") {
    return buildResolution({
      queryText,
      normalizedQuery,
      intentId: "stale_founders",
      status: "supported",
      routing: "deterministic",
      routingReason: "A single stale-profile intent matched cleanly in the curated Ask registry.",
      resolutionConfidence: "high",
      title,
      context,
      matchedPortalIds: [],
    });
  }

  if (founderMatch) {
    return buildResolution({
      queryText,
      normalizedQuery,
      intentId: "founder_status_summary",
      status: "supported",
      routing: "agentic",
      routingReason: "A named founder was detected, but the question does not fit a safe deterministic template, so it should stay on the reviewed retrieval-first path.",
      resolutionConfidence: "medium",
      title,
      reason: "Named founder questions that fall outside explicit summary phrasing should be reviewed over profile, activity, and relationship evidence instead of collapsing to a canned summary.",
      context,
      matchedPortalIds,
    });
  }

  return buildResolution({
    queryText,
    normalizedQuery,
    intentId: "unsupported",
    status: "unsupported",
    routing: "agentic",
    routingReason: "The question sits outside the deterministic Ask registry and should be handled by the reviewed planner-and-specialists path.",
    resolutionConfidence: "low",
    title,
    reason: "This Ask copilot only supports curated operator questions in phase 1: stale profiles, low-signal profiles, cohort clusters, founder intros, mentor fits, campaign targets, recent changes, and founder summaries.",
    context,
    matchedPortalIds: [],
  });
}
