import { describe, expect, it } from "vitest";
import {
  buildTenantSecurityContext,
  evaluateTenantAdmission,
  type TenantAccessPolicy,
} from "@/lib/accelerator/authorization";
import {
  buildDefaultPortalBlueprint,
  buildPortalFunctionBindingsForBlock,
  buildPortalSourceMapping,
  listPortalBuilderBlocks,
  publishAndInstantiatePortalRuntimeForLocalHarnessOnly,
  publishAndStartPortalRuntimeProvisioningWorkflow,
} from "@/lib/accelerator/portal-builder";
import { ACCELERATOR_PORTAL_APP_PROVISIONING_TEMPORAL_WORKER_WORKFLOW } from "@/lib/accelerator/orchestration";
import {
  createInMemoryAcceleratorStateEngineStore,
  type AcceleratorStateEngineContext,
} from "@/lib/accelerator/state-engine";

const POLICY = {
  id: "tenant-policy:builder:v1",
  tenantId: "tenant_builder",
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
  createdAt: "2026-05-16T00:00:00.000Z",
  publishedAt: "2026-05-16T00:00:00.000Z",
} as const satisfies TenantAccessPolicy;

describe("accelerator portal builder instantiation", () => {
  it("publishes a blueprint then instantiates the portal through the root primitive", async () => {
    const store = createInMemoryAcceleratorStateEngineStore();
    const blueprint = buildDefaultPortalBlueprint({
      tenantId: POLICY.tenantId,
      kind: "member_portal",
      generatedAt: "2026-05-16T00:00:00.000Z",
    });
    const sourceMapping = buildPortalSourceMapping({
      tenantId: POLICY.tenantId,
      portalId: "portal_dynamic_member_portfolio",
      sourceKind: "airtable",
      objectClass: "member",
    });
    const functionBindings = listPortalBuilderBlocks()
      .filter((block) => blueprint.blockInstances.some((instance) => instance.blockId === block.blockId))
      .flatMap(buildPortalFunctionBindingsForBlock);
    const result = await publishAndInstantiatePortalRuntimeForLocalHarnessOnly({
      blueprint,
      sourceMappings: [sourceMapping],
      functionBindings,
      context: buildContext(),
      store,
      solutionId: "solution_dynamic_member_portfolio",
      solutionSlug: "member_portfolio",
      portalId: "portal_dynamic_member_portfolio",
      publishedAt: "2026-05-16T00:00:01.000Z",
    });
    const transitions = await store.listRuntimeTransitions({
      tenantId: POLICY.tenantId,
      portalId: "portal_dynamic_member_portfolio",
      releaseId: result.published.release.releaseId,
    });

    expect(result.instantiated.portalInstance.runtimeState).toBe("instantiated");
    expect(result.instantiated.primitiveRunId).toHaveLength(36);
    expect(transitions.map((transition) => transition.transitionType)).toEqual(["portal.instantiated"]);
    expect(transitions[0]?.primitiveRunId).toBe(result.instantiated.primitiveRunId);
    expect(transitions[0]?.metadata.primitiveId).toBe("accelerator.portal.instantiate_solution");
  });

  it("can publish through a Temporal provisioning workflow for production orchestration", async () => {
    const blueprint = buildDefaultPortalBlueprint({
      tenantId: POLICY.tenantId,
      kind: "member_portal",
      generatedAt: "2026-05-16T00:00:00.000Z",
    });
    const sourceMapping = buildPortalSourceMapping({
      tenantId: POLICY.tenantId,
      portalId: "portal_temporal_member_portfolio",
      sourceKind: "airtable",
      objectClass: "member",
    });
    const functionBindings = listPortalBuilderBlocks()
      .filter((block) => blueprint.blockInstances.some((instance) => instance.blockId === block.blockId))
      .flatMap(buildPortalFunctionBindingsForBlock);
    const startCalls: unknown[] = [];
    const result = await publishAndStartPortalRuntimeProvisioningWorkflow({
      blueprint,
      sourceMappings: [sourceMapping],
      functionBindings,
      context: buildContext(),
      temporalClient: {
        workflow: {
          start: async (...args) => {
            startCalls.push(args);
            return {
              workflowId: "workflow-portal-app",
              firstExecutionRunId: "run-portal-app",
            };
          },
        },
      },
      solutionId: "solution_dynamic_member_portfolio",
      solutionSlug: "member_portfolio",
      portalId: "portal_temporal_member_portfolio",
      publishedAt: "2026-05-16T00:00:01.000Z",
    });

    expect(result.temporal.workflowId).toBe("workflow-portal-app");
    expect(startCalls[0]).toEqual([
      ACCELERATOR_PORTAL_APP_PROVISIONING_TEMPORAL_WORKER_WORKFLOW,
      expect.objectContaining({
        taskQueue: "accelerator-primitives",
        args: [expect.objectContaining({
          blueprintRelease: result.published.release,
          portalId: "portal_temporal_member_portfolio",
          tenantSlug: "builder",
        })],
        memo: expect.objectContaining({
          workflowType: "accelerator.workflow.portal_app_provisioning",
        }),
      }),
    ]);
  });
});

function buildContext(): AcceleratorStateEngineContext {
  const identity = {
    userId: "operator-builder",
    email: "operator@example.com",
    authProvider: "supabase" as const,
    mfaSatisfied: true,
    requestedSurface: "workspace" as const,
    host: "tenant.example.com",
  };
  const tenantContext = buildTenantSecurityContext({
    tenantSlug: "builder",
    policy: POLICY,
    decision: evaluateTenantAdmission({
      policy: POLICY,
      identity,
      membership: {
        membershipId: "membership-builder",
        tenantId: POLICY.tenantId,
        userId: identity.userId,
        role: "admin",
      },
    }),
    identity,
    membershipId: "membership-builder",
  });

  return {
    tenantContext,
    tenantId: POLICY.tenantId,
    portalId: null,
    releaseId: "pre_release",
    surface: "operator_workspace",
  };
}
