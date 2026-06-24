import { buildCheckpointEvidence, hasConnectionEvent } from "./connection-checkpoints";
import type { JourneyAuditResult } from "./journey-schema";
import {
  buildJourneyAudit,
  getJourneyHandoffs,
  PORTAL_BOOTSTRAP_EVENT_TYPES,
  PORTAL_OPEN_EVENT_TYPES,
  PORTAL_READY_EVENT_TYPES,
  type FounderJourneyAuditInput,
} from "./journey-audits-shared";

export function buildFounderGovernanceAudits(
  args: FounderJourneyAuditInput,
): JourneyAuditResult[] {
  const hasBootstrap = hasConnectionEvent(args.events, PORTAL_BOOTSTRAP_EVENT_TYPES);
  const hasReadyNotification = hasConnectionEvent(args.events, PORTAL_READY_EVENT_TYPES);
  const hasPortalOpen = hasConnectionEvent(args.events, PORTAL_OPEN_EVENT_TYPES);
  const hasContextSubmission = args.hasContextSubmission || hasConnectionEvent(args.events, ["founder_questionnaire_submitted", "founder_context_submitted"] as const);

  return [
    buildJourneyAudit({
      journeyKey: "governance_and_rollout_support",
      title: "Governance and rollout support",
      ownerHandoffs: getJourneyHandoffs("governance_and_rollout_support"),
      status: args.rolloutState === "disabled" ? "blocked" : args.rolloutState === "paused" ? "needs_attention" : "healthy",
      checkpoints: [
        buildCheckpointEvidence({ checkpoint: "founder_opened_portal", covered: hasPortalOpen, evidence: hasPortalOpen ? "Portal usage is visible to analytics." : "The founder has not generated a portal-view checkpoint yet." }),
        buildCheckpointEvidence({ checkpoint: "context_submitted", covered: hasContextSubmission, evidence: hasContextSubmission ? "Context submissions are flowing through auditable events." : "No contextualization event has been recorded yet." }),
      ],
      blockers: args.rolloutState === "disabled" ? ["Rollout has disabled the founder journey for this tenant."] : [],
      downstreamBreaks: args.rolloutState === "paused" ? ["Rollout is paused, so some founder-visible next steps may appear but should not advance."] : [],
      nextStep: args.rolloutState === "disabled" ? "Re-enable the tenant rollout before expecting the connected founder journey to run." : args.rolloutState === "paused" ? "Resume or graduate the paused rollout before asking founders to rely on the full flow." : null,
      highlightedWidgetId: null,
    }),
    buildJourneyAudit({
      journeyKey: "preset_to_connected_journey",
      title: "Preset to connected journey",
      ownerHandoffs: getJourneyHandoffs("preset_to_connected_journey"),
      status: args.hasProductConfig ? "healthy" : "needs_attention",
      checkpoints: [
        buildCheckpointEvidence({ checkpoint: "portal_bootstrapped", covered: hasBootstrap, evidence: hasBootstrap ? "The tenant preset still produces a real founder portal." : "The tenant preset has not produced a founder portal yet." }),
        buildCheckpointEvidence({ checkpoint: "campaign_sent", covered: hasReadyNotification, evidence: hasReadyNotification ? "Notification preset behavior is connected to a real founder entrypoint." : "The notification preset has not closed the loop back to the founder yet." }),
      ],
      blockers: args.hasProductConfig ? [] : ["The published snapshot is missing tenant product configuration, so preset-driven flow integrity is harder to verify."],
      downstreamBreaks: [],
      nextStep: args.hasProductConfig ? null : "Persist tenant product configuration on the published snapshot so cross-tenant journeys stay explicit.",
      highlightedWidgetId: null,
    }),
  ];
}
