import { buildCheckpointEvidence } from "./connection-checkpoints";
import { buildSystemConnectionHealth } from "./integration-health";
import type { OperatorSystemConnectionSummary } from "./journey-schema";
import { buildJourneyAudit, getJourneyHandoffs, type OperatorJourneyAuditInput } from "./journey-audits-shared";

export function buildOperatorJourneyAudits(
  args: OperatorJourneyAuditInput,
): OperatorSystemConnectionSummary {
  const analyticsPresent = Boolean(args.analyticsSummaryGeneratedAt);
  const audits = [
    buildJourneyAudit({
      journeyKey: "operator_attention_to_action",
      title: "Operator attention to action",
      ownerHandoffs: getJourneyHandoffs("operator_attention_to_action"),
      status: args.recordsNeedingAttention > 0 && args.reviewTaskCount === 0 ? "needs_attention" : "healthy",
      checkpoints: [
        buildCheckpointEvidence({ checkpoint: "widget_gap_detected", covered: args.recordsNeedingAttention > 0, evidence: args.recordsNeedingAttention > 0 ? `${args.recordsNeedingAttention} founder record(s) currently need operator attention.` : "No founder records currently require operator attention." }),
        buildCheckpointEvidence({ checkpoint: "proposal_created", covered: args.reviewTaskCount > 0, evidence: args.reviewTaskCount > 0 ? `${args.reviewTaskCount} review task(s) are already in the operator backlog.` : "No operator review tasks are currently open." }),
      ],
      blockers: [],
      downstreamBreaks: args.recordsNeedingAttention > 0 && args.reviewTaskCount === 0 ? ["Attention signals exist, but they are not closing into an actionable operator queue."] : [],
      nextStep: args.recordsNeedingAttention > 0 && args.reviewTaskCount === 0 ? "Project explicit operator review tasks from the current attention reasons." : null,
      highlightedWidgetId: null,
    }),
    buildJourneyAudit({
      journeyKey: "campaign_decision_to_founder_response",
      title: "Campaign decision to founder response",
      ownerHandoffs: getJourneyHandoffs("campaign_decision_to_founder_response"),
      status: args.blockedDeliveryCount > 0 ? "needs_attention" : args.pendingFounderResponseCount > 0 ? "pending_async" : "healthy",
      checkpoints: [
        buildCheckpointEvidence({ checkpoint: "campaign_sent", covered: args.pendingFounderResponseCount > 0 || args.blockedDeliveryCount > 0, evidence: args.pendingFounderResponseCount > 0 || args.blockedDeliveryCount > 0 ? "Founder notification campaigns have entered delivery runtime." : "No founder campaign runtime activity is currently open." }),
        buildCheckpointEvidence({ checkpoint: "founder_responded", covered: args.pendingFounderResponseCount === 0, evidence: args.pendingFounderResponseCount === 0 ? "No outstanding delivered campaign is still waiting for founder response." : `${args.pendingFounderResponseCount} delivered campaign target(s) still have no recorded founder response.` }),
      ],
      blockers: args.blockedDeliveryCount > 0 ? [`${args.blockedDeliveryCount} delivery event(s) failed or were suppressed and still need operator follow-up.`] : [],
      downstreamBreaks: args.pendingFounderResponseCount > 0 ? ["Campaigns have been sent, but the workspace still has founder follow-up loops waiting to close."] : [],
      nextStep: args.blockedDeliveryCount > 0 ? "Resolve failed or suppressed founder deliveries before scheduling more campaign sends." : args.pendingFounderResponseCount > 0 ? "Track founder responses and refresh the profile if the campaign elicited new context." : null,
      highlightedWidgetId: null,
    }),
    buildJourneyAudit({
      journeyKey: "governance_and_rollout_support",
      title: "Governance and rollout support",
      ownerHandoffs: getJourneyHandoffs("governance_and_rollout_support"),
      status: args.rolloutState === "disabled" ? "blocked" : !analyticsPresent || args.rolloutState === "paused" ? "needs_attention" : "healthy",
      checkpoints: [
        buildCheckpointEvidence({ checkpoint: "campaign_sent", covered: analyticsPresent, evidence: analyticsPresent ? "Analytics snapshots are available for campaign, proposal, and profile flow measurement." : "Analytics snapshots are missing, so the connected user flow is hard to measure." }),
        buildCheckpointEvidence({ checkpoint: "matches_recomputed", covered: args.founderRecommendationPanelEnabled, evidence: args.founderRecommendationPanelEnabled ? "Operator recommendation surfaces are enabled under the current rollout." : "Operator recommendation surfaces are paused by rollout." }),
      ],
      blockers: args.rolloutState === "disabled" ? ["Tenant rollout is disabled, so the operator journey cannot be treated as live."] : [],
      downstreamBreaks: !analyticsPresent ? ["The system can act, but operators do not have durable journey measurement yet."] : args.rolloutState === "paused" ? ["Rollout is paused, so request-time and job-time behavior may not match the intended connected journey."] : [],
      nextStep: args.rolloutState === "disabled" ? "Re-enable the rollout before treating the operator flow as active." : !analyticsPresent ? "Run the analytics health refresh so operator outcomes become measurable." : args.rolloutState === "paused" ? "Resume the paused rollout or keep the affected surface clearly hidden." : null,
      highlightedWidgetId: null,
    }),
    buildJourneyAudit({
      journeyKey: "preset_to_connected_journey",
      title: "Preset to connected journey",
      ownerHandoffs: getJourneyHandoffs("preset_to_connected_journey"),
      status: args.hasProductConfig ? "healthy" : "needs_attention",
      checkpoints: [
        buildCheckpointEvidence({ checkpoint: "portal_bootstrapped", covered: args.hasProductConfig, evidence: args.hasProductConfig ? "Tenant product configuration is present for this workspace snapshot." : "Tenant product configuration is missing from the operator snapshot." }),
        buildCheckpointEvidence({ checkpoint: "campaign_sent", covered: args.hasProductConfig, evidence: args.hasProductConfig ? "Notification, widget, and intake presets can resolve through shared tenant config." : "Cross-tenant behavior still relies on implicit fallback assumptions." }),
      ],
      blockers: args.hasProductConfig ? [] : ["Operator surfaces cannot fully verify cross-tenant flow integrity without product configuration."],
      downstreamBreaks: [],
      nextStep: args.hasProductConfig ? null : "Persist and load tenant product configuration before relying on this snapshot across presets.",
      highlightedWidgetId: null,
    }),
  ];
  const health = buildSystemConnectionHealth(audits);

  return {
    audits,
    health,
    founderJourneyCoverageCount: audits.filter((audit) => audit.status === "healthy").length,
    blockedDeliveryCount: args.blockedDeliveryCount,
    pendingFounderResponseCount: args.pendingFounderResponseCount,
    staleProfileCount: args.staleProfileCount,
    lowSignalProfileCount: args.lowSignalProfileCount,
  };
}
