import { Client, Connection } from "@temporalio/client";
import {
  buildAcceleratorDocumentExtractionTemporalPlan,
  buildAcceleratorDocumentIngestionTemporalPlan,
  buildAcceleratorMipadPortalObjectTemporalPlan,
  buildAcceleratorPortalAppProvisioningTemporalPlan,
  type AcceleratorDocumentExtractionTemporalInput,
  type AcceleratorDocumentIngestionTemporalInput,
  type AcceleratorMipadPortalObjectTemporalInput,
  type AcceleratorPortalAppProvisioningTemporalInput,
} from "./contracts";
import {
  buildAcceleratorSourceEventIngestionTemporalPlan,
  type AcceleratorSourceEventIngestionTemporalInput,
} from "./source-event-workflow-contracts";
import {
  buildAcceleratorPrimitiveFunctionExecutionTemporalPlan,
  type AcceleratorPrimitiveFunctionExecutionTemporalInput,
  type AcceleratorPrimitiveFunctionExecutionWorkflowResult,
} from "./primitive-function-contracts";
import {
  buildAcceleratorTemporalConnectionOptions,
  loadAcceleratorTemporalConfig,
  type AcceleratorTemporalConfig,
} from "./config";
import type { AcceleratorPortalAppProvisioningWorkflowResult } from "./portal-app-workflow-model";
import {
  buildAcceleratorTemporalSearchAttributes,
  startAcceleratorTemporalWorkflowOrReturnExisting,
  TEMPORAL_IDEMPOTENT_START,
  type AcceleratorTemporalClientLike,
} from "./workflow-start";

export type {
  AcceleratorDocumentExtractionTemporalInput,
  AcceleratorDocumentIngestionTemporalInput,
  AcceleratorMipadPortalObjectTemporalInput,
  AcceleratorPortalAppProvisioningTemporalInput,
} from "./contracts";

export type {
  AcceleratorSourceEventIngestionTemporalInput,
} from "./source-event-workflow-contracts";
export type {
  AcceleratorPrimitiveFunctionExecutionTemporalInput,
  AcceleratorPrimitiveFunctionExecutionWorkflowResult,
} from "./primitive-function-contracts";
export type {
  AcceleratorPortalAppProvisioningWorkflowResult,
} from "./portal-app-workflow-model";

export type {
  AcceleratorTemporalClientLike,
  AcceleratorTemporalWorkflowStartHandle,
  AcceleratorTemporalWorkflowStartOptions,
} from "./workflow-start";

export async function getAcceleratorTemporalClient(args: {
  config?: AcceleratorTemporalConfig | null;
  connection?: Connection | null;
} = {}) {
  const config = args.config ?? loadAcceleratorTemporalConfig();
  const connection = args.connection ?? await Connection.connect(buildAcceleratorTemporalConnectionOptions(config));
  return new Client({
    connection,
    namespace: config.namespace,
  });
}

export async function startAcceleratorDocumentIngestionTemporalWorkflow(args: {
  client: AcceleratorTemporalClientLike;
  input: AcceleratorDocumentIngestionTemporalInput;
}) {
  const plan = buildAcceleratorDocumentIngestionTemporalPlan(args.input);
  const { handle, started, attached, attachedExecution } = await startAcceleratorTemporalWorkflowOrReturnExisting({
    client: args.client,
    workflowType: plan.workerWorkflowType,
    options: {
    taskQueue: plan.taskQueue,
    workflowId: plan.workflowId,
    args: [plan.input],
    memo: {
      tenantId: plan.input.tenantId,
      portalId: plan.input.portalId,
      documentAssetId: plan.input.documentAssetId ?? null,
      managedObjectId: plan.input.managedObjectId ?? null,
      memberId: plan.input.memberId ?? null,
      primitiveReleaseId: plan.input.primitiveReleaseId,
      sourceEventId: plan.input.sourceEventId,
      workflowType: plan.workflowType,
    },
    searchAttributes: buildAcceleratorTemporalSearchAttributes({
      tenantId: plan.input.tenantId,
      portalId: plan.input.portalId,
      sourceEventId: plan.input.sourceEventId,
      objectId: plan.input.managedObjectId ?? plan.input.memberId ?? plan.input.entityId,
      failureClass: "none",
    }),
    ...TEMPORAL_IDEMPOTENT_START,
  }});

  const runId = readTemporalRunId(handle, attachedExecution);
  return {
    workflowId: handle.workflowId,
    runId,
    plan,
    started,
    attached,
    attachedExecution: attachedExecution ?? null,
  };
}

export async function startAndAwaitAcceleratorDocumentIngestionTemporalWorkflow(args: {
  client: AcceleratorTemporalClientLike;
  input: AcceleratorDocumentIngestionTemporalInput;
}) {
  const plan = buildAcceleratorDocumentIngestionTemporalPlan(args.input);
  const { handle, started, attached, attachedExecution } = await startAcceleratorTemporalWorkflowOrReturnExisting({
    client: args.client,
    workflowType: plan.workerWorkflowType,
    options: {
      taskQueue: plan.taskQueue,
      workflowId: plan.workflowId,
      args: [plan.input],
      memo: {
        tenantId: plan.input.tenantId,
        portalId: plan.input.portalId,
        documentAssetId: plan.input.documentAssetId ?? null,
        managedObjectId: plan.input.managedObjectId ?? null,
        memberId: plan.input.memberId ?? null,
        primitiveReleaseId: plan.input.primitiveReleaseId,
        sourceEventId: plan.input.sourceEventId,
        workflowType: plan.workflowType,
      },
      searchAttributes: buildAcceleratorTemporalSearchAttributes({
        tenantId: plan.input.tenantId,
        portalId: plan.input.portalId,
        sourceEventId: plan.input.sourceEventId,
        objectId: plan.input.managedObjectId ?? plan.input.memberId ?? plan.input.entityId,
        failureClass: "none",
      }),
      ...TEMPORAL_IDEMPOTENT_START,
    },
  });
  if (typeof handle.result !== "function") {
    throw new Error("Temporal client did not return a result handle for document ingestion.");
  }

  const result = await handle.result();
  const runId = readTemporalRunId(handle, attachedExecution);
  return {
    workflowId: handle.workflowId,
    runId,
    plan,
    result,
    started,
    attached,
    attachedExecution: attachedExecution ?? null,
  };
}

export async function startAcceleratorDocumentExtractionTemporalWorkflow(args: {
  client: AcceleratorTemporalClientLike;
  input: AcceleratorDocumentExtractionTemporalInput;
}) {
  const plan = buildAcceleratorDocumentExtractionTemporalPlan(args.input);
  const { handle, started, attached, attachedExecution } = await startAcceleratorTemporalWorkflowOrReturnExisting({
    client: args.client,
    workflowType: plan.workerWorkflowType,
    options: {
      taskQueue: plan.taskQueue,
      workflowId: plan.workflowId,
      args: [plan.input],
      memo: {
        tenantId: plan.input.tenantId,
        portalId: plan.input.portalId,
        managedObjectId: plan.input.managedObjectId,
        memberId: plan.input.memberId,
        documentAssetId: plan.input.documentAssetId,
        extractionSchemaId: plan.input.extractionSchemaId,
        extractionRunId: plan.input.extractionRunId,
        workflowType: plan.workflowType,
      },
      searchAttributes: buildAcceleratorTemporalSearchAttributes({
        tenantId: plan.input.tenantId,
        portalId: plan.input.portalId,
        sourceEventId: plan.input.sourceEventId ?? plan.input.extractionRunId,
        objectId: plan.input.managedObjectId,
        failureClass: "none",
      }),
      ...TEMPORAL_IDEMPOTENT_START,
    },
  });

  const runId = readTemporalRunId(handle, attachedExecution);
  return {
    workflowId: handle.workflowId,
    runId,
    plan,
    started,
    attached,
    attachedExecution: attachedExecution ?? null,
  };
}

export async function startAcceleratorPortalAppProvisioningTemporalWorkflow(args: {
  client: AcceleratorTemporalClientLike;
  input: AcceleratorPortalAppProvisioningTemporalInput;
}) {
  const plan = buildAcceleratorPortalAppProvisioningTemporalPlan(args.input);
  const { handle, started, attached, attachedExecution } = await startAcceleratorTemporalWorkflowOrReturnExisting({ client: args.client, workflowType: plan.workerWorkflowType, options: {
    taskQueue: plan.taskQueue,
    workflowId: plan.workflowId,
    args: [plan.input],
    memo: {
      tenantId: plan.input.tenantId,
      tenantSlug: plan.input.tenantSlug,
      portalId: plan.input.portalId,
      solutionId: plan.input.solutionId,
      blueprintReleaseId: plan.input.blueprintRelease.releaseId,
      publishIntentEvidenceHash: plan.input.publishIntentEvidenceHash ?? null,
      publishIntentId: plan.input.publishIntentId ?? null,
      workflowType: plan.workflowType,
    },
    searchAttributes: buildAcceleratorTemporalSearchAttributes({
      tenantId: plan.input.tenantId,
      portalId: plan.input.portalId,
      releaseId: plan.input.blueprintRelease.releaseId,
      publishIntentEvidenceHash: plan.input.publishIntentEvidenceHash ?? null,
      publishIntentId: plan.input.publishIntentId ?? null,
      failureClass: "none",
    }),
    ...TEMPORAL_IDEMPOTENT_START,
  }});

  const runId = readTemporalRunId(handle, attachedExecution);
  return {
    workflowId: handle.workflowId,
    runId,
    plan,
    started,
    attached,
    attachedExecution: attachedExecution ?? null,
  };
}

export async function startAndAwaitAcceleratorPortalAppProvisioningTemporalWorkflow(args: {
  client: AcceleratorTemporalClientLike;
  input: AcceleratorPortalAppProvisioningTemporalInput;
}) {
  const plan = buildAcceleratorPortalAppProvisioningTemporalPlan(args.input);
  const { handle, started, attached, attachedExecution } = await startAcceleratorTemporalWorkflowOrReturnExisting({ client: args.client, workflowType: plan.workerWorkflowType, options: {
    taskQueue: plan.taskQueue,
    workflowId: plan.workflowId,
    args: [plan.input],
    memo: {
      tenantId: plan.input.tenantId,
      tenantSlug: plan.input.tenantSlug,
      portalId: plan.input.portalId,
      solutionId: plan.input.solutionId,
      blueprintReleaseId: plan.input.blueprintRelease.releaseId,
      publishIntentEvidenceHash: plan.input.publishIntentEvidenceHash ?? null,
      publishIntentId: plan.input.publishIntentId ?? null,
      workflowType: plan.workflowType,
    },
    searchAttributes: buildAcceleratorTemporalSearchAttributes({
      tenantId: plan.input.tenantId,
      portalId: plan.input.portalId,
      releaseId: plan.input.blueprintRelease.releaseId,
      publishIntentEvidenceHash: plan.input.publishIntentEvidenceHash ?? null,
      publishIntentId: plan.input.publishIntentId ?? null,
      failureClass: "none",
    }),
    ...TEMPORAL_IDEMPOTENT_START,
  }});
  if (typeof handle.result !== "function") {
    throw new Error("Temporal client did not return a result handle for portal app provisioning.");
  }

  const result = await handle.result();
  assertPortalAppProvisioningWorkflowResult(result);

  const runId = readTemporalRunId(handle, attachedExecution);
  return {
    workflowId: handle.workflowId,
    runId,
    plan,
    result,
    started,
    attached,
    attachedExecution: attachedExecution ?? null,
  };
}

export async function startAndAwaitAcceleratorPrimitiveFunctionExecutionTemporalWorkflow(args: {
  client: AcceleratorTemporalClientLike;
  input: AcceleratorPrimitiveFunctionExecutionTemporalInput;
}) {
  const plan = buildAcceleratorPrimitiveFunctionExecutionTemporalPlan(args.input);
  const { handle, started, attached, attachedExecution } = await startAcceleratorTemporalWorkflowOrReturnExisting({
    client: args.client,
    workflowType: plan.workerWorkflowType,
    options: {
      taskQueue: plan.taskQueue,
      workflowId: plan.workflowId,
      args: [plan.input],
      memo: {
        appSlug: plan.input.appSlug ?? null,
        functionId: plan.input.functionId,
        managedObjectId: plan.input.managedObjectId ?? null,
        memberId: plan.input.memberId ?? null,
        tenantId: plan.input.tenantId,
        tenantSlug: plan.input.tenantSlug,
        workflowType: plan.workflowType,
      },
      searchAttributes: buildAcceleratorTemporalSearchAttributes({
        tenantId: plan.input.tenantId,
        portalId: null,
        sourceEventId: plan.input.functionId,
        objectId: plan.input.managedObjectId ?? plan.input.memberId ?? null,
        appId: plan.input.appSlug ?? plan.input.functionId,
        failureClass: "none",
      }),
      ...TEMPORAL_IDEMPOTENT_START,
    },
  });
  if (typeof handle.result !== "function") {
    throw new Error("Temporal client did not return a result handle for primitive function execution.");
  }

  const result = await handle.result();
  assertPrimitiveFunctionExecutionWorkflowResult(result);

  const runId = readTemporalRunId(handle, attachedExecution);
  return {
    workflowId: handle.workflowId,
    runId,
    plan,
    result,
    started,
    attached,
    attachedExecution: attachedExecution ?? null,
  };
}

export async function startAcceleratorMipadPortalObjectTemporalWorkflow(args: {
  client: AcceleratorTemporalClientLike;
  input: AcceleratorMipadPortalObjectTemporalInput;
}) {
  const plan = buildAcceleratorMipadPortalObjectTemporalPlan(args.input);
  const { handle, started, attached, attachedExecution } = await startAcceleratorTemporalWorkflowOrReturnExisting({ client: args.client, workflowType: plan.workerWorkflowType, options: {
    taskQueue: plan.taskQueue,
    workflowId: plan.workflowId,
    args: [plan.input],
    memo: {
      tenantId: plan.input.tenantId,
      tenantSlug: plan.input.tenantSlug,
      portalId: plan.input.portalId,
      portalSlug: plan.input.portalSlug,
      solutionReleaseId: plan.input.solutionReleaseId,
      sourceEventId: plan.input.sourceEventId,
      objectId: plan.input.objectId,
      workflowType: plan.workflowType,
    },
    searchAttributes: buildAcceleratorTemporalSearchAttributes({
      tenantId: plan.input.tenantId,
      portalId: plan.input.portalId,
      releaseId: plan.input.solutionReleaseId,
      sourceEventId: plan.input.sourceEventId,
      objectId: plan.input.objectId,
      failureClass: "none",
    }),
    ...TEMPORAL_IDEMPOTENT_START,
  }});

  const runId = readTemporalRunId(handle, attachedExecution);
  return {
    workflowId: handle.workflowId,
    runId,
    plan,
    started,
    attached,
    attachedExecution: attachedExecution ?? null,
  };
}

function readTemporalRunId(
  handle: { firstExecutionRunId?: string | null },
  attachedExecution: unknown,
) {
  const directRunId = readString(handle.firstExecutionRunId);
  if (directRunId) return directRunId;
  const record = readRecord(attachedExecution);
  return readString(record?.runId)
    ?? readString(readRecord(record?.execution)?.runId)
    ?? null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function assertPortalAppProvisioningWorkflowResult(
  value: unknown,
): asserts value is AcceleratorPortalAppProvisioningWorkflowResult {
  const record = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
  if (
    !record
    || record.schema !== "accelerator.temporal.portal_app_provisioning_workflow_result"
    || record.status !== "completed"
    || typeof record.portalAppId !== "string"
    || typeof record.portalInstanceId !== "string"
    || typeof record.primitiveRunId !== "string"
    || typeof record.portalId !== "string"
    || typeof record.releaseId !== "string"
    || record.runtimeState !== "published"
  ) {
    throw new Error("Temporal portal app provisioning completed without a valid app runtime result.");
  }
}

function assertPrimitiveFunctionExecutionWorkflowResult(
  value: unknown,
): asserts value is AcceleratorPrimitiveFunctionExecutionWorkflowResult {
  const record = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
  const execution = readRecord(record?.execution);
  if (
    !record
    || record.schema !== "accelerator.temporal.primitive_function_execution_workflow_result"
    || record.status !== "completed"
    || typeof record.temporalWorkflowId !== "string"
    || typeof record.functionId !== "string"
    || typeof record.invocationId !== "string"
    || typeof record.outputRef !== "string"
    || !execution
    || execution.schema !== "accelerator.primitive_function.execution_result"
    || execution.status !== "succeeded"
  ) {
    throw new Error("Temporal primitive function execution completed without a valid structured result.");
  }
}

export async function startAcceleratorSourceEventIngestionTemporalWorkflow(args: {
  client: AcceleratorTemporalClientLike;
  input: AcceleratorSourceEventIngestionTemporalInput;
}) {
  const plan = buildAcceleratorSourceEventIngestionTemporalPlan(args.input);
  const { handle, started, attached, attachedExecution } = await startAcceleratorTemporalWorkflowOrReturnExisting({ client: args.client, workflowType: plan.workerWorkflowType, options: {
    taskQueue: plan.taskQueue,
    workflowId: plan.workflowId,
    args: [plan.input],
    memo: {
      tenantId: plan.input.tenantId,
      portalId: plan.input.portalId,
      releaseId: plan.input.releaseId,
      sourceKind: plan.input.sourceKind,
      objectClass: plan.input.objectClass,
      workflowType: plan.workflowType,
    },
    searchAttributes: buildAcceleratorTemporalSearchAttributes({
      tenantId: plan.input.tenantId,
      portalId: plan.input.portalId,
      releaseId: plan.input.releaseId,
      sourceEventId: plan.input.externalId ?? null,
      failureClass: "none",
    }),
    ...TEMPORAL_IDEMPOTENT_START,
  }});

  return {
    workflowId: handle.workflowId,
    runId: handle.firstExecutionRunId ?? null,
    plan,
    started,
    attached,
    attachedExecution: attachedExecution ?? null,
  };
}

export type AcceleratorSourceEventIngestionSignal =
  | "connector_credentials_rotated"
  | "replay_requested"
  | "source_event_received";

export async function signalAcceleratorSourceEventIngestionTemporalWorkflow(args: {
  client: AcceleratorTemporalClientLike;
  input: AcceleratorSourceEventIngestionTemporalInput;
  payload?: Record<string, unknown>;
  signalName: AcceleratorSourceEventIngestionSignal;
}) {
  const plan = buildAcceleratorSourceEventIngestionTemporalPlan(args.input);
  const handle = args.client.workflow.getHandle?.(plan.workflowId);
  if (!handle?.signal) {
    throw new Error("Temporal source-event signal requires workflow.getHandle(...).signal().");
  }
  await handle.signal(args.signalName, args.payload ?? {});
  return {
    signalName: args.signalName,
    workflowId: plan.workflowId,
  } as const;
}
