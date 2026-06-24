import { describe, expect, it, vi } from "vitest";
import {
  ACCELERATOR_PORTAL_APP_PROVISIONING_TEMPORAL_WORKER_WORKFLOW,
  ACCELERATOR_PORTAL_APP_PROVISIONING_TEMPORAL_WORKFLOW,
  buildAcceleratorPortalAppProvisioningTemporalPlan,
  createAcceleratorTemporalActivities,
  startAndAwaitAcceleratorPortalAppProvisioningTemporalWorkflow,
  startAcceleratorPortalAppProvisioningTemporalWorkflow,
} from "@/lib/accelerator/orchestration";
import { buildPortalAppDurableOutputsResult } from "@/lib/accelerator/orchestration/temporal/portal-app-workflow-model";
import {
  ACCELERATOR_PORTAL_APP_RUNTIME_CONTRACT_HASH,
  buildDefaultPortalBlueprint,
  buildPortalFunctionBindingsForBlock,
  buildPortalSourceMapping,
  listPortalBuilderBlocks,
  publishPortalBlueprint,
  type PortalBlueprint,
} from "@/lib/accelerator/portal-builder";
import {
  createSupabaseAcceleratorStateEngineStore,
  createInMemoryAcceleratorStateEngineStore,
  instantiatePortalSolution,
} from "@/lib/accelerator/state-engine";
import {
  buildTenantPortalReleaseIdentityHashes,
  createInMemoryTenantPortalAppObjectStore,
} from "@/lib/accelerator/app-runtime";
import { buildSolutionSourceIntakePlan } from "@/lib/accelerator/solutions/source-intake-contracts";
import { createStatefulSupabaseStateEngineDb } from "../helpers/accelerator-state-engine-supabase-memory";

function buildPortalAppInput() {
  const baseBlueprint = buildDefaultPortalBlueprint({
    tenantId: "tenant-1",
    kind: "member_portal",
    generatedAt: "2026-05-16T12:00:00.000Z",
  });
  const announcementBlock = listPortalBuilderBlocks().find((block) => block.widgetId === "announcements_feed");
  if (!announcementBlock) throw new Error("Missing announcements_feed block fixture.");
  const blueprint = {
    ...baseBlueprint,
    blockInstances: [...baseBlueprint.blockInstances, {
      instanceId: "member_portal.block.announcements_feed",
      blockId: announcementBlock.blockId,
      widgetId: announcementBlock.widgetId,
      pageId: baseBlueprint.pages[0]?.pageId ?? "member_portal.page.home",
      config: {
        actionPrimitiveIds: announcementBlock.primitiveActionBindings.map((binding) => binding.primitiveId),
        mappingMode: announcementBlock.dataMappingContract.defaultMappingMode,
        objectClass: "member",
        runtimeKind: announcementBlock.runtimeKind,
        sourceBindings: announcementBlock.sourceBindingKinds.slice(0, 2),
      },
      style: { density: "compact", tone: "neutral", chrome: "standard", sizePreset: "medium" },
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
    }],
  };
  const blueprintBlockIds = new Set(blueprint.blockInstances.map((block) => block.blockId));
  const blocks = listPortalBuilderBlocks().filter((block) => blueprintBlockIds.has(block.blockId));
  const functionBindings = blocks.flatMap(buildPortalFunctionBindingsForBlock);
  const sourceMapping = buildPortalSourceMapping({
    tenantId: "tenant-1",
    portalId: "portal-1",
    sourceKind: "manual",
    objectClass: "member",
  });
  const sourceIntakePlan = buildSolutionSourceIntakePlan({
    tenantId: "tenant-1",
    portalId: "portal-1",
    solutionSlug: "member-portal",
    objectClass: "member",
    sourceMappings: [sourceMapping],
    title: "Member portal",
  });
  const accessPolicy = {
    schema: "accelerator.portal_instance_access_policy" as const,
    version: 1 as const,
    mode: "selected_users" as const,
    loginSurface: "member_portal" as const,
    allowTenantAdmins: true,
    selectedUserIds: ["member-1"],
    requiredRelationship: { relation: "can_read" as const, objectType: "portal_object" as const },
    createdFrom: "operator_selection" as const,
  };
  const releaseIdentity = buildTenantPortalReleaseIdentityHashes({
    accessPolicy,
    connectorBindings: [],
    sourceIntakePlan,
  });
  const published = publishPortalBlueprint({
    blueprint: blueprint as PortalBlueprint,
    sourceMappings: [sourceMapping],
    functionBindings,
    ...releaseIdentity,
    publishedAt: "2026-05-16T12:00:01.000Z",
  });
  return {
    tenantId: "tenant-1",
    tenantSlug: "tenant-one",
    portalId: "portal-1",
    solutionId: "solution-member-portal",
    solutionSlug: "member-portal",
    blueprint: published.blueprint as PortalBlueprint,
    blueprintRelease: published.release,
    sourceMappings: [sourceMapping],
    functionBindings,
    connectorBindings: [],
    sourceIntakePlan,
    accessPolicy,
    actorId: "operator-1",
    inputHash: published.release.releaseInputHash,
    instantiatedAt: "2026-05-16T12:00:02.000Z",
  };
}

describe("accelerator Temporal portal-app provisioning", () => {
  it("does not downgrade an already published portal instance when instantiation retries the same release", async () => {
    const statefulDb = createStatefulSupabaseStateEngineDb();
    const store = createSupabaseAcceleratorStateEngineStore(statefulDb.db as never);
    const input = buildPortalAppInput();
    const context = buildStateEngineContext(input);

    const first = await instantiatePortalSolution({
      context,
      input,
      store,
    });
    await statefulDb.db.from("accelerator_portal_instances")
      .update({
        runtime_state: "published",
        app_runtime_json: first.portalApp,
      })
      .eq("portal_instance_id", first.portalInstance.portalInstanceId);

    await instantiatePortalSolution({
      context,
      input: {
        ...input,
        instantiatedAt: "2026-05-16T12:00:03.000Z",
      },
      store,
    });

    const [row] = statefulDb.rows("accelerator_portal_instances");
    expect(row).toMatchObject({
      portal_instance_id: first.portalInstance.portalInstanceId,
      runtime_state: "published",
      app_runtime_json: first.portalApp,
    });
  });

  it("keys release identity with the source-intake contract sent to Temporal", async () => {
    const portalAppInput = buildPortalAppInput();
    const plan = buildAcceleratorPortalAppProvisioningTemporalPlan(portalAppInput);
    const start = vi.fn().mockResolvedValue({
      workflowId: "workflow-portal-app-1",
      firstExecutionRunId: "run-portal-app-1",
    });
    const result = await startAcceleratorPortalAppProvisioningTemporalWorkflow({
      client: { workflow: { start } },
      input: portalAppInput,
    });

    expect(portalAppInput.blueprintRelease.sourceIntakePlanHash).not.toBeNull();
    expect(portalAppInput.blueprintRelease.portalAppRuntimeContractHash)
      .toBe(ACCELERATOR_PORTAL_APP_RUNTIME_CONTRACT_HASH);
    expect(portalAppInput.inputHash).toBe(portalAppInput.blueprintRelease.releaseInputHash);
    expect(plan.workflowType).toBe(ACCELERATOR_PORTAL_APP_PROVISIONING_TEMPORAL_WORKFLOW);
    expect(plan.workerWorkflowType).toBe(ACCELERATOR_PORTAL_APP_PROVISIONING_TEMPORAL_WORKER_WORKFLOW);
    expect(plan.failureRecordTargets).toEqual(expect.arrayContaining([
      "accelerator_portal_app_artifacts",
      "accelerator_portal_member_access_jobs",
      "accelerator_shared_widget_sync_jobs",
    ]));
    expect(start).toHaveBeenCalledWith(ACCELERATOR_PORTAL_APP_PROVISIONING_TEMPORAL_WORKER_WORKFLOW, expect.objectContaining({
      args: [portalAppInput],
      memo: expect.objectContaining({
        tenantId: "tenant-1",
        portalId: "portal-1",
        workflowType: ACCELERATOR_PORTAL_APP_PROVISIONING_TEMPORAL_WORKFLOW,
      }),
      searchAttributes: expect.objectContaining({
        tenantId: ["tenant-1"],
        portalId: ["portal-1"],
        releaseId: [portalAppInput.blueprintRelease.releaseId],
        failureClass: ["none"],
      }),
      workflowIdReusePolicy: "REJECT_DUPLICATE",
    }));
    expect(result).toMatchObject({ workflowId: "workflow-portal-app-1", runId: "run-portal-app-1" });
  });

  it("keys signed publish provisioning workflows by publish intent evidence hash", () => {
    const portalAppInput = buildPortalAppInput();
    const first = buildAcceleratorPortalAppProvisioningTemporalPlan({
      ...portalAppInput,
      publishIntentEvidenceHash: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      publishIntentId: "publish_intent_first",
    });
    const second = buildAcceleratorPortalAppProvisioningTemporalPlan({
      ...portalAppInput,
      publishIntentEvidenceHash: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
      publishIntentId: "publish_intent_second",
    });

    expect(first.workflowId).not.toBe(second.workflowId);
    expect(first.workflowId).toContain("publish-intent:aaaaaaaaaaaaaaaaaaaaaaaa");
    expect(first.input.publishIntentId).toBe("publish_intent_first");
  });

  it("carries signed publish provenance into Temporal search attributes", async () => {
    const portalAppInput = {
      ...buildPortalAppInput(),
      publishIntentEvidenceHash: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      publishIntentId: "publish_intent_first",
    };
    const start = vi.fn().mockResolvedValue({
      workflowId: "workflow-portal-app-1",
      firstExecutionRunId: "run-portal-app-1",
    });

    await startAcceleratorPortalAppProvisioningTemporalWorkflow({
      client: { workflow: { start } },
      input: portalAppInput,
    });

    expect(start).toHaveBeenCalledWith(ACCELERATOR_PORTAL_APP_PROVISIONING_TEMPORAL_WORKER_WORKFLOW, expect.objectContaining({
      searchAttributes: expect.objectContaining({
        publishIntentEvidenceHash: [portalAppInput.publishIntentEvidenceHash],
        publishIntentId: [portalAppInput.publishIntentId],
      }),
    }));
  });

  it("attaches to an existing portal app provisioning workflow on duplicate publish", async () => {
    const portalAppInput = buildPortalAppInput();
    const start = vi.fn().mockRejectedValue(Object.assign(
      new Error("Workflow execution already started"),
      { name: "WorkflowExecutionAlreadyStartedError" },
    ));
    const result = await startAcceleratorPortalAppProvisioningTemporalWorkflow({
      client: {
        workflow: {
          start,
          getHandle: (workflowId) => ({
            workflowId,
            firstExecutionRunId: "existing-portal-run",
            describe: async () => ({ workflowId, runId: "existing-portal-run" }),
          }),
        },
      },
      input: portalAppInput,
    });

    expect(result).toMatchObject({
      runId: "existing-portal-run",
      started: false,
      attached: true,
      attachedExecution: { workflowId: expect.any(String), runId: "existing-portal-run" },
    });
  });

  it("preserves run id from an awaited duplicate attach even when the handle lacks firstExecutionRunId", async () => {
    const portalAppInput = buildPortalAppInput();
    const workflowResult = {
      schema: "accelerator.temporal.portal_app_provisioning_workflow_result",
      version: 1,
      status: "completed",
      workflowType: ACCELERATOR_PORTAL_APP_PROVISIONING_TEMPORAL_WORKFLOW,
      portalAppId: "portal-app-1",
      portalInstanceId: "portal-instance-1",
      primitiveRunId: "primitive-run-1",
      portalId: portalAppInput.portalId,
      releaseId: portalAppInput.blueprintRelease.releaseId,
      runtimeState: "published",
    };
    const start = vi.fn().mockRejectedValue(Object.assign(
      new Error("Workflow execution already started"),
      { name: "WorkflowExecutionAlreadyStartedError" },
    ));
    const result = await startAndAwaitAcceleratorPortalAppProvisioningTemporalWorkflow({
      client: {
        workflow: {
          start,
          getHandle: (workflowId) => ({
            workflowId,
            describe: async () => ({ workflowId, runId: "existing-awaited-run" }),
            result: async () => workflowResult,
          }),
        },
      },
      input: portalAppInput,
    });

    expect(result).toMatchObject({
      runId: "existing-awaited-run",
      started: false,
      attached: true,
      attachedExecution: { workflowId: expect.any(String), runId: "existing-awaited-run" },
    });
  });

  it("persists setup sessions and intake requests for selected members", async () => {
    const stateEngineStore = createInMemoryAcceleratorStateEngineStore();
    const objectStore = createInMemoryTenantPortalAppObjectStore({
      now: () => "2026-05-16T12:00:00.000Z",
    });
    const activities = createAcceleratorTemporalActivities({
      db: null,
      localHarness: true,
      objectStore,
      stateEngineStore,
      now: () => "2026-05-16T12:00:00.000Z",
    });
    const portalAppInput = buildPortalAppInput();
    const result = await activities.instantiate_portal_app_runtime(portalAppInput);
    const appPackage = await activities.build_portal_app_package(result);
    const archivePromotion = await activities.promote_portal_app_archive_to_object_store(result, appPackage);
    const archiveVerification = await activities.verify_portal_app_archive_from_object_store(result, appPackage, archivePromotion);
    const artifact = await activities.persist_portal_app_artifact(result, appPackage, archivePromotion);
    const memberAccess = await activities.activate_portal_member_access(result);
    const memberSetup = await activities.queue_portal_member_setup(result, memberAccess.memberAccessPlan);
    const sharedWidgetSync = await activities.queue_shared_widget_sync(result);
    const durableOutputs = buildPortalAppDurableOutputsResult({
      archiveVerification,
      artifact,
      memberAccess,
      memberSetup,
      sharedWidgetSync,
    });
    const scope = {
      tenantId: portalAppInput.tenantId,
      portalId: portalAppInput.portalId,
      releaseId: portalAppInput.blueprintRelease.releaseId,
    };

    expect(result.portalApp.memberSetup.sourceIntake?.blockStringHash)
      .toBe(portalAppInput.sourceIntakePlan.blockStringHash);
    expect(durableOutputs.persistedCounts).toEqual({
      artifacts: 1,
      memberAccessJobs: 3,
      memberIntakeRequests: 1,
      memberSetupSessions: 1,
      sharedWidgetSyncJobs: 1,
    });
    expect(await stateEngineStore.listPortalMemberSetupSessions(scope)).toEqual([
      expect.objectContaining({ targetUserId: "member-1", status: "waiting_for_answers" }),
    ]);
    expect(await stateEngineStore.listPortalMemberIntakeRequests(scope)).toEqual([
      expect.objectContaining({
        blockStringHash: portalAppInput.sourceIntakePlan.blockStringHash,
        targetUserId: "member-1",
        status: "open",
      }),
    ]);
    await activities.promote_portal_app_archive_to_object_store(result, appPackage);
    await activities.persist_portal_app_artifact(result, appPackage, archivePromotion);
    await activities.activate_portal_member_access(result);
    await activities.queue_portal_member_setup(result, memberAccess.memberAccessPlan);
    await activities.queue_shared_widget_sync(result);

    expect(objectStore.listKeys()).toHaveLength(1);
    expect(await stateEngineStore.listPortalAppArtifacts(scope)).toHaveLength(1);
    expect(await stateEngineStore.listPortalMemberAccessJobs(scope)).toHaveLength(3);
    expect(await stateEngineStore.listPortalMemberSetupSessions(scope)).toHaveLength(1);
    expect(await stateEngineStore.listPortalMemberIntakeRequests(scope)).toHaveLength(1);
    expect(await stateEngineStore.listSharedWidgetSyncJobs(scope)).toHaveLength(1);
  });

  it("publishes runtime state with a tenant release compare-and-swap and idempotent retry", async () => {
    const dbHarness = createStatefulSupabaseStateEngineDb();
    const objectStore = createInMemoryTenantPortalAppObjectStore({
      now: () => "2026-05-16T12:00:00.000Z",
    });
    const activities = createAcceleratorTemporalActivities({
      db: dbHarness.db as never,
      objectStore,
      now: () => "2026-05-16T12:00:00.000Z",
    });
    const result = await activities.instantiate_portal_app_runtime(buildPortalAppInput());
    const input = {
      appId: result.portalApp.appId,
      tenantId: result.portalApp.tenantId,
      portalId: result.portalInstance.portalId,
      releaseId: result.portalApp.blueprintReleaseId,
      portalInstanceId: result.portalInstance.portalInstanceId,
      currentRuntimeState: "instantiated",
      artifactObjectStoreKey: "accelerator/portal-apps/test.zip",
      artifactArchiveSha256: "a".repeat(64),
      archiveReadVerified: true,
      archiveVerifiedSha256: "a".repeat(64),
      memberAccessProductionReady: true,
      queuedWidgetCount: 0,
      persistedSharedWidgetSyncJobs: 0,
      authInviteWeaknessOpen: false,
      negationAuditProductionReady: true,
      negationAuditBlockingWeaknessIds: [],
    };

    await expect(activities.publish_portal_app_runtime({
      ...input,
      releaseId: "wrong-release",
    })).rejects.toThrow("compare-and-swap failed");
    expect(dbHarness.rows("accelerator_portal_instances")[0]?.runtime_state).toBe("instantiated");

    await expect(activities.publish_portal_app_runtime(input)).resolves.toMatchObject({
      runtimeState: "published",
      releaseId: input.releaseId,
    });
    expect(dbHarness.rows("accelerator_portal_instances")[0]?.runtime_state).toBe("published");
    await expect(activities.publish_portal_app_runtime(input)).resolves.toMatchObject({
      runtimeState: "published",
      releaseId: input.releaseId,
    });
  });

  it("maps portal instantiation contract drift to a typed non-retryable activity failure", async () => {
    const activities = createAcceleratorTemporalActivities({
      db: null,
      localHarness: true,
      stateEngineStore: createInMemoryAcceleratorStateEngineStore(),
      now: () => "2026-05-16T12:00:00.000Z",
    });
    const portalAppInput = buildPortalAppInput();

    await expect(activities.instantiate_portal_app_runtime({
      ...portalAppInput,
      blueprintRelease: {
        ...portalAppInput.blueprintRelease,
        contractLanguageManifestHash: "stale-contract-hash",
      },
    })).rejects.toMatchObject({
      type: "StaleContract",
    });
  });

  it("keeps durable outputs idempotent after a write commits before activity failure", async () => {
    for (const durableWrite of [
      "recordPortalAppArtifact",
      "recordPortalMemberAccessJob",
      "recordPortalMemberSetupSession",
      "recordSharedWidgetSyncJob",
    ] as const) {
      const baseStore = createInMemoryAcceleratorStateEngineStore();
      let failOnce = true;
      const stateEngineStore = {
        ...baseStore,
        [durableWrite]: async (record: unknown) => {
          const result = await (baseStore[durableWrite] as (value: unknown) => unknown)(record);
          if (failOnce) {
            failOnce = false;
            throw new Error(`crash after ${durableWrite}`);
          }
          return result;
        },
      };
      const activities = createAcceleratorTemporalActivities({
        db: null,
        localHarness: true,
        stateEngineStore,
        now: () => "2026-05-16T12:00:00.000Z",
      });
      const portalAppInput = buildPortalAppInput();
      const appRuntime = await activities.instantiate_portal_app_runtime(portalAppInput);
      const appPackage = await activities.build_portal_app_package(appRuntime);
      const archive = await activities.promote_portal_app_archive_to_object_store(appRuntime, appPackage);
      const memberAccess = durableWrite === "recordPortalMemberSetupSession"
        ? await activities.activate_portal_member_access(appRuntime)
        : null;
      const scope = {
        portalId: portalAppInput.portalId,
        releaseId: portalAppInput.blueprintRelease.releaseId,
        tenantId: portalAppInput.tenantId,
      };
      const run = durableWrite === "recordPortalAppArtifact"
        ? () => activities.persist_portal_app_artifact(appRuntime, appPackage, archive)
        : durableWrite === "recordPortalMemberAccessJob"
          ? () => activities.activate_portal_member_access(appRuntime)
          : durableWrite === "recordPortalMemberSetupSession"
            ? () => activities.queue_portal_member_setup(appRuntime, memberAccess!.memberAccessPlan)
            : () => activities.queue_shared_widget_sync(appRuntime);

      await expect(run()).rejects.toThrow(`crash after ${durableWrite}`);
      await run();

      if (durableWrite === "recordPortalAppArtifact") expect(await baseStore.listPortalAppArtifacts(scope)).toHaveLength(1);
      if (durableWrite === "recordPortalMemberAccessJob") expect(await baseStore.listPortalMemberAccessJobs(scope)).toHaveLength(3);
      if (durableWrite === "recordPortalMemberSetupSession") expect(await baseStore.listPortalMemberSetupSessions(scope)).toHaveLength(1);
      if (durableWrite === "recordSharedWidgetSyncJob") expect(await baseStore.listSharedWidgetSyncJobs(scope)).toHaveLength(1);
    }
  });
});

function buildStateEngineContext(input: ReturnType<typeof buildPortalAppInput>) {
  return {
    tenantId: input.tenantId,
    portalId: input.portalId,
    releaseId: input.blueprintRelease.releaseId,
    surface: "worker",
    tenantContext: {
      tenantId: input.tenantId,
      tenantSlug: input.tenantSlug,
      userId: input.actorId,
      membershipId: "membership-operator-1",
      tenantRole: "admin",
      accessPolicyVersion: 1,
      relationshipModelVersion: 1,
      mfaSatisfied: true,
      riskLevel: "low",
      admissionDecisionId: "admission-1",
      securityEventId: "security-event-1",
    },
  } as never;
}
