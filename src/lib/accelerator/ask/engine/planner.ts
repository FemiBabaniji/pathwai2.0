import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";
import type { AskAnswerPayload, AskIntentResolution } from "../types";
import {
  buildCampaignTargetAnswer,
  buildClusterAnswer,
  buildFounderIntroAnswer,
  buildFounderSummaryAnswer,
  buildFundraisingMomentumAnswer,
  buildGoalStallDetectionAnswer,
  buildLowSignalAnswer,
  buildMentorDemandAnswer,
  buildMentorFitAnswer,
  buildPendingFounderResponsesAnswer,
  buildRecentChangesAnswer,
  buildStaleFoundersAnswer,
  buildTrueLoginInactivityAnswer,
  buildUnsupportedAnswer,
} from "./synthesizer";

type AskAnswerBuilder = (args: {
  snapshot: OperatorWorkspaceSnapshot;
  resolution: AskIntentResolution;
}) => AskAnswerPayload;

export function planAskAnswer(resolution: Pick<AskIntentResolution, "intentId">): AskAnswerBuilder {
  switch (resolution.intentId) {
  case "stale_founders":
    return buildStaleFoundersAnswer;
  case "low_signal_founders":
    return buildLowSignalAnswer;
  case "cohort_need_clusters":
    return buildClusterAnswer;
  case "founder_intro_opportunities":
    return buildFounderIntroAnswer;
  case "mentor_fit_recommendations":
    return buildMentorFitAnswer;
  case "campaign_target_suggestions":
    return buildCampaignTargetAnswer;
  case "recent_portfolio_changes":
    return buildRecentChangesAnswer;
  case "founder_status_summary":
    return buildFounderSummaryAnswer;
  case "pending_founder_responses":
    return buildPendingFounderResponsesAnswer;
  case "goal_stall_detection":
    return buildGoalStallDetectionAnswer;
  case "fundraising_momentum":
    return buildFundraisingMomentumAnswer;
  case "mentor_demand":
    return buildMentorDemandAnswer;
  case "true_login_inactivity":
    return buildTrueLoginInactivityAnswer;
  default:
    return buildUnsupportedAnswer;
  }
}
