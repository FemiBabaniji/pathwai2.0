import type { FounderEditableWidgetId } from "@/lib/accelerator/founder-profile-draft";
import type { PortfolioWidgetId } from "./schema-core";
import type {
  FounderQuestionnaireDefinition,
  FounderQuestionnaireDraft,
  FounderQuestionnaireResponse,
  PortfolioContextSubmissionActorType,
  PortfolioContextSubmissionKind,
  PortfolioContextVisibilityScope,
} from "./schema-questionnaires";

export type PortfolioFounderRequestStatus =
  | "requested"
  | "due"
  | "submitted"
  | "review_needed"
  | "done";

export type PortfolioFounderRequestPurpose =
  | "portal_ready"
  | "context_refresh"
  | "update_request"
  | "stale_profile_nudge"
  | "founder_help_request"
  | "proposal_review";

export type PortfolioMatchOutcome =
  | "accepted"
  | "replied"
  | "met"
  | "useful"
  | "not_useful";

export type PortfolioChangeTimelineStatus =
  | "submitted"
  | "proposed"
  | "edited"
  | "confirmed"
  | "rejected"
  | "reverted"
  | "updated";

export type PortfolioChangeTimelineActor =
  | "founder"
  | "pathwai_ai"
  | "pathwai"
  | "system";

export type PortfolioContextSubmission = {
  id: string;
  portalId: string;
  actorId: string | null;
  actorType: PortfolioContextSubmissionActorType;
  kind: PortfolioContextSubmissionKind;
  widgetId?: FounderEditableWidgetId | null;
  text?: string | null;
  fileRef?: string | null;
  metadata?: Record<string, unknown>;
  createdAt: string;
};

export type PortfolioFounderRequest = {
  id: string;
  campaignId: string | null;
  questionnaireId: string | null;
  purpose: PortfolioFounderRequestPurpose;
  title: string;
  description: string | null;
  status: PortfolioFounderRequestStatus;
  createdAt: string;
  dueAt: string | null;
  targetWidgetId: FounderEditableWidgetId | null;
  suggestedKind: PortfolioContextSubmissionKind;
  suggestedVisibilityScope: PortfolioContextVisibilityScope;
  requestEventType: string | null;
  rationale: string | null;
  submissionId: string | null;
  proposalId: string | null;
  questionnaire: FounderQuestionnaireDefinition | null;
  latestQuestionnaireDraft: FounderQuestionnaireDraft | null;
  latestQuestionnaireResponse: FounderQuestionnaireResponse | null;
};

export type PortfolioMatchFeedback = {
  id: string;
  sourcePortalId: string;
  targetPortalId: string;
  targetFounderName: string | null;
  targetStartupName: string | null;
  acceptedAt: string | null;
  repliedAt: string | null;
  metAt: string | null;
  usefulAt: string | null;
  notUsefulAt: string | null;
  updatedAt: string;
  note?: string | null;
};

export type PortfolioChangeTimelineItem = {
  id: string;
  at: string;
  actorType: PortfolioChangeTimelineActor;
  actorLabel: string;
  status: PortfolioChangeTimelineStatus;
  title: string;
  description: string | null;
  widgetLabels: readonly string[];
  proposalId: string | null;
  submissionId: string | null;
  evidenceLabel: string | null;
  evidenceTitle: string | null;
  evidenceExcerpt: string | null;
  fileRef: string | null;
  documentClassificationLabel: string | null;
};

export type PortfolioEnrichmentProposalStatus =
  | "proposed"
  | "edited"
  | "confirmed"
  | "rejected"
  | "reverted";

export type PortfolioEnrichmentProposalChange = {
  draftKey: string;
  canonicalPath: string;
  widgetId: FounderEditableWidgetId | null;
  previousValue: string | null;
  proposedValue: string | null;
};

export type PortfolioEnrichmentProposal = {
  id: string;
  portalId: string;
  widgetIds: readonly FounderEditableWidgetId[];
  sourceSubmissionId: string | null;
  summary: string;
  inputKind: PortfolioContextSubmissionKind;
  activitySummary?: string | null;
  changes: readonly PortfolioEnrichmentProposalChange[];
  status: PortfolioEnrichmentProposalStatus;
  provider?: string | null;
  model?: string | null;
  metadata?: Record<string, unknown>;
  createdAt: string;
  confirmedAt?: string | null;
};

export type PortfolioLabeledValue = {
  label: string;
  value: string;
  sourceLabel?: string | null;
};

export type PortfolioGapSeverity = "low" | "medium" | "high";
export type PortfolioGapDimension = "completeness" | "confidence" | "freshness";

export type PortfolioWidgetGapSignal = {
  widgetId: PortfolioWidgetId;
  severity: PortfolioGapSeverity;
  dimension: PortfolioGapDimension;
  reason: string;
  suggestedAction: string;
};

export type PortfolioWidgetQualitySummary = {
  completenessLabel: string;
  confidenceLabel: string;
  freshnessLabel: string;
  gapSignals: readonly PortfolioWidgetGapSignal[];
  primaryGap: PortfolioWidgetGapSignal | null;
};

export type PortfolioDetailSection = {
  label: string;
  values: readonly string[];
  sourceLabel?: string | null;
  tone?: "default" | "muted";
};

export function isPortfolioFounderRequestStatus(value: unknown): value is PortfolioFounderRequestStatus {
  return value === "requested"
    || value === "due"
    || value === "submitted"
    || value === "review_needed"
    || value === "done";
}

export function isPortfolioMatchOutcome(value: unknown): value is PortfolioMatchOutcome {
  return value === "accepted"
    || value === "replied"
    || value === "met"
    || value === "useful"
    || value === "not_useful";
}
