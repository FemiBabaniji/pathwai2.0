import type { AcceleratorQuestionnaireTemplateRecord } from "@/lib/accelerator/questionnaire-templates-shared";

export type AcceleratorQuestionnaireWorkspaceResponseRow = {
  id: string;
  templateId: string;
  templateSlug: string;
  portalId: string | null;
  portalSlug: string | null;
  founderName: string | null;
  founderEmail: string | null;
  startupName: string | null;
  status: "pending" | "submitted" | "in_review" | "approved" | "needs_changes" | "rejected" | "draft" | "sent" | "scheduled";
  source: "public_intake" | "portal_request";
  sourceLabel: string;
  createdAt: string | null;
  updatedAt: string | null;
  latestNotificationAt: string | null;
  latestAnswerAt: string | null;
  note: string | null;
};

export type AcceleratorQuestionnaireWorkspaceResponseSummary = {
  responded: number;
  total: number;
  pending: number;
  inReview: number;
  responseRate: number | null;
};

export type AcceleratorQuestionnaireWorkspaceTemplate = {
  template: AcceleratorQuestionnaireTemplateRecord;
  questionCount: number;
  responseSummary: AcceleratorQuestionnaireWorkspaceResponseSummary;
  responseRows: readonly AcceleratorQuestionnaireWorkspaceResponseRow[];
};

export type QuestionnairePortalRow = {
  id: string;
  slug: string | null;
  name: string | null;
  portalState: unknown;
};
