import type {
  AcceleratorMcpOutputMaterializationProposal,
  AcceleratorMcpReceiptInspection,
  AcceleratorOutputCitationPacket,
  AcceleratorOutputTargetKind,
} from "@/lib/accelerator/output-plane";

export const ACCELERATOR_LIVE_PILOT_SCHEMA = "accelerator.live_pilot_proof";
export const ACCELERATOR_LIVE_PILOT_VERSION = 1;

export const PROGRAM_OPS_LIVE_PILOT_TARGET_KINDS = [
  "portal_projection",
  "app_runtime",
  "customer_app_state",
  "mcp_resource",
  "vector_index",
  "report_artifact",
  "workflow_task",
  "notification",
  "external_writeback",
] as const satisfies readonly AcceleratorOutputTargetKind[];

export type AcceleratorLivePilotProductionGateId =
  | "hash_ref_only_storage"
  | "no_direct_ui_canonical_writes"
  | "no_service_role_customer_reads"
  | "mcp_outputs_require_citations"
  | "writeback_requires_ack_receipt"
  | "replay_drill_required";

export type AcceleratorLivePilotProductionGate = {
  gateId: AcceleratorLivePilotProductionGateId;
  status: "passed";
  evidence: Record<string, unknown>;
};

export type AcceleratorLivePilotProof = {
  schema: typeof ACCELERATOR_LIVE_PILOT_SCHEMA;
  version: typeof ACCELERATOR_LIVE_PILOT_VERSION;
  pilotName: "program_ops_external_data_plane";
  acceptanceStatement: "CoArray is the governed runtime behind this workflow.";
  tenantId: string;
  dataPlaneId: string;
  runtimeScopeId: string;
  sourceEventId: string;
  objectId: string;
  outputReceiptIdsByKind: Record<AcceleratorOutputTargetKind, string>;
  mcp: {
    inspection: AcceleratorMcpReceiptInspection;
    citationPacket: AcceleratorOutputCitationPacket;
    reportProposal: AcceleratorMcpOutputMaterializationProposal;
  };
  portalAppView: AcceleratorLivePilotPortalAppViewContext;
  writeback: {
    proposalId: string;
    dispatchId: string;
    receiptId: string;
    externalAckId: string;
    externalVersionAfter: string;
    restoredReceiptId: string;
  };
  replayDrill: {
    quarantinedOutboxItemId: string;
    rebuiltMcpReceiptId: string;
    originalMcpOutputRef: string;
    rebuiltMcpOutputRef: string;
  };
  productionGates: readonly AcceleratorLivePilotProductionGate[];
};

export type AcceleratorLivePilotPortalAppViewTool = {
  name: string;
  primitiveId: string;
  permissionClass: string;
};

export type AcceleratorLivePilotPortalAppViewContext = {
  schema: "accelerator.live_pilot_portal_app_view_context";
  version: 1;
  portalReceiptId: string;
  appReceiptId: string;
  portalOutputRef: string;
  appOutputRef: string;
  availableTools: readonly AcceleratorLivePilotPortalAppViewTool[];
  excludedDirectMutationPrimitiveIds: readonly string[];
};
