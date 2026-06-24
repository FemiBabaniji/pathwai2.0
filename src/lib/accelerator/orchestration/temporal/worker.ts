import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  NativeConnection,
  Worker,
  type NativeConnectionOptions,
  type WorkerOptions,
} from "@temporalio/worker";
import { createAcceleratorTemporalActivities } from "./activities";
import {
  assertAcceleratorTemporalWorkerConfig,
  buildAcceleratorTemporalConnectionOptions,
  loadAcceleratorTemporalConfig,
  type AcceleratorTemporalConfig,
} from "./config";

export type AcceleratorTemporalWorkerHandle = {
  config: AcceleratorTemporalConfig;
  connection: NativeConnection;
  worker: Worker;
  workerOptions: WorkerOptions;
  run: () => Promise<void>;
};

export async function createAcceleratorTemporalWorker(args: {
  config?: AcceleratorTemporalConfig | null;
  connection?: NativeConnection | null;
  workerFactory?: typeof Worker.create;
  activities?: WorkerOptions["activities"] | null;
  validateConfig?: boolean;
} = {}): Promise<AcceleratorTemporalWorkerHandle> {
  const config = args.config ?? loadAcceleratorTemporalConfig();
  if (args.validateConfig !== false) {
    assertAcceleratorTemporalWorkerConfig(config);
  }
  const connection = args.connection
    ?? await NativeConnection.connect(buildAcceleratorTemporalConnectionOptions(config) as NativeConnectionOptions);
  const workerOptions: WorkerOptions = {
    connection,
    namespace: config.namespace,
    taskQueue: config.taskQueue,
    identity: config.workerIdentity,
    workflowsPath: getAcceleratorTemporalWorkflowsPath(),
    activities: args.activities ?? createAcceleratorTemporalActivities(),
  };
  const worker = args.workerFactory
    ? await args.workerFactory(workerOptions)
    : await Worker.create(workerOptions);

  return {
    config,
    connection,
    worker,
    workerOptions,
    run: () => worker.run(),
  };
}

export function getAcceleratorTemporalWorkflowsPath() {
  return path.join(path.dirname(fileURLToPath(import.meta.url)), "workflows.ts");
}
