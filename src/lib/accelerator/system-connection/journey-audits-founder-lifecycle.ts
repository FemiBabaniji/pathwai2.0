import { buildCheckpointEvidence, hasConnectionEvent } from "./connection-checkpoints";
import type { JourneyAuditResult } from "./journey-schema";
import {
  buildJourneyAudit,
  CONTEXT_SUBMISSION_EVENT_TYPES,
  getJourneyHandoffs,
  PORTAL_BOOTSTRAP_EVENT_TYPES,
  PORTAL_OPEN_EVENT_TYPES,
  PORTAL_READY_EVENT_TYPES,
  PROPOSAL_CONFIRMED_EVENT_TYPES,
  PROPOSAL_CREATED_EVENT_TYPES,
  resolveFounderRefreshPending,
  type FounderJourneyAuditInput,
} from "./journey-audits-shared";

export function buildFounderLifecycleAudits(
  args: FounderJourneyAuditInput,
): JourneyAuditResult[] {
  const refreshPending = resolveFounderRefreshPending({
    latestMeaningfulUpdateAt: args.latestMeaningfulUpdateAt,
    capabilityGeneratedAt: args.capabilityGeneratedAt,
    indexGeneratedAt: args.indexGeneratedAt,
  });
  const zeroMatchState = (args.currentMatchCount ?? 0) === 0;
  const primaryGap = args.primaryGap;
  const hasBootstrap = hasConnectionEvent(args.events, PORTAL_BOOTSTRAP_EVENT_TYPES);
  const hasReadyNotification = hasConnectionEvent(args.events, PORTAL_READY_EVENT_TYPES);
  const hasPortalOpen = hasConnectionEvent(args.events, PORTAL_OPEN_EVENT_TYPES);
  const hasContextSubmission = args.hasContextSubmission || hasConnectionEvent(args.events, CONTEXT_SUBMISSION_EVENT_TYPES);
  const hasProposalCreated = hasConnectionEvent(args.events, PROPOSAL_CREATED_EVENT_TYPES) || args.activeProposalStatus !== null;
  const hasProposalConfirmed = hasConnectionEvent(args.events, PROPOSAL_CONFIRMED_EVENT_TYPES);
  const gapDetected = Boolean(primaryGap);
  const discoveryFeatureEnabled = Boolean(args.featureFlags.founder_intro_recommendations || args.featureFlags.founder_ai_search);

  return [
    buildJourneyAudit({
      journeyKey: "intake_to_portal_ready",
      title: "Intake to portal ready",
      ownerHandoffs: getJourneyHandoffs("intake_to_portal_ready"),
      status: !hasBootstrap ? "blocked" : !hasReadyNotification ? "needs_attention" : hasPortalOpen ? "healthy" : "pending_async",
      checkpoints: [
        buildCheckpointEvidence({ checkpoint: "intake_submitted", covered: hasBootstrap, evidence: hasBootstrap ? "Portal bootstrap event recorded." : "No intake/bootstrap event was found for this portal." }),
        buildCheckpointEvidence({ checkpoint: "portal_bootstrapped", covered: hasBootstrap, evidence: hasBootstrap ? "Founder networking portal was bootstrapped." : "Portal bootstrap has not been confirmed yet." }),
        buildCheckpointEvidence({ checkpoint: "portal_ready_notified", covered: hasReadyNotification, evidence: hasReadyNotification ? "Portal-ready notification was requested or sent." : "Portal-ready notification has not been recorded yet." }),
        buildCheckpointEvidence({ checkpoint: "founder_opened_portal", covered: hasPortalOpen, evidence: hasPortalOpen ? "Founder has opened the portal." : "Founder has not viewed the portal yet." }),
      ],
      blockers: !hasBootstrap ? ["The portal bootstrap handoff is missing for this founder."] : !hasReadyNotification ? ["The founder has a portal, but no portal-ready notification is recorded."] : [],
      downstreamBreaks: !hasPortalOpen && hasReadyNotification ? ["Portal-ready messaging exists, but the founder still has not crossed into the live portal flow."] : [],
      nextStep: !hasBootstrap ? "Repair the intake-to-bootstrap handoff before asking the founder to use the portal." : !hasReadyNotification ? "Send or retry the portal-ready notification so the founder receives a real entrypoint." : !hasPortalOpen ? "Guide the founder into the live portal and reinforce what this networking profile is for." : null,
      highlightedWidgetId: null,
    }),
    buildJourneyAudit({
      journeyKey: "weak_widget_to_better_profile",
      title: "Weak widget to better profile",
      ownerHandoffs: getJourneyHandoffs("weak_widget_to_better_profile"),
      status: !gapDetected ? "healthy" : args.canEdit ? "needs_attention" : "blocked",
      checkpoints: [
        buildCheckpointEvidence({ checkpoint: "widget_gap_detected", covered: gapDetected, evidence: gapDetected ? `${primaryGap?.reason ?? "A portfolio quality gap was detected."}` : "No primary widget gap is currently open." }),
        buildCheckpointEvidence({ checkpoint: "context_submitted", covered: hasContextSubmission, evidence: hasContextSubmission ? "The founder has already submitted improvement context." : "No founder context submission has been recorded against the current gap." }),
      ],
      blockers: gapDetected && !args.canEdit ? [args.editReason ?? "The founder cannot edit the widget that needs attention yet."] : [],
      downstreamBreaks: gapDetected && !hasContextSubmission ? ["The profile has a visible quality gap, but the improvement flow has not started yet."] : [],
      nextStep: !gapDetected ? null : !args.canEdit ? args.editReason ?? "Restore founder edit access so this weak widget can be improved." : primaryGap ? primaryGap.suggestedAction : "Improve the weakest widget so matching and discovery have better signal.",
      highlightedWidgetId: primaryGap?.widgetId ?? null,
    }),
    buildJourneyAudit({
      journeyKey: "contextualization_to_confirmed_update",
      title: "Contextualization to confirmed update",
      ownerHandoffs: getJourneyHandoffs("contextualization_to_confirmed_update"),
      status: args.activeProposalStatus === "proposed" || args.activeProposalStatus === "edited" ? "needs_attention" : hasContextSubmission && !hasProposalCreated ? "pending_async" : hasProposalConfirmed || !hasContextSubmission ? "healthy" : "needs_attention",
      checkpoints: [
        buildCheckpointEvidence({ checkpoint: "context_submitted", covered: hasContextSubmission, evidence: hasContextSubmission ? "Founder submitted new context to the contextualization layer." : "No contextualization input is waiting right now." }),
        buildCheckpointEvidence({ checkpoint: "proposal_created", covered: hasProposalCreated, evidence: hasProposalCreated ? "A widget-scoped proposal exists for review." : "No proposal has been created from the submitted context yet." }),
        buildCheckpointEvidence({ checkpoint: "proposal_confirmed", covered: hasProposalConfirmed, evidence: hasProposalConfirmed ? "A confirmed founder-visible update has already been applied." : "No confirmed proposal is recorded yet." }),
      ],
      blockers: args.activeProposalStatus === "proposed" || args.activeProposalStatus === "edited" ? ["A founder review step is still open before visible truth can change."] : [],
      downstreamBreaks: hasContextSubmission && !hasProposalCreated ? ["Context was submitted, but there is no proposal object closing the loop back to the founder yet."] : [],
      nextStep: args.activeProposalStatus === "proposed" || args.activeProposalStatus === "edited" ? "Review, edit, or confirm the pending AI proposal." : hasContextSubmission && !hasProposalCreated ? "Wait for proposal generation or inspect the contextualization pipeline for a missing proposal." : hasContextSubmission && !hasProposalConfirmed ? "Confirm the proposed change so canonical truth can update." : null,
      highlightedWidgetId: primaryGap?.widgetId ?? null,
    }),
    buildJourneyAudit({
      journeyKey: "confirmed_update_to_better_discovery",
      title: "Confirmed update to better discovery",
      ownerHandoffs: getJourneyHandoffs("confirmed_update_to_better_discovery"),
      status: !hasProposalConfirmed ? "healthy" : refreshPending ? "pending_async" : "healthy",
      checkpoints: [
        buildCheckpointEvidence({ checkpoint: "proposal_confirmed", covered: hasProposalConfirmed, evidence: hasProposalConfirmed ? "Founder-visible truth changed after review." : "No confirmed profile change is currently waiting on discovery refresh." }),
        buildCheckpointEvidence({ checkpoint: "tenant_index_refreshed", covered: !hasProposalConfirmed || !refreshPending, evidence: !hasProposalConfirmed ? "No recent confirmed change requires a tenant refresh right now." : refreshPending ? "The tenant index has not caught up to the latest confirmed update yet." : "The tenant index is newer than the latest confirmed founder update." }),
        buildCheckpointEvidence({ checkpoint: "matches_recomputed", covered: !hasProposalConfirmed || !refreshPending, evidence: !hasProposalConfirmed ? "No pending discovery recompute is open." : refreshPending ? "Founder matching and recommendations are still waiting for recompute." : "Founder matching and recommendations have caught up to the latest truth." }),
      ],
      blockers: [],
      downstreamBreaks: refreshPending ? ["The founder confirmed an update, but tenant-wide discovery has not visibly caught up yet."] : [],
      nextStep: refreshPending ? "Allow the tenant refresh and match recompute jobs to finish before expecting discovery to improve." : null,
      highlightedWidgetId: primaryGap?.widgetId ?? null,
    }),
    buildJourneyAudit({
      journeyKey: "search_and_matching_to_useful_next_step",
      title: "Search and matching to useful next step",
      ownerHandoffs: getJourneyHandoffs("search_and_matching_to_useful_next_step"),
      status: !discoveryFeatureEnabled ? "blocked" : refreshPending ? "pending_async" : zeroMatchState ? "needs_attention" : "healthy",
      checkpoints: [
        buildCheckpointEvidence({ checkpoint: "matches_recomputed", covered: !refreshPending, evidence: refreshPending ? "Discovery is still waiting on tenant refresh or match recompute." : "Founder matching is available against the current tenant index." }),
        buildCheckpointEvidence({ checkpoint: "profile_became_strong", covered: Boolean(args.analyticsProfile?.strongNetworkingProfile), evidence: args.analyticsProfile?.strongNetworkingProfile ? "This profile is already strong enough to support discovery well." : "The profile is not yet classified as a strong networking profile." }),
      ],
      blockers: !discoveryFeatureEnabled ? ["Rollout has disabled founder search and intro recommendations for this founder right now."] : [],
      downstreamBreaks: zeroMatchState && !refreshPending ? ["The founder can reach matching, but the current portfolio signal still does not produce a strong next connection."] : [],
      nextStep: !discoveryFeatureEnabled ? "Enable founder networking discovery in rollout before sending the founder into the match flow." : refreshPending ? "Wait for the refresh to complete, then reopen founder matching." : zeroMatchState ? (primaryGap ? primaryGap.suggestedAction : "Add industries, networking intent, or support areas so discovery has better signal.") : null,
      highlightedWidgetId: primaryGap?.widgetId ?? null,
    }),
  ];
}
