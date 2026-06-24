import { createAcceleratorTemporalWorker } from "@/lib/accelerator/orchestration/temporal/worker";
import { buildAcceleratorTemporalWorkerHealth } from "@/lib/accelerator/orchestration/temporal/worker-health";
import { loadAcceleratorTemporalConfig } from "@/lib/accelerator/orchestration/temporal/config";
import { getLogger, serializeError, withWorkerObservability } from "@/lib/observability/logger";
import { captureException, initSentry, installWorkerErrorHandlers } from "@/lib/observability/sentry";

initSentry({ runtime: "worker" });
installWorkerErrorHandlers();

async function main() {
  const config = loadAcceleratorTemporalConfig();
  const logger = getLogger({ component: "worker.temporal.accelerator" });
  await withWorkerObservability(
    {
      route: "worker:temporal:accelerator",
      workerId: config.workerIdentity,
    },
    async () => {
      logger.info(buildAcceleratorTemporalWorkerHealth({
        config,
        status: "starting",
      }), "Starting Accelerator Temporal worker");
      const handle = await createAcceleratorTemporalWorker({ config });
      logger.info(buildAcceleratorTemporalWorkerHealth({
        config,
        status: "ready",
      }), "Accelerator Temporal worker polling");
      await handle.run();
    },
  );
}

main().catch((error) => {
  const logger = getLogger({ component: "worker.temporal.accelerator" });
  logger.fatal({ err: serializeError(error) }, "Accelerator Temporal worker failed");
  void captureException(error, {
    extra: {
      entrypoint: "scripts/start-accelerator-temporal-worker.ts",
    },
    flushTimeoutMs: 2_000,
  }).finally(() => {
    process.exit(1);
  });
});
