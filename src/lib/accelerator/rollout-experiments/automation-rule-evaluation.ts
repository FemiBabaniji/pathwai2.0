import type { AcceleratorStaleProfileSignal } from "@/lib/accelerator/background-jobs/stale-profile-signals";
import type { PortfolioEnrichmentProposal } from "@/lib/accelerator/portfolio/schema";
import type {
  TenantFounderMatchEdge,
  TenantPortfolioIndex,
} from "@/lib/accelerator/tenant-controller/schema";
import type {
  OperatorAutomationEvaluationRequest,
  OperatorAutomationRule,
} from "./schema";

function readDateMs(value: string | null) {
  if (!value) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function wasRecentlyTriggered(args: {
  lastTriggeredAt: string | null;
  cooldownHours: number;
  now: Date;
}) {
  if (!args.lastTriggeredAt || args.cooldownHours <= 0) {
    return false;
  }

  const lastTriggeredMs = readDateMs(args.lastTriggeredAt);
  if (lastTriggeredMs === null) return false;
  return (args.now.getTime() - lastTriggeredMs) < args.cooldownHours * 60 * 60 * 1000;
}

function buildRuleRequest(args: {
  rule: OperatorAutomationRule;
  portalId: string | null;
  summary: string;
  rationale: string;
  dedupeKey: string;
}): OperatorAutomationEvaluationRequest {
  return {
    ruleId: args.rule.id,
    trigger: args.rule.trigger,
    action: args.rule.action,
    audience: args.rule.audience,
    portalId: args.portalId,
    targetWidgetId: args.rule.targetWidgetId,
    summary: args.summary,
    rationale: args.rationale,
    dedupeKey: args.dedupeKey,
    experimentKey: args.rule.experimentKey,
  };
}

export function evaluateOperatorAutomationRules(args: {
  tenantId: string;
  index: TenantPortfolioIndex;
  rules: readonly OperatorAutomationRule[];
  staleSignals?: readonly AcceleratorStaleProfileSignal[];
  proposalsByPortalId?: ReadonlyMap<string, readonly PortfolioEnrichmentProposal[]>;
  matchEdges?: readonly TenantFounderMatchEdge[];
  onboardingIncomplete?: boolean;
  lastTriggeredAtByRulePortalKey?: ReadonlyMap<string, string | null>;
  now?: Date;
}) {
  const now = args.now ?? new Date();
  const staleSignalsByPortalId = new Map(
    (args.staleSignals ?? [])
      .filter((signal) => signal.status === "stale")
      .map((signal) => [signal.portalId, signal] as const),
  );
  const matchEdgesBySourcePortalId = new Map<string, TenantFounderMatchEdge[]>();

  for (const edge of args.matchEdges ?? []) {
    const bucket = matchEdgesBySourcePortalId.get(edge.sourcePortalId) ?? [];
    bucket.push(edge);
    matchEdgesBySourcePortalId.set(edge.sourcePortalId, bucket);
  }

  const requests: OperatorAutomationEvaluationRequest[] = [];

  for (const rule of args.rules) {
    if (!rule.isEnabled) continue;

    if (rule.trigger === "onboarding_step_incomplete") {
      const dedupeKey = `${rule.id}:tenant:${args.tenantId}`;
      if (!args.onboardingIncomplete || wasRecentlyTriggered({
        lastTriggeredAt: args.lastTriggeredAtByRulePortalKey?.get(dedupeKey) ?? null,
        cooldownHours: rule.cooldownHours,
        now,
      })) {
        continue;
      }
      requests.push(buildRuleRequest({
        rule,
        portalId: null,
        summary: "Workspace onboarding is still incomplete.",
        rationale: "Operator onboarding follow-up is eligible under the tenant automation rule.",
        dedupeKey,
      }));
      continue;
    }

    for (const record of args.index.records) {
      const dedupeKey = `${rule.id}:portal:${record.portalId}`;
      if (wasRecentlyTriggered({
        lastTriggeredAt: args.lastTriggeredAtByRulePortalKey?.get(dedupeKey) ?? null,
        cooldownHours: rule.cooldownHours,
        now,
      })) {
        continue;
      }

      if (rule.trigger === "profile_became_stale") {
        const staleSignal = staleSignalsByPortalId.get(record.portalId);
        if (!staleSignal) continue;
        requests.push(buildRuleRequest({
          rule,
          portalId: record.portalId,
          summary: `${record.startupName} should receive a stale-profile follow-up.`,
          rationale: staleSignal.rationale,
          dedupeKey,
        }));
        continue;
      }

      if (rule.trigger === "proposal_pending_too_long") {
        const proposals = args.proposalsByPortalId?.get(record.portalId) ?? [];
        const pendingProposal = proposals.find((proposal) => (
          proposal.status === "proposed" || proposal.status === "edited"
        ));
        if (!pendingProposal) continue;
        const proposalAgeHours = pendingProposal.createdAt
          ? (now.getTime() - new Date(pendingProposal.createdAt).getTime()) / (60 * 60 * 1000)
          : 0;
        const minimumHours = typeof rule.metadata.proposalPendingHours === "number"
          ? rule.metadata.proposalPendingHours
          : 72;
        if (proposalAgeHours < minimumHours) continue;
        requests.push(buildRuleRequest({
          rule,
          portalId: record.portalId,
          summary: `${record.startupName} has a proposal waiting for review.`,
          rationale: `A founder proposal has been pending for ${Math.round(proposalAgeHours)} hours.`,
          dedupeKey,
        }));
        continue;
      }

      if (rule.trigger === "portal_ready") {
        const lastUpdatedMs = readDateMs(record.updatedAt);
        if (lastUpdatedMs === null) continue;
        if ((now.getTime() - lastUpdatedMs) > 48 * 60 * 60 * 1000) continue;
        requests.push(buildRuleRequest({
          rule,
          portalId: record.portalId,
          summary: `${record.startupName} is newly ready for a portal-ready notification.`,
          rationale: "The portal record is recent enough to qualify for a portal-ready automation follow-up.",
          dedupeKey,
        }));
        continue;
      }

      if (rule.trigger === "no_match_signals_detected") {
        const edges = matchEdgesBySourcePortalId.get(record.portalId) ?? [];
        const bestEdge = [...edges].sort((left, right) => right.score - left.score)[0] ?? null;
        if (bestEdge && bestEdge.score > 0) continue;
        requests.push(buildRuleRequest({
          rule,
          portalId: record.portalId,
          summary: `${record.startupName} has weak or missing match signals.`,
          rationale: "No positive founder-match edges were available for this profile.",
          dedupeKey,
        }));
      }
    }
  }

  return requests.sort((left, right) => left.dedupeKey.localeCompare(right.dedupeKey));
}
