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
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import {
  advancePortalObjectState,
  createInMemoryAcceleratorStateEngineStore,
  ingestPortalSourceEvent,
  materializePortalProjectionEffects,
  runPortalBusinessFunction,
  type AcceleratorStateEngineContext,
} from "@/lib/accelerator/state-engine";

export const RECONCILIATION_TARGET_KINDS = [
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

export async function buildExternalDataPlaneRecoveryFixture() {
  const store = createInMemoryAcceleratorStateEngineStore();
  const context = buildRecoveryContext();
  const routes = await seedRuntime(store, context);
  const { sourceEvent } = await ingestPortalSourceEvent({
    context,
    store,
    input: {
      sourceKind: "airtable",
      externalId: "rec_recovery_ada",
      externalAuthorityRef: {
        externalSystemId: "external_system_recovery_airtable",
        externalObjectId: "rec_recovery_ada",
        objectClass: "member",
        sourceVersion: "customer_version_1",
        authorityRuleSetId: "recovery_authority_rules.v1",
      },
      customerRawPayloadRef: "customer-store://recovery/airtable/rec_recovery_ada",
      customerRawPayloadHash: identityHash("raw:rec_recovery_ada"),
      payloadStoragePolicy: "hash_ref_only",
      redactedPayloadPreview: { fields: ["email", "domain"] },
      normalizedPayload: {
        emailHash: identityHash("ada@recovery.example"),
        domainHash: identityHash("recovery.example"),
        externalWebhookId: "rec_recovery_ada",
      },
      acceptedAt: "2026-05-20T01:00:00.000Z",
    },
  });
  const objectResult = await advancePortalObjectState({
    context,
    store,
    input: {
      sourceEvent,
      objectClass: "member",
    },
  });
  if (!objectResult.object) throw new Error("Recovery fixture expected an object.");
  const businessFunction = await runPortalBusinessFunction({
    context,
    store,
    input: {
      object: objectResult.object,
      sourceEvent,
      businessFunctionId: "function.member.publish_external_runtime_package",
      occurredAt: "2026-05-20T01:01:00.000Z",
    },
  });
  const materialization = await materializePortalProjectionEffects({
    context,
    store,
    claimOwnerId: "recovery_fixture_materializer",
    sourceEventId: sourceEvent.sourceEventId,
    objectId: businessFunction.object.objectId,
    outboxItemIds: businessFunction.outboxItems.map((item) => item.outboxItemId),
    outputRoutes: routes,
    policyDecision: {
      decisionId: "recovery_fixture_output_policy",
      allowed: true,
    },
    requireStrictOutputReceipts: true,
    materializedAt: "2026-05-20T01:02:00.000Z",
  });
  return {
    store,
    context,
    routes,
    sourceEvent,
    object: businessFunction.object,
    outboxItems: businessFunction.outboxItems,
    materialization,
  };
}

async function seedRuntime(
  store: ReturnType<typeof createInMemoryAcceleratorStateEngineStore>,
  context: AcceleratorStateEngineContext,
) {
  const createdAt = "2026-05-20T01:00:00.000Z";
  await store.recordCustomerDataPlane({
    schema: "accelerator.customer_data_plane",
    version: 1,
    dataPlaneId: context.dataPlaneId!,
    tenantId: context.tenantId,
    displayName: "Recovery Airtable data plane",
    custodyMode: "customer_owned",
    defaultRetentionMode: "hash_ref_only",
    createdAt,
  });
  await store.recordExternalSystem({
    schema: "accelerator.external_system",
    version: 1,
    externalSystemId: "external_system_recovery_airtable",
    tenantId: context.tenantId,
    dataPlaneId: context.dataPlaneId!,
    systemKind: "airtable",
    displayName: "Recovery Airtable",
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
    displayName: "Recovery runtime",
    defaultRetentionMode: "hash_ref_only",
    createdAt,
  });
  const routes = RECONCILIATION_TARGET_KINDS.map((targetKind) => buildOutputRoute({
    tenantId: context.tenantId,
    dataPlaneId: context.dataPlaneId!,
    runtimeScopeId: context.runtimeScopeId!,
    projectionTargetId: projectionTargetId(targetKind),
    targetKind,
    targetSystemId: targetKind === "external_writeback" ? "external_system_recovery_airtable" : null,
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
  return routes;
}

function buildRecoveryContext(): AcceleratorStateEngineContext {
  const tenantId = "tenant_recovery";
  const identity: TenantAdmissionIdentity = {
    userId: "operator-recovery",
    email: "operator@recovery.example",
    authProvider: "supabase",
    mfaSatisfied: true,
    requestedSurface: "worker",
    host: "recovery.example",
  };
  const policy: TenantAccessPolicy = {
    id: "tenant_policy_recovery",
    tenantId,
    version: 1,
    mode: "invite_only",
    allowedEmailDomains: ["recovery.example"],
    blockedEmailDomains: [],
    defaultRole: "admin",
    requiresMfa: true,
    requiresSso: false,
    ssoProviderIds: [],
    inviteExpiryHours: 24,
    approvalRequired: false,
    portalAccessRules: [],
    createdBy: "system",
    createdAt: "2026-05-20T01:00:00.000Z",
    publishedAt: "2026-05-20T01:00:00.000Z",
  };
  const decision = evaluateTenantAdmission({
    policy,
    identity,
    membership: {
      membershipId: "membership-recovery",
      tenantId,
      userId: "operator-recovery",
      role: "admin",
    },
  });
  return {
    tenantContext: buildTenantSecurityContext({
      tenantSlug: "recovery",
      policy,
      decision,
      identity,
      membershipId: "membership-recovery",
    }),
    tenantId,
    portalId: null,
    dataPlaneId: "data_plane_recovery_airtable",
    runtimeScopeId: "runtime_scope_recovery",
    projectionTargetId: null,
    projectionTargetKind: null,
    projectionTargetIdsByKind: Object.fromEntries(
      RECONCILIATION_TARGET_KINDS.map((targetKind) => [targetKind, projectionTargetId(targetKind)]),
    ),
    releaseId: "release_recovery",
    surface: "worker",
  };
}

function identityHash(value: string) {
  return `sha256:${hashAcceleratorPrimitiveValue(value)}`;
}

function projectionTargetId(targetKind: AcceleratorOutputTargetKind) {
  return `projection_target_recovery_${targetKind}`;
}
