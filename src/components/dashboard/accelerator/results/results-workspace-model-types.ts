import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import type { OperatorFeedItem } from "@/lib/accelerator/results-workspace";

export type TableView = "results" | "directory";
export type ResultRowTone = "review" | "partial" | "complete" | "failed" | "draft";

export type ResultRow = {
  answerPreview?: string | null;
  answerPrompt?: string | null;
  answerSource?: "response" | "draft" | null;
  founderName: string | null;
  founderSubline: string;
  formDate: string | null;
  formTitle: string;
  id: string;
  latestAt: string | null;
  openHref: string | null;
  portalId: string;
  startupName: string;
  status: ResultRowTone;
  statusDetail: string;
  summary: string;
  summaryAccent: boolean;
};

export type ActivityGroup = {
  items: readonly OperatorFeedItem[];
  label: string;
};

export type OperatorSurfaceData = {
  activityGroups: readonly ActivityGroup[];
  directoryMatches: readonly AcceleratorNetworkDirectoryMatch[];
  formTypesThisWeek: number;
  founderCount: number;
  latestSubmissionAt: string | null;
  needsAttentionCount: number;
  overdueCount: number;
  resultRows: readonly ResultRow[];
  signalCount: number;
  signalSummary: string;
  stageBreakdown: readonly { count: number; label: string }[];
  submissionCount: number;
  suggestedPrompts: readonly string[];
  thisWeekDelta: number;
  thisWeekSubmissionCount: number;
};
