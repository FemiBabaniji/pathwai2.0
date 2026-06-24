import { describe, expect, it } from "vitest";
import {
  buildExternalObjectBinding,
  type AcceleratorExternalFieldAuthorityRule,
} from "@/lib/accelerator/external-authority";
import {
  buildAcceleratorObjectProjectionRecord,
  buildAcceleratorSourceEvent,
} from "@/lib/accelerator/object-system";
import {
  buildOutputMaterializationReceipt,
  buildOutputRoute,
} from "@/lib/accelerator/output-plane";
import {
  createInMemoryAcceleratorStateEngineStore,
} from "@/lib/accelerator/state-engine";
import {
  createPilotExternalWritebackAdapter,
  dispatchExternalWriteback,
  proposeExternalWriteback,
  recordExternalWritebackReceipt,
  runExternalWritebackDispatchPrimitive,
  runExternalWritebackProposePrimitive,
  runExternalWritebackRecordAckPrimitive,
  runExternalWritebackValidatePrimitive,
  validateExternalWriteback,
  type AcceleratorWritebackApprovalPolicy,
} from "@/lib/accelerator/writeback";
import type {
  AcceleratorPrimitiveActor,
  AcceleratorPrimitiveRunRecord,
  AcceleratorPrimitiveRunStore,
  AcceleratorPrimitiveScope,
} from "@/lib/accelerator/primitives";

describe("accelerator external writeback lifecycle", () => {
  it("records proposal, policy decision, dry run, dispatch, ACK, version, and primitive evidence", async () => {
    const fixture = buildWritebackFixture();
    const stateEngineStore = createInMemoryAcceleratorStateEngineStore();
    const primitiveRuns: AcceleratorPrimitiveRunRecord[] = [];
    const runtime = primitiveRuntime();
    await stateEngineStore.recordWritebackApprovalPolicy(fixture.operatorApprovalPolicy);
    const externalAdapter = createPilotExternalWritebackAdapter({
      targetSystemId: fixture.outputReceipt.citationPacket.externalSystemId,
      initialObjects: {
        [fixture.outputReceipt.citationPacket.externalObjectId]: { coarrayReportRef: null },
      },
    });

    const proposal = await runExternalWritebackProposePrimitive({
      ...runtime,
      primitiveRunStore: captureRunStore(primitiveRuns),
      stateEngineStore,
      outputReceipt: fixture.outputReceipt,
      externalObjectBinding: fixture.externalObjectBinding,
      fieldAuthorityRules: fixture.fieldAuthorityRules,
      targetSystemId: fixture.outputReceipt.citationPacket.externalSystemId,
      externalObjectId: fixture.outputReceipt.citationPacket.externalObjectId,
      proposedPatch: { coarrayReportRef: "report_artifact://output_route_report/ref-1" },
      proposedAt: "2026-05-20T00:02:00.000Z",
    });
    const validation = await runExternalWritebackValidatePrimitive({
      ...runtime,
      primitiveRunStore: captureRunStore(primitiveRuns),
      stateEngineStore,
      proposal,
      approvalMode: "operator_approved",
      approvalPolicyId: fixture.operatorApprovalPolicy.policyId,
      validatedAt: "2026-05-20T00:02:01.000Z",
    });
    const dispatch = await runExternalWritebackDispatchPrimitive({
      ...runtime,
      primitiveRunStore: captureRunStore(primitiveRuns),
      stateEngineStore,
      proposal,
      validation,
      dispatchedAt: "2026-05-20T00:02:02.000Z",
    });
    const receipt = await runExternalWritebackRecordAckPrimitive({
      ...runtime,
      primitiveRunStore: captureRunStore(primitiveRuns),
      stateEngineStore,
      proposal,
      dispatch,
      externalAdapter,
      receivedAt: "2026-05-20T00:02:03.000Z",
    });

    expect(proposal).toMatchObject({
      policyDecisionId: fixture.outputReceipt.policyDecisionId,
      primitiveRunId: fixture.outputReceipt.primitiveRunId,
      projectionId: fixture.outputReceipt.projectionId,
      outputReceiptId: fixture.outputReceipt.receiptId,
    });
    expect(validation).toMatchObject({
      proposalId: proposal.proposalId,
      allowed: true,
      approvalMode: "operator_approved",
      approvedByActorId: "operator-writeback",
      approvalPolicyId: "accelerator.writeback.policy.operator_approval.v1",
    });
    expect(validation.dryRunHash).toHaveLength(64);
    expect(dispatch).toMatchObject({
      proposalId: proposal.proposalId,
      dispatchStatus: "dispatched",
      idempotencyKey: proposal.idempotencyKey,
    });
    expect(receipt).toMatchObject({
      proposalId: proposal.proposalId,
      dispatchId: dispatch.dispatchId,
      externalAckId: expect.stringMatching(/^pilot_ack_/),
      externalVersionAfter: expect.stringMatching(/^pilot_version_/),
      status: "acknowledged",
    });
    expect(externalAdapter.readExternalObject(fixture.outputReceipt.citationPacket.externalObjectId)).toMatchObject({
      coarrayReportRef: "report_artifact://output_route_report/ref-1",
    });
    expect(await stateEngineStore.listWritebackProposals(writebackScope())).toHaveLength(1);
    expect(await stateEngineStore.listWritebackReceipts(writebackScope())).toHaveLength(1);
    expect(primitiveRuns.map((run) => run.primitiveId)).toEqual([
      "accelerator.writeback.propose",
      "accelerator.writeback.propose",
      "accelerator.writeback.validate",
      "accelerator.writeback.validate",
      "accelerator.writeback.dispatch",
      "accelerator.writeback.dispatch",
      "accelerator.writeback.record_ack",
      "accelerator.writeback.record_ack",
    ]);
  });

  it("requires successful ACK receipts to carry the external version after write", () => {
    const fixture = buildWritebackFixture();
    const proposal = fixture.proposal;
    const validation = runValidationForFixture(proposal);
    const dispatch = runDispatchForFixture(proposal, validation);
    const malformedAckAdapter = {
      dispatchWriteback: () => ({
        status: "acknowledged" as const,
        externalAckId: "ack_without_version",
        externalVersionAfter: null,
        failureClass: null,
      }),
    };

    expect(() => fixture.recordReceipt({
      proposal,
      dispatch,
      adapterResult: malformedAckAdapter.dispatchWriteback(),
    })).toThrow(/external version after write/);
  });

  it("fails closed when approval policy is absent or does not authorize the actor", async () => {
    const fixture = buildWritebackFixture();
    const stateEngineStore = createInMemoryAcceleratorStateEngineStore();
    const runtime = primitiveRuntime();

    await expect(runExternalWritebackValidatePrimitive({
      ...runtime,
      stateEngineStore,
      proposal: fixture.proposal,
      approvalMode: "operator_approved",
      approvalPolicyId: fixture.operatorApprovalPolicy.policyId,
    })).rejects.toThrow(/persisted approval policy/);

    await stateEngineStore.recordWritebackApprovalPolicy({
      ...fixture.operatorApprovalPolicy,
      allowedActorIds: ["operator-other"],
    });

    await expect(runExternalWritebackValidatePrimitive({
      ...runtime,
      stateEngineStore,
      proposal: fixture.proposal,
      approvalMode: "operator_approved",
      approvalPolicyId: fixture.operatorApprovalPolicy.policyId,
    })).rejects.toThrow(/blocks actor/);
  });
});

export function buildWritebackFixture() {
  const sourceEvent = buildAcceleratorSourceEvent({
    sourceKind: "airtable",
    tenantId: "tenant_writeback",
    portalId: null,
    dataPlaneId: "data_plane_program_ops_airtable",
    runtimeScopeId: "runtime_scope_program_ops_enrichment",
    externalId: "rec_writeback_stage4",
    externalAuthorityRef: {
      externalSystemId: "external_system_airtable_founders",
      externalObjectId: "rec_writeback_stage4",
      objectClass: "member",
    },
    customerRawPayloadRef: "customer-store://airtable/base/table/rec_writeback_stage4",
    payloadStoragePolicy: "hash_ref_only",
    redactedPayloadPreview: { fields: ["emailHash"] },
    normalizedPayload: { emailHash: "sha256:member" },
    acceptedAt: "2026-05-20T00:00:00.000Z",
  });
  const projection = buildAcceleratorObjectProjectionRecord({
    channel: "object_projection.external_writeback",
    tenantId: "tenant_writeback",
    portalId: null,
    dataPlaneId: "data_plane_program_ops_airtable",
    runtimeScopeId: "runtime_scope_program_ops_enrichment",
    projectionTargetId: "projection_target_external_writeback",
    projectionTargetKind: "external_writeback",
    sourceEventId: sourceEvent.sourceEventId,
    objectId: "object_member_writeback",
    primitiveRunId: "primitive_run_output_materialization",
    releaseId: "release_writeback_stage4",
    status: "succeeded",
    outputRef: "external_writeback://output_route_external_writeback/ref-1",
  });
  const route = buildOutputRoute({
    outputRouteId: "output_route_external_writeback",
    tenantId: "tenant_writeback",
    dataPlaneId: "data_plane_program_ops_airtable",
    runtimeScopeId: "runtime_scope_program_ops_enrichment",
    projectionTargetId: "projection_target_external_writeback",
    targetKind: "external_writeback",
    targetSystemId: "external_system_airtable_founders",
    requiredCitationPolicy: "strict",
    requiredPolicyClass: "accelerator.writeback.propose",
  });
  const outputReceipt = buildOutputMaterializationReceipt({
    route,
    sourceEvent,
    projection,
    policyDecision: { decisionId: "output_policy_decision_writeback", allowed: true },
    outputRef: projection.outputRef!,
    materializedAt: "2026-05-20T00:00:01.000Z",
  });
  const externalObjectBinding = buildExternalObjectBinding({
    sourceEvent,
    objectId: projection.objectId,
    objectClass: "member",
    externalSystemKind: "airtable",
    fieldAuthorityRuleSetId: "field_rules_writeback_v1",
  });
  const fieldAuthorityRules: readonly AcceleratorExternalFieldAuthorityRule[] = [{
    schema: "accelerator.external_field_authority_rule",
    version: 1,
    ruleId: "field_rule_coarray_report_ref",
    tenantId: "tenant_writeback",
    dataPlaneId: "data_plane_program_ops_airtable",
    runtimeScopeId: "runtime_scope_program_ops_enrichment",
    externalSystemId: "external_system_airtable_founders",
    objectClass: "member",
    fieldPath: "coarrayReportRef",
    authority: "coarray_derived_cache",
    sourcePriority: ["external_system_airtable_founders"],
    writebackAllowed: true,
    createdAt: "2026-05-20T00:00:00.000Z",
  }];
  const proposal = runProposalForFixture(outputReceipt, externalObjectBinding, fieldAuthorityRules);
  return {
    sourceEvent,
    projection,
    route,
    outputReceipt,
    externalObjectBinding,
    fieldAuthorityRules,
    proposal,
    autoApprovalPolicy: writebackApprovalPolicy("auto_approved_by_policy"),
    operatorApprovalPolicy: writebackApprovalPolicy("operator_approved"),
    recordReceipt: runReceiptForFixture,
  };
}

export function primitiveRuntime(): {
  actor: AcceleratorPrimitiveActor;
  scope: AcceleratorPrimitiveScope;
} {
  return {
    actor: {
      actorId: "operator-writeback",
      actorClass: "operator",
      tenantId: "tenant_writeback",
    },
    scope: {
      tenantId: "tenant_writeback",
      portalId: null,
      dataPlaneId: "data_plane_program_ops_airtable",
      runtimeScopeId: "runtime_scope_program_ops_enrichment",
      projectionTargetId: "projection_target_external_writeback",
      projectionTargetKind: "external_writeback",
      requestedSurface: "operator",
    },
  };
}

export function captureRunStore(records: AcceleratorPrimitiveRunRecord[]): AcceleratorPrimitiveRunStore {
  const idempotency = new Map<string, { inputHash: string; runId: string }>();
  return {
    recordRun: (record) => {
      records.push(record);
    },
    rememberIdempotency: (idempotencyKey, inputHash, runId) => {
      idempotency.set(idempotencyKey, { inputHash, runId });
    },
    readIdempotentRun: (idempotencyKey) => idempotency.get(idempotencyKey) ?? null,
  };
}

function runProposalForFixture(
  outputReceipt: ReturnType<typeof buildOutputMaterializationReceipt>,
  externalObjectBinding: ReturnType<typeof buildExternalObjectBinding>,
  fieldAuthorityRules: readonly AcceleratorExternalFieldAuthorityRule[],
) {
  return proposeExternalWriteback({
    outputReceipt,
    externalObjectBinding,
    fieldAuthorityRules,
    targetSystemId: outputReceipt.citationPacket.externalSystemId,
    externalObjectId: outputReceipt.citationPacket.externalObjectId,
    proposedPatch: { coarrayReportRef: "report_artifact://output_route_report/ref-1" },
  });
}

function runValidationForFixture(proposal: ReturnType<typeof proposeExternalWriteback>) {
  return validateExternalWriteback({
    proposal,
    approvalPolicy: writebackApprovalPolicy("auto_approved_by_policy"),
    actor: {
      actorId: "writeback-worker",
      actorClass: "worker",
      tenantId: "tenant_writeback",
    },
    scope: {
      ...writebackScope(),
      requestedSurface: "worker",
    },
    approvalMode: "auto_approved_by_policy",
  });
}

function runDispatchForFixture(
  proposal: ReturnType<typeof proposeExternalWriteback>,
  validation: ReturnType<typeof validateExternalWriteback>,
) {
  return dispatchExternalWriteback({
    proposal,
    validation,
    persistedValidation: validation,
  });
}

function runReceiptForFixture(args: Parameters<typeof recordExternalWritebackReceipt>[0]) {
  return recordExternalWritebackReceipt(args);
}

function writebackScope() {
  return {
    tenantId: "tenant_writeback",
    portalId: null,
    dataPlaneId: "data_plane_program_ops_airtable",
    runtimeScopeId: "runtime_scope_program_ops_enrichment",
  };
}

function writebackApprovalPolicy(
  approvalMode: AcceleratorWritebackApprovalPolicy["approvalMode"],
): AcceleratorWritebackApprovalPolicy {
  return {
    schema: "accelerator.writeback_approval_policy",
    version: 1,
    policyId: approvalMode === "operator_approved"
      ? "accelerator.writeback.policy.operator_approval.v1"
      : "accelerator.writeback.policy.auto_approval.v1",
    tenantId: "tenant_writeback",
    dataPlaneId: "data_plane_program_ops_airtable",
    runtimeScopeId: "runtime_scope_program_ops_enrichment",
    targetSystemId: "external_system_airtable_founders",
    approvalMode,
    status: "active",
    allowedActorClasses: approvalMode === "operator_approved" ? ["operator"] : ["worker"],
    allowedActorIds: approvalMode === "operator_approved" ? ["operator-writeback"] : [],
    allowedPatchFields: ["coarrayReportRef"],
    createdAt: "2026-05-20T00:00:00.000Z",
  };
}
