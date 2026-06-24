import type { PortfolioWidgetGapSignal, PortfolioWidgetId } from "@/lib/accelerator/portfolio/schema";

export type OperatorAttentionReasonKind =
  | "sparse_profile"
  | "stale_profile"
  | "proposal_review_needed"
  | "missing_networking_intent"
  | "high_value_match_opportunity"
  | "founder_requested_help"
  | "campaign_followup_needed";

export type OperatorAttentionSeverity = "low" | "medium" | "high";

export type OperatorAttentionReason = {
  kind: OperatorAttentionReasonKind;
  severity: OperatorAttentionSeverity;
  summary: string;
  relatedWidgetId?: PortfolioWidgetId | null;
  relatedPortalIds?: readonly string[];
  detectedAt: string | null;
};

export type OperatorWorkspaceStatus =
  | "healthy"
  | "needs_attention"
  | "in_review"
  | "blocked";

export type OperatorWorkspaceWidgetHealth = {
  widgetId: PortfolioWidgetId;
  title: string;
  completenessLabel: string;
  confidenceLabel: string;
  freshnessLabel: string;
  primaryGap: PortfolioWidgetGapSignal | null;
};

export type OperatorWorkspaceActivityEntry = {
  id: string;
  at: string | null;
  summary: string;
  source:
    | "portfolio_activity"
    | "engagement_event"
    | "campaign_delivery"
    | "operator_action"
    | "tenant_controller";
  eventType?: string | null;
  widgetId?: PortfolioWidgetId | null;
};

export type OperatorWorkspaceRecord = {
  portalId: string;
  portalSlug: string;
  founderName: string | null;
  startupName: string;
  founderEmail: string | null;
  status: OperatorWorkspaceStatus;
  lastActivityAt: string | null;
  readinessScore: number | null;
  readinessLabel: string | null;
  attentionReasons: readonly OperatorAttentionReason[];
  pendingProposalCount: number;
};
