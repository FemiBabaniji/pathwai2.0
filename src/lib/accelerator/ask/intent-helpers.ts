import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import type { FounderNotificationCampaignPurpose } from "@/lib/accelerator/notifications/founder-campaigns";
import type {
  AskIntentId,
  AskIntentResolution,
  AskResolutionConfidence,
  AskResolutionContext,
  AskRoutingDecision,
} from "./types";

export type AskFounderMatch = {
  founderPortalId: string;
  founderName: string | null;
  startupName: string | null;
  score: number;
};

export function normalizeText(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function titleFromQuery(queryText: string) {
  const trimmed = queryText.trim();
  return trimmed.length > 0 ? trimmed : "Ask";
}

const GENERIC_COHORT_FOLLOWERS = new Set([
  "all",
  "across",
  "activity",
  "changed",
  "changes",
  "currently",
  "founder",
  "founders",
  "fundraising",
  "latest",
  "month",
  "momentum",
  "need",
  "needs",
  "now",
  "overall",
  "profiles",
  "quarter",
  "recent",
  "recently",
  "right",
  "this",
  "today",
  "updates",
  "week",
  "year",
  "yesterday",
]);

const COHORT_LABEL_STOP_WORDS = new Set([
  ...GENERIC_COHORT_FOLLOWERS,
  "and",
  "at",
  "for",
  "from",
  "in",
  "of",
  "on",
  "or",
  "show",
  "that",
  "the",
  "to",
  "who",
  "which",
  "with",
]);

function normalizeCohortLookup(value: string) {
  return normalizeText(value);
}

function buildKnownCohortCandidates(label: string) {
  const normalized = normalizeCohortLookup(label);
  if (!normalized) return [];
  const candidates = new Set([normalized]);
  const cohortIndex = normalized.indexOf("cohort ");
  if (cohortIndex >= 0) {
    candidates.add(normalized.slice(cohortIndex).trim());
  }
  return [...candidates].filter((candidate) => candidate.length >= 3);
}

export function parseCohortLabel(
  queryText: string,
  knownCohortLabels: readonly string[] = [],
) {
  const normalizedQuery = normalizeText(queryText);
  const knownMatch = knownCohortLabels
    .filter((label) => label.trim().length > 0)
    .flatMap((label) => buildKnownCohortCandidates(label).map((candidate) => ({
      label,
      candidate,
    })))
    .sort((left, right) => right.candidate.length - left.candidate.length)
    .find(({ candidate }) => normalizedQuery.includes(candidate));

  if (knownMatch) {
    return knownMatch.label.trim();
  }

  const cohortMatch = /\bcohort\b/i.exec(queryText);
  if (!cohortMatch) return null;

  const afterCohort = queryText.slice(cohortMatch.index + cohortMatch[0].length);
  const tokens = afterCohort.match(/[a-z0-9][a-z0-9._-]*/gi) ?? [];
  const labelTokens: string[] = [];

  for (const token of tokens) {
    const normalized = token.toLowerCase();
    if (COHORT_LABEL_STOP_WORDS.has(normalized)) break;
    labelTokens.push(token);
    if (labelTokens.length >= 4) break;
  }

  if (labelTokens.length === 0) return null;
  if (GENERIC_COHORT_FOLLOWERS.has(labelTokens[0]!.toLowerCase())) return null;
  return labelTokens.join(" ").trim() || null;
}

export function parseCampaignPurpose(queryText: string): FounderNotificationCampaignPurpose | null {
  const normalized = normalizeText(queryText);
  if (normalized.includes("stale") || normalized.includes("outdated") || normalized.includes("low signal")) {
    return "stale_profile_nudge";
  }
  if (normalized.includes("context refresh") || normalized.includes("refresh request")) {
    return "context_refresh";
  }
  if (normalized.includes("update request") || normalized.includes("bulk update")) {
    return "update_request";
  }
  if (normalized.includes("portal ready")) {
    return "portal_ready";
  }
  return null;
}

export function findFounderMatch(queryText: string, snapshot: OperatorWorkspaceSnapshot) {
  const normalizedQuery = normalizeText(queryText);
  let bestMatch: AskFounderMatch | null = null;

  for (const detail of snapshot.founderDetails) {
    const startupName = detail.startupName.trim();
    const founderName = detail.founderName?.trim() ?? null;
    const startupKey = normalizeText(startupName);
    const founderKey = founderName ? normalizeText(founderName) : null;
    let score = 0;

    if (startupKey.length >= 3 && normalizedQuery.includes(startupKey)) {
      score = Math.max(score, startupKey.length + 4);
    }

    if (founderKey && founderKey.length >= 3 && normalizedQuery.includes(founderKey)) {
      score = Math.max(score, founderKey.length + 6);
    }

    if (score === 0) continue;
    if (!bestMatch || score > bestMatch.score) {
      bestMatch = {
        founderPortalId: detail.portalId,
        founderName,
        startupName,
        score,
      };
    }
  }

  return bestMatch;
}

export function buildContext(args: {
  cohortLabel?: string | null;
  campaignPurpose?: FounderNotificationCampaignPurpose | null;
  founderMatch?: AskFounderMatch | null;
}) {
  return {
    cohortLabel: args.cohortLabel ?? null,
    campaignPurpose: args.campaignPurpose ?? null,
    founderPortalId: args.founderMatch?.founderPortalId ?? null,
    founderName: args.founderMatch?.founderName ?? null,
    startupName: args.founderMatch?.startupName ?? null,
  } satisfies AskResolutionContext;
}

export function buildResolution(args: {
  queryText: string;
  normalizedQuery: string;
  intentId: AskIntentResolution["intentId"];
  status: AskIntentResolution["status"];
  routing: AskRoutingDecision;
  routingReason: string;
  resolutionConfidence: AskResolutionConfidence;
  title: string;
  reason?: string | null;
  context: AskResolutionContext;
  matchedPortalIds: readonly string[];
}) {
  return {
    queryText: args.queryText,
    normalizedQuery: args.normalizedQuery,
    intentId: args.intentId,
    status: args.status,
    routing: args.routing,
    routingReason: args.routingReason,
    resolutionConfidence: args.resolutionConfidence,
    title: args.title,
    reason: args.reason ?? null,
    context: args.context,
    matchedPortalIds: args.matchedPortalIds,
  } satisfies AskIntentResolution;
}

export function isFounderSummaryQuery(queryText: string) {
  return /\b(status|summary|snapshot|what's up|what is up|tell me about|about|profile)\b/i.test(queryText);
}

export function isFounderIntroQuery(queryText: string) {
  return /\b(should meet|who should .* meet|meet|intro|introduce|introductions?|connection|connections|connect|peer intro|peer match)\b/i.test(queryText);
}

export function shouldUseReviewedFounderIntroRouting(args: {
  founderMatch: AskFounderMatch | null;
  queryText: string;
}) {
  return Boolean(args.founderMatch) || /\b(should meet|who should .* meet|member|members|community|peer|connect|introduce|meet)\b/i.test(args.queryText);
}

export function detectSupportedIntentMatches(args: {
  queryText: string;
  normalizedQuery: string;
  founderMatch: AskFounderMatch | null;
}) {
  const matches: AskIntentId[] = [];
  const { queryText, normalizedQuery, founderMatch } = args;

  if (founderMatch && isFounderSummaryQuery(queryText)) {
    matches.push("founder_status_summary");
  }
  if (isFounderIntroQuery(queryText)) {
    matches.push("founder_intro_opportunities");
  }
  if (/\b(mentor fit|mentor recommendations?|mentor match|which mentor|best mentor)\b/i.test(queryText)) {
    matches.push("mentor_fit_recommendations");
  }
  if (/\b(campaign|reach out|outreach|nudge|who should we contact|who should we message|target founders)\b/i.test(queryText)) {
    matches.push("campaign_target_suggestions");
  }
  if (/\b(hasn t replied|has not replied|haven t replied|have not replied|not replied|not responded|no response|pending responses?|still waiting|hasn t answered|has not answered|not submitted)\b/i.test(normalizedQuery)) {
    matches.push("pending_founder_responses");
  }
  if (/\b(changed|recent changes|recent updates|recent activity|latest activity|what changed)\b/i.test(queryText)) {
    matches.push("recent_portfolio_changes");
  }
  if (/\b(cluster|common need|need cluster|expertise cluster|cohort needs|what themes)\b/i.test(queryText)) {
    matches.push("cohort_need_clusters");
  }
  if (/\b(low signal|sparse profile|incomplete profile|missing profile|weak profile)\b/i.test(queryText)) {
    matches.push("low_signal_founders");
  }
  if (/\b(stale|outdated|hasn t updated|has not updated|inactive founders?|no recent update|old profile)\b/i.test(normalizedQuery)) {
    matches.push("stale_founders");
  }

  return [...new Set(matches)];
}
