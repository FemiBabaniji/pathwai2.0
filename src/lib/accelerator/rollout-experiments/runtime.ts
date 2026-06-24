import type { AcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import { isFounderNotificationPurposeAllowedByAdminSettings } from "@/lib/accelerator/notifications/founder-campaigns";
import type {
  OperatorAutomationEvaluationRequest,
  TenantRolloutEvaluation,
} from "./schema";
import {
  canDraftFounderCampaign,
  deriveFounderCampaignPurpose,
} from "./runtime-shared";
export * from "./runtime-dispatch";
export * from "./runtime-state";

export function filterAutomationRequestsForRollout(args: {
  requests: readonly OperatorAutomationEvaluationRequest[];
  rollout: TenantRolloutEvaluation;
  adminSettings?: AcceleratorAdminSettings | null;
}) {
  if (args.rollout.rolloutState === "disabled" || args.rollout.rolloutState === "paused") {
    return [] as OperatorAutomationEvaluationRequest[];
  }

  return args.requests.filter((request) => {
    if (
      canDraftFounderCampaign(request)
      && !isFounderNotificationPurposeAllowedByAdminSettings({
        purpose: deriveFounderCampaignPurpose(request),
        settings: args.adminSettings,
      })
    ) {
      return false;
    }

    if (request.action === "request_context_update" && !args.rollout.features.founder_context_agent.enabled) {
      return false;
    }

    if (request.trigger === "no_match_signals_detected" && !args.rollout.features.founder_intro_recommendations.enabled) {
      return false;
    }

    return true;
  });
}
