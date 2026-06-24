import type { AcceleratorTemporalConfig } from "./config";

export type AcceleratorTemporalWorkerHealth = {
  schema: "accelerator.temporal.worker_health";
  version: 1;
  status: "starting" | "ready" | "unhealthy";
  namespace: string;
  taskQueue: string;
  workerIdentity: string;
  address: string;
  checkedAt: string;
  details: Record<string, unknown>;
};

export function buildAcceleratorTemporalWorkerHealth(args: {
  config: AcceleratorTemporalConfig;
  status: AcceleratorTemporalWorkerHealth["status"];
  checkedAt?: string | null;
  details?: Record<string, unknown> | null;
}) {
  return {
    schema: "accelerator.temporal.worker_health",
    version: 1,
    status: args.status,
    namespace: args.config.namespace,
    taskQueue: args.config.taskQueue,
    workerIdentity: args.config.workerIdentity,
    address: args.config.address,
    checkedAt: args.checkedAt ?? new Date().toISOString(),
    details: args.details ?? {},
  } satisfies AcceleratorTemporalWorkerHealth;
}
