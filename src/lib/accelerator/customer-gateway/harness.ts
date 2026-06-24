import {
  buildTenantSecurityContext,
  evaluateTenantAdmission,
  type TenantAccessPolicy,
  type TenantAdmissionIdentity,
} from "@/lib/accelerator/authorization";
import {
  buildOutputRoute,
  requiredPolicyClassForOutputTargetKind,
  type AcceleratorOutputTargetKind,
} from "@/lib/accelerator/output-plane";
import { materializeGovernedRuntimeOutputs } from "@/lib/accelerator/output-plane/governed-materialization";
import {
  hashAcceleratorPrimitiveValue,
  type AcceleratorPrimitiveRunRecord,
  type AcceleratorPrimitiveRunStore,
} from "@/lib/accelerator/primitives";
import {
  advancePortalObjectState,
  createInMemoryAcceleratorStateEngineStore,
  ingestPortalSourceEvent,
  runPortalBusinessFunction,
  type AcceleratorStateEngineContext,
  type AcceleratorStateEngineStore,
} from "@/lib/accelerator/state-engine";
import {
  runExternalWritebackDispatchPrimitive,
  runExternalWritebackProposePrimitive,
  runExternalWritebackRecordAckPrimitive,
  runExternalWritebackValidatePrimitive,
  type AcceleratorWritebackApprovalPolicy,
} from "@/lib/accelerator/writeback";
import type {
  AcceleratorCustomerCrmRecord,
  AcceleratorCustomerGatewayHarness,
  AcceleratorCustomerGatewayHarnessResult,
  AcceleratorCustomerGatewayScope,
} from "./contracts";
import { createInMemoryCustomerGatewayVault, createCustomerGatewayIamPolicy } from "./policy-adapter";
import { createInMemoryCustomerRawPayloadStore } from "./raw-payload-store";
import {
  createCustomerGatewaySourceAdapter,
  createInMemoryCustomerCrmTable,
  createInMemoryCustomerGatewayEventBus,
} from "./source-adapters";
import {
  createCustomerGatewayWritebackAdapter,
  createCustomerGatewayWritebackApi,
} from "./writeback-adapter";

const PILOT_TENANT_ID = "tenant_customer_gateway";
const PILOT_DATA_PLANE_ID = "data_plane_customer_gateway_airtable";
const PILOT_RUNTIME_SCOPE_ID = "runtime_scope_customer_gateway_pilot";
const PILOT_EXTERNAL_SYSTEM_ID = "external_system_customer_gateway_airtable";
const PILOT_EXTERNAL_OBJECT_ID = "rec_customer_gateway_member_ada";
const PILOT_RELEASE_ID = "release_customer_gateway_pilot";
const PILOT_WRITEBACK_FIELD = "coarrayReportRef";

const DEFAULT_OUTPUT_TARGET_KINDS: readonly AcceleratorOutputTargetKind[] = ["external_writeback"];

export function createCustomerGatewayPilotHarness(args?: {
  stateEngineStore?: AcceleratorStateEngineStore | null;
  crmRecord?: AcceleratorCustomerCrmRecord | null;
  issuedAt?: string | null;
  expiresAt?: string | null;
  outputTargetKinds?: readonly AcceleratorOutputTargetKind[] | null;
  businessFunctionId?: string | null;
}): AcceleratorCustomerGatewayHarness {
  const issuedAt = args?.issuedAt ?? "2026-05-20T00:00:00.000Z";
  const expiresAt = args?.expiresAt ?? "2026-05-20T01:00:00.000Z";
  const outputTargetKinds = args?.outputTargetKinds ?? DEFAULT_OUTPUT_TARGET_KINDS;
  const businessFunctionId = args?.businessFunctionId ?? "function.member.queue_external_profile_writeback";
  const scope: AcceleratorCustomerGatewayScope = {
    tenantId: PILOT_TENANT_ID,
    portalId: null,
    dataPlaneId: PILOT_DATA_PLANE_ID,
    runtimeScopeId: PILOT_RUNTIME_SCOPE_ID,
  };
  const context = buildCustomerGatewayStateEngineContext(scope, outputTargetKinds);
  const stateEngineStore = args?.stateEngineStore ?? createInMemoryAcceleratorStateEngineStore();
  const vault = createInMemoryCustomerGatewayVault();
  const policy = createCustomerGatewayIamPolicy({ vault });
  const rawPayloadStore = createInMemoryCustomerRawPayloadStore({ policy });
  const eventBus = createInMemoryCustomerGatewayEventBus({ policy });
  const sourceAdapterToken = vault.issueToken({
    principalId: "customer-source-adapter",
    principalClass: "customer_source_adapter",
    scope,
    allowedActions: ["crm.read", "raw_payload.write", "event.publish"],
    allowedExternalSystemIds: [PILOT_EXTERNAL_SYSTEM_ID],
    issuedAt,
    expiresAt,
  });
  const writebackAdapterToken = vault.issueToken({
    principalId: "customer-writeback-adapter",
    principalClass: "customer_writeback_adapter",
    scope,
    allowedActions: ["writeback.dispatch"],
    allowedExternalSystemIds: [PILOT_EXTERNAL_SYSTEM_ID],
    issuedAt,
    expiresAt,
  });
  const customerAdminToken = vault.issueToken({
    principalId: "customer-admin",
    principalClass: "customer_admin",
    scope,
    allowedActions: ["crm.read", "raw_payload.read"],
    allowedExternalSystemIds: [PILOT_EXTERNAL_SYSTEM_ID],
    issuedAt,
    expiresAt,
  });
  const coarrayRuntimeToken = vault.issueToken({
    principalId: "coarray-runtime",
    principalClass: "coarray_runtime",
    scope,
    allowedActions: [],
    allowedExternalSystemIds: [PILOT_EXTERNAL_SYSTEM_ID],
    issuedAt,
    expiresAt,
  });
  const customerCrmTable = createInMemoryCustomerCrmTable({
    policy,
    records: [args?.crmRecord ?? buildPilotCrmRecord()],
  });
  const writebackApi = createCustomerGatewayWritebackApi({
    crmTable: customerCrmTable,
    policy,
    scope,
  });
  const sourceAdapter = createCustomerGatewaySourceAdapter({
    crmTable: customerCrmTable,
    policy,
    rawPayloadStore,
    eventBus,
  });

  return {
    scope,
    context,
    stateEngineStore,
    vault,
    policy,
    rawPayloadStore,
    eventBus,
    crmTable: {
      readRecord: customerCrmTable.readRecord,
    },
    writebackApi,
    tokens: {
      sourceAdapter: sourceAdapterToken,
      writebackAdapter: writebackAdapterToken,
      customerAdmin: customerAdminToken,
      coarrayRuntime: coarrayRuntimeToken,
    },
    runPilotLoop: async (runArgs) => {
      const routes = await seedCustomerGatewayRuntime(stateEngineStore, context, outputTargetKinds);
      const sourceCapture = sourceAdapter.captureSourceRecord({
        tokenValue: runArgs?.sourceTokenValue ?? sourceAdapterToken.tokenValue,
        scope,
        sourceKind: "airtable",
        externalSystemId: PILOT_EXTERNAL_SYSTEM_ID,
        externalObjectId: PILOT_EXTERNAL_OBJECT_ID,
        objectClass: "member",
        authorityRuleSetId: "customer_gateway_authority_rules.v1",
        acceptedAt: "2026-05-20T00:01:00.000Z",
      });
      const { sourceEvent } = await ingestPortalSourceEvent({
        context,
        input: sourceCapture.sourceInput,
        store: stateEngineStore,
      });
      const objectResult = await advancePortalObjectState({
        context,
        store: stateEngineStore,
        input: {
          sourceEvent,
          objectClass: "member",
        },
      });
      if (!objectResult.object) throw new Error("Customer gateway pilot requires object activation.");
      const businessFunction = await runPortalBusinessFunction({
        context,
        store: stateEngineStore,
        input: {
          object: objectResult.object,
          sourceEvent,
          businessFunctionId,
          patch: proposedPatch(runArgs?.proposedPatch ?? null),
          occurredAt: "2026-05-20T00:02:00.000Z",
        },
      });
      const materialization = await materializeGovernedRuntimeOutputs({
        context,
        store: stateEngineStore,
        claimOwnerId: "customer_gateway_materializer",
        objectId: businessFunction.object.objectId,
        sourceEventId: sourceEvent.sourceEventId,
        outboxItemIds: businessFunction.outboxItems.map((item) => item.outboxItemId),
        materializedAt: runArgs?.materializedAt ?? "2026-05-20T00:03:00.000Z",
      });
      const outputReceipt = materialization.outputReceipts.find((receipt) => receipt.targetKind === "external_writeback");
      if (!outputReceipt) throw new Error("Customer gateway pilot did not materialize an external writeback receipt.");
      const fieldAuthorityRules = await stateEngineStore.listFieldAuthorityRules(scope);
      const bindings = await stateEngineStore.listExternalObjectBindings(scope);
      const externalObjectBinding = bindings.find((binding) => (
        binding.externalSystemId === outputReceipt.targetSystemId
        && binding.externalObjectId === outputReceipt.citationPacket.externalObjectId
      ));
      if (!externalObjectBinding) throw new Error("Customer gateway pilot missing external object binding.");
      const approvalPolicy = buildCustomerGatewayWritebackApprovalPolicy(context);
      await stateEngineStore.recordWritebackApprovalPolicy(approvalPolicy);
      const primitiveRuns: AcceleratorPrimitiveRunRecord[] = [];
      const primitiveRunStore = capturePrimitiveRuns(primitiveRuns);
      const writebackRuntime = buildWritebackRuntime(context);
      const proposal = await runExternalWritebackProposePrimitive({
        ...writebackRuntime,
        primitiveRunStore,
        stateEngineStore,
        outputReceipt,
        externalObjectBinding,
        fieldAuthorityRules,
        targetSystemId: outputReceipt.citationPacket.externalSystemId,
        externalObjectId: outputReceipt.citationPacket.externalObjectId,
        proposedPatch: proposedPatch(runArgs?.proposedPatch ?? null),
        proposedAt: "2026-05-20T00:04:00.000Z",
      });
      const validation = await runExternalWritebackValidatePrimitive({
        ...writebackRuntime,
        primitiveRunStore,
        stateEngineStore,
        proposal,
        approvalMode: "auto_approved_by_policy",
        approvalPolicyId: approvalPolicy.policyId,
        validatedAt: "2026-05-20T00:04:01.000Z",
      });
      const dispatch = await runExternalWritebackDispatchPrimitive({
        ...writebackRuntime,
        primitiveRunStore,
        stateEngineStore,
        proposal,
        validation,
        dispatchedAt: "2026-05-20T00:04:02.000Z",
      });
      const writebackReceipt = await runExternalWritebackRecordAckPrimitive({
        ...writebackRuntime,
        primitiveRunStore,
        stateEngineStore,
        proposal,
        dispatch,
        externalAdapter: createCustomerGatewayWritebackAdapter({
          writebackApi,
          tokenValue: runArgs?.writebackTokenValue ?? writebackAdapterToken.tokenValue,
          receivedAt: "2026-05-20T00:04:03.000Z",
        }),
        receivedAt: "2026-05-20T00:04:03.000Z",
      });
      const sourcePayloadRefs = await stateEngineStore.listSourcePayloadRefs(scope);

      return {
        sourceCapture,
        sourceEvent,
        portalObject: businessFunction.object,
        externalObjectBinding,
        fieldAuthorityRules,
        sourcePayloadRefs,
        outputRoutes: routes,
        materialization,
        outputReceipt,
        proposal,
        validation,
        dispatch,
        writebackReceipt,
        approvalPolicy,
        primitiveRuns,
        writebackRuntime,
      } satisfies AcceleratorCustomerGatewayHarnessResult;
    },
  };
}

async function seedCustomerGatewayRuntime(
  store: AcceleratorStateEngineStore,
  context: AcceleratorStateEngineContext,
  outputTargetKinds: readonly AcceleratorOutputTargetKind[],
) {
  const createdAt = "2026-05-20T00:00:00.000Z";
  await store.recordCustomerDataPlane({
    schema: "accelerator.customer_data_plane",
    version: 1,
    dataPlaneId: context.dataPlaneId!,
    tenantId: context.tenantId,
    displayName: "Customer gateway Airtable data plane",
    custodyMode: "customer_owned",
    defaultRetentionMode: "hash_ref_only",
    createdAt,
  });
  await store.recordExternalSystem({
    schema: "accelerator.external_system",
    version: 1,
    externalSystemId: PILOT_EXTERNAL_SYSTEM_ID,
    tenantId: context.tenantId,
    dataPlaneId: context.dataPlaneId!,
    systemKind: "airtable",
    displayName: "Customer-owned Airtable",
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
    displayName: "Customer gateway pilot",
    defaultRetentionMode: "hash_ref_only",
    createdAt,
  });
  const routes = outputTargetKinds.map((targetKind) => buildOutputRoute({
    tenantId: context.tenantId,
    dataPlaneId: context.dataPlaneId!,
    runtimeScopeId: context.runtimeScopeId!,
    projectionTargetId: projectionTargetId(targetKind),
    targetKind,
    targetSystemId: targetKind === "external_writeback" ? PILOT_EXTERNAL_SYSTEM_ID : null,
    requiredCitationPolicy: "strict",
    requiredPolicyClass: requiredPolicyClassForOutputTargetKind(targetKind),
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
  await store.recordFieldAuthorityRule({
    schema: "accelerator.external_field_authority_rule",
    version: 1,
    ruleId: "customer_gateway_field_rule_coarray_report_ref",
    tenantId: context.tenantId,
    dataPlaneId: context.dataPlaneId!,
    runtimeScopeId: context.runtimeScopeId!,
    externalSystemId: PILOT_EXTERNAL_SYSTEM_ID,
    objectClass: "member",
    fieldPath: PILOT_WRITEBACK_FIELD,
    authority: "coarray_derived_cache",
    sourcePriority: [PILOT_EXTERNAL_SYSTEM_ID],
    writebackAllowed: true,
    createdAt,
  });
  return routes;
}

function buildCustomerGatewayStateEngineContext(
  scope: AcceleratorCustomerGatewayScope,
  outputTargetKinds: readonly AcceleratorOutputTargetKind[],
): AcceleratorStateEngineContext {
  const identity: TenantAdmissionIdentity = {
    userId: "customer-gateway-worker",
    email: "gateway-worker@example.com",
    authProvider: "supabase",
    mfaSatisfied: true,
    requestedSurface: "worker",
    host: "gateway.example.com",
  };
  const policy = buildTenantAccessPolicy(scope.tenantId);
  const decision = evaluateTenantAdmission({
    policy,
    identity,
    membership: {
      membershipId: "membership-customer-gateway-worker",
      tenantId: scope.tenantId,
      userId: "customer-gateway-worker",
      role: "admin",
    },
  });
  return {
    tenantContext: buildTenantSecurityContext({
      tenantSlug: "customer-gateway",
      policy,
      decision,
      identity,
      membershipId: "membership-customer-gateway-worker",
    }),
    tenantId: scope.tenantId,
    portalId: scope.portalId,
    dataPlaneId: scope.dataPlaneId,
    runtimeScopeId: scope.runtimeScopeId,
    projectionTargetId: null,
    projectionTargetKind: null,
    projectionTargetIdsByKind: Object.fromEntries(
      outputTargetKinds.map((targetKind) => [targetKind, projectionTargetId(targetKind)]),
    ),
    releaseId: PILOT_RELEASE_ID,
    surface: "worker",
  };
}

function buildTenantAccessPolicy(tenantId: string): TenantAccessPolicy {
  return {
    id: "tenant_policy_customer_gateway",
    tenantId,
    version: 1,
    mode: "invite_only",
    allowedEmailDomains: ["example.com"],
    blockedEmailDomains: [],
    defaultRole: "admin",
    requiresMfa: true,
    requiresSso: false,
    ssoProviderIds: [],
    inviteExpiryHours: 24,
    approvalRequired: false,
    portalAccessRules: [],
    createdBy: "system",
    createdAt: "2026-05-20T00:00:00.000Z",
    publishedAt: "2026-05-20T00:00:00.000Z",
  };
}

function buildPilotCrmRecord(): AcceleratorCustomerCrmRecord {
  return {
    schema: "accelerator.customer_crm_record",
    version: 1,
    externalSystemId: PILOT_EXTERNAL_SYSTEM_ID,
    externalObjectId: PILOT_EXTERNAL_OBJECT_ID,
    objectClass: "member",
    sourceKind: "airtable",
    fields: {
      name: "Ada Lovelace",
      email: "ada@gateway.example",
      domain: "gateway.example",
      company: "Analytical Engines Ltd.",
      stage: "mentor-ready",
      coarrayReportRef: null,
    },
    externalVersion: "customer_version_1",
    updatedAt: "2026-05-20T00:00:30.000Z",
  };
}

function buildCustomerGatewayWritebackApprovalPolicy(
  context: AcceleratorStateEngineContext,
): AcceleratorWritebackApprovalPolicy {
  return {
    schema: "accelerator.writeback_approval_policy",
    version: 1,
    policyId: "customer_gateway_writeback_auto_approval.v1",
    tenantId: context.tenantId,
    dataPlaneId: context.dataPlaneId!,
    runtimeScopeId: context.runtimeScopeId!,
    targetSystemId: PILOT_EXTERNAL_SYSTEM_ID,
    approvalMode: "auto_approved_by_policy",
    status: "active",
    allowedActorClasses: ["worker"],
    allowedActorIds: [],
    allowedPatchFields: [PILOT_WRITEBACK_FIELD],
    createdAt: "2026-05-20T00:00:00.000Z",
  };
}

function buildWritebackRuntime(context: AcceleratorStateEngineContext) {
  return {
    actor: {
      actorId: "customer-gateway-writeback-worker",
      actorClass: "worker" as const,
      tenantId: context.tenantId,
    },
    scope: {
      tenantId: context.tenantId,
      portalId: context.portalId,
      dataPlaneId: context.dataPlaneId,
      runtimeScopeId: context.runtimeScopeId,
      projectionTargetId: projectionTargetId("external_writeback"),
      projectionTargetKind: "external_writeback" as const,
      requestedSurface: "worker" as const,
    },
  };
}

function capturePrimitiveRuns(records: AcceleratorPrimitiveRunRecord[]): AcceleratorPrimitiveRunStore {
  const idempotentRuns = new Map<string, { inputHash: string; runId: string }>();
  return {
    recordRun: (record) => {
      records.push(record);
    },
    rememberIdempotency: (idempotencyKey, inputHash, runId) => {
      idempotentRuns.set(idempotencyKey, { inputHash, runId });
    },
    readIdempotentRun: (idempotencyKey) => idempotentRuns.get(idempotencyKey) ?? null,
  };
}

function proposedPatch(override: Record<string, unknown> | null) {
  return override ?? {
    [PILOT_WRITEBACK_FIELD]: "report_artifact://customer-gateway/pilot-report",
  };
}

function projectionTargetId(targetKind: AcceleratorOutputTargetKind) {
  return `customer_gateway_projection_target_${targetKind}`;
}

export function hashCustomerGatewayValue(value: unknown) {
  return hashAcceleratorPrimitiveValue(value);
}
