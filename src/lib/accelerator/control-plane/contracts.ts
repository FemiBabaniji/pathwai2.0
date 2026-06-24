import type {
  AcceleratorProjectionOutboxItem,
  AcceleratorReleaseGraph,
  AcceleratorRuntimeStateTransition,
  PortalRuntimeSnapshot,
} from "@/lib/accelerator/state-engine";

export const ACCELERATOR_CONTROL_PLANE_SCHEMA = "accelerator.control_plane";
export const ACCELERATOR_CONTROL_PLANE_VERSION = 1;

export type AcceleratorRequestChannel =
  | "email"
  | "portal_notification"
  | "slack"
  | "discord"
  | "webhook";

export type AcceleratorRequestStatus =
  | "created"
  | "dispatched"
  | "partially_completed"
  | "completed"
  | "stale"
  | "operator_review_required";

export type AcceleratorRequestBlock = {
  blockId: string;
  blockType: "question" | "upload" | "embedded_request" | "acknowledgement";
  prompt: string;
  required: boolean;
  evidenceKey: string | null;
};

export type AcceleratorRequestRecord = {
  schema: "accelerator.request";
  version: 1;
  requestId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  objectId: string;
  requesterId: string | null;
  ownerId: string | null;
  status: AcceleratorRequestStatus;
  dueAt: string | null;
  blocks: readonly AcceleratorRequestBlock[];
  policy: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export type AcceleratorRequestDispatch = {
  schema: "accelerator.request_dispatch";
  version: 1;
  dispatchId: string;
  requestId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  channel: AcceleratorRequestChannel;
  recipient: string;
  status: "queued" | "sent" | "failed";
  scheduledAt: string | null;
  dispatchedAt: string | null;
};

export type AcceleratorRequestResponse = {
  schema: "accelerator.request_response";
  version: 1;
  responseId: string;
  requestId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  sourceEventId: string;
  respondentId: string | null;
  payload: Record<string, unknown>;
  capturedAt: string;
};

export type AcceleratorRequestCompletion = {
  schema: "accelerator.request_completion";
  version: 1;
  requestId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  status: Extract<AcceleratorRequestStatus, "partially_completed" | "completed" | "stale" | "operator_review_required">;
  missingBlockIds: readonly string[];
  staleEvidenceKeys: readonly string[];
  nextAction: "none" | "nudge" | "operator_review";
  evaluatedAt: string;
};

export type AcceleratorLineageTimelineEvent = {
  schema: "accelerator.lineage_timeline_event";
  version: 1;
  eventId: string;
  tenantId: string;
  portalId: string;
  releaseId: string;
  occurredAt: string;
  source: "release" | "source_event" | "object_event" | "request" | "primitive_run" | "workflow_block" | "projection";
  parentLatch: string | null;
  childLatch: string | null;
  actorId: string | null;
  summary: string;
  metadata: Record<string, unknown>;
};

export type AcceleratorReleaseGraphBinding = {
  releaseGraph: AcceleratorReleaseGraph;
  graphHash: string;
  manifestHash: string;
  compatibility: Record<string, unknown>;
};

export type AcceleratorControlPlaneStore = {
  recordReleaseGraphBinding: (binding: AcceleratorReleaseGraphBinding) => Promise<void> | void;
  readReleaseGraphBinding: (releaseId: string) => Promise<AcceleratorReleaseGraphBinding | null> | AcceleratorReleaseGraphBinding | null;
  listProjectionOutbox: (scope: ControlPlaneScope) => Promise<readonly AcceleratorProjectionOutboxItem[]> | readonly AcceleratorProjectionOutboxItem[];
  recordRuntimeTransition: (transition: AcceleratorRuntimeStateTransition) => Promise<void> | void;
  readRuntimeSnapshot: (scope: ControlPlaneScope) => Promise<PortalRuntimeSnapshot | null> | PortalRuntimeSnapshot | null;
  recordLineageEvent: (event: AcceleratorLineageTimelineEvent) => Promise<void> | void;
  listLineageEvents: (scope: ControlPlaneScope) => Promise<readonly AcceleratorLineageTimelineEvent[]> | readonly AcceleratorLineageTimelineEvent[];
  recordRequest: (request: AcceleratorRequestRecord) => Promise<void> | void;
  readRequest: (requestId: string) => Promise<AcceleratorRequestRecord | null> | AcceleratorRequestRecord | null;
  recordDispatch: (dispatch: AcceleratorRequestDispatch) => Promise<void> | void;
  listDispatches: (requestId: string) => Promise<readonly AcceleratorRequestDispatch[]> | readonly AcceleratorRequestDispatch[];
  recordResponse: (response: AcceleratorRequestResponse) => Promise<void> | void;
  listResponses: (requestId: string) => Promise<readonly AcceleratorRequestResponse[]> | readonly AcceleratorRequestResponse[];
  recordCompletion: (completion: AcceleratorRequestCompletion) => Promise<void> | void;
  readCompletion: (requestId: string) => Promise<AcceleratorRequestCompletion | null> | AcceleratorRequestCompletion | null;
};

export type ControlPlaneScope = {
  tenantId: string;
  portalId: string;
  releaseId: string;
};
