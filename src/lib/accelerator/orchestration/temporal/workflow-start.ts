import type {
  AcceleratorDocumentExtractionTemporalInput,
  AcceleratorDocumentIngestionTemporalInput,
  AcceleratorMipadPortalObjectTemporalInput,
  AcceleratorPortalAppProvisioningTemporalInput,
} from "./contracts";
import type { AcceleratorSourceEventIngestionTemporalInput } from "./source-event-workflow-contracts";
import type { AcceleratorManagedObjectLifecycleTemporalInput } from "./managed-object-contracts";
import type { AcceleratorPrimitiveFunctionExecutionTemporalInput } from "./primitive-function-contracts";

export type AcceleratorTemporalWorkflowStartHandle = {
  workflowId: string;
  firstExecutionRunId?: string | null;
  describe?: () => Promise<unknown>;
  result?: () => Promise<unknown>;
  signal?: (signalName: string, payload?: Record<string, unknown>) => Promise<void>;
};

export type AcceleratorTemporalWorkflowStartOptions = {
  taskQueue: string;
  workflowId: string;
  args: [
    AcceleratorDocumentIngestionTemporalInput
    | AcceleratorDocumentExtractionTemporalInput
    | AcceleratorMipadPortalObjectTemporalInput
    | AcceleratorPortalAppProvisioningTemporalInput
    | AcceleratorSourceEventIngestionTemporalInput
    | AcceleratorManagedObjectLifecycleTemporalInput
    | AcceleratorPrimitiveFunctionExecutionTemporalInput,
  ];
  memo: Record<string, unknown>;
  searchAttributes?: Record<string, readonly string[]>;
  workflowIdConflictPolicy?: "USE_EXISTING";
  workflowIdReusePolicy?: "REJECT_DUPLICATE";
};

export type AcceleratorTemporalClientLike = {
  workflow: {
    start: (
      workflowType: string,
      options: AcceleratorTemporalWorkflowStartOptions,
    ) => Promise<AcceleratorTemporalWorkflowStartHandle>;
    getHandle?: (workflowId: string) => AcceleratorTemporalWorkflowStartHandle;
  };
};

export const TEMPORAL_IDEMPOTENT_START = {
  workflowIdReusePolicy: "REJECT_DUPLICATE",
} as const;

export async function startAcceleratorTemporalWorkflowOrReturnExisting(args: {
  client: AcceleratorTemporalClientLike;
  workflowType: string;
  options: AcceleratorTemporalWorkflowStartOptions;
}) {
  try {
    const handle = await args.client.workflow.start(args.workflowType, args.options);
    return {
      attachedExecution: typeof handle.describe === "function" ? await handle.describe() : null,
      handle,
      started: true,
      attached: false,
    };
  } catch (error) {
    if (!isAcceleratorTemporalWorkflowAlreadyStarted(error)) throw error;
    if (!args.client.workflow.getHandle) {
      throw new Error("Temporal duplicate start requires workflow.getHandle to attach to the existing execution.");
    }
    const handle = args.client.workflow.getHandle(args.options.workflowId);
    if (typeof handle.describe !== "function") {
      throw new Error("Temporal duplicate start requires an existing workflow handle with describe().");
    }
    return {
      attachedExecution: await handle.describe(),
      handle,
      started: false,
      attached: true,
    };
  }
}

export function buildAcceleratorTemporalSearchAttributes(attrs: {
  tenantId: string;
  portalId: string | null;
  releaseId?: string | null;
  sourceEventId?: string | null;
  objectId?: string | null;
  appId?: string | null;
  publishIntentEvidenceHash?: string | null;
  publishIntentId?: string | null;
  failureClass?: string | null;
}) {
  return Object.fromEntries(Object.entries(attrs)
    .filter(([, value]) => typeof value === "string" && value.length > 0)
    .map(([key, value]) => [key, [value as string]]));
}

export function isAcceleratorTemporalWorkflowAlreadyStarted(error: unknown) {
  const name = error && typeof error === "object" && "name" in error ? String(error.name) : "";
  const message = error instanceof Error ? error.message : String(error ?? "");
  return name === "WorkflowExecutionAlreadyStartedError" || /workflow.*already.*(started|running)|already.*workflow/i.test(message);
}
