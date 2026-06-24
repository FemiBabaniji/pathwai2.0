import { describe, expect, it } from "vitest";
import {
  buildTenantSecurityContext,
  evaluateTenantAdmission,
  type TenantAccessPolicy,
  type TenantAdmissionIdentity,
} from "@/lib/accelerator/authorization";
import {
  assertAcceleratorBusinessFunctionProjectionOnly,
  listAcceleratorBusinessFunctions,
} from "@/lib/accelerator/object-system";
import {
  listAcceleratorPrimitiveContracts,
} from "@/lib/accelerator/packet/primitive-contracts";
import {
  getAcceleratorResource,
} from "@/lib/accelerator/primitives";
import {
  buildDefaultPortalBlueprint,
  buildPortalFunctionBindingsForBlock,
  buildPortalSourceMapping,
  listPortalBuilderBlocks,
  publishPortalBlueprint,
} from "@/lib/accelerator/portal-builder";
import {
  advancePortalObjectState,
  buildTenantPortalAppProvisioningPlan,
  createInMemoryAcceleratorStateEngineStore,
  ingestPortalSourceEvent,
  instantiatePortalSolution,
  materializePortalProjectionEffects,
  readPortalRuntimeSnapshot,
  runPortalBusinessFunction,
  type AcceleratorStateEngineContext,
} from "@/lib/accelerator/state-engine";

const TENANT_POLICY = {
  id: "tenant-policy:state-engine:v1",
  tenantId: "tenant_state_engine",
  version: 7,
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

function identity(): TenantAdmissionIdentity {
  return {
    userId: "operator-1",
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
      membershipId: "membership-operator-1",
      tenantId: TENANT_POLICY.tenantId,
      userId: "operator-1",
      role: "admin",
    },
  });
  const tenantContext = buildTenantSecurityContext({
    tenantSlug: "state-engine",
    policy: TENANT_POLICY,
    decision,
    identity: admissionIdentity,
    membershipId: "membership-operator-1",
  });
  return {
    tenantContext,
    tenantId: TENANT_POLICY.tenantId,
    portalId: null,
    releaseId: "pre_release",
    surface: "operator_workspace",
    ...overrides,
  };
}

describe("accelerator end-to-end state engine", () => {
  it("registers the portal instantiate primitive and state-engine resources", () => {
    const contracts = listAcceleratorPrimitiveContracts().map((contract) => contract.primitiveId);
    const functions = listAcceleratorBusinessFunctions().map((businessFunction) => businessFunction.functionId);

    expect(contracts).toEqual(expect.arrayContaining([
      "accelerator.portal.instantiate_solution",
      "accelerator.function.execute",
      "accelerator.object.project",
    ]));
    expect(functions).toEqual(expect.arrayContaining([
      "function.portal.instantiate_solution",
      "function.request.create",
      "function.request.dispatch",
      "function.request.capture_response",
    ]));
    expect(getAcceleratorResource("resource.portal_runtime_store")).not.toBeNull();
    expect(getAcceleratorResource("resource.operator_solution_store")).not.toBeNull();
    expect(assertAcceleratorBusinessFunctionProjectionOnly("function.portal.instantiate_solution").primitiveId)
      .toBe("accelerator.portal.instantiate_solution");
  });

  it("fails closed when runtime snapshot reads do not receive tenant security context", async () => {
    const store = createInMemoryAcceleratorStateEngineStore();

    await expect(readPortalRuntimeSnapshot({
      context: null as unknown as AcceleratorStateEngineContext,
      store,
    })).rejects.toThrow(/TenantSecurityContext/);
  });

  it("scopes direct state-engine reads by tenant, portal, and release when a scope is supplied", async () => {
    const store = createInMemoryAcceleratorStateEngineStore();
    await store.recordReleaseGraph({
      schema: "accelerator.release_graph",
      version: 1,
      releaseGraphId: "release_graph_scoped",
      tenantId: "tenant-a",
      portalId: "portal-a",
      releaseId: "release-a",
      nodes: [],
      boundAt: "2026-05-16T00:00:00.000Z",
    });
    await store.recordSourceEvent({
      schema: "accelerator.source_event",
      version: 1,
      sourceEventId: "source-event-a",
      sourceKind: "manual",
      sourceConnectorId: "source_connector.manual",
      sourceConnectorVersion: "2026-05-16.1",
      tenantId: "tenant-a",
      portalId: "portal-a",
      externalId: "manual-a",
      occurredAt: "2026-05-16T00:00:00.000Z",
      acceptedAt: "2026-05-16T00:00:00.000Z",
      payloadHash: "a".repeat(64),
      idempotencyKey: "source-event-a",
      rawPayloadRef: null,
      normalizedPayload: { name: "Scoped row" },
    });
    await store.recordPortalObject({
      schema: "accelerator.portal_object",
      versionSchema: 1,
      objectId: "object-a",
      tenantId: "tenant-a",
      portalId: "portal-a",
      objectClass: "member",
      lifecycleState: "active",
      sourceIdentities: [],
      canonicalFields: { name: "Scoped row" },
      derivedFields: {},
      version: 1,
      headHash: "head-a",
    });

    expect(await store.readReleaseGraph("release-a", { tenantId: "tenant-a", portalId: "portal-a", releaseId: "release-a" })).not.toBeNull();
    expect(await store.readReleaseGraph("release-a", { tenantId: "tenant-b", portalId: "portal-a", releaseId: "release-a" })).toBeNull();
    expect(await store.readSourceEvent("source-event-a", { tenantId: "tenant-a", portalId: "portal-b" })).toBeNull();
    expect(await store.readPortalObject("object-a", { tenantId: "tenant-a", portalId: "portal-b" })).toBeNull();
  });

  it("runs the member portfolio and request-system flow headlessly through one runtime snapshot", async () => {
    const store = createInMemoryAcceleratorStateEngineStore();
    const blueprint = buildDefaultPortalBlueprint({
      tenantId: TENANT_POLICY.tenantId,
      kind: "member_portal",
      generatedAt: "2026-05-16T00:00:00.000Z",
    });
    const blocks = listPortalBuilderBlocks().filter((block) => (
      ["founder_snapshot", "documents", "open_to", "latest_activity"].includes(block.widgetId)
    ));
    const functionBindings = blocks.flatMap(buildPortalFunctionBindingsForBlock);
    const sourceMapping = buildPortalSourceMapping({
      tenantId: TENANT_POLICY.tenantId,
      portalId: "portal_state_engine",
      sourceKind: "airtable",
      objectClass: "member",
    });
    const published = publishPortalBlueprint({
      blueprint,
      sourceMappings: [sourceMapping],
      functionBindings,
      publishedAt: "2026-05-16T00:00:01.000Z",
    });
    const rootContext = buildContext({ releaseId: published.release.releaseId });
    const instantiated = await instantiatePortalSolution({
      context: rootContext,
      input: {
        solutionId: "solution_member_portfolio",
        solutionSlug: "member_portfolio",
        portalId: "portal_state_engine",
        blueprint,
        blueprintRelease: published.release,
        sourceMappings: [sourceMapping],
        functionBindings,
        connectorBindings: [{
          bindingId: "connector_airtable_members",
          sourceKind: "airtable",
          displayName: "Members Airtable",
          connectionState: "connected",
          primitiveRoute: "accelerator.source.capture",
        }],
        instantiatedAt: "2026-05-16T00:00:02.000Z",
      },
      store,
    });
    const runtimeContext = buildContext({
      portalId: instantiated.portalInstance.portalId,
      releaseId: instantiated.portalInstance.blueprintReleaseId,
    });
    const memberSource = await ingestPortalSourceEvent({
      context: runtimeContext,
      store,
      input: {
        sourceKind: "airtable",
        externalId: "rec_member_1",
        acceptedAt: "2026-05-16T00:00:03.000Z",
        normalizedPayload: {
          name: "Ada Founder",
          email: "ada@example.com",
          domain: "example.com",
          company: "Example Labs",
        },
      },
    });
    const memberObject = await advancePortalObjectState({
      context: runtimeContext,
      store,
      input: {
        sourceEvent: memberSource.sourceEvent,
        objectClass: "member",
      },
    });
    expect(memberObject.object).not.toBeNull();
    const readiness = await runPortalBusinessFunction({
      context: runtimeContext,
      store,
      input: {
        object: memberObject.object!,
        sourceEvent: memberSource.sourceEvent,
        businessFunctionId: "function.member.compute_readiness",
        input: { readinessInputs: ["profile", "documents", "latest_activity"] },
        patch: { readinessScore: 91 },
        occurredAt: "2026-05-16T00:00:04.000Z",
      },
    });
    const requestSource = await ingestPortalSourceEvent({
      context: runtimeContext,
      store,
      input: {
        sourceKind: "manual",
        externalId: "manual_request_1",
        acceptedAt: "2026-05-16T00:00:05.000Z",
        normalizedPayload: {
          email: "ada@example.com",
          requestTitle: "Missing diligence deck",
          requestPurpose: "document_preparation",
        },
      },
    });
    const requestObject = await advancePortalObjectState({
      context: runtimeContext,
      store,
      input: {
        sourceEvent: requestSource.sourceEvent,
        objectClass: "request",
        canonicalFields: {
          title: "Missing diligence deck",
          status: "created",
        },
      },
    });
    expect(requestObject.object).not.toBeNull();
    const request = await runPortalBusinessFunction({
      context: runtimeContext,
      store,
      input: {
        object: requestObject.object!,
        sourceEvent: requestSource.sourceEvent,
        businessFunctionId: "function.request.materialize_questionnaire",
        input: { blocks: ["question", "upload", "request"] },
        patch: { status: "questionnaire_materialized" },
        occurredAt: "2026-05-16T00:00:06.000Z",
      },
    });
    const materialized = await materializePortalProjectionEffects({
      context: runtimeContext,
      store,
      claimOwnerId: "workflow-state-engine-test",
      materializedAt: "2026-05-16T00:00:07.000Z",
    });
    const snapshot = await readPortalRuntimeSnapshot({ context: runtimeContext, store });

    expect(instantiated.portalInstance.runtimeState).toBe("instantiated");
    expect(instantiated.portalApp.schema).toBe("accelerator.tenant_portal_app_runtime");
    expect(instantiated.portalApp.login.surface).toBe("member_portal");
    expect(instantiated.portalApp.security.draftReadsAllowed).toBe(false);
    expect(instantiated.portalInstance.appRuntime?.appId).toBe(instantiated.portalApp.appId);
    expect(instantiated.portalApp.hierarchy.blockCount).toBe(blueprint.blockInstances.length);
    expect(instantiated.portalApp.hierarchy.subblockCount).toBeGreaterThan(0);
    expect(instantiated.releaseGraph.nodes.map((node) => node.nodeType)).toEqual(expect.arrayContaining([
      "solution_release",
      "portal_blueprint_release",
      "primitive_release",
      "source_mapping",
      "connector_binding",
      "business_function",
    ]));
    expect(readiness.primitiveRunId).toMatch(/^primitive_run_/);
    expect(request.businessFunction.functionId).toBe("function.request.materialize_questionnaire");
    expect(request.outboxItems.map((item) => item.effect.channel)).toEqual(expect.arrayContaining([
      "object_projection.pack",
      "object_projection.widget",
    ]));
    expect(materialized.projections.length).toBe(readiness.outboxItems.length + request.outboxItems.length);
    expect(snapshot.portalInstance?.portalId).toBe("portal_state_engine");
    expect(snapshot.objects.map((object) => object.objectClass)).toEqual(expect.arrayContaining(["member", "request"]));
    expect(snapshot.transitions.map((transition) => transition.transitionType)).toEqual(expect.arrayContaining([
      "portal.instantiated",
      "source_event.captured",
      "object.candidate_created",
      "business_function.started",
      "business_function.completed",
      "projection.materialized",
    ]));
    expect(snapshot.projections.map((projection) => projection.channel)).toEqual(expect.arrayContaining([
      "object_projection.widget",
      "object_projection.vector_chunk",
    ]));
  });

  it("materializes a generic registered-member app hierarchy and shared-widget sync policy", async () => {
    const store = createInMemoryAcceleratorStateEngineStore();
    const baseBlueprint = buildDefaultPortalBlueprint({
      tenantId: TENANT_POLICY.tenantId,
      kind: "member_portal",
      generatedAt: "2026-05-16T00:00:00.000Z",
    });
    const announcementBlock = listPortalBuilderBlocks().find((block) => block.widgetId === "announcements_feed");
    if (!announcementBlock) throw new Error("Expected announcements widget block.");
    const pageId = baseBlueprint.pages[0]?.pageId ?? "member_portal.page.home";
    const blueprint = {
      ...baseBlueprint,
      blockInstances: [
        ...baseBlueprint.blockInstances,
        {
          instanceId: "member_portal.block.announcements_feed",
          blockId: announcementBlock.blockId,
          widgetId: announcementBlock.widgetId,
          pageId,
          config: {
            actionPrimitiveIds: announcementBlock.primitiveActionBindings.map((binding) => binding.primitiveId),
            mappingMode: announcementBlock.dataMappingContract.defaultMappingMode,
            objectClass: "member",
            runtimeKind: announcementBlock.runtimeKind,
            sourceBindings: announcementBlock.sourceBindingKinds.slice(0, 2),
          },
          style: {
            density: "compact",
            tone: "neutral",
            chrome: "standard",
            sizePreset: "medium",
          },
          dataBinding: {
            projectionPrimitiveId: announcementBlock.projectionPrimitiveId,
            objectClass: "member",
            sourceBindingKind: announcementBlock.sourceBindingKinds[0] ?? "manual",
            releaseScoped: true,
          },
          visibility: {
            previewRoles: ["operator", "member", "client", "external_ai"],
            hiddenWhenProjectionMissing: true,
          },
        },
      ],
    };
    const blocks = listPortalBuilderBlocks().filter((block) => (
      blueprint.blockInstances.some((instance) => instance.blockId === block.blockId)
    ));
    const functionBindings = blocks.flatMap(buildPortalFunctionBindingsForBlock);
    const sourceMapping = buildPortalSourceMapping({
      tenantId: TENANT_POLICY.tenantId,
      portalId: "portal_registered_members",
      sourceKind: "manual",
      objectClass: "member",
    });
    const published = publishPortalBlueprint({
      blueprint,
      sourceMappings: [sourceMapping],
      functionBindings,
      publishedAt: "2026-05-16T00:00:01.000Z",
    });

    const instantiated = await instantiatePortalSolution({
      context: buildContext({ releaseId: published.release.releaseId }),
      input: {
        solutionId: "solution_registered_member_app",
        solutionSlug: "registered-member-app",
        portalId: "portal_registered_members",
        blueprint: published.blueprint,
        blueprintRelease: published.release,
        sourceMappings: [sourceMapping],
        functionBindings,
        accessPolicy: {
          schema: "accelerator.portal_instance_access_policy",
          version: 1,
          mode: "selected_users",
          loginSurface: "member_portal",
          allowTenantAdmins: true,
          selectedUserIds: ["member-1"],
          requiredRelationship: { relation: "can_read", objectType: "portal_object" },
          createdFrom: "operator_selection",
        },
        instantiatedAt: "2026-05-16T00:00:02.000Z",
      },
      store,
    });
    const provisioning = buildTenantPortalAppProvisioningPlan({
      portalApp: instantiated.portalApp,
      targets: [
        { userId: "member-1", email: "member-1@example.com" },
        { userId: "member-2", email: "member-2@example.com" },
        { userId: "member-1", email: "duplicate@example.com" },
      ],
      batchSize: 1,
    });

    expect(instantiated.portalApp.hierarchy.sharedWidgetInstanceIds).toContain("member_portal.block.announcements_feed");
    expect(instantiated.portalApp.sharedWidgets.widgets.map((widget) => widget.widgetId)).toContain("announcements_feed");
    expect(instantiated.portalApp.login.accessPolicy.mode).toBe("selected_users");
    expect(instantiated.portalApp.login.selectedUserCount).toBe(1);
    expect(provisioning.targetCount).toBe(2);
    expect(provisioning.batches).toHaveLength(2);
    expect(provisioning.security).toMatchObject({
      accessMode: "selected_users",
      selectedUsersOnly: true,
      communitySelfServe: false,
      draftReadsAllowed: false,
      requiresRelationshipCheck: true,
    });
    expect(provisioning.batches.flatMap((batch) => batch.targets).every((target) => (
      target.accessPolicy.mode === "selected_users" && target.setupSession.startsAt === "login"
    ))).toBe(true);
  });
});
