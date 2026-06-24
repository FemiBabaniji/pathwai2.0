import { defineQuery, defineSignal, setHandler, upsertSearchAttributes, workflowInfo } from "@temporalio/workflow";
import type {
  AcceleratorDocumentExtractionTemporalInput,
  AcceleratorDocumentIngestionTemporalInput,
  AcceleratorMipadPortalObjectTemporalInput,
  AcceleratorPortalAppProvisioningTemporalInput,
} from "./contracts";
import type { AcceleratorTemporalProjectionActivityResult } from "./activities";
import type { AcceleratorStateEngineProjectionActivityResult } from "./source-event-activities";
import type { AcceleratorSourceEventIngestionTemporalInput } from "./source-event-workflow-contracts";
import type {
  AcceleratorPortalAppNegationAuditActivityResult,
  AcceleratorPortalAppPackageActivityResult,
  AcceleratorPortalAppDurableOutputsActivityResult,
  AcceleratorPortalAppPublishBarrierActivityResult,
  TenantPortalAppArchivePromotionResult,
  TenantPortalAppArchiveVerificationResult,
  AcceleratorSharedWidgetSyncActivityResult,
} from "./portal-app-activities";
import { buildMipadPortalObjectHierarchy, mipadInputToSourceEventInput } from "./mipad-workflow-model";
import {
  buildPortalAppPublishRuntimeActivityInput,
  buildPortalAppDurableOutputsResult,
  summarizePortalAppDurableOutputs,
} from "./portal-app-workflow-model";
import { DOCUMENT_SIGNAL_BACKOFFS, SOURCE_EVENT_SIGNAL_BACKOFFS } from "./workflow-operational-signals";
import { artifactActivities, computeActivities, contextActivities, projectionActivities } from "./workflow-activity-proxies";
import { classifyTemporalFailure } from "./workflow-failure-class";
import { createWorkflowRuntimeControls } from "./workflow-runtime-controls";
import {
  acceleratorWorkflowManagedObjectLifecycle,
  acceleratorWorkflowRuntimeProposalExecution,
} from "./managed-object-workflows";
import { acceleratorWorkflowPrimitiveFunctionExecution } from "./primitive-function-workflows";
import { acceleratorWorkflowDocumentExtraction } from "./document-extraction-workflows";
export {
  acceleratorWorkflowDocumentExtraction,
  acceleratorWorkflowManagedObjectLifecycle,
  acceleratorWorkflowRuntimeProposalExecution,
  acceleratorWorkflowPrimitiveFunctionExecution,
};

const documentUploadedSignal = defineSignal<[Record<string, unknown> | undefined]>("document_uploaded");
const answerEditedSignal = defineSignal<[Record<string, unknown> | undefined]>("answer_edited");
const portalPublishedSignal = defineSignal<[Record<string, unknown> | undefined]>("portal_published");
const reindexRequestedSignal = defineSignal<[Record<string, unknown> | undefined]>("reindex_requested");
const sourceEventReceivedSignal = defineSignal<[Record<string, unknown> | undefined]>("source_event_received");
const connectorCredentialsRotatedSignal = defineSignal<[Record<string, unknown> | undefined]>("connector_credentials_rotated");
const releasePublishedSignal = defineSignal<[Record<string, unknown> | undefined]>("release_published");
const replayRequestedSignal = defineSignal<[Record<string, unknown> | undefined]>("replay_requested");
const currentStateQuery = defineQuery<AcceleratorTemporalWorkflowState>("current_orchestration_state");
const projectionFreshnessQuery = defineQuery<AcceleratorTemporalProjectionFreshness | null>("projection_freshness");
const mcpProjectionFreshnessQuery = defineQuery<AcceleratorTemporalProjectionFreshness | null>("mcp_projection_freshness");
const portalObjectHierarchyQuery = defineQuery<Record<string, unknown>>("portal_object_hierarchy");
const appRuntimeHierarchyQuery = defineQuery<Record<string, unknown> | null>("app_runtime_hierarchy");
const appPackageQuery = defineQuery<Record<string, unknown> | null>("app_package");
const portalAppArchivePromotionQuery = defineQuery<Record<string, unknown> | null>("portal_app_archive_promotion");
const portalAppArchiveVerificationQuery = defineQuery<Record<string, unknown> | null>("portal_app_archive_verification");
const productionNegationAuditQuery = defineQuery<Record<string, unknown> | null>("production_negation_audit");
const portalAppDurableOutputsQuery = defineQuery<Record<string, unknown> | null>("portal_app_durable_outputs");
const sharedWidgetSyncQuery = defineQuery<Record<string, unknown> | null>("shared_widget_sync");

type AcceleratorTemporalProjectionFreshness =
  | AcceleratorTemporalProjectionActivityResult
  | AcceleratorStateEngineProjectionActivityResult;

export type AcceleratorTemporalWorkflowState = {
  workflowType: string;
  status: "started" | "running" | "completed" | "failed";
  currentStep: string;
  signals: readonly string[];
  primitiveRunId: string | null;
  projectionFreshnessAt: string | null;
};

export async function acceleratorWorkflowDocumentIngestion(
  input: AcceleratorDocumentIngestionTemporalInput,
) {
  const state: AcceleratorTemporalWorkflowState = {
    workflowType: "accelerator.workflow.document_ingestion",
    status: "started",
    currentStep: "load_resource_through_primitive_db_context",
    signals: [],
    primitiveRunId: null,
    projectionFreshnessAt: null,
  };
  const controls = createWorkflowRuntimeControls(state);

  setHandler(documentUploadedSignal, () => controls.recordSignal("document_uploaded"));
  setHandler(answerEditedSignal, () => controls.recordSignal("answer_edited"));
  setHandler(portalPublishedSignal, () => controls.recordSignal("portal_published"));
  setHandler(reindexRequestedSignal, () => controls.recordSignal("reindex_requested"));
  setHandler(currentStateQuery, () => state);
  let projection: AcceleratorTemporalProjectionActivityResult | null = null;
  setHandler(projectionFreshnessQuery, () => projection);

  try {
    state.status = "running";
    upsertSearchAttributes({
      sourceEventId: [input.sourceEventId],
      objectId: [input.managedObjectId ?? input.memberId ?? input.entityId],
      failureClass: ["none"],
    });
    const context = await contextActivities.load_resource_through_primitive_db_context(input);
    state.currentStep = "run_accelerator_primitive";
    const primitive = await computeActivities.run_accelerator_primitive(context);
    state.primitiveRunId = primitive.primitiveRunId;
    state.currentStep = "write_workflow_block_run";
    await projectionActivities.write_workflow_block_run(context, primitive);
    state.currentStep = "write_projection_status";
    projection = await projectionActivities.write_projection_status(context, primitive);
    state.projectionFreshnessAt = projection.freshnessAt;
    state.currentStep = "schedule_next_step";
    await projectionActivities.schedule_next_step(context, projection);
    state.currentStep = "completed";
    state.status = "completed";

    return {
      schema: "accelerator.temporal.document_ingestion_workflow_result",
      version: 1,
      status: state.status,
      workflowType: state.workflowType,
      primitiveRunId: primitive.primitiveRunId,
      projectionIds: projection.projectionIds,
      projectionFreshnessAt: projection.freshnessAt,
    } as const;
  } catch (error) {
    state.status = "failed";
    const failureClass = classifyTemporalFailure(error, "document_ingestion_failed", state.currentStep);
    upsertSearchAttributes({ failureClass: [failureClass] });
    try {
      await projectionActivities.mark_document_ingestion_failed(input, failureClass);
    } catch {
      upsertSearchAttributes({ failureClass: ["document_ingestion_failure_record_failed"] });
    }
    throw error;
  }
}

export async function acceleratorWorkflowSourceEventIngestion(
  input: AcceleratorSourceEventIngestionTemporalInput,
) {
  const state: AcceleratorTemporalWorkflowState = {
    workflowType: "accelerator.workflow.source_event_ingestion",
    status: "started",
    currentStep: "load_state_engine_runtime_context",
    signals: [],
    primitiveRunId: null,
    projectionFreshnessAt: null,
  };
  const controls = createWorkflowRuntimeControls(state);

  setHandler(sourceEventReceivedSignal, () => controls.recordSignal("source_event_received"));
  setHandler(connectorCredentialsRotatedSignal, () => controls.recordSignal("connector_credentials_rotated"));
  setHandler(releasePublishedSignal, () => controls.recordSignal("release_published"));
  setHandler(replayRequestedSignal, () => controls.recordSignal("replay_requested"));
  setHandler(currentStateQuery, () => state);
  let projection: AcceleratorTemporalProjectionFreshness | null = null;
  setHandler(projectionFreshnessQuery, () => projection);

  try {
    state.status = "running";
    await controls.waitForSignalOrTimer("await_source_event_signal", "10 seconds");
    await controls.backoffForSignals(SOURCE_EVENT_SIGNAL_BACKOFFS);
    const context = await contextActivities.load_state_engine_runtime_context(input);
    await controls.backoffForSignals(SOURCE_EVENT_SIGNAL_BACKOFFS);
    state.currentStep = "ingest_portal_source_event";
    const sourceEvent = await computeActivities.ingest_portal_source_event(context, input);
    upsertSearchAttributes({ sourceEventId: [sourceEvent.sourceEventId] });
    await controls.backoffForSignals(SOURCE_EVENT_SIGNAL_BACKOFFS);
    state.currentStep = "advance_portal_object_state";
    const object = await computeActivities.advance_portal_object_state(context, sourceEvent.sourceEventId, input);
    upsertSearchAttributes({ objectId: [object.objectId], failureClass: ["none"] });
    state.currentStep = "run_portal_business_functions";
    const functions = await computeActivities.run_portal_business_functions(context, sourceEvent.sourceEventId, object.objectId, input);
    state.primitiveRunId = functions.primitiveRunIds[0] ?? null;
    state.currentStep = "materialize_projection_outbox";
    projection = await projectionActivities.materialize_projection_outbox(context, input, sourceEvent.sourceEventId, object.objectId, functions.outboxItemIds);
    state.projectionFreshnessAt = projection.freshnessAt;
    state.currentStep = "read_runtime_snapshot";
    const snapshot = await projectionActivities.read_runtime_snapshot(context);
    state.currentStep = "write_metric_snapshot";
    const metricSnapshot = await projectionActivities.write_metric_snapshot(context, input, projection, snapshot);
    state.currentStep = "completed";
    state.status = "completed";
    return {
      schema: "accelerator.temporal.source_event_ingestion_workflow_result",
      version: 1,
      status: state.status,
      workflowType: state.workflowType,
      sourceEventId: sourceEvent.sourceEventId,
      objectId: object.objectId,
      primitiveRunIds: functions.primitiveRunIds,
      projectionIds: projection.projectionIds,
      projectionFreshnessAt: projection.freshnessAt,
      metricSnapshot,
      snapshot,
    } as const;
  } catch (error) {
    state.status = "failed";
    const failureClass = classifyTemporalFailure(error, "source_event_ingestion_failed", state.currentStep);
    upsertSearchAttributes({ failureClass: [failureClass] });
    try {
      await projectionActivities.mark_member_intake_workflow_failed(input, failureClass);
    } catch {
      upsertSearchAttributes({ failureClass: ["member_intake_failure_reopen_failed"] });
    }
    throw error;
  }
}

export async function acceleratorWorkflowPortalAppProvisioning(
  input: AcceleratorPortalAppProvisioningTemporalInput,
) {
  const state: AcceleratorTemporalWorkflowState = {
    workflowType: "accelerator.workflow.portal_app_provisioning",
    status: "started",
    currentStep: "instantiate_portal_app_runtime",
    signals: [],
    primitiveRunId: null,
    projectionFreshnessAt: null,
  };
  setHandler(currentStateQuery, () => state);
  let hierarchy: Record<string, unknown> | null = null;
  let appPackage: AcceleratorPortalAppPackageActivityResult | null = null;
  let archivePromotion: TenantPortalAppArchivePromotionResult | null = null;
  let archiveVerification: TenantPortalAppArchiveVerificationResult | null = null;
  let negationAudit: AcceleratorPortalAppNegationAuditActivityResult | null = null;
  let durableOutputs: AcceleratorPortalAppDurableOutputsActivityResult | null = null;
  let publishBarrier: AcceleratorPortalAppPublishBarrierActivityResult | null = null;
  let sharedWidgetSync: AcceleratorSharedWidgetSyncActivityResult | null = null;
  setHandler(appRuntimeHierarchyQuery, () => hierarchy);
  setHandler(appPackageQuery, () => appPackage);
  setHandler(portalAppArchivePromotionQuery, () => archivePromotion);
  setHandler(portalAppArchiveVerificationQuery, () => archiveVerification);
  setHandler(productionNegationAuditQuery, () => negationAudit);
  setHandler(portalAppDurableOutputsQuery, () => durableOutputs);
  setHandler(sharedWidgetSyncQuery, () => sharedWidgetSync);

  try {
    state.status = "running";
    upsertSearchAttributes({
      releaseId: [input.blueprintRelease.releaseId],
      ...(input.publishIntentEvidenceHash ? { publishIntentEvidenceHash: [input.publishIntentEvidenceHash] } : {}),
      ...(input.publishIntentId ? { publishIntentId: [input.publishIntentId] } : {}),
    });
    const appRuntime = await computeActivities.instantiate_portal_app_runtime(input);
    upsertSearchAttributes({ appId: [appRuntime.portalApp.appId], failureClass: ["none"] });
    state.primitiveRunId = appRuntime.primitiveRunId;
    state.currentStep = "materialize_portal_app_hierarchy";
    hierarchy = await computeActivities.materialize_portal_app_hierarchy(appRuntime);
    state.currentStep = "build_portal_app_package";
    appPackage = await computeActivities.build_portal_app_package(appRuntime);
    state.currentStep = "promote_portal_app_archive_to_object_store";
    archivePromotion = await artifactActivities.promote_portal_app_archive_to_object_store(appRuntime, appPackage);
    state.currentStep = "verify_portal_app_archive_from_object_store";
    archiveVerification = await artifactActivities.verify_portal_app_archive_from_object_store(appRuntime, appPackage, archivePromotion);
    state.currentStep = "persist_portal_app_artifact";
    const artifact = await projectionActivities.persist_portal_app_artifact(appRuntime, appPackage, archivePromotion);
    state.currentStep = "activate_portal_member_access";
    const memberAccess = await projectionActivities.activate_portal_member_access(appRuntime);
    state.currentStep = "queue_portal_member_setup";
    const memberSetup = await projectionActivities.queue_portal_member_setup(appRuntime, memberAccess.memberAccessPlan);
    state.currentStep = "queue_shared_widget_sync";
    sharedWidgetSync = await projectionActivities.queue_shared_widget_sync(appRuntime);
    durableOutputs = buildPortalAppDurableOutputsResult({
      archiveVerification,
      artifact,
      memberAccess,
      memberSetup,
      sharedWidgetSync,
    });
    state.currentStep = "validate_portal_app_negation_audit";
    negationAudit = await computeActivities.validate_portal_app_negation_audit(appPackage, durableOutputs);
    state.currentStep = "publish_portal_app_runtime";
    publishBarrier = await projectionActivities.publish_portal_app_runtime(
      buildPortalAppPublishRuntimeActivityInput({ appRuntime, durableOutputs, negationAudit }),
    );
    state.currentStep = "completed";
    state.status = "completed";

    return {
      schema: "accelerator.temporal.portal_app_provisioning_workflow_result",
      version: 1,
      status: state.status,
      workflowType: state.workflowType,
      portalAppId: appRuntime.portalApp.appId,
      portalInstanceId: appRuntime.portalInstance.portalInstanceId,
      portalId: appRuntime.portalInstance.portalId,
      primitiveRunId: appRuntime.primitiveRunId,
      publishIntentEvidenceHash: input.publishIntentEvidenceHash ?? null,
      publishIntentId: input.publishIntentId ?? null,
      releaseId: appRuntime.portalApp.blueprintReleaseId,
      runtimeState: publishBarrier.runtimeState,
      appPackage: { packageId: appPackage.packageId },
      archiveVerification,
      negationAudit,
      durableOutputs: summarizePortalAppDurableOutputs(durableOutputs),
      publishBarrier,
    } as const;
  } catch (error) {
    state.status = "failed";
    upsertSearchAttributes({
      failureClass: [classifyTemporalFailure(error, "portal_app_provisioning_failed", state.currentStep)],
    });
    throw error;
  }
}

export async function acceleratorWorkflowMipadPortalObject(
  input: AcceleratorMipadPortalObjectTemporalInput,
) {
  const sourceInput = mipadInputToSourceEventInput(input);
  const state: AcceleratorTemporalWorkflowState = {
    workflowType: "accelerator.workflow.mipad_portal_object",
    status: "started",
    currentStep: "load_state_engine_runtime_context",
    signals: [],
    primitiveRunId: null,
    projectionFreshnessAt: null,
  };
  const controls = createWorkflowRuntimeControls(state);

  setHandler(sourceEventReceivedSignal, () => controls.recordSignal("source_event_received"));
  setHandler(connectorCredentialsRotatedSignal, () => controls.recordSignal("connector_credentials_rotated"));
  setHandler(releasePublishedSignal, () => controls.recordSignal("release_published"));
  setHandler(replayRequestedSignal, () => controls.recordSignal("replay_requested"));
  setHandler(currentStateQuery, () => state);
  setHandler(portalObjectHierarchyQuery, () => buildMipadPortalObjectHierarchy(input));
  let projection: AcceleratorTemporalProjectionFreshness | null = null;
  setHandler(mcpProjectionFreshnessQuery, () => projection);

  state.status = "running";
  await controls.waitForSignalOrTimer("await_mipad_source_event_signal", "10 seconds");
  await controls.backoffForSignals(SOURCE_EVENT_SIGNAL_BACKOFFS);
  const context = await contextActivities.load_state_engine_runtime_context(sourceInput);
  await controls.backoffForSignals(SOURCE_EVENT_SIGNAL_BACKOFFS);
  state.currentStep = "ingest_portal_source_event";
  const sourceEvent = await computeActivities.ingest_portal_source_event(context, sourceInput);
  upsertSearchAttributes({ sourceEventId: [sourceEvent.sourceEventId] });
  await controls.backoffForSignals(SOURCE_EVENT_SIGNAL_BACKOFFS);
  state.currentStep = "advance_portal_object_state";
  const object = await computeActivities.advance_portal_object_state(context, sourceEvent.sourceEventId, sourceInput);
  upsertSearchAttributes({ objectId: [object.objectId], failureClass: ["none"] });
  state.currentStep = "run_portal_business_functions";
  const functions = await computeActivities.run_portal_business_functions(context, sourceEvent.sourceEventId, object.objectId, sourceInput);
  state.primitiveRunId = functions.primitiveRunIds[0] ?? null;
  state.currentStep = "materialize_projection_outbox";
  projection = await projectionActivities.materialize_projection_outbox(context, sourceInput, sourceEvent.sourceEventId, object.objectId, functions.outboxItemIds);
  state.projectionFreshnessAt = projection.freshnessAt;
  state.currentStep = "read_runtime_snapshot";
  const snapshot = await projectionActivities.read_runtime_snapshot(context);
  state.currentStep = "write_metric_snapshot";
  const metricSnapshot = await projectionActivities.write_metric_snapshot(context, sourceInput, projection, snapshot);
  state.currentStep = "completed";
  state.status = "completed";

  return {
    schema: "accelerator.temporal.mipad_portal_object_workflow_result",
    version: 1,
    status: state.status,
    workflowType: state.workflowType,
    sourceEventId: sourceEvent.sourceEventId,
    objectId: object.objectId,
    honoreeId: input.honoreeId,
    primitiveRunIds: functions.primitiveRunIds,
    projectionIds: projection.projectionIds,
    projectionFreshnessAt: projection.freshnessAt,
    metricSnapshot,
    snapshot,
  } as const;
}

export default async function acceleratorTemporalWorkflow(
  input: AcceleratorDocumentIngestionTemporalInput | AcceleratorDocumentExtractionTemporalInput | AcceleratorMipadPortalObjectTemporalInput | AcceleratorPortalAppProvisioningTemporalInput | AcceleratorSourceEventIngestionTemporalInput | import("./managed-object-contracts").AcceleratorManagedObjectLifecycleTemporalInput | import("./runtime-proposal-execution-contracts").AcceleratorRuntimeProposalExecutionTemporalInput | import("./primitive-function-contracts").AcceleratorPrimitiveFunctionExecutionTemporalInput,
) {
  const type = workflowInfo().workflowType;
  if (type === "accelerator.workflow.document_ingestion" || type === "acceleratorWorkflowDocumentIngestion") return acceleratorWorkflowDocumentIngestion(input as AcceleratorDocumentIngestionTemporalInput);
  if (type === "accelerator.workflow.document_extraction" || type === "acceleratorWorkflowDocumentExtraction") return acceleratorWorkflowDocumentExtraction(input as AcceleratorDocumentExtractionTemporalInput);
  if (type === "accelerator.workflow.source_event_ingestion" || type === "acceleratorWorkflowSourceEventIngestion") return acceleratorWorkflowSourceEventIngestion(input as AcceleratorSourceEventIngestionTemporalInput);
  if (type === "accelerator.workflow.portal_app_provisioning" || type === "acceleratorWorkflowPortalAppProvisioning") return acceleratorWorkflowPortalAppProvisioning(input as AcceleratorPortalAppProvisioningTemporalInput);
  if (type === "accelerator.workflow.mipad_portal_object" || type === "acceleratorWorkflowMipadPortalObject") return acceleratorWorkflowMipadPortalObject(input as AcceleratorMipadPortalObjectTemporalInput);
  if (type === "accelerator.workflow.managed_object_lifecycle" || type === "acceleratorWorkflowManagedObjectLifecycle") return acceleratorWorkflowManagedObjectLifecycle(input as import("./managed-object-contracts").AcceleratorManagedObjectLifecycleTemporalInput);
  if (type === "accelerator.workflow.runtime_proposal_execution" || type === "acceleratorWorkflowRuntimeProposalExecution") return acceleratorWorkflowRuntimeProposalExecution(input as import("./runtime-proposal-execution-contracts").AcceleratorRuntimeProposalExecutionTemporalInput);
  if (type === "accelerator.workflow.primitive_function_execution" || type === "acceleratorWorkflowPrimitiveFunctionExecution") return acceleratorWorkflowPrimitiveFunctionExecution(input as import("./primitive-function-contracts").AcceleratorPrimitiveFunctionExecutionTemporalInput);
  throw new Error(`Unsupported Accelerator Temporal workflow type: ${type}`);
}
