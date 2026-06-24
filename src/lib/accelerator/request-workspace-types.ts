import type { AcceleratorQuestionnaireTemplateRecord } from "@/lib/accelerator/questionnaire-templates";

export type AcceleratorRequestRecipientStatus =
  | "not_sent"
  | "sent"
  | "opened"
  | "in_progress"
  | "submitted"
  | "overdue";

export type AcceleratorRequestRecipientState = {
  answerPreview?: string | null;
  answerPrompt?: string | null;
  answerSource?: "response" | "draft" | null;
  portalId: string;
  portalSlug: string | null;
  founderName: string | null;
  startupName: string | null;
  status: AcceleratorRequestRecipientStatus;
  lastActivityAt: string | null;
  submittedAt: string | null;
  reminderCount: number;
};

export type AcceleratorRequestCycle = {
  id: string;
  campaignId: string;
  cycleKey: string;
  cycleLabel: string;
  createdAt: string | null;
  scheduledAt: string | null;
  sentAt: string | null;
  dueAt: string | null;
  targetCount: number;
  submittedCount: number;
  statusCounts: Record<AcceleratorRequestRecipientStatus, number>;
  recipients: readonly AcceleratorRequestRecipientState[];
};

export type AcceleratorRequestWorkspaceItem = {
  template: AcceleratorQuestionnaireTemplateRecord;
  requestType: "one_time" | "recurring";
  cadenceLabel: string;
  questionCount: number;
  requiredCount: number;
  recipientCount: number;
  nextSendAt: string | null;
  campaignTemplateId: string | null;
  cycles: readonly AcceleratorRequestCycle[];
};

export type AcceleratorRequestFounderOption = {
  portalId: string;
  portalSlug: string;
  founderName: string | null;
  startupName: string;
  stage: string | null;
  cohort: string | null;
};

export type AcceleratorRequestWorkspace = {
  requests: readonly AcceleratorRequestWorkspaceItem[];
  founderCount: number;
  founders: readonly AcceleratorRequestFounderOption[];
};

export type PortalRow = {
  id: string;
  slug: string | null;
  name: string | null;
  portalState: unknown;
};

export type TelemetryEvent = {
  portalId: string;
  eventType: string | null;
  createdAt: string | null;
  payload: Record<string, unknown>;
};
