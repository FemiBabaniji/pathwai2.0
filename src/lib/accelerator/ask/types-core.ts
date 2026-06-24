import type { FounderNotificationCampaignPurpose } from "@/lib/accelerator/notifications/founder-campaigns";

export const ASK_INTENT_IDS = [
  "stale_founders",
  "low_signal_founders",
  "cohort_need_clusters",
  "founder_intro_opportunities",
  "mentor_fit_recommendations",
  "campaign_target_suggestions",
  "recent_portfolio_changes",
  "founder_status_summary",
  "pending_founder_responses",
] as const;

export type AskIntentId = typeof ASK_INTENT_IDS[number];

export const ASK_DEFERRED_INTENT_IDS = [
  "goal_stall_detection",
  "fundraising_momentum",
  "mentor_demand",
  "true_login_inactivity",
] as const;

export type AskDeferredIntentId = typeof ASK_DEFERRED_INTENT_IDS[number];

export type AskAnswerStatus = "supported" | "unsupported" | "warning";
export type AskConfidenceLabel = "high" | "medium" | "low";
export type AskRoutingDecision = "deterministic" | "agentic";
export type AskResolutionConfidence = "high" | "medium" | "low";
export type AskAgentSpecialist = "planner" | "retrieval" | "reasoning" | "synthesis";
export type AskRetrievalQuestionClass =
  | "matchmaking"
  | "help_needed"
  | "mentor_fit"
  | "campaign_targeting"
  | "response_status"
  | "theme_clustering"
  | "status_lookup"
  | "recent_change_scan"
  | "general";
export type AskAgentToolName =
  | "search_snapshot"
  | "load_founder"
  | "load_mentor"
  | "load_activity"
  | "load_insights"
  | "load_recommendations"
  | "load_campaign_segments";

export type AskAnswerBlock = {
  kind: "heading" | "paragraph";
  text: string;
  citationIds?: readonly string[];
};

export type AskExecutionStep = {
  id: string;
  label: string;
  detail?: string | null;
  countLabel?: string | null;
};

export type AskStreamStep = AskExecutionStep & {
  specialist?: AskAgentSpecialist | null;
  toolName?: AskAgentToolName | null;
  durationMs?: number | null;
};

export type AskCitationRef = {
  id: string;
  kind: "founder" | "mentor" | "insight" | "recommendation" | "campaign_segment" | "activity" | "history" | "document" | "data_pack";
  title: string;
  summary: string;
  href?: string | null;
  portalId?: string | null;
  mentorId?: string | null;
};

export type AskMetricCardArtifact = {
  kind: "metric_cards";
  items: readonly {
    label: string;
    value: string;
    detail?: string | null;
    tone?: "default" | "success" | "warning";
  }[];
};

export type AskBarChartArtifact = {
  kind: "bar_chart";
  title: string;
  meta?: string | null;
  rows: readonly {
    label: string;
    value: number;
    tone?: "default" | "warning";
  }[];
};

export type AskTableArtifact = {
  kind: "table";
  title: string;
  meta?: string | null;
  columns: readonly {
    key: string;
    label: string;
  }[];
  rows: readonly Record<string, string>[];
};

export type AskRecordListArtifact = {
  kind: "record_list";
  title: string;
  meta?: string | null;
  rows: readonly {
    initials: string;
    name: string;
    sub: string;
    reason: string;
    tag: string;
    tone?: "default" | "warning";
    href?: string | null;
  }[];
  footerLabel?: string | null;
  footerHref?: string | null;
};

export type AskArtifact =
  | AskMetricCardArtifact
  | AskBarChartArtifact
  | AskTableArtifact
  | AskRecordListArtifact;

export type AskActionInvoke =
  | {
      kind: "send_request_loop";
      requestTemplate: "profile_refresh" | "request_follow_up";
      channel: "email" | "portal";
      targetPortalIds: readonly string[];
      questionText?: string | null;
      scopeLabel?: string | null;
      requestPurpose?: FounderNotificationCampaignPurpose | null;
      sourceCampaignId?: string | null;
      sourceRequestId?: string | null;
      sourceQuestionnaireId?: string | null;
      sourceRequestLabel?: string | null;
      sourceActionUrl?: string | null;
    }
  | {
      kind: "assign_mentor";
      portalId: string;
      mentorId: string;
      mentorName?: string | null;
      founderLabel?: string | null;
      questionText?: string | null;
    }
  | {
      kind: "draft_intro";
      sourcePortalId: string;
      targetPortalId: string;
      sourceLabel?: string | null;
      targetLabel?: string | null;
      rationale?: string | null;
      questionText?: string | null;
    };

export type AskAction = {
  id: string;
  label: string;
  href?: string | null;
  invoke?: AskActionInvoke | null;
  confirmMessage?: string | null;
  pendingLabel?: string | null;
  successLabel?: string | null;
  tone?: "primary" | "secondary";
};
