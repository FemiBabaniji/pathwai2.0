import type { ReactNode } from "react";
import type { FounderEditableWidgetId } from "@/lib/accelerator/founder-profile-draft";
import type {
  PortfolioChangeTimelineItem,
  PortfolioContextSubmissionKind,
  PortfolioContextVisibilityScope,
  PortfolioFounderRequest,
  PortfolioFounderRequestStatus,
} from "@/lib/accelerator/portfolio";

export type ComposerView = "requests" | "menu" | "compose" | "review" | "timeline" | "submission_log";

export type CaptureFlowStage = "capture" | "digesting" | "refine";

export type CapturePreviewDirective = "tighter" | "founder_voice" | "traction" | "internal" | null;

export type SubmissionLogFilter = "all" | "quarter" | "drafts";

export type ComposerChoiceOption<T extends string> = {
  value: T;
  label: string;
  description?: string;
};

export type MenuOption = {
  value: PortfolioContextSubmissionKind;
  label: string;
  description: string;
  accent: string;
  icon: ReactNode;
};

export type DocumentTargetWidgetOption = {
  value: FounderEditableWidgetId;
  label: string;
};

export type VisibilityScopeOption = {
  value: PortfolioContextVisibilityScope;
  label: string;
  description: string;
};

export type CapturePreviewDirectiveOption = {
  value: Exclude<CapturePreviewDirective, null>;
  label: string;
};

export type QuestionnaireDraftState = {
  answers: Record<string, unknown>;
  updatedAt: string;
};

export type QuestionnaireDraftStateMap = Record<string, QuestionnaireDraftState>;

export type QuestionnaireReceipt = {
  responseId: string;
  requestTitle: string;
  submittedAt: string;
  answeredCount: number;
  totalCount: number;
};

export type DocumentTargetWidgetValue = FounderEditableWidgetId | "";

export type FounderChangeTimelineItem = PortfolioChangeTimelineItem;

export type RequestStatusOrder = readonly PortfolioFounderRequestStatus[];

export type RequestSummaryEntry = {
  status: PortfolioFounderRequestStatus;
  count: number;
};

export type PathwaiAwaitingRequestEntry = {
  request: PortfolioFounderRequest;
  draft: QuestionnaireDraftState | null;
  progress: number;
  displayStatus: "in_progress" | "review_needed" | "requested";
};

export type QuestionnaireDraftLogEntry = {
  id: string;
  requestTitle: string;
  updatedAt: string;
  answeredCount: number;
  totalCount: number;
};
