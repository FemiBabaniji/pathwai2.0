import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildFounderNetworkMatchesForPortal,
  type FounderNetworkMatch,
} from "@/lib/accelerator/founder-network";
import { loadOperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace/load";
import type { OperatorWorkspaceFounderDetail } from "@/lib/accelerator/operator-workspace/types";
import { buildTenantPortalPath } from "@/lib/accelerator/portal-routes";
import { searchAskRetrievalIndex } from "@/lib/accelerator/ask/retrieval";
import type { AskIntentResolution, AskRelationshipCandidate } from "@/lib/accelerator/ask/types";

export type LiveFounderMemberSuggestion = {
  confidenceLabel: "high" | "low" | "medium";
  evidenceCount: number;
  founderName: string;
  headline: string | null;
  href: string | null;
  portalSlug: string | null;
  reasons: string[];
  score: number;
  startupName: string;
  warningLabel: string | null;
};

export type LiveFounderMemberSuggestionResult = {
  message: string | null;
  source: "ask_retrieval" | "founder_network_fallback" | "none";
  status: "grounded" | "insufficient" | "not_requested";
  suggestions: LiveFounderMemberSuggestion[];
};

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildIntroResolution(args: {
  founderName: string | null;
  portalId: string;
  queryText: string;
  startupName: string;
}) {
  return {
    queryText: args.queryText,
    normalizedQuery: normalizeText(args.queryText),
    intentId: "founder_intro_opportunities",
    status: "supported",
    routing: "agentic",
    routingReason: "The live founder assistant needs founder-to-founder relationship ranking grounded in Ask retrieval evidence.",
    resolutionConfidence: "high",
    title: "Founder intro opportunities",
    reason: null,
    context: {
      founderPortalId: args.portalId,
      founderName: args.founderName,
      startupName: args.startupName,
    },
    matchedPortalIds: [args.portalId],
  } satisfies AskIntentResolution;
}

function buildSuggestionHref(portalSlug: string | null) {
  return portalSlug ? buildTenantPortalPath({ slug: portalSlug }) : null;
}

function buildConfidenceLabel(score: number): LiveFounderMemberSuggestion["confidenceLabel"] {
  if (score >= 80) return "high";
  if (score >= 60) return "medium";
  return "low";
}

function buildWarningLabel(conflictFlags: readonly string[]) {
  if (conflictFlags.includes("low_signal_profile")) {
    return "Low profile signal";
  }
  if (conflictFlags.includes("thin_support")) {
    return "Thin evidence";
  }
  return null;
}

function buildAdjustedScore(candidate: AskRelationshipCandidate) {
  return Math.max(0, candidate.score - (candidate.conflictFlags.includes("low_signal_profile") ? 8 : 0));
}

function mapAskCandidateToSuggestion(args: {
  candidate: AskRelationshipCandidate;
  detail: OperatorWorkspaceFounderDetail;
}) {
  if (args.candidate.relationKind !== "founder_intro") return null;
  if (args.candidate.targetEntityType !== "founder") return null;
  if (args.candidate.supportDocIds.length < 2) return null;
  if (args.candidate.conflictFlags.includes("thin_support")) return null;

  return {
    founderName: args.detail.founderName ?? args.detail.startupName,
    startupName: args.detail.startupName,
    headline: args.detail.headline,
    portalSlug: args.detail.portalSlug,
    href: buildSuggestionHref(args.detail.portalSlug),
    score: buildAdjustedScore(args.candidate),
    confidenceLabel: buildConfidenceLabel(buildAdjustedScore(args.candidate)),
    reasons: [...args.candidate.reasons].slice(0, 3),
    evidenceCount: args.candidate.supportDocIds.length,
    warningLabel: buildWarningLabel(args.candidate.conflictFlags),
  } satisfies LiveFounderMemberSuggestion;
}

function mapFallbackMatchToSuggestion(match: FounderNetworkMatch) {
  return {
    founderName: match.founderName,
    startupName: match.startupName,
    headline: match.summary,
    portalSlug: match.slug,
    href: buildSuggestionHref(match.slug),
    score: match.score,
    confidenceLabel: buildConfidenceLabel(match.score),
    reasons: [...match.reasons].slice(0, 3),
    evidenceCount: 0,
    warningLabel: "Fallback ranking",
  } satisfies LiveFounderMemberSuggestion;
}

function emptyResult(message: string): LiveFounderMemberSuggestionResult {
  return {
    status: "insufficient",
    source: "none",
    message,
    suggestions: [],
  };
}

export async function resolveLiveFounderMemberSuggestions(args: {
  db: SupabaseClient;
  founderPortalSlug?: string | null;
  portalId: string;
  queryText: string;
  tenantId: string;
}) : Promise<LiveFounderMemberSuggestionResult> {
  const snapshot = await loadOperatorWorkspaceSnapshot({
    db: args.db,
    tenantId: args.tenantId,
    founderProfileAuthority: "published_snapshot",
    viewer: {
      scopes: [],
      accessGates: [],
    },
  });

  const currentFounder = snapshot.founderDetails.find((detail) => (
    detail.portalId === args.portalId
    || (args.founderPortalSlug ? detail.portalSlug === args.founderPortalSlug : false)
  )) ?? null;
  if (!currentFounder) {
    return emptyResult("The current founder could not be resolved from the live tenant workspace snapshot.");
  }

  const resolution = buildIntroResolution({
    founderName: currentFounder.founderName,
    portalId: currentFounder.portalId,
    queryText: args.queryText,
    startupName: currentFounder.startupName,
  });
  const retrieval = searchAskRetrievalIndex({
    snapshot,
    resolution,
    queryText: args.queryText,
    portalIds: [currentFounder.portalId],
    limit: 14,
  });
  const founderDetailsByPortalId = new Map(snapshot.founderDetails.map((detail) => [detail.portalId, detail] as const));

  const groundedSuggestions = retrieval.bundle.relationshipCandidates
    .reduce<LiveFounderMemberSuggestion[]>((suggestions, candidate) => {
      if (
        candidate.sourceEntityId !== currentFounder.portalId
        || candidate.targetEntityType !== "founder"
        || candidate.targetEntityId === currentFounder.portalId
      ) {
        return suggestions;
      }

      const detail = founderDetailsByPortalId.get(candidate.targetEntityId) ?? null;
      if (!detail) {
        return suggestions;
      }

      const suggestion = mapAskCandidateToSuggestion({
        candidate,
        detail,
      });
      if (suggestion) {
        suggestions.push(suggestion);
      }
      return suggestions;
    }, [])
    .sort((left, right) => right.score - left.score || left.founderName.localeCompare(right.founderName))
    .slice(0, 3);

  if (groundedSuggestions.length > 0) {
    return {
      status: "grounded",
      source: "ask_retrieval",
      message: null,
      suggestions: groundedSuggestions,
    };
  }

  const fallbackSuggestions = buildFounderNetworkMatchesForPortal({
    sourcePortalId: currentFounder.portalId,
    index: snapshot.index,
    edges: snapshot.matchEdges,
    limit: 6,
  })
    .filter((match) => match.id !== currentFounder.portalId)
    .map(mapFallbackMatchToSuggestion)
    .slice(0, 3);

  if (fallbackSuggestions.length > 0) {
    return {
      status: "grounded",
      source: "founder_network_fallback",
      message: "These suggestions fall back to current founder-network matches because richer Ask-style relationship evidence was limited.",
      suggestions: fallbackSuggestions,
    };
  }

  return emptyResult("Current tenant data is too thin for a reliable member introduction recommendation. Add clearer open-to signals, support areas, or peer topics to improve matching.");
}
