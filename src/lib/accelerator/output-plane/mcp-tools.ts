import {
  assertOutputRouteStrictGovernance,
  requiredPolicyClassForOutputTargetKind,
  type AcceleratorOutputCitationPacket,
  type AcceleratorOutputMaterializationReceipt,
  type AcceleratorOutputRoute,
  type AcceleratorOutputTargetKind,
} from "./contracts";
import {
  hashAcceleratorPrimitiveValue,
  type AcceleratorPrimitiveActor,
} from "@/lib/accelerator/primitives";
import type { AcceleratorStateEngineStore, Scope } from "@/lib/accelerator/state-engine";
import { assertOutputPayloadDataMinimized } from "./payload-minimization";

export type McpOutputDurableStore = Pick<AcceleratorStateEngineStore, "readOutputRoute" | "listOutputMaterializationReceipts">;
export type AcceleratorMcpOutputActor = AcceleratorPrimitiveActor & {
  dataPlaneId?: string | null;
  runtimeScopeId?: string | null;
};

export const ACCELERATOR_MCP_OUTPUT_TOOLS = {
  proposeOutputMaterialization: "propose_output_materialization",
  inspectOutputReceipt: "inspect_output_receipt",
  inspectProjectionFreshness: "inspect_projection_freshness",
  readCitationPacket: "read_citation_packet",
} as const;

export const ACCELERATOR_MCP_DENIED_OUTPUT_ACTIONS = {
  directRawDataRead: "direct_raw_data_read",
  directObjectMutation: "direct_object_mutation",
  directWritebackDispatchWithoutPolicy: "direct_writeback_dispatch_without_policy",
  callerSuppliedContextPack: "caller_supplied_context_pack",
} as const;

export type AcceleratorMcpOutputToolName = typeof ACCELERATOR_MCP_OUTPUT_TOOLS[keyof typeof ACCELERATOR_MCP_OUTPUT_TOOLS];
export type AcceleratorMcpDeniedOutputAction = typeof ACCELERATOR_MCP_DENIED_OUTPUT_ACTIONS[keyof typeof ACCELERATOR_MCP_DENIED_OUTPUT_ACTIONS];

export type AcceleratorMcpOutputMaterializationProposal = {
  schema: "accelerator.mcp_output_materialization_proposal";
  version: 1;
  proposalId: string;
  proposedByActorId: string | null;
  tenantId: string;
  dataPlaneId: string;
  runtimeScopeId: string;
  toolName: typeof ACCELERATOR_MCP_OUTPUT_TOOLS.proposeOutputMaterialization;
  targetKind: "portal_projection" | "report_artifact" | "external_writeback";
  outputRouteId: string;
  projectionTargetId: string;
  targetSystemId: string | null;
  requiredPolicyClass: string;
  citationPacket: AcceleratorOutputCitationPacket;
  executionAllowed: false;
  status: "proposed";
  proposedAt: string;
};

export type AcceleratorMcpReceiptInspection = {
  schema: "accelerator.mcp_output_receipt_inspection";
  version: 1;
  receiptId: string;
  outputRef: string;
  targetKind: AcceleratorOutputTargetKind;
  materializationStatus: AcceleratorOutputMaterializationReceipt["materializationStatus"];
  citationPacket: AcceleratorOutputCitationPacket;
};

export type AcceleratorMcpProjectionFreshnessInspection = {
  schema: "accelerator.mcp_projection_freshness_inspection";
  version: 1;
  projectionId: string;
  outputRouteId: string;
  freshnessStatus: AcceleratorOutputCitationPacket["freshnessStatus"];
  redactionState: AcceleratorOutputCitationPacket["redactionState"];
  materializationStatus: AcceleratorOutputMaterializationReceipt["materializationStatus"];
};

export function assertMcpOutputToolAllowed(args: {
  toolName: AcceleratorMcpOutputToolName | AcceleratorMcpDeniedOutputAction | string;
  callerSuppliedContextPack?: unknown;
}) {
  if (args.callerSuppliedContextPack) {
    throw new Error("MCP output tools must not accept caller-supplied context packs.");
  }
  if (Object.values(ACCELERATOR_MCP_OUTPUT_TOOLS).includes(args.toolName as AcceleratorMcpOutputToolName)) {
    return;
  }
  if (args.toolName === ACCELERATOR_MCP_DENIED_OUTPUT_ACTIONS.directRawDataRead) {
    throw new Error("MCP output tools cannot perform direct raw data reads.");
  }
  if (args.toolName === ACCELERATOR_MCP_DENIED_OUTPUT_ACTIONS.directObjectMutation) {
    throw new Error("MCP output tools cannot directly mutate canonical objects.");
  }
  if (args.toolName === ACCELERATOR_MCP_DENIED_OUTPUT_ACTIONS.directWritebackDispatchWithoutPolicy) {
    throw new Error("MCP output tools cannot dispatch writebacks without governed policy approval.");
  }
  throw new Error(`MCP output tool ${args.toolName} is not allowed.`);
}

export async function proposeMcpOutputMaterialization(args: {
  actor: AcceleratorMcpOutputActor;
  store: McpOutputDurableStore;
  scope: Scope;
  outputRouteId: string;
  receiptId: string;
  callerSuppliedContextPack?: unknown;
  proposedAt?: string | null;
}): Promise<AcceleratorMcpOutputMaterializationProposal> {
  assertMcpOutputToolAllowed({
    toolName: ACCELERATOR_MCP_OUTPUT_TOOLS.proposeOutputMaterialization,
    callerSuppliedContextPack: args.callerSuppliedContextPack,
  });
  assertMcpActor(args.actor);
  assertMcpActorScope(args.actor, args.scope);
  const { route, receipt } = await loadDurableMcpOutputContext(args);
  return buildMcpOutputMaterializationProposal({
    actor: args.actor,
    route,
    citationPacket: receipt.citationPacket,
    proposedAt: args.proposedAt,
  });
}

function buildMcpOutputMaterializationProposal(args: {
  actor: AcceleratorMcpOutputActor;
  route: AcceleratorOutputRoute;
  citationPacket: AcceleratorOutputCitationPacket;
  proposedAt?: string | null;
}): AcceleratorMcpOutputMaterializationProposal {
  assertOutputRouteStrictGovernance(args.route);
  const targetKind = args.route.targetKind;
  assertMcpProposableTarget(targetKind);
  assertRouteMatchesCitation(args.route, args.citationPacket);
  assertNoMcpRawDataKeys(args.citationPacket);

  const proposedAt = args.proposedAt ?? new Date().toISOString();
  return {
    schema: "accelerator.mcp_output_materialization_proposal",
    version: 1,
    proposalId: `mcp_output_proposal_${hashAcceleratorPrimitiveValue({
      actorId: args.actor.actorId,
      outputRouteId: args.route.outputRouteId,
      projectionId: args.citationPacket.projectionId,
      proposedAt,
    }).slice(0, 32)}`,
    proposedByActorId: args.actor.actorId,
    tenantId: args.route.tenantId,
    dataPlaneId: args.route.dataPlaneId,
    runtimeScopeId: args.route.runtimeScopeId,
    toolName: ACCELERATOR_MCP_OUTPUT_TOOLS.proposeOutputMaterialization,
    targetKind,
    outputRouteId: args.route.outputRouteId,
    projectionTargetId: args.route.projectionTargetId!,
    targetSystemId: args.route.targetSystemId,
    requiredPolicyClass: requiredPolicyClassForOutputTargetKind(targetKind),
    citationPacket: args.citationPacket,
    executionAllowed: false,
    status: "proposed",
    proposedAt,
  };
}

export function inspectMcpOutputReceipt(args: {
  actor: AcceleratorMcpOutputActor;
  store: McpOutputDurableStore;
  scope: Scope;
  receiptId: string;
  callerSuppliedContextPack?: unknown;
}): Promise<AcceleratorMcpReceiptInspection> {
  assertMcpOutputToolAllowed({
    toolName: ACCELERATOR_MCP_OUTPUT_TOOLS.inspectOutputReceipt,
    callerSuppliedContextPack: args.callerSuppliedContextPack,
  });
  assertMcpActor(args.actor);
  assertMcpActorScope(args.actor, args.scope);
  return loadDurableOutputReceipt(args).then((receipt) => {
    assertNoMcpRawDataKeys(receipt.citationPacket);
    return {
      schema: "accelerator.mcp_output_receipt_inspection",
      version: 1,
      receiptId: receipt.receiptId,
      outputRef: receipt.outputRef,
      targetKind: receipt.targetKind,
      materializationStatus: receipt.materializationStatus,
      citationPacket: receipt.citationPacket,
    };
  });
}

export async function inspectMcpProjectionFreshness(args: {
  actor: AcceleratorMcpOutputActor;
  store: McpOutputDurableStore;
  scope: Scope;
  receiptId: string;
  callerSuppliedContextPack?: unknown;
}): Promise<AcceleratorMcpProjectionFreshnessInspection> {
  assertMcpOutputToolAllowed({
    toolName: ACCELERATOR_MCP_OUTPUT_TOOLS.inspectProjectionFreshness,
    callerSuppliedContextPack: args.callerSuppliedContextPack,
  });
  assertMcpActor(args.actor);
  assertMcpActorScope(args.actor, args.scope);
  const receipt = await loadDurableOutputReceipt(args);
  return {
    schema: "accelerator.mcp_projection_freshness_inspection",
    version: 1,
    projectionId: receipt.projectionId,
    outputRouteId: receipt.outputRouteId,
    freshnessStatus: receipt.citationPacket.freshnessStatus,
    redactionState: receipt.citationPacket.redactionState,
    materializationStatus: receipt.materializationStatus,
  };
}

export async function readMcpCitationPacket(args: {
  actor: AcceleratorMcpOutputActor;
  store: McpOutputDurableStore;
  scope: Scope;
  receiptId: string;
  callerSuppliedContextPack?: unknown;
}) {
  assertMcpOutputToolAllowed({
    toolName: ACCELERATOR_MCP_OUTPUT_TOOLS.readCitationPacket,
    callerSuppliedContextPack: args.callerSuppliedContextPack,
  });
  assertMcpActor(args.actor);
  assertMcpActorScope(args.actor, args.scope);
  const receipt = await loadDurableOutputReceipt(args);
  assertNoMcpRawDataKeys(receipt.citationPacket);
  return receipt.citationPacket;
}

async function loadDurableMcpOutputContext(args: {
  store: McpOutputDurableStore;
  scope: Scope;
  outputRouteId: string;
  receiptId: string;
}) {
  const route = await args.store.readOutputRoute(args.outputRouteId, args.scope);
  if (!route) {
    throw new Error("MCP output tools require a durable output route in scope.");
  }
  const receipt = await loadDurableOutputReceipt(args);
  if (receipt.outputRouteId !== route.outputRouteId) {
    throw new Error("MCP output receipt does not belong to the requested output route.");
  }
  if (receipt.targetKind !== route.targetKind || receipt.projectionTargetId !== route.projectionTargetId) {
    throw new Error("MCP output receipt does not match the durable route target.");
  }
  return { route, receipt };
}

async function loadDurableOutputReceipt(args: {
  store: McpOutputDurableStore;
  scope: Scope;
  receiptId: string;
}) {
  const receipts = await args.store.listOutputMaterializationReceipts(args.scope);
  const receipt = receipts.find((candidate) => candidate.receiptId === args.receiptId) ?? null;
  if (!receipt) {
    throw new Error("MCP output tools require a durable output receipt in scope.");
  }
  return receipt;
}

export function assertNoMcpRawDataKeys(value: unknown, path = "$") {
  assertOutputPayloadDataMinimized(value, {
    label: "MCP output tools",
    path,
  });
}

function assertMcpActor(actor: AcceleratorMcpOutputActor) {
  if (actor.actorClass !== "mcp") {
    throw new Error("MCP output tools require an MCP actor.");
  }
}

function assertMcpActorScope(actor: AcceleratorMcpOutputActor, scope: Scope) {
  if (!actor.tenantId || actor.tenantId !== scope.tenantId) {
    throw new Error("MCP output actor tenant is not authorized for the requested scope.");
  }
  if (actor.portalId !== undefined && actor.portalId !== scope.portalId) {
    throw new Error("MCP output actor portal is not authorized for the requested scope.");
  }
  if (!actor.dataPlaneId || actor.dataPlaneId !== scope.dataPlaneId) {
    throw new Error("MCP output actor data plane is not authorized for the requested scope.");
  }
  if (!actor.runtimeScopeId || actor.runtimeScopeId !== scope.runtimeScopeId) {
    throw new Error("MCP output actor runtime scope is not authorized for the requested scope.");
  }
}

function assertMcpProposableTarget(targetKind: AcceleratorOutputTargetKind): asserts targetKind is AcceleratorMcpOutputMaterializationProposal["targetKind"] {
  if (targetKind !== "portal_projection" && targetKind !== "report_artifact" && targetKind !== "external_writeback") {
    throw new Error(`MCP output tools cannot propose ${targetKind} materialization.`);
  }
}

function assertRouteMatchesCitation(
  route: AcceleratorOutputRoute,
  citationPacket: AcceleratorOutputCitationPacket,
) {
  if (route.targetKind === "external_writeback" && route.targetSystemId !== citationPacket.externalSystemId) {
    throw new Error("MCP writeback proposals require route target system to match citation authority.");
  }
}
