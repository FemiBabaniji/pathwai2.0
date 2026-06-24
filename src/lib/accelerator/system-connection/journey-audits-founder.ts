import { buildSystemConnectionHealth } from "./integration-health";
import type { FounderSystemConnectionSummary } from "./journey-schema";
import { buildFounderGovernanceAudits } from "./journey-audits-founder-governance";
import { buildFounderLifecycleAudits } from "./journey-audits-founder-lifecycle";
import { resolveFounderRefreshPending, type FounderJourneyAuditInput } from "./journey-audits-shared";

export function buildFounderJourneyAudits(
  args: FounderJourneyAuditInput,
): FounderSystemConnectionSummary {
  const audits = [
    ...buildFounderLifecycleAudits(args),
    ...buildFounderGovernanceAudits(args),
  ];
  const health = buildSystemConnectionHealth(audits);

  return {
    audits,
    health,
    currentMatchCount: args.currentMatchCount,
    zeroMatchState: (args.currentMatchCount ?? 0) === 0,
    refreshPending: resolveFounderRefreshPending({
      latestMeaningfulUpdateAt: args.latestMeaningfulUpdateAt,
      capabilityGeneratedAt: args.capabilityGeneratedAt,
      indexGeneratedAt: args.indexGeneratedAt,
    }),
    highlightedWidgetId: args.primaryGap?.widgetId ?? null,
  };
}
