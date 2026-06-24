import type { AskResolutionContext, AskIntentResolution } from "./types";
import {
  buildResolution,
  type AskFounderMatch,
} from "./intent-helpers";

export function resolveSpecialDeterministicIntent(args: {
  queryText: string;
  normalizedQuery: string;
  founderMatch: AskFounderMatch | null;
  title: string;
  context: AskResolutionContext;
  matchedPortalIds: readonly string[];
}): AskIntentResolution | null {
  const shared = {
    queryText: args.queryText,
    normalizedQuery: args.normalizedQuery,
    resolutionConfidence: args.founderMatch ? "high" : "medium",
    title: args.title,
    context: args.context,
    matchedPortalIds: args.matchedPortalIds,
  } as const;

  if (/\b(goal\s*\d+|stalling|stalled on goal)\b/i.test(args.queryText)) {
    return buildResolution({
      ...shared,
      intentId: "goal_stall_detection",
      status: "supported",
      routing: "deterministic",
      routingReason: "Program-goal questions now use a deterministic operator snapshot proxy based on stale profile freshness and active help signals.",
      reason: "Program-goal progress is approximated with bounded operator snapshot signals until normalized milestone telemetry is persisted.",
    });
  }

  if (/\b(fundraising|raising|raise|check size|round momentum|investor momentum)\b/i.test(args.queryText)) {
    return buildResolution({
      ...shared,
      intentId: "fundraising_momentum",
      status: "supported",
      routing: "deterministic",
      routingReason: "Fundraising questions map to a deterministic snapshot answer over investor-open selections, fundraising support asks, and funding context already modeled in the registry.",
      reason: "Fundraising momentum is approximated from current investor-open, fundraising-support, and funding-context signals in the founder snapshot.",
    });
  }

  if (/\b(most requested mentors?|mentor demand|requested mentors?)\b/i.test(args.queryText)) {
    return buildResolution({
      ...shared,
      intentId: "mentor_demand",
      status: "supported",
      routing: "deterministic",
      routingReason: "Mentor-demand questions map to a deterministic snapshot answer over support-area demand and currently normalized mentor supply.",
      reason: "Mentor demand is approximated from founder support requests and the currently normalized mentor registry.",
    });
  }

  if (/\b(logged?\s*in|login|signed?\s*in|inactive for \d+|14\+?\s*days)\b/i.test(args.queryText)) {
    return buildResolution({
      ...shared,
      intentId: "true_login_inactivity",
      status: "supported",
      routing: "deterministic",
      routingReason: "Login-inactivity questions now use a deterministic founder-activity proxy from the operator snapshot when direct auth telemetry is unavailable.",
      reason: "True auth-login telemetry is not exposed here, so Ask uses bounded founder activity timestamps as the closest safe inactivity proxy.",
    });
  }

  return null;
}
