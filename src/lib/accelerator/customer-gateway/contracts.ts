import type { AcceleratorPortalObject, AcceleratorSourceKind } from "@/lib/accelerator/object-system";
import type {
  AcceleratorExternalFieldAuthorityRule,
  AcceleratorExternalObjectBinding,
  AcceleratorSourcePayloadRef,
} from "@/lib/accelerator/external-authority";
import type {
  AcceleratorOutputMaterializationReceipt,
  AcceleratorOutputRoute,
} from "@/lib/accelerator/output-plane";
import type {
  AcceleratorPrimitiveActor,
  AcceleratorPrimitiveRunRecord,
  AcceleratorPrimitiveScope,
} from "@/lib/accelerator/primitives";
import type {
  AcceleratorStateEngineContext,
  IngestPortalSourceEventInput,
  MaterializeProjectionEffectsResult,
} from "@/lib/accelerator/state-engine";
import type {
  AcceleratorWritebackApprovalPolicy,
  AcceleratorWritebackDispatch,
  AcceleratorWritebackProposal,
  AcceleratorWritebackReceipt,
  AcceleratorWritebackValidation,
} from "@/lib/accelerator/writeback";

export const ACCELERATOR_CUSTOMER_GATEWAY_SCHEMA = "accelerator.customer_gateway";
export const ACCELERATOR_CUSTOMER_GATEWAY_VERSION = 1;

export type AcceleratorCustomerGatewayScope = {
  tenantId: string;
  portalId: string | null;
  dataPlaneId: string;
  runtimeScopeId: string;
};

export type AcceleratorCustomerGatewayPrincipalClass =
  | "customer_source_adapter"
  | "customer_writeback_adapter"
  | "customer_admin"
  | "coarray_runtime";

export type AcceleratorCustomerGatewayAction =
  | "crm.read"
  | "event.publish"
  | "raw_payload.write"
  | "raw_payload.read"
  | "writeback.dispatch";

export type AcceleratorCustomerGatewayResource = AcceleratorCustomerGatewayScope & {
  externalSystemId?: string | null;
  externalObjectId?: string | null;
  rawPayloadRef?: string | null;
};

export type AcceleratorCustomerGatewayToken = {
  schema: "accelerator.customer_gateway_token";
  version: 1;
  tokenId: string;
  tokenValue: string;
  principalId: string;
  principalClass: AcceleratorCustomerGatewayPrincipalClass;
  scope: AcceleratorCustomerGatewayScope;
  allowedActions: readonly AcceleratorCustomerGatewayAction[];
  allowedExternalSystemIds: readonly string[];
  issuedAt: string;
  expiresAt: string;
  revokedAt: string | null;
};

export type AcceleratorCustomerGatewayPolicyDecision = {
  schema: "accelerator.customer_gateway_policy_decision";
  version: 1;
  decisionId: string;
  allowed: boolean;
  reason: string;
  tokenId: string | null;
  principalId: string | null;
  principalClass: AcceleratorCustomerGatewayPrincipalClass | null;
  action: AcceleratorCustomerGatewayAction;
  resource: AcceleratorCustomerGatewayResource;
  decidedAt: string;
};

export type AcceleratorCustomerGatewayVault = {
  issueToken: (args: {
    tokenId?: string | null;
    principalId: string;
    principalClass: AcceleratorCustomerGatewayPrincipalClass;
    scope: AcceleratorCustomerGatewayScope;
    allowedActions: readonly AcceleratorCustomerGatewayAction[];
    allowedExternalSystemIds?: readonly string[] | null;
    issuedAt?: string | null;
    expiresAt: string;
  }) => AcceleratorCustomerGatewayToken;
  rotateToken: (tokenValue: string, args?: {
    issuedAt?: string | null;
    expiresAt?: string | null;
  }) => AcceleratorCustomerGatewayToken;
  revokeToken: (tokenValue: string, revokedAt?: string | null) => AcceleratorCustomerGatewayToken;
  readToken: (tokenValue: string) => AcceleratorCustomerGatewayToken | null;
};

export type AcceleratorCustomerGatewayIamPolicy = {
  authorize: (args: {
    tokenValue: string;
    action: AcceleratorCustomerGatewayAction;
    resource: AcceleratorCustomerGatewayResource;
    decidedAt?: string | null;
  }) => AcceleratorCustomerGatewayPolicyDecision;
  listDecisions: () => readonly AcceleratorCustomerGatewayPolicyDecision[];
};

export type AcceleratorCustomerCrmRecord = {
  schema: "accelerator.customer_crm_record";
  version: 1;
  externalSystemId: string;
  externalObjectId: string;
  objectClass: "member" | "honoree_member" | "client" | "company";
  sourceKind: Extract<AcceleratorSourceKind, "airtable" | "webhook" | "csv" | "manual">;
  fields: Record<string, unknown>;
  externalVersion: string;
  updatedAt: string;
};

export type AcceleratorCustomerRawPayloadRecord = {
  schema: "accelerator.customer_raw_payload_record";
  version: 1;
  tenantId: string;
  dataPlaneId: string;
  runtimeScopeId: string;
  externalSystemId: string;
  externalObjectId: string;
  rawPayloadRef: string;
  payloadHash: string;
  payload: Record<string, unknown>;
  writtenAt: string;
};

export type AcceleratorCustomerRawPayloadStore = {
  putRawPayload: (args: {
    tokenValue: string;
    scope: AcceleratorCustomerGatewayScope;
    externalSystemId: string;
    externalObjectId: string;
    payload: Record<string, unknown>;
    writtenAt?: string | null;
  }) => AcceleratorCustomerRawPayloadRecord;
  readRawPayload: (args: {
    tokenValue: string;
    rawPayloadRef: string;
    readAt?: string | null;
  }) => Record<string, unknown>;
  hasRawPayload: (rawPayloadRef: string) => boolean;
  listRawPayloadRefs: () => readonly string[];
};

export type AcceleratorCustomerGatewayEvent = {
  schema: "accelerator.customer_gateway_event";
  version: 1;
  eventId: string;
  eventType: "customer.source_record_captured" | "customer.writeback_dispatched";
  tenantId: string;
  dataPlaneId: string;
  runtimeScopeId: string;
  externalSystemId: string;
  externalObjectId: string;
  rawPayloadRef: string | null;
  payloadHash: string | null;
  occurredAt: string;
};

export type AcceleratorCustomerGatewayEventBus = {
  publishEvent: (args: {
    tokenValue: string;
    event: Omit<AcceleratorCustomerGatewayEvent, "schema" | "version" | "eventId"> & {
      eventId?: string | null;
    };
  }) => AcceleratorCustomerGatewayEvent;
  listEvents: () => readonly AcceleratorCustomerGatewayEvent[];
};

export type AcceleratorCustomerSourceCapture = {
  schema: "accelerator.customer_source_capture";
  version: 1;
  sourceInput: IngestPortalSourceEventInput;
  rawPayloadRef: string;
  payloadHash: string;
  externalVersion: string;
  customerEventId: string;
  policyDecisionIds: readonly string[];
};

export type AcceleratorCustomerWritebackApiRequest = {
  schema: "accelerator.customer_writeback_api_request";
  version: 1;
  requestId: string;
  proposalId: string;
  dispatchId: string;
  targetSystemId: string;
  externalObjectId: string;
  proposedPatchHash: string;
  policyDecisionId: string;
  receivedAt: string;
};

export type AcceleratorCustomerWritebackApi = {
  dispatchGovernedWriteback: (args: {
    tokenValue: string;
    proposal: AcceleratorWritebackProposal;
    dispatch: AcceleratorWritebackDispatch;
    receivedAt?: string | null;
  }) => {
    status: "acknowledged" | "failed";
    externalAckId: string | null;
    externalVersionAfter: string | null;
    failureClass: string | null;
    receivedAt: string;
  };
  listRequests: () => readonly AcceleratorCustomerWritebackApiRequest[];
};

export type AcceleratorCustomerGatewayHarness = {
  scope: AcceleratorCustomerGatewayScope;
  context: AcceleratorStateEngineContext;
  stateEngineStore: import("@/lib/accelerator/state-engine").AcceleratorStateEngineStore;
  vault: AcceleratorCustomerGatewayVault;
  policy: AcceleratorCustomerGatewayIamPolicy;
  rawPayloadStore: AcceleratorCustomerRawPayloadStore;
  eventBus: AcceleratorCustomerGatewayEventBus;
  crmTable: {
    readRecord: (args: {
      tokenValue: string;
      scope: AcceleratorCustomerGatewayScope;
      externalSystemId: string;
      externalObjectId: string;
      readAt?: string | null;
    }) => AcceleratorCustomerCrmRecord;
  };
  writebackApi: AcceleratorCustomerWritebackApi;
  tokens: {
    sourceAdapter: AcceleratorCustomerGatewayToken;
    writebackAdapter: AcceleratorCustomerGatewayToken;
    customerAdmin: AcceleratorCustomerGatewayToken;
    coarrayRuntime: AcceleratorCustomerGatewayToken;
  };
  runPilotLoop: (args?: {
    sourceTokenValue?: string | null;
    writebackTokenValue?: string | null;
    proposedPatch?: Record<string, unknown> | null;
    materializedAt?: string | null;
  }) => Promise<AcceleratorCustomerGatewayHarnessResult>;
};

export type AcceleratorCustomerGatewayHarnessResult = {
  sourceCapture: AcceleratorCustomerSourceCapture;
  sourceEvent: import("@/lib/accelerator/object-system").AcceleratorSourceEvent;
  portalObject: AcceleratorPortalObject;
  externalObjectBinding: AcceleratorExternalObjectBinding;
  fieldAuthorityRules: readonly AcceleratorExternalFieldAuthorityRule[];
  sourcePayloadRefs: readonly AcceleratorSourcePayloadRef[];
  outputRoutes: readonly AcceleratorOutputRoute[];
  materialization: MaterializeProjectionEffectsResult;
  outputReceipt: AcceleratorOutputMaterializationReceipt;
  proposal: AcceleratorWritebackProposal;
  validation: AcceleratorWritebackValidation;
  dispatch: AcceleratorWritebackDispatch;
  writebackReceipt: AcceleratorWritebackReceipt;
  approvalPolicy: AcceleratorWritebackApprovalPolicy;
  primitiveRuns: readonly AcceleratorPrimitiveRunRecord[];
  writebackRuntime: {
    actor: AcceleratorPrimitiveActor;
    scope: AcceleratorPrimitiveScope;
  };
};
