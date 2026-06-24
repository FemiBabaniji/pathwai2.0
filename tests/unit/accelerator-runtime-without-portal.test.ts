import { describe, expect, it } from "vitest";
import {
  buildOutputRoute,
} from "@/lib/accelerator/output-plane";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import {
  buildTenantSecurityContext,
  evaluateTenantAdmission,
  type TenantAccessPolicy,
  type TenantAdmissionIdentity,
} from "@/lib/accelerator/authorization";
import {
  advancePortalObjectState,
  createInMemoryAcceleratorStateEngineStore,
  createSupabaseAcceleratorStateEngineStore,
  ingestPortalSourceEvent,
  materializePortalProjectionEffects,
  readPortalRuntimeSnapshot,
  runPortalBusinessFunction,
  type AcceleratorStateEngineContext,
  type AcceleratorStateEngineStore,
} from "@/lib/accelerator/state-engine";
import {
  createPilotExternalWritebackAdapter,
  dispatchExternalWriteback,
  proposeExternalWriteback,
  recordExternalWritebackReceipt,
  validateExternalWriteback,
  type AcceleratorWritebackApprovalPolicy,
} from "@/lib/accelerator/writeback";
import {
  createAcceleratorSourceEventTemporalActivities,
  type AcceleratorSourceEventIngestionTemporalInput,
} from "@/lib/accelerator/orchestration";
import { createStatefulSupabaseStateEngineDb } from "../helpers/accelerator-state-engine-supabase-memory";

const TENANT_POLICY = {
  id: "tenant-policy:external-data-plane:v1",
  tenantId: "tenant_external_data_plane",
  version: 11,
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

function identity(): TenantAdmissionIdentity {
  return {
    userId: "operator-external-runtime",
    email: "operator@example.com",
    authProvider: "supabase",
    mfaSatisfied: true,
    requestedSurface: "workspace",
    host: "tenant.example.com",
  };
}

function buildContext(overrides: Partial<AcceleratorStateEngineContext> = {}): AcceleratorStateEngineContext {
  const admissionIdentity = identity();
  const decision = evaluateTenantAdmission({
    policy: TENANT_POLICY,
    identity: admissionIdentity,
    membership: {
      membershipId: "membership-external-runtime",
      tenantId: TENANT_POLICY.tenantId,
      userId: "operator-external-runtime",
      role: "admin",
    },
  });
  const tenantContext = buildTenantSecurityContext({
    tenantSlug: "external-data-plane",
    policy: TENANT_POLICY,
    decision,
    identity: admissionIdentity,
    membershipId: "membership-external-runtime",
  });
  return {
    tenantContext,
    tenantId: TENANT_POLICY.tenantId,
    portalId: null,
    dataPlaneId: "data_plane_program_ops_airtable",
    runtimeScopeId: "runtime_scope_program_ops_enrichment",
    projectionTargetId: "projection_target_airtable_writeback",
    projectionTargetKind: "external_writeback",
    releaseId: "release_external_data_plane_pilot",
    surface: "worker",
    ...overrides,
  };
}

function identityHash(value: string) {
  return `sha256:${hashAcceleratorPrimitiveValue(value)}`;
}

async function seedExternalRuntimeControlPlane(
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
  await store.recordRuntimeScopeProjectionTarget({
    schema: "accelerator.runtime_scope_projection_target",
    version: 1,
    projectionTargetId: context.projectionTargetId!,
    runtimeScopeId: context.runtimeScopeId!,
    tenantId: context.tenantId,
    targetKind: "external_writeback",
    targetSystemId: "external_system_airtable_founders",
    portalId: null,
    requiredCitationPolicy: "strict",
    requiredPolicyClass: "accelerator.writeback.propose",
    createdAt,
  });
  const externalWritebackRoute = buildOutputRoute({
    tenantId: context.tenantId,
    dataPlaneId: context.dataPlaneId!,
    runtimeScopeId: context.runtimeScopeId!,
    projectionTargetId: context.projectionTargetId,
    targetKind: "external_writeback",
    targetSystemId: "external_system_airtable_founders",
    requiredCitationPolicy: "strict",
    requiredPolicyClass: "accelerator.writeback.propose",
  });
  await store.recordOutputRoute(externalWritebackRoute);
  return { externalWritebackRoute };
}

function buildFieldAuthorityRule(args: {
  context: AcceleratorStateEngineContext;
  fieldPath: string;
  authority?: "external_system" | "coarray_derived_cache" | "operator_review";
  writebackAllowed: boolean;
}) {
  const authority = args.authority ?? "external_system";
  return {
    schema: "accelerator.external_field_authority_rule" as const,
    version: 1 as const,
    ruleId: `field_authority_${hashAcceleratorPrimitiveValue({
      runtimeScopeId: args.context.runtimeScopeId,
      fieldPath: args.fieldPath,
      authority,
      writebackAllowed: args.writebackAllowed,
    }).slice(0, 24)}`,
    tenantId: args.context.tenantId,
    dataPlaneId: args.context.dataPlaneId!,
    runtimeScopeId: args.context.runtimeScopeId!,
    externalSystemId: "external_system_airtable_founders",
    objectClass: "member",
    fieldPath: args.fieldPath,
    authority,
    sourcePriority: ["external_system_airtable_founders"],
    writebackAllowed: args.writebackAllowed,
    createdAt: "2026-05-20T00:00:00.000Z",
  };
}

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

function buildExternalTemporalInput(): AcceleratorSourceEventIngestionTemporalInput {
  return {
    tenantId: TENANT_POLICY.tenantId,
    portalId: null,
    dataPlaneId: "data_plane_program_ops_airtable",
    runtimeScopeId: "runtime_scope_program_ops_enrichment",
    projectionTargetId: "projection_target_airtable_writeback",
    projectionTargetKind: "external_writeback",
    releaseId: "release_external_data_plane_pilot",
    sourceKind: "airtable",
    objectClass: "member",
    externalId: "rec_temporal_portal_null",
    externalAuthorityRef: {
      externalSystemId: "external_system_airtable_founders",
      externalObjectId: "rec_temporal_portal_null",
      objectClass: "member",
    },
    rawPayloadRef: null,
    customerRawPayloadRef: "customer-store://airtable/base_program/table_founders/rec_temporal_portal_null",
    payloadStoragePolicy: "hash_ref_only",
    redactedPayloadPreview: { fields: ["emailHash"] },
    normalizedPayload: { emailHash: identityHash("temporal@example.com") },
    businessFunctionIds: ["function.member.queue_external_profile_writeback"],
    inputHash: "input_hash_temporal_portal_null",
    actorId: "operator-external-runtime",
  };
}

describe("accelerator runtime without a portal", () => {
  it("runs source event -> object binding -> primitive -> outbox -> projection with runtimeScopeId and portalId null", async () => {
    const store = createInMemoryAcceleratorStateEngineStore();
    const context = buildContext();
    const { externalWritebackRoute } = await seedExternalRuntimeControlPlane(store, context);
    await store.recordFieldAuthorityRule(buildFieldAuthorityRule({
      context,
      fieldPath: "coarrayReportRef",
      authority: "coarray_derived_cache",
      writebackAllowed: true,
    }));

    const memberSource = await ingestPortalSourceEvent({
      context,
      store,
      input: {
        sourceKind: "airtable",
        externalId: "rec_founder_ada",
        acceptedAt: "2026-05-20T00:00:01.000Z",
        customerRawPayloadRef: "customer-store://airtable/base_program/table_founders/rec_founder_ada",
        payloadStoragePolicy: "hash_ref_only",
        redactedPayloadPreview: {
          summary: "Founder profile row with company domain and contact handle.",
          fields: ["email", "domain"],
        },
        externalAuthorityRef: {
          externalSystemId: "external_system_airtable_founders",
          externalObjectId: "rec_founder_ada",
          objectClass: "member",
          sourceVersion: "airtable-revision-42",
          authorityRuleSetId: "authority_rules_founder_profile_v1",
        },
        normalizedPayload: {
          emailHash: identityHash("ada@example.com"),
          domainHash: identityHash("example.com"),
        },
      },
    });

    expect(memberSource.sourceEvent).toMatchObject({
      portalId: null,
      dataPlaneId: "data_plane_program_ops_airtable",
      runtimeScopeId: "runtime_scope_program_ops_enrichment",
      payloadStoragePolicy: "hash_ref_only",
      customerRawPayloadRef: "customer-store://airtable/base_program/table_founders/rec_founder_ada",
      externalAuthorityRef: {
        externalSystemId: "external_system_airtable_founders",
        externalObjectId: "rec_founder_ada",
      },
    });
    expect(memberSource.sourceEvent.normalizedPayload).toEqual({
      emailHash: identityHash("ada@example.com"),
      domainHash: identityHash("example.com"),
    });

    const memberObject = await advancePortalObjectState({
      context,
      store,
      input: {
        sourceEvent: memberSource.sourceEvent,
        objectClass: "member",
        canonicalFields: {
          sourceEventId: memberSource.sourceEvent.sourceEventId,
          externalObjectId: "rec_founder_ada",
          externalAuthorityRef: memberSource.sourceEvent.externalAuthorityRef,
        },
      },
    });
    expect(memberObject.object).toMatchObject({
      portalId: null,
      dataPlaneId: "data_plane_program_ops_airtable",
      runtimeScopeId: "runtime_scope_program_ops_enrichment",
      externalAuthorityRef: {
        externalSystemId: "external_system_airtable_founders",
        externalObjectId: "rec_founder_ada",
      },
    });
    expect((await store.listSourcePayloadRefs({
      tenantId: context.tenantId,
      portalId: null,
      runtimeScopeId: context.runtimeScopeId,
    }))[0]).toMatchObject({
      storagePolicy: "hash_ref_only",
      customerRawPayloadRef: "customer-store://airtable/base_program/table_founders/rec_founder_ada",
    });
    expect((await store.listExternalObjectBindings({
      tenantId: context.tenantId,
      portalId: null,
      runtimeScopeId: context.runtimeScopeId,
    }))[0]).toMatchObject({
      externalSystemId: "external_system_airtable_founders",
      externalObjectId: "rec_founder_ada",
      writebackPolicy: "proposal_required",
    });

    const writebackRun = await runPortalBusinessFunction({
      context,
      store,
      input: {
        object: memberObject.object!,
        sourceEvent: memberSource.sourceEvent,
        businessFunctionId: "function.member.queue_external_profile_writeback",
        input: {
          reportRef: "report://runtime_scope_program_ops_enrichment/readiness/rec_founder_ada",
        },
        patch: {
          coarrayReportRef: "report://runtime_scope_program_ops_enrichment/readiness/rec_founder_ada",
        },
        occurredAt: "2026-05-20T00:00:02.000Z",
      },
    });

    expect(writebackRun.outboxItems).toHaveLength(1);
    expect(writebackRun.outboxItems.every((item) => (
      item.portalId === null
      && item.dataPlaneId === "data_plane_program_ops_airtable"
      && item.runtimeScopeId === "runtime_scope_program_ops_enrichment"
      && item.projectionTargetId === "projection_target_airtable_writeback"
      && item.projectionTargetKind === "external_writeback"
    ))).toBe(true);

    const materialized = await materializePortalProjectionEffects({
      context,
      store,
      claimOwnerId: "external-data-plane-runtime-test",
      materializedAt: "2026-05-20T00:00:03.000Z",
      outputRoutes: [externalWritebackRoute],
      policyDecision: {
        decisionId: "policy_decision_writeback_allowed",
        allowed: true,
      },
      requireStrictOutputReceipts: true,
    });
    expect(materialized.projections.length).toBe(writebackRun.outboxItems.length);
    expect(materialized.projections.every((projection) => (
      projection.portalId === null
      && projection.runtimeScopeId === "runtime_scope_program_ops_enrichment"
      && projection.projectionTargetKind === "external_writeback"
    ))).toBe(true);
    expect(materialized.outputReceipts).toHaveLength(materialized.projections.length);
    const outputReceipt = materialized.outputReceipts[0];
    expect((await store.listOutputMaterializationReceipts({
      tenantId: context.tenantId,
      portalId: null,
      runtimeScopeId: context.runtimeScopeId,
    }))[0]).toMatchObject({
      targetKind: "external_writeback",
      materializationStatus: "materialized",
      citationPacket: {
        externalSystemId: "external_system_airtable_founders",
        externalObjectId: "rec_founder_ada",
        redactionState: "hash_ref_only",
      },
    });

    const [externalBinding] = await store.listExternalObjectBindings({
      tenantId: context.tenantId,
      portalId: null,
      runtimeScopeId: context.runtimeScopeId,
    });
    expect(externalBinding).toBeDefined();
    const fieldAuthorityRules = await store.listFieldAuthorityRules({
      tenantId: context.tenantId,
      portalId: null,
      runtimeScopeId: context.runtimeScopeId,
    });
    const proposal = proposeExternalWriteback({
      outputReceipt,
      externalObjectBinding: externalBinding!,
      fieldAuthorityRules,
      targetSystemId: "external_system_airtable_founders",
      externalObjectId: "rec_founder_ada",
      proposedPatch: {
        coarrayReportRef: "report://runtime_scope_program_ops_enrichment/readiness/rec_founder_ada",
      },
      proposedAt: "2026-05-20T00:00:05.000Z",
    });
    expect(() => proposeExternalWriteback({
      outputReceipt,
      externalObjectBinding: externalBinding!,
      fieldAuthorityRules: [buildFieldAuthorityRule({
        context,
        fieldPath: "readinessScore",
        writebackAllowed: false,
      })],
      targetSystemId: "external_system_airtable_founders",
      externalObjectId: "rec_founder_ada",
      proposedPatch: { readinessScore: 88 },
    })).toThrow(/blocked by field authority/);
    const validation = validateExternalWriteback({
      proposal,
      approvalPolicy: buildWritebackApprovalPolicy(context),
      actor: {
        actorId: "external-data-plane-worker",
        actorClass: "worker",
        tenantId: context.tenantId,
      },
      scope: {
        tenantId: context.tenantId,
        portalId: null,
        dataPlaneId: context.dataPlaneId,
        runtimeScopeId: context.runtimeScopeId,
        requestedSurface: "worker",
      },
      approvalMode: "auto_approved_by_policy",
      validatedAt: "2026-05-20T00:00:06.000Z",
    });
    expect(() => dispatchExternalWriteback({
      proposal,
      validation: { ...validation, proposalId: "writeback_proposal_other" },
      persistedValidation: { ...validation, proposalId: "writeback_proposal_other" },
    })).toThrow(/does not belong/);
    const dispatch = dispatchExternalWriteback({
      proposal,
      validation,
      persistedValidation: validation,
      dispatchedAt: "2026-05-20T00:00:07.000Z",
    });
    const externalAdapter = createPilotExternalWritebackAdapter({
      targetSystemId: proposal.targetSystemId,
      initialObjects: {
        [proposal.externalObjectId]: { coarrayReportRef: null },
      },
    });
    const adapterResult = externalAdapter.dispatchWriteback({ proposal, dispatch });
    const ack = recordExternalWritebackReceipt({
      proposal,
      dispatch,
      adapterResult,
      receivedAt: "2026-05-20T00:00:08.000Z",
    });
    await store.recordWritebackProposal(proposal);
    await store.recordWritebackValidation(validation);
    await store.recordWritebackDispatch(dispatch);
    await store.recordWritebackReceipt(ack);
    expect((await store.listWritebackReceipts({
      tenantId: context.tenantId,
      portalId: null,
      runtimeScopeId: context.runtimeScopeId,
    }))[0]).toMatchObject({
      targetSystemId: "external_system_airtable_founders",
      externalObjectId: "rec_founder_ada",
      externalAckId: expect.stringMatching(/^pilot_ack_/),
      externalVersionAfter: expect.stringMatching(/^pilot_version_/),
      status: "acknowledged",
    });
    const duplicateDispatch = dispatchExternalWriteback({
      proposal,
      validation,
      persistedValidation: validation,
      dispatchedAt: "2026-05-20T00:00:09.000Z",
    });
    const duplicateAck = recordExternalWritebackReceipt({
      proposal,
      dispatch: duplicateDispatch,
      adapterResult,
    });
    expect(() => store.recordWritebackReceipt(duplicateAck)).toThrow(/Duplicate external writeback ACK/);

    const snapshot = await readPortalRuntimeSnapshot({ context, store });
    expect(snapshot.portalId).toBeNull();
    expect(snapshot.runtimeScopeId).toBe("runtime_scope_program_ops_enrichment");
    expect(snapshot.sourceEvents).toHaveLength(1);
    expect(snapshot.objects).toHaveLength(1);
    expect(snapshot.transitions.map((transition) => transition.transitionType)).toEqual(expect.arrayContaining([
      "source_event.captured",
      "object.candidate_created",
      "business_function.started",
      "business_function.completed",
      "projection.materialized",
    ]));
    expect(snapshot.transitions.every((transition) => (
      transition.portalId === null
      && transition.runtimeScopeId === "runtime_scope_program_ops_enrichment"
    ))).toBe(true);
  });

  it("refuses strict output materialization without an allowed policy decision", async () => {
    const store = createInMemoryAcceleratorStateEngineStore();
    const context = buildContext();
    const { externalWritebackRoute } = await seedExternalRuntimeControlPlane(store, context);
    const memberSource = await ingestPortalSourceEvent({
      context,
      store,
      input: {
        sourceKind: "airtable",
        externalId: "rec_policy_denied",
        customerRawPayloadRef: "customer-store://airtable/base_program/table_founders/rec_policy_denied",
        payloadStoragePolicy: "hash_ref_only",
        redactedPayloadPreview: { fields: ["email"] },
        externalAuthorityRef: {
          externalSystemId: "external_system_airtable_founders",
          externalObjectId: "rec_policy_denied",
          objectClass: "member",
        },
        normalizedPayload: { emailHash: identityHash("denied@example.com") },
      },
    });
    const memberObject = await advancePortalObjectState({
      context,
      store,
      input: {
        sourceEvent: memberSource.sourceEvent,
        objectClass: "member",
      },
    });
    await runPortalBusinessFunction({
      context,
      store,
      input: {
        object: memberObject.object!,
        sourceEvent: memberSource.sourceEvent,
        businessFunctionId: "function.member.queue_external_profile_writeback",
      },
    });

    await expect(materializePortalProjectionEffects({
      context,
      store,
      claimOwnerId: "external-data-plane-policy-denied-test",
      outputRoutes: [externalWritebackRoute],
      policyDecision: {
        decisionId: "policy_decision_writeback_denied",
        allowed: false,
      },
      requireStrictOutputReceipts: true,
    })).rejects.toThrow(/allowed policy decision/);
    expect((await store.listProjectionOutboxItems({
      tenantId: context.tenantId,
      portalId: null,
      runtimeScopeId: context.runtimeScopeId,
    })).every((item) => item.status === "pending")).toBe(true);

    const retried = await materializePortalProjectionEffects({
      context,
      store,
      claimOwnerId: "external-data-plane-policy-denied-test",
      outputRoutes: [externalWritebackRoute],
      policyDecision: {
        decisionId: "policy_decision_writeback_allowed_after_denial",
        allowed: true,
      },
      requireStrictOutputReceipts: true,
    });
    expect(retried.outputReceipts).toHaveLength(1);
  });

  it("refuses to bind an external writeback route to non-writeback projections", async () => {
    const store = createInMemoryAcceleratorStateEngineStore();
    const context = buildContext();
    const { externalWritebackRoute } = await seedExternalRuntimeControlPlane(store, context);
    const memberSource = await ingestPortalSourceEvent({
      context,
      store,
      input: {
        sourceKind: "airtable",
        externalId: "rec_route_mismatch",
        customerRawPayloadRef: "customer-store://airtable/base_program/table_founders/rec_route_mismatch",
        payloadStoragePolicy: "hash_ref_only",
        externalAuthorityRef: {
          externalSystemId: "external_system_airtable_founders",
          externalObjectId: "rec_route_mismatch",
          objectClass: "member",
        },
        normalizedPayload: { emailHash: identityHash("route-mismatch@example.com") },
      },
    });
    const memberObject = await advancePortalObjectState({
      context,
      store,
      input: {
        sourceEvent: memberSource.sourceEvent,
        objectClass: "member",
      },
    });
    await runPortalBusinessFunction({
      context,
      store,
      input: {
        object: memberObject.object!,
        sourceEvent: memberSource.sourceEvent,
        businessFunctionId: "function.member.compute_readiness",
      },
    });

    await expect(materializePortalProjectionEffects({
      context,
      store,
      claimOwnerId: "external-data-plane-route-mismatch-test",
      outputRoutes: [externalWritebackRoute],
      policyDecision: {
        decisionId: "policy_decision_writeback_allowed",
        allowed: true,
      },
      requireStrictOutputReceipts: true,
    })).rejects.toThrow(/no route for projection target/);
    expect((await store.listProjectionOutboxItems({
      tenantId: context.tenantId,
      portalId: null,
      runtimeScopeId: context.runtimeScopeId,
    })).every((item) => item.status === "pending")).toBe(true);
  });

  it("enforces external field authority before canonical object patches", async () => {
    const store = createInMemoryAcceleratorStateEngineStore();
    const context = buildContext();
    await seedExternalRuntimeControlPlane(store, context);
    await store.recordFieldAuthorityRule(buildFieldAuthorityRule({
      context,
      fieldPath: "displayName",
      authority: "operator_review",
      writebackAllowed: false,
    }));
    const memberSource = await ingestPortalSourceEvent({
      context,
      store,
      input: {
        sourceKind: "airtable",
        externalId: "rec_operator_review",
        customerRawPayloadRef: "customer-store://airtable/base_program/table_founders/rec_operator_review",
        payloadStoragePolicy: "hash_ref_only",
        externalAuthorityRef: {
          externalSystemId: "external_system_airtable_founders",
          externalObjectId: "rec_operator_review",
          objectClass: "member",
        },
        normalizedPayload: { emailHash: identityHash("review@example.com") },
      },
    });

    await expect(advancePortalObjectState({
      context,
      store,
      input: {
        sourceEvent: memberSource.sourceEvent,
        objectClass: "member",
        canonicalFields: { displayName: "Ada Lovelace" },
      },
    })).rejects.toThrow(/requires operator review/);
  });

  it("persists the portal-null path through the Supabase state-engine store harness", async () => {
    const harness = createStatefulSupabaseStateEngineDb();
    const store = createSupabaseAcceleratorStateEngineStore(harness.db as never);
    const context = buildContext();
    const { externalWritebackRoute } = await seedExternalRuntimeControlPlane(store, context);
    const memberSource = await ingestPortalSourceEvent({
      context,
      store,
      input: {
        sourceKind: "airtable",
        externalId: "rec_supabase_portal_null",
        customerRawPayloadRef: "customer-store://airtable/base_program/table_founders/rec_supabase_portal_null",
        payloadStoragePolicy: "hash_ref_only",
        externalAuthorityRef: {
          externalSystemId: "external_system_airtable_founders",
          externalObjectId: "rec_supabase_portal_null",
          objectClass: "member",
        },
        normalizedPayload: { emailHash: identityHash("supabase@example.com") },
      },
    });
    const memberObject = await advancePortalObjectState({
      context,
      store,
      input: {
        sourceEvent: memberSource.sourceEvent,
        objectClass: "member",
      },
    });
    await runPortalBusinessFunction({
      context,
      store,
      input: {
        object: memberObject.object!,
        sourceEvent: memberSource.sourceEvent,
        businessFunctionId: "function.member.queue_external_profile_writeback",
      },
    });
    await expect(materializePortalProjectionEffects({
      context,
      store,
      claimOwnerId: "supabase-portal-null-denied",
      outputRoutes: [externalWritebackRoute],
      policyDecision: {
        decisionId: "policy_decision_supabase_denied",
        allowed: false,
      },
      requireStrictOutputReceipts: true,
    })).rejects.toThrow(/allowed policy decision/);
    expect(harness.rows("accelerator_projection_outbox")).toHaveLength(1);
    expect(harness.rows("accelerator_projection_outbox")[0]).toMatchObject({
      portal_id: null,
      runtime_scope_id: "runtime_scope_program_ops_enrichment",
      status: "pending",
    });
    expect(harness.rows("accelerator_projection_outbox")[0]?.claimed_by_workflow_id).toBeUndefined();

    const materialized = await materializePortalProjectionEffects({
      context,
      store,
      claimOwnerId: "supabase-portal-null-allowed",
      outputRoutes: await store.listOutputRoutes({
        tenantId: context.tenantId,
        portalId: null,
        dataPlaneId: context.dataPlaneId,
        runtimeScopeId: context.runtimeScopeId,
      }),
      policyDecision: {
        decisionId: "policy_decision_supabase_allowed",
        allowed: true,
      },
      requireStrictOutputReceipts: true,
    });
    expect(materialized.outputReceipts).toHaveLength(1);
    expect(harness.rows("accelerator_customer_data_planes")).toHaveLength(1);
    expect(harness.rows("accelerator_external_systems")).toHaveLength(1);
    expect(harness.rows("accelerator_runtime_scopes")).toHaveLength(1);
    expect(harness.rows("accelerator_runtime_scope_projection_targets")).toHaveLength(1);
    expect(harness.rows("accelerator_source_payload_refs")).toHaveLength(1);
    expect(harness.rows("accelerator_external_object_bindings")).toHaveLength(1);
    expect(harness.rows("accelerator_output_materialization_receipts")[0]).toMatchObject({
      data_plane_id: "data_plane_program_ops_airtable",
      runtime_scope_id: "runtime_scope_program_ops_enrichment",
      target_kind: "external_writeback",
      projection_target_id: "projection_target_airtable_writeback",
    });
  });

  it("carries external runtime scope through the Temporal source-event activities", async () => {
    const harness = createStatefulSupabaseStateEngineDb();
    const store = createSupabaseAcceleratorStateEngineStore(harness.db as never);
    const context = buildContext();
    await seedExternalRuntimeControlPlane(store, context);
    const activities = createAcceleratorSourceEventTemporalActivities({
      db: harness.db as never,
      now: () => "2026-05-20T00:01:00.000Z",
      stateEngineStore: store,
      primitiveRunStore: null,
    });
    const input = buildExternalTemporalInput();

    const runtimeContext = await activities.load_state_engine_runtime_context(input);
    expect(runtimeContext.stateEngineContext).toMatchObject({
      portalId: null,
      dataPlaneId: "data_plane_program_ops_airtable",
      runtimeScopeId: "runtime_scope_program_ops_enrichment",
      projectionTargetId: "projection_target_airtable_writeback",
      projectionTargetKind: "external_writeback",
    });
    const sourceEvent = await activities.ingest_portal_source_event(runtimeContext, input);
    const object = await activities.advance_portal_object_state(runtimeContext, sourceEvent.sourceEventId, input);
    const functions = await activities.run_portal_business_functions(runtimeContext, sourceEvent.sourceEventId, object.objectId, input);
    const projection = await activities.materialize_projection_outbox(
      runtimeContext,
      input,
      sourceEvent.sourceEventId,
      object.objectId,
      functions.outboxItemIds,
    );

    expect(projection.projectionIds).toHaveLength(1);
    expect(harness.rows("accelerator_source_events")[0]).toMatchObject({
      portal_id: null,
      data_plane_id: "data_plane_program_ops_airtable",
      runtime_scope_id: "runtime_scope_program_ops_enrichment",
      payload_storage_policy: "hash_ref_only",
      customer_raw_payload_ref: "customer-store://airtable/base_program/table_founders/rec_temporal_portal_null",
    });
    expect(harness.rows("accelerator_output_materialization_receipts")).toHaveLength(1);
    expect(harness.rows("accelerator_projection_outbox")[0]).toMatchObject({
      status: "materialized",
      projection_target_kind: "external_writeback",
    });
  });

  it("rejects portal-null Temporal input without an explicit data plane scope", async () => {
    const activities = createAcceleratorSourceEventTemporalActivities({
      localHarness: true,
      now: () => "2026-05-20T00:01:00.000Z",
    });
    await expect(activities.load_state_engine_runtime_context({
      ...buildExternalTemporalInput(),
      dataPlaneId: undefined,
    })).rejects.toThrow(/require dataPlaneId and runtimeScopeId/);
  });

  it("uses the persisted hash_ref_only policy before Temporal object advancement writes canonical fields", async () => {
    const store = createInMemoryAcceleratorStateEngineStore();
    const context = buildContext();
    await seedExternalRuntimeControlPlane(store, context);
    const activities = createAcceleratorSourceEventTemporalActivities({
      localHarness: true,
      now: () => "2026-05-20T00:01:00.000Z",
      stateEngineStore: store,
    });
    const input = {
      ...buildExternalTemporalInput(),
      externalId: "rec_temporal_default_hash_ref",
      externalAuthorityRef: {
        externalSystemId: "external_system_airtable_founders",
        externalObjectId: "rec_temporal_default_hash_ref",
        objectClass: "member" as const,
      },
      customerRawPayloadRef: "customer-store://airtable/base_program/table_founders/rec_temporal_default_hash_ref",
      payloadStoragePolicy: undefined,
      normalizedPayload: { emailHash: identityHash("default-policy@example.com") },
    };

    const runtimeContext = await activities.load_state_engine_runtime_context(input);
    const sourceEvent = await activities.ingest_portal_source_event(runtimeContext, input);
    const object = await activities.advance_portal_object_state(runtimeContext, sourceEvent.sourceEventId, input);
    const stored = await store.readPortalObject(object.objectId, {
      tenantId: context.tenantId,
      portalId: null,
      dataPlaneId: context.dataPlaneId,
      runtimeScopeId: context.runtimeScopeId,
      releaseId: context.releaseId,
    });

    expect(stored?.canonicalFields).toMatchObject({
      sourceEventId: sourceEvent.sourceEventId,
      externalObjectId: "rec_temporal_default_hash_ref",
    });
    expect(stored?.canonicalFields).not.toHaveProperty("emailHash");
  });

  it("rejects hash_ref_only source events that try to store raw or canonical payloads", async () => {
    const store = createInMemoryAcceleratorStateEngineStore();
    const context = buildContext();

    await expect(ingestPortalSourceEvent({
      context,
      store,
      input: {
        sourceKind: "airtable",
        externalId: "rec_full_payload",
        customerRawPayloadRef: "customer-store://airtable/base/table/rec_full_payload",
        payloadStoragePolicy: "hash_ref_only",
        externalAuthorityRef: {
          externalSystemId: "external_system_airtable_founders",
          externalObjectId: "rec_full_payload",
          objectClass: "member",
        },
        normalizedPayload: {
          email: "raw@example.com",
          rawPayload: {
            sensitive: "this belongs in the customer data plane",
          },
        },
      },
    })).rejects.toThrow(/hash_ref_only source events cannot store raw\/canonical payload keys/);
  });
});
