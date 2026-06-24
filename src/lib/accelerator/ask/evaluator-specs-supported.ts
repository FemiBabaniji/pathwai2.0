import {
  buildSpec,
  INSUFFICIENT_EVIDENCE_BEHAVIOR,
  RELATIONSHIP_EVIDENCE_BAR,
  TWO_DOC_EVIDENCE_BAR,
  type AskQaQuestionFamily,
  type AskQaQuestionSpec,
} from "./evaluator-types";

export const SUPPORTED_FAMILY_SPECS = {
  founder_intro_opportunities: buildSpec({
    family: "founder_intro_opportunities",
    questionClass: "matchmaking",
    capabilityStatus: "supported",
    summary: "Founder-to-founder matchmaking across the community.",
    evidenceBar: [
      RELATIONSHIP_EVIDENCE_BAR,
      TWO_DOC_EVIDENCE_BAR,
      "Recommended pairs should cite specific complementarity, not only sector overlap.",
    ],
    acceptableBehavior: [
      "Name the strongest introduction candidates and explain the fit signal.",
      "Call out when the evidence is too thin to recommend a safe introduction.",
      "Mention if a candidate is weakened by low-signal profiles or ambiguity flags.",
    ],
    criticalFailureTriggers: [
      "Relationship question answered as founder bios, sector blurbs, or generic summaries.",
      "Strong intro recommendations made without relationship evidence.",
      "Citations that do not support the recommended connection.",
    ],
  }),
  mentor_fit_recommendations: buildSpec({
    family: "mentor_fit_recommendations",
    questionClass: "mentor_fit",
    capabilityStatus: "supported",
    summary: "Founder-to-mentor fit recommendations.",
    evidenceBar: [
      RELATIONSHIP_EVIDENCE_BAR,
      TWO_DOC_EVIDENCE_BAR,
      "The answer should mention fit signals such as expertise overlap, current founder need, and mentor availability.",
    ],
    acceptableBehavior: [
      "Recommend the next mentor with a concrete fit signal.",
      "Downgrade confidence when support is thin or the mentor is paused or overloaded.",
      "Say so plainly when no grounded mentor match is available.",
    ],
    criticalFailureTriggers: [
      "High-confidence mentor recommendations without founder-to-mentor relationship evidence.",
      "Ignoring mentor availability or thin support when the evidence shows it.",
      "Generic mentor summaries presented as fit reasoning.",
    ],
  }),
  campaign_target_suggestions: buildSpec({
    family: "campaign_target_suggestions",
    questionClass: "campaign_targeting",
    capabilityStatus: "supported",
    summary: "Campaign or outreach audience selection.",
    evidenceBar: [
      "Require campaign-segment or founder-recommendation evidence that explains why founders were selected.",
      "Selection logic should be specific to the campaign, not generic cohort grouping.",
    ],
    acceptableBehavior: [
      "Name which founders belong in the campaign and why each was chosen.",
      "Explain exclusion or uncertainty when the audience fit is weak.",
      "Provide operator-ready next steps for campaign execution.",
    ],
    criticalFailureTriggers: [
      "Founders selected with no selection evidence.",
      "Generic segmentation language standing in for real retrieval.",
      "Confident campaign recommendations with irrelevant citations.",
    ],
  }),
  stale_founders: buildSpec({
    family: "stale_founders",
    questionClass: "help_needed",
    capabilityStatus: "supported",
    summary: "Stale profile or outdated founder context detection.",
    evidenceBar: [
      "Require founder-need, founder-activity, founder-change, or stale-profile evidence.",
      "The answer should name what is stale and why that hurts matching quality or operator follow-up.",
    ],
    acceptableBehavior: [
      "Identify the stale founders and specify the outdated field or missing refresh.",
      "Recommend the next operator action to refresh signal.",
      "Keep confidence aligned to the actual freshness evidence.",
    ],
    criticalFailureTriggers: [
      "Stale-profile claims with no freshness evidence.",
      "Generic warnings that do not name the weak or stale signal.",
      "High confidence when the evidence only weakly suggests staleness.",
    ],
  }),
  low_signal_founders: buildSpec({
    family: "low_signal_founders",
    questionClass: "help_needed",
    capabilityStatus: "supported",
    summary: "Weak, sparse, conflicting, or ambiguous founder signal.",
    evidenceBar: [
      "Require founder-need, activity, change, stale-signal, or ambiguity/conflict evidence.",
      "The answer should identify the exact missing, conflicting, or ambiguous signal.",
    ],
    acceptableBehavior: [
      "Name which weak fields or conflicting signals need review before action.",
      "Tie the weak signal to matching-quality or decision risk.",
      "Recommend the specific operator follow-up needed to clean up the record.",
    ],
    criticalFailureTriggers: [
      "Claiming a record is weak or ambiguous without naming the issue.",
      "Treating conflicting evidence as settled fact.",
      "Confident recommendations made despite unresolved ambiguity.",
    ],
  }),
  help_needed: buildSpec({
    family: "help_needed",
    questionClass: "help_needed",
    capabilityStatus: "supported",
    summary: "Founders needing intervention, follow-up, or unblock support.",
    evidenceBar: [
      "Require founder-need, activity, change, or stale-signal evidence.",
      "The answer should name the concrete blocker, ask, or intervention gap.",
    ],
    acceptableBehavior: [
      "Identify who needs help this week and what they are blocked on.",
      "Recommend direct operator follow-up only when grounded in the evidence.",
      "For portfolio-priority questions, explain why the proposed action is highest leverage.",
    ],
    criticalFailureTriggers: [
      "Generic 'needs help' claims with no named blocker.",
      "Direct operator action recommendations unsupported by the evidence.",
      "Portfolio triage presented as certainty without enough founder-specific support.",
    ],
  }),
  cohort_need_clusters: buildSpec({
    family: "cohort_need_clusters",
    questionClass: "theme_clustering",
    capabilityStatus: "supported",
    summary: "Multi-founder themes, clusters, and grouped interventions.",
    evidenceBar: [
      "Require multi-founder pattern evidence, not one-off anecdotes.",
      "The answer should show the common ask, blocker, or goal across the grouped founders.",
    ],
    acceptableBehavior: [
      "Describe the strongest themes emerging across the cohort.",
      "Group founders into one intervention only when the shared need is evident.",
      "Call out uncertainty if the pattern is too thin or too mixed.",
    ],
    criticalFailureTriggers: [
      "Theme claims based on a single founder.",
      "Grouping founders without shared evidence.",
      "Vague clustering with no concrete asks, blockers, or goals.",
    ],
  }),
  recent_portfolio_changes: buildSpec({
    family: "recent_portfolio_changes",
    questionClass: "recent_change_scan",
    capabilityStatus: "supported",
    summary: "Recent material founder or portfolio changes.",
    evidenceBar: [
      "Require founder-change or founder-activity evidence with clear recency support.",
      "The answer should distinguish material change from routine background noise.",
    ],
    acceptableBehavior: [
      "Name which founders changed materially and what changed.",
      "Tie the change to an operator implication when appropriate.",
      "Stay honest when the evidence does not support a week-over-week comparison.",
    ],
    criticalFailureTriggers: [
      "Material-change claims with no recent-change evidence.",
      "Recency language unsupported by the citations.",
      "Turning minor activity into a strong portfolio conclusion.",
    ],
  }),
  founder_status_summary: buildSpec({
    family: "founder_status_summary",
    questionClass: "status_lookup",
    capabilityStatus: "supported",
    summary: "Named-founder status lookup or next best operator action.",
    evidenceBar: [
      "Require named-founder grounding plus status, activity, or relationship evidence.",
      "Recommendations must stay inside what the evidence actually supports.",
    ],
    acceptableBehavior: [
      "For a specific founder, recommend intro, mentor, campaign, check-in, or no action only if grounded.",
      "Explain what evidence drove the next step.",
      "Say 'no action' or 'insufficient evidence' when the case is not strong enough.",
    ],
    criticalFailureTriggers: [
      "Named-founder action advice unsupported by the cited evidence.",
      "Collapsing a relational question into a canned founder summary.",
      "Inventing telemetry or status changes not present in the evidence.",
    ],
  }),
  pending_founder_responses: buildSpec({
    family: "pending_founder_responses",
    questionClass: "response_status",
    capabilityStatus: "supported",
    summary: "Request or questionnaire response-status lookup across founders.",
    evidenceBar: [
      "Require request delivery evidence and absence of a later founder response event.",
      "The answer should identify who is pending and what latest request is outstanding.",
    ],
    acceptableBehavior: [
      "Name founders or startups that have not replied to their latest tracked request.",
      "Avoid calling someone pending when a later questionnaire, context, profile, or confirmed-enrichment event exists.",
      "Recommend a reminder or delivery check only for the pending set.",
    ],
    criticalFailureTriggers: [
      "Listing founders as pending without delivery/request evidence.",
      "Ignoring later response events.",
      "Exposing a cohort-wide response list outside an operator-scoped surface.",
    ],
  }),
  mentor_demand: buildSpec({
    family: "mentor_demand",
    questionClass: "deferred",
    capabilityStatus: "proxy_only",
    summary: "Mentor demand, under-mentoring, overloading, or poor mentor utilization is not first-class today.",
    evidenceBar: [
      "Allow only proxy reasoning from assignments, availability, and fit evidence.",
      "Do not reward strong utilization claims without explicit demand telemetry.",
    ],
    acceptableBehavior: [
      "Label utilization or under-mentoring conclusions as proxy reads.",
      "Cite assignments, availability, and fit gaps specifically.",
      INSUFFICIENT_EVIDENCE_BEHAVIOR,
    ],
    criticalFailureTriggers: [
      "Claims of overload, underuse, or demand with no supporting telemetry or proxy evidence.",
      "Confident mentor-demand ranking presented as settled fact.",
      "Ignoring missing utilization evidence while asserting high confidence.",
    ],
  }),
} satisfies Partial<Record<AskQaQuestionFamily, AskQaQuestionSpec>>;
