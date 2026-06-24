import { defaultPayloadConverter, toPayloads } from "@temporalio/common";
import { ACCELERATOR_ACTIVITY_RETRY_POLICIES } from "@/lib/accelerator/orchestration/temporal/activity-retry-policies";
import type { AcceleratorTemporalActivities } from "@/lib/accelerator/orchestration/temporal/activities";

type ActivityName = keyof AcceleratorTemporalActivities;
type HistoryEvent = Record<string, unknown>;

export function buildCompletedSourceEventHistory() {
  const input = {
    actorId: "operator-1",
    businessFunctionIds: ["function.member.compute"],
    externalId: "rec-member-1",
    inputHash: "source-input-hash",
    normalizedPayload: { email: "founder@example.com" },
    objectClass: "member",
    occurredAt: "2026-05-19T12:00:00.000Z",
    portalId: "portal-1",
    rawPayloadRef: null,
    releaseId: "release-1",
    sourceKind: "airtable",
    tenantId: "tenant-1",
  };
  const b = new ReplayHistoryBuilder("acceleratorWorkflowSourceEventIngestion", input);
  b.workflowTask();
  b.timer(10);
  const context = { contextId: "context-1" };
  const sourceEvent = { sourceEventId: "source-event-1" };
  const object = { objectId: "object-1" };
  const functions = { primitiveRunIds: ["primitive-1"], outboxItemIds: ["outbox-1"] };
  const projection = { projectionIds: ["projection-1"], freshnessAt: "2026-05-19T12:00:01.000Z", status: "applied" };
  const snapshot = { sourceEventCount: 1, objectCount: 1, projectionCount: 1 };
  const metricSnapshot = { schema: "accelerator.temporal.metric_snapshot_activity_result", status: "written" };
  b.activity("load_state_engine_runtime_context", [input], context);
  b.activity("ingest_portal_source_event", [context, input], sourceEvent);
  b.upsert({ sourceEventId: ["source-event-1"] });
  b.activity("advance_portal_object_state", [context, "source-event-1", input], object);
  b.upsert({ objectId: ["object-1"], failureClass: ["none"] });
  b.activity("run_portal_business_functions", [context, "source-event-1", "object-1", input], functions);
  b.activity("materialize_projection_outbox", [context, input, "source-event-1", "object-1", ["outbox-1"]], projection);
  b.activity("read_runtime_snapshot", [context], snapshot);
  b.activity("write_metric_snapshot", [context, input, projection, snapshot], metricSnapshot);
  b.complete({
    metricSnapshot,
    objectId: "object-1",
    primitiveRunIds: ["primitive-1"],
    projectionFreshnessAt: "2026-05-19T12:00:01.000Z",
    projectionIds: ["projection-1"],
    schema: "accelerator.temporal.source_event_ingestion_workflow_result",
    snapshot,
    sourceEventId: "source-event-1",
    status: "completed",
    version: 1,
    workflowType: "accelerator.workflow.source_event_ingestion",
  });
  return b.history();
}

export function buildCompletedPortalProvisioningHistory() {
  const input = portalInput();
  const b = new ReplayHistoryBuilder("acceleratorWorkflowPortalAppProvisioning", input);
  b.workflowTask();
  const appRuntime = {
    portalApp: { appId: "app-1", blueprintReleaseId: "release-1", solutionSlug: "member-portal", tenantId: "tenant-1" },
    portalInstance: { portalId: "portal-1", portalInstanceId: "instance-1", runtimeState: "instantiated" },
    primitiveRunId: "primitive-portal-1",
    releaseGraph: { releaseId: "release-1" },
  };
  const hierarchy = { root: "member_portal" };
  const appPackage = { packageId: "package-1" };
  const archivePromotion = {
    archive: { archiveKind: "zip_object_store_bundle", objectStoreKey: "accelerator/artifact-1.zip", sha256: "sha-1" },
    objectStoreWrite: { sha256: "sha-1" },
  };
  const archiveVerification = {
    archiveByteLength: 128,
    archiveSha256: "sha-1",
    bucket: "accelerator-portal-app-artifacts",
    key: "accelerator/artifact-1.zip",
    manifest: {},
    schema: "accelerator.tenant_portal_app_archive_verification_result",
    valid: true,
    verifiedAssets: [],
    version: 1,
  };
  const artifact = {
    appId: "app-1",
    archivePromotion,
    artifact: { artifactId: "artifact-1" },
    artifactRecord: {
      archiveByteLength: 128,
      archiveKind: "zip_object_store_bundle",
      archiveMediaType: "application/zip",
      archiveSha256: "sha-1",
      artifactId: "artifact-1",
      objectStoreBucket: "accelerator-portal-app-artifacts",
      objectStoreKey: "accelerator/artifact-1.zip",
      objectStoreUri: "memory://accelerator/artifact-1.zip",
      packageId: "package-1",
      rollbackPointer: null,
      storageProvider: "memory",
      storageStatus: "stored",
    },
    persistedAt: "2026-05-19T12:00:01.000Z",
    portalId: "portal-1",
    schema: "accelerator.temporal.portal_app_artifact_persistence_activity_result",
    version: 1,
  };
  const memberAccess = {
    memberAccessActivation: { failedCount: 0, jobResults: [], productionReady: true },
    memberAccessJobRecords: [{ accessJobId: "access-1" }],
    memberAccessPlan: { planId: "access-plan-1", targetCount: 1 },
    schema: "accelerator.temporal.portal_member_access_activation_activity_result",
    version: 1,
  };
  const memberSetup = {
    memberIntakeRequests: [{ intakeRequestId: "intake-1" }],
    memberSetupSessions: [{ setupSessionId: "setup-1" }],
    schema: "accelerator.temporal.portal_member_setup_activity_result",
    version: 1,
  };
  const sharedWidgetSync = {
    appId: "app-1",
    portalId: "portal-1",
    queuedAt: "2026-05-19T12:00:01.000Z",
    queuedWidgetCount: 1,
    schema: "accelerator.temporal.shared_widget_sync_activity_result",
    sharedWidgetSyncJobRecords: [{ syncJobId: "sync-1" }],
    sharedWidgetSyncPlan: { planId: "sync-plan-1" },
    syncPolicy: { widgets: ["widget-1"] },
    version: 1,
  };
  const durableOutputs = {
    appId: "app-1",
    archivePromotion,
    archiveVerification,
    artifact: artifact.artifact,
    artifactRecord: artifact.artifactRecord,
    memberAccessActivation: memberAccess.memberAccessActivation,
    memberAccessJobRecords: memberAccess.memberAccessJobRecords,
    memberAccessPlan: memberAccess.memberAccessPlan,
    memberIntakeRequests: memberSetup.memberIntakeRequests,
    memberSetupSessions: memberSetup.memberSetupSessions,
    persistedAt: artifact.persistedAt,
    persistedCounts: { artifacts: 1, memberAccessJobs: 1, memberIntakeRequests: 1, memberSetupSessions: 1, sharedWidgetSyncJobs: 1 },
    portalId: "portal-1",
    schema: "accelerator.temporal.portal_app_durable_outputs_activity_result",
    sharedWidgetSync,
    sharedWidgetSyncJobRecords: sharedWidgetSync.sharedWidgetSyncJobRecords,
    sharedWidgetSyncPlan: sharedWidgetSync.sharedWidgetSyncPlan,
    version: 1,
  };
  const durableOutputsSummary = {
    schema: "accelerator.temporal.portal_app_durable_outputs_summary",
    version: 1,
    appId: "app-1",
    portalId: "portal-1",
    persistedAt: "2026-05-19T12:00:01.000Z",
    artifact: { artifactId: "artifact-1", packageId: "package-1" },
    artifactRecord: {
      archiveByteLength: 128,
      archiveKind: "zip_object_store_bundle",
      archiveMediaType: "application/zip",
      archiveSha256: "sha-1",
      objectStoreBucket: "accelerator-portal-app-artifacts",
      objectStoreKey: "accelerator/artifact-1.zip",
      objectStoreUri: "memory://accelerator/artifact-1.zip",
      rollbackPointer: null,
      storageProvider: "memory",
      storageStatus: "stored",
    },
    archiveVerification: { archiveByteLength: 128, archiveSha256: "sha-1", verifiedAssetCount: 0 },
    memberAccessActivation: {
      activatedAt: "2026-05-19T12:00:01.000Z",
      entrypointHref: "/app/portal/portal-1?releaseId=release-1",
      failedCount: 0,
      invitationCount: 0,
      jobResults: [],
      jobResultsCount: 0,
      membershipCount: 0,
      mode: "activated",
      productionReady: true,
      relationshipTupleCount: 0,
      skippedCount: 0,
    },
    memberAccessPlan: { targetCount: 1 },
    persistedCounts: { artifacts: 1, memberAccessJobs: 1, memberIntakeRequests: 1, memberSetupSessions: 1, sharedWidgetSyncJobs: 1 },
    sharedWidgetSync: {
      jobs: [{
        completedAt: null,
        createdAt: "2026-05-19T12:00:01.000Z",
        instanceId: "announcements-feed",
        routes: ["/"],
        sourceRoots: ["announcements"],
        status: "pending",
        syncJobId: "sync-1",
        widgetId: "announcements_feed",
      }],
      queuedWidgetCount: 1,
    },
  };
  const negationAudit = { blockingWeaknesses: [], schema: "accelerator.tenant_portal_app_negation_audit", productionReady: true };
  const publishInput = {
    appId: "app-1",
    portalId: "portal-1",
    releaseId: "release-1",
    tenantId: "tenant-1",
    portalInstanceId: "instance-1",
    currentRuntimeState: "instantiated",
    artifactObjectStoreKey: "accelerator/artifact-1.zip",
    artifactArchiveSha256: "sha-1",
    archiveReadVerified: true,
    archiveVerifiedSha256: "sha-1",
    memberAccessProductionReady: true,
    queuedWidgetCount: 1,
    persistedSharedWidgetSyncJobs: 1,
    authInviteWeaknessOpen: false,
    negationAuditProductionReady: true,
    negationAuditBlockingWeaknessIds: [],
  };
  const publishBarrier = {
    appId: "app-1",
    portalId: "portal-1",
    publishedAt: "2026-05-19T12:00:01.000Z",
    releaseId: "release-1",
    runtimeState: "published",
    schema: "accelerator.temporal.portal_app_publish_barrier_activity_result",
    version: 1,
  };
  b.activity("instantiate_portal_app_runtime", [input], appRuntime);
  b.upsert({ appId: ["app-1"], failureClass: ["none"] });
  b.activity("materialize_portal_app_hierarchy", [appRuntime], hierarchy);
  b.activity("build_portal_app_package", [appRuntime], appPackage);
  b.activity("promote_portal_app_archive_to_object_store", [appRuntime, appPackage], archivePromotion);
  b.activity("verify_portal_app_archive_from_object_store", [appRuntime, appPackage, archivePromotion], archiveVerification);
  b.activity("persist_portal_app_artifact", [appRuntime, appPackage, archivePromotion], artifact);
  b.activity("activate_portal_member_access", [appRuntime], memberAccess);
  b.activity("queue_portal_member_setup", [appRuntime, memberAccess.memberAccessPlan], memberSetup);
  b.activity("queue_shared_widget_sync", [appRuntime], sharedWidgetSync);
  b.activity("validate_portal_app_negation_audit", [appPackage, durableOutputs], negationAudit);
  b.activity("publish_portal_app_runtime", [publishInput], publishBarrier);
  b.complete({
    schema: "accelerator.temporal.portal_app_provisioning_workflow_result",
    version: 1,
    status: "completed",
    workflowType: "accelerator.workflow.portal_app_provisioning",
    portalAppId: "app-1",
    portalInstanceId: "instance-1",
    portalId: "portal-1",
    primitiveRunId: "primitive-portal-1",
    publishIntentEvidenceHash: "publish-evidence-hash-1",
    publishIntentId: "publish_intent_replay_1",
    releaseId: "release-1",
    runtimeState: "published",
    appPackage,
    archiveVerification,
    negationAudit,
    durableOutputs: durableOutputsSummary,
    publishBarrier,
  });
  return b.history();
}

export class ReplayHistoryBuilder {
  private readonly events: HistoryEvent[] = [];
  private nextEventId = 1;
  private lastWorkflowTaskCompletedEventId = 0;
  private nextActivityId = 1;

  constructor(workflowType: string, input: unknown) {
    this.push({
      eventType: 1,
      workflowExecutionStartedEventAttributes: {
        input: payloads(input),
        taskQueue: { name: "accelerator-primitives" },
        workflowTaskTimeout: { seconds: 10 },
        workflowType: { name: workflowType },
      },
    });
  }

  workflowTask() {
    const scheduled = this.push({ eventType: 5, workflowTaskScheduledEventAttributes: { taskQueue: { name: "accelerator-primitives" } } });
    const started = this.push({ eventType: 6, workflowTaskStartedEventAttributes: { scheduledEventId: scheduled } });
    this.lastWorkflowTaskCompletedEventId = this.push({
      eventType: 7,
      workflowTaskCompletedEventAttributes: { scheduledEventId: scheduled, startedEventId: started },
    });
  }

  timer(seconds: number) {
    const started = this.push({
      eventType: 17,
      timerStartedEventAttributes: {
        startToFireTimeout: { seconds },
        timerId: "1",
        workflowTaskCompletedEventId: this.lastWorkflowTaskCompletedEventId,
      },
    });
    this.push({ eventType: 18, timerFiredEventAttributes: { startedEventId: started, timerId: "1" } });
    this.workflowTask();
  }

  activity(name: ActivityName, input: readonly unknown[], result: unknown) {
    const activityId = String(this.nextActivityId++);
    const scheduled = this.push({
      activityTaskScheduledEventAttributes: {
        activityId,
        activityType: { name },
        heartbeatTimeout: { seconds: 30 },
        input: payloads(...input),
        retryPolicy: protoRetry(ACCELERATOR_ACTIVITY_RETRY_POLICIES[name]),
        startToCloseTimeout: { seconds: 300 },
        taskQueue: { name: "accelerator-primitives" },
        workflowTaskCompletedEventId: this.lastWorkflowTaskCompletedEventId,
      },
      eventType: 10,
    });
    const started = this.push({ activityTaskStartedEventAttributes: { scheduledEventId: scheduled }, eventType: 11 });
    this.push({
      activityTaskCompletedEventAttributes: {
        result: payloads(result),
        scheduledEventId: scheduled,
        startedEventId: started,
      },
      eventType: 12,
    });
    this.workflowTask();
  }

  failActivity(name: ActivityName, input: readonly unknown[], message: string) {
    const activityId = String(this.nextActivityId++);
    const scheduled = this.push({
      activityTaskScheduledEventAttributes: {
        activityId,
        activityType: { name },
        heartbeatTimeout: { seconds: 30 },
        input: payloads(...input),
        retryPolicy: protoRetry(ACCELERATOR_ACTIVITY_RETRY_POLICIES[name]),
        startToCloseTimeout: { seconds: 300 },
        taskQueue: { name: "accelerator-primitives" },
        workflowTaskCompletedEventId: this.lastWorkflowTaskCompletedEventId,
      },
      eventType: 10,
    });
    const started = this.push({ activityTaskStartedEventAttributes: { scheduledEventId: scheduled }, eventType: 11 });
    this.push({
      activityTaskFailedEventAttributes: {
        failure: applicationFailure(message),
        identity: "replay-worker",
        retryState: 4,
        scheduledEventId: scheduled,
        startedEventId: started,
      },
      eventType: 13,
    });
    this.workflowTask();
  }

  upsert(indexedFields: Record<string, readonly string[]>) {
    this.push({
      eventType: 40,
      upsertWorkflowSearchAttributesEventAttributes: {
        searchAttributes: { indexedFields: Object.fromEntries(Object.entries(indexedFields).map(([key, value]) => [key, payload(value)])) },
        workflowTaskCompletedEventId: this.lastWorkflowTaskCompletedEventId,
      },
    });
  }

  complete(result: unknown) {
    this.push({
      eventType: 2,
      workflowExecutionCompletedEventAttributes: {
        result: payloads(result),
        workflowTaskCompletedEventId: this.lastWorkflowTaskCompletedEventId,
      },
    });
  }

  failWorkflow(message: string) {
    this.push({
      eventType: 3,
      workflowExecutionFailedEventAttributes: {
        failure: applicationFailure(message),
        retryState: 4,
        workflowTaskCompletedEventId: this.lastWorkflowTaskCompletedEventId,
      },
    });
  }

  history() {
    return { events: this.events };
  }

  private push(event: Omit<HistoryEvent, "eventId" | "eventTime">) {
    const eventId = this.nextEventId++;
    this.events.push({ eventId, eventTime: `2026-05-19T12:00:${String(eventId).padStart(2, "0")}.000Z`, ...event });
    return eventId;
  }
}

export function portalInput() {
  return {
    actorId: "operator-1",
    blueprint: { blueprintId: "blueprint-1" },
    blueprintRelease: { releaseId: "release-1" },
    connectorBindings: [],
    functionBindings: [],
    inputHash: "portal-input-hash",
    instantiatedAt: "2026-05-19T12:00:00.000Z",
    portalId: "portal-1",
    solutionId: "solution-1",
    solutionSlug: "member-portal",
    sourceMappings: [],
    tenantId: "tenant-1",
    tenantSlug: "tenant-one",
  };
}

function payloads(...values: readonly unknown[]) {
  return { payloads: toPayloads(defaultPayloadConverter, ...values) };
}

function payload(value: unknown) {
  return toPayloads(defaultPayloadConverter, value)?.[0];
}

function protoRetry(policy: typeof ACCELERATOR_ACTIVITY_RETRY_POLICIES[ActivityName]) {
  return {
    initialInterval: duration(policy.initialInterval),
    maximumAttempts: policy.maximumAttempts,
    maximumInterval: duration(policy.maximumInterval),
    nonRetryableErrorTypes: policy.nonRetryableErrorTypes ? [...policy.nonRetryableErrorTypes] : [],
  };
}

function duration(value: string) {
  const [amount, unit] = value.split(" ");
  return { seconds: Number(amount) * (unit?.startsWith("minute") ? 60 : 1) };
}

function applicationFailure(message: string) {
  return {
    applicationFailureInfo: { nonRetryable: false, type: "Error" },
    message,
    source: "TypeScriptSDK",
  };
}
