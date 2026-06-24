import { describe, expect, it } from "vitest";
import {
  buildTenantSecurityContext,
  evaluateTenantAdmission,
  type TenantAccessPolicy,
  type TenantAdmissionIdentity,
} from "@/lib/accelerator/authorization";
import {
  buildOutputRoute,
  proposeExternalWritebackFromOutputReceipt,
  type AcceleratorOutputTargetKind,
} from "@/lib/accelerator/output-plane";
import {
  createPilotExternalWritebackAdapter,
  runExternalWritebackDispatchPrimitive,
  runExternalWritebackRecordAckPrimitive,
  runExternalWritebackProposePrimitive,
  runExternalWritebackValidatePrimitive,
  type AcceleratorWritebackApprovalPolicy,
} from "@/lib/accelerator/writeback";
import {
  createProductionSupabasePrimitiveRunStore,
  hashAcceleratorPrimitiveValue,
} from "@/lib/accelerator/primitives";
import {
  advancePortalObjectState,
  createInMemoryAcceleratorStateEngineStore,
  createSupabaseAcceleratorStateEngineStore,
  ingestPortalSourceEvent,
  materializePortalProjectionEffects,
  runPortalBusinessFunction,
  type AcceleratorStateEngineContext,
  type AcceleratorStateEngineStore,
} from "@/lib/accelerator/state-engine";
import {
  createAcceleratorSourceEventTemporalActivities,
  type AcceleratorSourceEventIngestionTemporalInput,
} from "@/lib/accelerator/orchestration";
import { createStatefulSupabaseStateEngineDb } from "../helpers/accelerator-state-engine-supabase-memory";

const TENANT_POLICY = {
  id: "tenant-policy:output-plane:v1",
  tenantId: "tenant_output_plane",
  version: 1,
  mode: "invite_only",
  allowedEmailDomains: [],
  blockedEmailDomains: [],
  defaultRole: "admin",
  requiresMfa: false,
  requiresSso: false,
  ssoProviderIds: [],
  inviteExpiryHours: 168,
  approvalRequired: false,
  portalAccessRules: [],
  createdBy: "owner-1",
  createdAt: "2026-05-20T00:00:00.000Z",
  publishedAt: "2026-05-20T00:00:00.000Z",
} as const satisfies TenantAccessPolicy;

const OUTPUT_TARGET_KINDS = [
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

describe("accelerator output plane materialization", () => {
  it("fans one primitive output into governed artifacts, receipts, and an external writeback proposal", async () => {
    const store = createInMemoryAcceleratorStateEngineStore();
    const context = buildContext();
    const routes = await seedOutputPlane(store, context);
    await store.recordFieldAuthorityRule(buildFieldAuthorityRule({
      context,
      fieldPath: "coarrayReportRef",
      writebackAllowed: true,
    }));

    const source = await ingestPortalSourceEvent({
      context,
      store,
      input: {
        sourceKind: "airtable",
        externalId: "rec_output_plane_ada",
        acceptedAt: "2026-05-20T00:00:01.000Z",
        customerRawPayloadRef: "customer-store://airtable/base_program/table_founders/rec_output_plane_ada",
        payloadStoragePolicy: "hash_ref_only",
        redactedPayloadPreview: { fields: ["emailHash"] },
        externalAuthorityRef: {
          externalSystemId: "external_system_airtable_founders",
          externalObjectId: "rec_output_plane_ada",
          objectClass: "member",
          sourceVersion: "airtable-revision-100",
        },
        normalizedPayload: {
          emailHash: identityHash("ada-output@example.com"),
        },
      },
    });
    const object = await advancePortalObjectState({
      context,
      store,
      input: {
        sourceEvent: source.sourceEvent,
        objectClass: "member",
      },
    });

    const run = await runPortalBusinessFunction({
      context,
      store,
      input: {
        object: object.object!,
        sourceEvent: source.sourceEvent,
        businessFunctionId: "function.member.publish_external_runtime_package",
        input: { packageKind: "founder_profile_enrichment" },
        occurredAt: "2026-05-20T00:00:02.000Z",
      },
    });

    expect(run.outboxItems).toHaveLength(OUTPUT_TARGET_KINDS.length);
    expect(new Set(run.outboxItems.map((item) => item.projectionTargetKind))).toEqual(new Set(OUTPUT_TARGET_KINDS));
    expect(run.outboxItems.every((item) => (
      item.portalId === null
      && item.projectionTargetKind
      && item.projectionTargetId === context.projectionTargetIdsByKind?.[item.projectionTargetKind]
    ))).toBe(true);

    await expect(materializePortalProjectionEffects({
      context,
      store,
      claimOwnerId: "output-plane-wildcard-route-test",
      materializedAt: "2026-05-20T00:00:02.500Z",
      outputRoutes: routes.map((route) => ({ ...route, projectionTargetId: null })),
      policyDecision: {
        decisionId: "policy_decision_output_plane_wildcard_denied",
        allowed: true,
      },
      requireStrictOutputReceipts: true,
    })).rejects.toThrow(/exact projection target/);

    const materialized = await materializePortalProjectionEffects({
      context,
      store,
      claimOwnerId: "output-plane-materialization-test",
      materializedAt: "2026-05-20T00:00:03.000Z",
      outputRoutes: routes,
      policyDecision: {
        decisionId: "policy_decision_output_plane_allowed",
        allowed: true,
      },
      requireStrictOutputReceipts: true,
    });

    expect(materialized.projections).toHaveLength(OUTPUT_TARGET_KINDS.length);
    expect(materialized.outputReceipts).toHaveLength(OUTPUT_TARGET_KINDS.length);
    expect(materialized.outputArtifacts).toHaveLength(OUTPUT_TARGET_KINDS.length);
    expect(new Set(materialized.outputReceipts.map((receipt) => receipt.targetKind))).toEqual(new Set(OUTPUT_TARGET_KINDS));
    for (const artifact of materialized.outputArtifacts) {
      const receipt = materialized.outputReceipts.find((candidate) => candidate.receiptId === artifact.receiptId);
      expect(receipt?.outputRef).toBe(artifact.outputRef);
      expect(artifact.outputRef.startsWith(`${artifact.targetKind}://`)).toBe(true);
      expect(artifact.citationPacket).toMatchObject({
        externalSystemId: "external_system_airtable_founders",
        externalObjectId: "rec_output_plane_ada",
        redactionState: "hash_ref_only",
      });
    }
    const payloadText = JSON.stringify(materialized.outputArtifacts.map((artifact) => artifact.payload));
    expect(payloadText).not.toContain("normalizedPayload");
    expect(payloadText).not.toContain("canonicalFields");
    expect(payloadText).not.toContain("customerRawPayloadRef");
    expect(payloadText).not.toContain("normalized_payload");
    expect(payloadText).not.toContain("canonical_fields");
    expect(payloadText).not.toContain("customer_raw_payload_ref");

    const reportArtifact = materialized.outputArtifacts.find((artifact) => artifact.targetKind === "report_artifact");
    const writebackReceipt = materialized.outputReceipts.find((receipt) => receipt.targetKind === "external_writeback");
    const writebackArtifact = materialized.outputArtifacts.find((artifact) => artifact.targetKind === "external_writeback");
    expect(reportArtifact?.mediaType).toBe("application/vnd.coarray.report-artifact+json");
    expect(writebackArtifact?.payload).toMatchObject({
      targetSystemId: "external_system_airtable_founders",
      externalObjectId: "rec_output_plane_ada",
      proposalStatus: "proposal_required",
    });

    const [externalBinding] = await store.listExternalObjectBindings({
      tenantId: context.tenantId,
      portalId: null,
      dataPlaneId: context.dataPlaneId,
      runtimeScopeId: context.runtimeScopeId,
    });
    const proposal = proposeExternalWritebackFromOutputReceipt({
      outputReceipt: writebackReceipt!,
      externalObjectBinding: externalBinding!,
      fieldAuthorityRules: await store.listFieldAuthorityRules({
        tenantId: context.tenantId,
        portalId: null,
        dataPlaneId: context.dataPlaneId,
        runtimeScopeId: context.runtimeScopeId,
      }),
      proposedPatch: {
        coarrayReportRef: reportArtifact!.outputRef,
      },
      proposedAt: "2026-05-20T00:00:04.000Z",
    });

    expect(proposal).toMatchObject({
      outputReceiptId: writebackReceipt!.receiptId,
      projectionId: writebackReceipt!.projectionId,
      targetSystemId: "external_system_airtable_founders",
      externalObjectId: "rec_output_plane_ada",
      status: "proposed",
    });
  });

  it("loads per-kind projection targets from durable rows in the Temporal Supabase path", async () => {
    const harness = createStatefulSupabaseStateEngineDb();
    const store = createSupabaseAcceleratorStateEngineStore(harness.db as never);
    const context = buildContext();
    await seedOutputPlane(store, context);
    await store.recordFieldAuthorityRule(buildFieldAuthorityRule({
      context,
      fieldPath: "coarrayReportRef",
      writebackAllowed: true,
    }));
    const activities = createAcceleratorSourceEventTemporalActivities({
      db: harness.db as never,
      now: () => "2026-05-20T00:01:00.000Z",
      primitiveRunStore: null,
      stateEngineStore: store,
    });
    const input = buildTemporalInput();

    const runtimeContext = await activities.load_state_engine_runtime_context(input);
    expect(runtimeContext.stateEngineContext.projectionTargetId).toBeUndefined();
    expect(runtimeContext.stateEngineContext.projectionTargetKind).toBeUndefined();
    expect(runtimeContext.stateEngineContext.projectionTargetIdsByKind).toMatchObject(context.projectionTargetIdsByKind!);

    const sourceEvent = await activities.ingest_portal_source_event(runtimeContext, input);
    const object = await activities.advance_portal_object_state(runtimeContext, sourceEvent.sourceEventId, input);
    const functions = await activities.run_portal_business_functions(
      runtimeContext,
      sourceEvent.sourceEventId,
      object.objectId,
      input,
    );
    expect(functions.outboxItemIds).toHaveLength(OUTPUT_TARGET_KINDS.length);

    const projection = await activities.materialize_projection_outbox(
      runtimeContext,
      input,
      sourceEvent.sourceEventId,
      object.objectId,
      functions.outboxItemIds,
    );

    expect(projection.projectionIds).toHaveLength(OUTPUT_TARGET_KINDS.length);
    expect(harness.rows("accelerator_projection_outbox")).toHaveLength(OUTPUT_TARGET_KINDS.length);
    expect(new Set(harness.rows("accelerator_projection_outbox").map((row) => row.projection_target_kind))).toEqual(new Set(OUTPUT_TARGET_KINDS));
    expect(harness.rows("accelerator_projection_outbox").every((row) => (
      row.projection_target_id === context.projectionTargetIdsByKind?.[row.projection_target_kind as AcceleratorOutputTargetKind]
    ))).toBe(true);
    expect(harness.rows("accelerator_output_materialization_receipts")).toHaveLength(OUTPUT_TARGET_KINDS.length);
    expect(new Set(harness.rows("accelerator_output_materialization_receipts").map((row) => row.target_kind))).toEqual(new Set(OUTPUT_TARGET_KINDS));

    const outputReceipts = await store.listOutputMaterializationReceipts({
      tenantId: context.tenantId,
      portalId: null,
      dataPlaneId: context.dataPlaneId,
      runtimeScopeId: context.runtimeScopeId,
    });
    const writebackReceipt = outputReceipts.find((receipt) => receipt.targetKind === "external_writeback");
    const [externalBinding] = await store.listExternalObjectBindings({
      tenantId: context.tenantId,
      portalId: null,
      dataPlaneId: context.dataPlaneId,
      runtimeScopeId: context.runtimeScopeId,
    });
    const writebackPrimitiveRuntime = {
      actor: {
        actorId: "operator-output-plane",
        actorClass: "worker" as const,
        tenantId: context.tenantId,
      },
      scope: {
        tenantId: context.tenantId,
        portalId: null,
        dataPlaneId: context.dataPlaneId,
        runtimeScopeId: context.runtimeScopeId,
        projectionTargetId: context.projectionTargetIdsByKind?.external_writeback,
        projectionTargetKind: "external_writeback",
        requestedSurface: "worker" as const,
      },
      primitiveRunStore: createProductionSupabasePrimitiveRunStore(harness.db as never),
      stateEngineStore: store,
    };
    const writebackApprovalPolicy = buildWritebackApprovalPolicy(context);
    await store.recordWritebackApprovalPolicy(writebackApprovalPolicy);
    const externalAdapter = createPilotExternalWritebackAdapter({
      targetSystemId: writebackReceipt!.citationPacket.externalSystemId,
      initialObjects: {
        [writebackReceipt!.citationPacket.externalObjectId]: { coarrayReportRef: null },
      },
    });
    const proposal = await runExternalWritebackProposePrimitive({
      ...writebackPrimitiveRuntime,
      outputReceipt: writebackReceipt!,
      externalObjectBinding: externalBinding!,
      fieldAuthorityRules: await store.listFieldAuthorityRules({
        tenantId: context.tenantId,
        portalId: null,
        dataPlaneId: context.dataPlaneId,
        runtimeScopeId: context.runtimeScopeId,
      }),
      targetSystemId: writebackReceipt!.citationPacket.externalSystemId,
      externalObjectId: writebackReceipt!.citationPacket.externalObjectId,
      proposedPatch: { coarrayReportRef: "report_artifact://temporal/report" },
      proposedAt: "2026-05-20T00:01:04.000Z",
    });
    const validation = await runExternalWritebackValidatePrimitive({
      ...writebackPrimitiveRuntime,
      proposal,
      approvalMode: "auto_approved_by_policy",
      approvalPolicyId: writebackApprovalPolicy.policyId,
      validatedAt: "2026-05-20T00:01:05.000Z",
    });
    await expect(store.readWritebackValidation(validation.validationId, {
      tenantId: context.tenantId,
      portalId: null,
      dataPlaneId: "data_plane_other",
      runtimeScopeId: context.runtimeScopeId,
    })).resolves.toBeNull();
    const dispatch = await runExternalWritebackDispatchPrimitive({
      ...writebackPrimitiveRuntime,
      proposal,
      validation,
      dispatchedAt: "2026-05-20T00:01:06.000Z",
    });
    await runExternalWritebackRecordAckPrimitive({
      ...writebackPrimitiveRuntime,
      proposal,
      dispatch,
      externalAdapter,
      receivedAt: "2026-05-20T00:01:07.000Z",
    });

    expect(harness.rows("accelerator_writeback_proposals")).toHaveLength(1);
    expect(harness.rows("accelerator_writeback_validations")[0]).toMatchObject({
      approval_mode: "auto_approved_by_policy",
      approval_policy_id: "accelerator.writeback.policy.auto_approval.v1",
    });
    expect(harness.rows("accelerator_writeback_dispatches")).toHaveLength(1);
    expect(harness.rows("accelerator_writeback_receipts")[0]).toMatchObject({
      external_ack_id: expect.stringMatching(/^pilot_ack_/),
      external_version_after: expect.stringMatching(/^pilot_version_/),
      status: "acknowledged",
    });
    expect(externalAdapter.readExternalObject(writebackReceipt!.citationPacket.externalObjectId)).toMatchObject({
      coarrayReportRef: "report_artifact://temporal/report",
    });
    expect(harness.rows("accelerator_primitive_runs").map((row) => row.primitive_id)).toEqual(expect.arrayContaining([
      "accelerator.writeback.validate",
      "accelerator.writeback.dispatch",
      "accelerator.writeback.record_ack",
    ]));
  });
});

function buildWritebackApprovalPolicy(context: AcceleratorStateEngineContext): AcceleratorWritebackApprovalPolicy {
  return {
    schema: "accelerator.writeback_approval_policy",
    version: 1,
    policyId: "accelerator.writeback.policy.auto_approval.v1",
    tenantId: context.tenantId,
    dataPlaneId: context.dataPlaneId!,
    runtimeScopeId: context.runtimeScopeId!,
    targetSystemId: "external_system_airtable_founders",
    approvalMode: "auto_approved_by_policy",
    status: "active",
    allowedActorClasses: ["worker"],
    allowedActorIds: [],
    allowedPatchFields: ["coarrayReportRef"],
    createdAt: "2026-05-20T00:00:00.000Z",
  };
}

function buildContext(): AcceleratorStateEngineContext {
  const admissionIdentity = identity();
  const decision = evaluateTenantAdmission({
    policy: TENANT_POLICY,
    identity: admissionIdentity,
    membership: {
      membershipId: "membership-output-plane",
      tenantId: TENANT_POLICY.tenantId,
      userId: "operator-output-plane",
      role: "admin",
    },
  });
  return {
    tenantContext: buildTenantSecurityContext({
      tenantSlug: "output-plane",
      policy: TENANT_POLICY,
      decision,
      identity: admissionIdentity,
      membershipId: "membership-output-plane",
    }),
    tenantId: TENANT_POLICY.tenantId,
    portalId: null,
    dataPlaneId: "data_plane_program_ops_airtable",
    runtimeScopeId: "runtime_scope_program_ops_enrichment",
    projectionTargetId: null,
    projectionTargetKind: null,
    projectionTargetIdsByKind: Object.fromEntries(
      OUTPUT_TARGET_KINDS.map((targetKind) => [targetKind, projectionTargetId(targetKind)]),
    ),
    releaseId: "release_output_plane_pilot",
    surface: "worker",
  };
}

async function seedOutputPlane(
  store: AcceleratorStateEngineStore,
  context: AcceleratorStateEngineContext,
) {
  const createdAt = "2026-05-20T00:00:00.000Z";
  await store.recordCustomerDataPlane({
    schema: "accelerator.customer_data_plane",
    version: 1,
    dataPlaneId: context.dataPlaneId!,
    tenantId: context.tenantId,
    displayName: "Program ops Airtable data plane",
    custodyMode: "customer_owned",
    defaultRetentionMode: "hash_ref_only",
    createdAt,
  });
  await store.recordExternalSystem({
    schema: "accelerator.external_system",
    version: 1,
    externalSystemId: "external_system_airtable_founders",
    tenantId: context.tenantId,
    dataPlaneId: context.dataPlaneId!,
    systemKind: "airtable",
    displayName: "Founders Airtable",
    authorityMode: "bidirectional_with_policy",
    createdAt,
  });
  await store.recordRuntimeScope({
    schema: "accelerator.runtime_scope",
    version: 1,
    runtimeScopeId: context.runtimeScopeId!,
    tenantId: context.tenantId,
    dataPlaneId: context.dataPlaneId!,
    portalId: null,
    displayName: "Program ops enrichment",
    defaultRetentionMode: "hash_ref_only",
    createdAt,
  });
  const routes = OUTPUT_TARGET_KINDS.map((targetKind) => buildOutputRoute({
    tenantId: context.tenantId,
    dataPlaneId: context.dataPlaneId!,
    runtimeScopeId: context.runtimeScopeId!,
    projectionTargetId: projectionTargetId(targetKind),
    targetKind,
    targetSystemId: targetKind === "external_writeback" ? "external_system_airtable_founders" : null,
    requiredCitationPolicy: "strict",
    requiredPolicyClass: targetKind === "external_writeback"
      ? "accelerator.writeback.propose"
      : `accelerator.output.${targetKind}.materialize`,
  }));
  for (const route of routes) {
    await store.recordRuntimeScopeProjectionTarget({
      schema: "accelerator.runtime_scope_projection_target",
      version: 1,
      projectionTargetId: route.projectionTargetId!,
      runtimeScopeId: context.runtimeScopeId!,
      tenantId: context.tenantId,
      targetKind: route.targetKind,
      targetSystemId: route.targetSystemId,
      portalId: null,
      requiredCitationPolicy: "strict",
      requiredPolicyClass: route.requiredPolicyClass,
      createdAt,
    });
    await store.recordOutputRoute(route);
  }
  return routes;
}

function buildFieldAuthorityRule(args: {
  context: AcceleratorStateEngineContext;
  fieldPath: string;
  writebackAllowed: boolean;
}) {
  return {
    schema: "accelerator.external_field_authority_rule" as const,
    version: 1 as const,
    ruleId: `field_authority_${hashAcceleratorPrimitiveValue({
      runtimeScopeId: args.context.runtimeScopeId,
      fieldPath: args.fieldPath,
      writebackAllowed: args.writebackAllowed,
    }).slice(0, 24)}`,
    tenantId: args.context.tenantId,
    dataPlaneId: args.context.dataPlaneId!,
    runtimeScopeId: args.context.runtimeScopeId!,
    externalSystemId: "external_system_airtable_founders",
    objectClass: "member" as const,
    fieldPath: args.fieldPath,
    authority: "coarray_derived_cache" as const,
    sourcePriority: ["external_system_airtable_founders"],
    writebackAllowed: args.writebackAllowed,
    createdAt: "2026-05-20T00:00:00.000Z",
  };
}

function identity(): TenantAdmissionIdentity {
  return {
    userId: "operator-output-plane",
    email: "operator@example.com",
    authProvider: "supabase",
    mfaSatisfied: true,
    requestedSurface: "workspace",
    host: "tenant.example.com",
  };
}

function identityHash(value: string) {
  return `sha256:${hashAcceleratorPrimitiveValue(value)}`;
}

function projectionTargetId(targetKind: AcceleratorOutputTargetKind) {
  return `projection_target_${targetKind}`;
}

function buildTemporalInput(): AcceleratorSourceEventIngestionTemporalInput {
  return {
    tenantId: TENANT_POLICY.tenantId,
    portalId: null,
    dataPlaneId: "data_plane_program_ops_airtable",
    runtimeScopeId: "runtime_scope_program_ops_enrichment",
    releaseId: "release_output_plane_pilot",
    sourceKind: "airtable",
    objectClass: "member",
    externalId: "rec_output_plane_temporal",
    externalAuthorityRef: {
      externalSystemId: "external_system_airtable_founders",
      externalObjectId: "rec_output_plane_temporal",
      objectClass: "member",
      sourceVersion: "airtable-revision-101",
    },
    rawPayloadRef: null,
    customerRawPayloadRef: "customer-store://airtable/base_program/table_founders/rec_output_plane_temporal",
    payloadStoragePolicy: "hash_ref_only",
    redactedPayloadPreview: { fields: ["emailHash"] },
    normalizedPayload: {
      emailHash: identityHash("temporal-output@example.com"),
    },
    businessFunctionIds: ["function.member.publish_external_runtime_package"],
    inputHash: "input_hash_output_plane_temporal",
    actorId: "operator-output-plane",
  };
}
