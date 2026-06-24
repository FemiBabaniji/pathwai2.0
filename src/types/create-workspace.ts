import type { RenderIntent } from "@/types/render";

export type WorkspaceOutputKey =
  | "client_room"
  | "weekly_update"
  | "board_summary"
  | "proposal"
  | "handover"
  | "demo_render"
  | "pitch_deck";

export type WorkspaceOutputStatus = "not_started" | "draft" | "needs_review" | "live";

export type WorkspaceUpdateCandidate = {
  id: string;
  sourceType: "email" | "meeting" | "slack" | "discord" | "document";
  title: string;
  preview: string;
  suggestedRoom: string | null;
  suggestedType: string | null;
  suggestedTitle: string;
  status: "pending" | "approved" | "rejected" | "ingested";
  createdAt: string;
  recommendedOutputs: WorkspaceOutputKey[];
};

export type WorkspaceTruthChange = {
  id: string;
  roomKey: string;
  roomLabel: string;
  title: string;
  preview: string;
  featured: boolean;
  updatedAt: string;
  visibility: string;
};

export type WorkspaceOutputSummary = {
  key: WorkspaceOutputKey;
  label: string;
  intent: RenderIntent;
  description: string;
  status: WorkspaceOutputStatus;
  renderId: string | null;
  shareToken: string | null;
  sharedAt: string | null;
  staleSince: string | null;
  changedBlockCount: number;
  pendingCandidateCount: number;
  clientVisibleCount: number;
};

export type WorkspacePublishEvent = {
  id: string;
  outputKey: WorkspaceOutputKey | null;
  label: string;
  sharedAt: string | null;
  status: string | null;
  shareToken: string | null;
};

export type WorkspaceUpdateFeed = {
  summary: {
    pendingCandidates: number;
    readyOutputs: number;
    publishedOutputs: number;
    clientVisibleBlocks: number;
  };
  candidates: WorkspaceUpdateCandidate[];
  recentTruth: WorkspaceTruthChange[];
  outputs: WorkspaceOutputSummary[];
  publishHistory: WorkspacePublishEvent[];
};
