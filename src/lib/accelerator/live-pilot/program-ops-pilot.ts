import { createCustomerGatewayPilotHarness } from "@/lib/accelerator/customer-gateway";
import {
  inspectMcpOutputReceipt,
  proposeMcpOutputMaterialization,
  readMcpCitationPacket,
  type AcceleratorMcpOutputActor,
  type AcceleratorOutputMaterializationReceipt,
  type AcceleratorOutputRoute,
  type AcceleratorOutputTargetKind,
} from "@/lib/accelerator/output-plane";
import {
  quarantineStaleOutput,
  readRecoverySnapshot,
  rebuildProjectionTarget,
  reconcileWritebackReceipt,
} from "@/lib/accelerator/reconciliation";
import type { Scope } from "@/lib/accelerator/state-engine";
import {
  ACCELERATOR_LIVE_PILOT_SCHEMA,
  ACCELERATOR_LIVE_PILOT_VERSION,
  PROGRAM_OPS_LIVE_PILOT_TARGET_KINDS,
  type AcceleratorLivePilotProductionGate,
  type AcceleratorLivePilotProductionGateId,
  type AcceleratorLivePilotProof,
} from "./contracts";
import {
  buildProgramOpsPortalAppViewContext,
} from "./portal-app-view";

export async function runProgramOpsLivePilotProof(): Promise<AcceleratorLivePilotProof> {
  const harness = createCustomerGatewayPilotHarness({
    outputTargetKinds: PROGRAM_OPS_LIVE_PILOT_TARGET_KINDS,
    businessFunctionId: "function.member.publish_external_runtime_package",
  });
  const pilot = await harness.runPilotLoop();
  const scope = {
    tenantId: harness.context.tenantId,
    portalId: harness.context.portalId,
    dataPlaneId: harness.context.dataPlaneId,
    runtimeScopeId: harness.context.runtimeScopeId,
    releaseId: harness.context.releaseId,
  } satisfies Scope;
  const receiptsByKind = indexReceiptsByKind(pilot.materialization.outputReceipts);
  const routesByKind = indexRoutesByKind(pilot.outputRoutes);
  const mcpActor: AcceleratorMcpOutputActor = {
    actorId: "program-ops-live-pilot-mcp",
    actorClass: "mcp",
    tenantId: harness.context.tenantId,
    portalId: harness.context.portalId,
    dataPlaneId: harness.context.dataPlaneId,
    runtimeScopeId: harness.context.runtimeScopeId,
  };
  const mcpReceipt = receiptsByKind.mcp_resource;
  const portalAppView = buildProgramOpsPortalAppViewContext({
    portalReceipt: receiptsByKind.portal_projection,
    appReceipt: receiptsByKind.app_runtime,
  });
  const reportReceipt = receiptsByKind.report_artifact;
  const reportRoute = routesByKind.report_artifact;
  const mcpInspection = await inspectMcpOutputReceipt({
    actor: mcpActor,
    store: harness.stateEngineStore,
    scope,
    receiptId: mcpReceipt.receiptId,
  });
  const citationPacket = await readMcpCitationPacket({
    actor: mcpActor,
    store: harness.stateEngineStore,
    scope,
    receiptId: mcpReceipt.receiptId,
  });
  const reportProposal = await proposeMcpOutputMaterialization({
    actor: mcpActor,
    store: harness.stateEngineStore,
    scope,
    outputRouteId: reportRoute.outputRouteId,
    receiptId: reportReceipt.receiptId,
    proposedAt: "2026-05-20T00:05:00.000Z",
  });

  const coarrayRawReadDenied = deniesCoarrayRawPayloadRead(harness, pilot.sourceCapture.rawPayloadRef);
  const customerAdminRawReadAllowed = readsCustomerRawPayload(harness, pilot.sourceCapture.rawPayloadRef);
  const originalMcpOutputRef = mcpReceipt.outputRef;
  const quarantine = await quarantineStaleOutput({
    context: harness.context,
    store: harness.stateEngineStore,
    operatorActorId: "program-ops-live-pilot-operator",
    reason: "live pilot replay drill: stale MCP output",
    filter: {
      sourceEventId: pilot.sourceEvent.sourceEventId,
      targetKinds: ["mcp_resource"],
    },
    startedAt: "2026-05-20T00:06:00.000Z",
    completedAt: "2026-05-20T00:06:01.000Z",
  });
  const rebuild = await rebuildProjectionTarget({
    context: harness.context,
    store: harness.stateEngineStore,
    operatorActorId: "program-ops-live-pilot-operator",
    startedAt: "2026-05-20T00:06:02.000Z",
    completedAt: "2026-05-20T00:06:03.000Z",
    plan: {
      filter: {
        sourceEventId: pilot.sourceEvent.sourceEventId,
        objectId: pilot.portalObject.objectId,
        targetKinds: ["mcp_resource"],
      },
      includeQuarantinedFailedOutbox: true,
      materializedAt: "2026-05-20T00:06:03.000Z",
    },
  });
  const afterRebuild = await readRecoverySnapshot({
    context: harness.context,
    store: harness.stateEngineStore,
  });
  const rebuiltMcpReceipt = requireReceipt(
    afterRebuild.outputReceipts.find((receipt) => receipt.targetKind === "mcp_resource") ?? null,
    "mcp_resource",
  );

  const deletedWritebackReceiptCount = await harness.stateEngineStore.deleteWritebackReceipts({
    ...scope,
    proposalId: pilot.proposal.proposalId,
    dispatchId: pilot.dispatch.dispatchId,
    receiptId: pilot.writebackReceipt.receiptId,
  });
  const recoveredWritebackReceipt = await reconcileWritebackReceipt({
    context: harness.context,
    store: harness.stateEngineStore,
    operatorActorId: "program-ops-live-pilot-operator",
    actor: pilot.writebackRuntime.actor,
    scope: pilot.writebackRuntime.scope,
    proposalId: pilot.proposal.proposalId,
    dispatchId: pilot.dispatch.dispatchId,
    receiptId: pilot.writebackReceipt.receiptId,
    externalAckEvidence: {
      status: "acknowledged",
      externalAckId: pilot.writebackReceipt.externalAckId,
      externalVersionAfter: pilot.writebackReceipt.externalVersionAfter,
      failureClass: null,
      receivedAt: pilot.writebackReceipt.receivedAt,
    },
    reason: "live pilot replay drill: restore deleted writeback ACK receipt",
    startedAt: "2026-05-20T00:06:04.000Z",
    completedAt: "2026-05-20T00:06:05.000Z",
  });

  const writebackRequest = harness.writebackApi.listRequests()[0] ?? null;
  const gates = [
    productionGate("hash_ref_only_storage", {
      sourceRawPayloadRef: pilot.sourceEvent.rawPayloadRef,
      customerRawPayloadRef: pilot.sourceEvent.customerRawPayloadRef,
      payloadStoragePolicy: pilot.sourceEvent.payloadStoragePolicy,
      customerRawPayloadHash: pilot.sourceEvent.customerRawPayloadHash,
      sourcePayloadRefCount: pilot.sourcePayloadRefs.length,
      normalizedPayloadContainsRawPii: normalizedPayloadContainsPilotPii(pilot.sourceEvent.normalizedPayload),
    }, (
      pilot.sourceEvent.rawPayloadRef === null
      && pilot.sourceEvent.payloadStoragePolicy === "hash_ref_only"
      && pilot.sourcePayloadRefs.length === 1
      && !normalizedPayloadContainsPilotPii(pilot.sourceEvent.normalizedPayload)
      && harness.rawPayloadStore.hasRawPayload(pilot.sourceCapture.rawPayloadRef)
    )),
    productionGate("no_direct_ui_canonical_writes", {
      writebackRequestId: writebackRequest?.requestId ?? null,
      proposalId: pilot.proposal.proposalId,
      validationAllowed: pilot.validation.allowed,
      dispatchId: pilot.dispatch.dispatchId,
      requestPolicyDecisionId: writebackRequest?.policyDecisionId ?? null,
      customerWritebackRequestCount: harness.writebackApi.listRequests().length,
      portalAppViewToolNames: portalAppView.availableTools.map((tool) => tool.name),
      portalAppViewPrimitiveIds: portalAppView.availableTools.map((tool) => tool.primitiveId),
      excludedDirectMutationPrimitiveIds: portalAppView.excludedDirectMutationPrimitiveIds,
    }, (
      harness.writebackApi.listRequests().length === 1
      && Boolean(writebackRequest?.policyDecisionId)
      && pilot.validation.allowed
      && pilot.dispatch.dispatchStatus === "dispatched"
      && portalAppView.availableTools.every((tool) => !portalAppView.excludedDirectMutationPrimitiveIds.includes(tool.primitiveId))
    )),
    productionGate("no_service_role_customer_reads", {
      coarrayRawReadDenied,
      customerAdminRawReadAllowed,
    }, coarrayRawReadDenied && customerAdminRawReadAllowed),
    productionGate("mcp_outputs_require_citations", {
      mcpReceiptId: mcpInspection.receiptId,
      citationProjectionId: citationPacket.projectionId,
      citationRedactionState: citationPacket.redactionState,
      reportProposalId: reportProposal.proposalId,
      reportProposalExecutionAllowed: reportProposal.executionAllowed,
    }, (
      citationPacket.redactionState === "hash_ref_only"
      && mcpInspection.materializationStatus === "materialized"
      && reportProposal.executionAllowed === false
      && reportProposal.citationPacket.projectionId === reportReceipt.projectionId
    )),
    productionGate("writeback_requires_ack_receipt", {
      proposalId: pilot.proposal.proposalId,
      dispatchId: pilot.dispatch.dispatchId,
      receiptId: pilot.writebackReceipt.receiptId,
      externalAckId: pilot.writebackReceipt.externalAckId,
      externalVersionAfter: pilot.writebackReceipt.externalVersionAfter,
      deletedWritebackReceiptCount,
      restoredReceiptId: recoveredWritebackReceipt.receipt.receiptId,
    }, (
      pilot.writebackReceipt.status === "acknowledged"
      && Boolean(pilot.writebackReceipt.externalAckId)
      && Boolean(pilot.writebackReceipt.externalVersionAfter)
      && deletedWritebackReceiptCount === 1
      && recoveredWritebackReceipt.restoredReceipt
    )),
    productionGate("replay_drill_required", {
      quarantinedOutboxItemIds: quarantine.quarantinedOutboxItemIds,
      rebuiltReceiptIds: rebuild.materialization.outputReceipts.map((receipt) => receipt.receiptId),
      originalMcpOutputRef,
      rebuiltMcpOutputRef: rebuiltMcpReceipt.outputRef,
    }, (
      quarantine.quarantinedOutboxItemIds.length === 1
      && rebuild.materialization.outputReceipts.length === 1
      && rebuiltMcpReceipt.outputRef === originalMcpOutputRef
      && recoveredWritebackReceipt.receipt.receiptId === pilot.writebackReceipt.receiptId
    )),
  ];

  return {
    schema: ACCELERATOR_LIVE_PILOT_SCHEMA,
    version: ACCELERATOR_LIVE_PILOT_VERSION,
    pilotName: "program_ops_external_data_plane",
    acceptanceStatement: "CoArray is the governed runtime behind this workflow.",
    tenantId: harness.context.tenantId,
    dataPlaneId: harness.context.dataPlaneId!,
    runtimeScopeId: harness.context.runtimeScopeId!,
    sourceEventId: pilot.sourceEvent.sourceEventId,
    objectId: pilot.portalObject.objectId,
    outputReceiptIdsByKind: Object.fromEntries(
      PROGRAM_OPS_LIVE_PILOT_TARGET_KINDS.map((targetKind) => [targetKind, receiptsByKind[targetKind].receiptId]),
    ) as Record<AcceleratorOutputTargetKind, string>,
    mcp: {
      inspection: mcpInspection,
      citationPacket,
      reportProposal,
    },
    portalAppView,
    writeback: {
      proposalId: pilot.proposal.proposalId,
      dispatchId: pilot.dispatch.dispatchId,
      receiptId: pilot.writebackReceipt.receiptId,
      externalAckId: pilot.writebackReceipt.externalAckId!,
      externalVersionAfter: pilot.writebackReceipt.externalVersionAfter!,
      restoredReceiptId: recoveredWritebackReceipt.receipt.receiptId,
    },
    replayDrill: {
      quarantinedOutboxItemId: quarantine.quarantinedOutboxItemIds[0]!,
      rebuiltMcpReceiptId: rebuiltMcpReceipt.receiptId,
      originalMcpOutputRef,
      rebuiltMcpOutputRef: rebuiltMcpReceipt.outputRef,
    },
    productionGates: gates,
  };
}

function indexReceiptsByKind(receipts: readonly AcceleratorOutputMaterializationReceipt[]) {
  return Object.fromEntries(
    PROGRAM_OPS_LIVE_PILOT_TARGET_KINDS.map((targetKind) => [
      targetKind,
      requireReceipt(receipts.find((receipt) => receipt.targetKind === targetKind) ?? null, targetKind),
    ]),
  ) as Record<AcceleratorOutputTargetKind, AcceleratorOutputMaterializationReceipt>;
}

function indexRoutesByKind(routes: readonly AcceleratorOutputRoute[]) {
  return Object.fromEntries(
    PROGRAM_OPS_LIVE_PILOT_TARGET_KINDS.map((targetKind) => [
      targetKind,
      requireRoute(routes.find((route) => route.targetKind === targetKind) ?? null, targetKind),
    ]),
  ) as Record<AcceleratorOutputTargetKind, AcceleratorOutputRoute>;
}

function requireReceipt(
  receipt: AcceleratorOutputMaterializationReceipt | null,
  targetKind: AcceleratorOutputTargetKind,
) {
  if (!receipt) throw new Error(`Live pilot proof missing ${targetKind} output receipt.`);
  return receipt;
}

function requireRoute(route: AcceleratorOutputRoute | null, targetKind: AcceleratorOutputTargetKind) {
  if (!route) throw new Error(`Live pilot proof missing ${targetKind} output route.`);
  return route;
}

function productionGate(
  gateId: AcceleratorLivePilotProductionGateId,
  evidence: Record<string, unknown>,
  passed: boolean,
): AcceleratorLivePilotProductionGate {
  if (!passed) throw new Error(`Live pilot production gate failed: ${gateId}.`);
  return {
    gateId,
    status: "passed",
    evidence,
  };
}

function deniesCoarrayRawPayloadRead(
  harness: ReturnType<typeof createCustomerGatewayPilotHarness>,
  rawPayloadRef: string,
) {
  try {
    harness.rawPayloadStore.readRawPayload({
      tokenValue: harness.tokens.coarrayRuntime.tokenValue,
      rawPayloadRef,
      readAt: "2026-05-20T00:05:00.000Z",
    });
    return false;
  } catch {
    return true;
  }
}

function readsCustomerRawPayload(
  harness: ReturnType<typeof createCustomerGatewayPilotHarness>,
  rawPayloadRef: string,
) {
  try {
    harness.rawPayloadStore.readRawPayload({
      tokenValue: harness.tokens.customerAdmin.tokenValue,
      rawPayloadRef,
      readAt: "2026-05-20T00:05:00.000Z",
    });
    return true;
  } catch {
    return false;
  }
}

function normalizedPayloadContainsPilotPii(value: unknown) {
  const text = JSON.stringify(value);
  return text.includes("Ada Lovelace")
    || text.includes("ada@gateway.example")
    || text.includes("Analytical Engines Ltd.");
}
