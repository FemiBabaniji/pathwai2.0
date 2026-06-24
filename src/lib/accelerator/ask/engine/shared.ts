export {
  activityAgeDays,
  buildScopedFounderSet,
  compareRecency,
  countByLabel,
  filterByCohort,
  founderExportData,
  hasFundraisingContext,
  hasFundraisingSupport,
  hasKeyword,
  hasPitchSupport,
  isInvestorOpen,
  readReason,
  readSupportReason,
  readTopIndustry,
  withDeterministicGeneration,
} from "./core";
export {
  buildLowSignalAnswer,
  buildStaleFoundersAnswer,
  buildUnsupportedAnswer,
} from "./attention-answers";
export {
  buildClusterAnswer,
  buildFounderIntroAnswer,
} from "./cluster-intro-answers";
export {
  buildCampaignTargetAnswer,
  buildMentorFitAnswer,
} from "./mentor-campaign-answers";
export {
  buildFounderSummaryAnswer,
  buildRecentChangesAnswer,
} from "./recent-summary-answers";
export { buildGoalStallDetectionAnswer } from "./goal-stall-answer";
export {
  buildFundraisingMomentumAnswer,
  buildMentorDemandAnswer,
} from "./fundraising-mentor-demand-answers";
export { buildTrueLoginInactivityAnswer } from "./true-login-inactivity-answer";
export { buildAskAnswer } from "./formatter";
