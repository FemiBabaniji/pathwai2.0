import { getAutomationEventsDb } from "@/lib/automation-events/dispatcher";
import { processJobs } from "@/lib/jobs/processor";
import { getLogger, serializeError, updateObservabilityContext, withWorkerObservability } from "@/lib/observability/logger";
import { enqueueAutomationEventsRuntimeJob } from "@/lib/queue/wrappers";
import { captureException, initSentry, installWorkerErrorHandlers } from "@/lib/observability/sentry";

initSentry({ runtime: "worker" });
installWorkerErrorHandlers();

function parseFlag(name: string) {
  const prefix = `--${name}=`;
  const match = process.argv.find((argument) => argument.startsWith(prefix));
  return match ? match.slice(prefix.length) : null;
}

function parseNumberFlag(name: string, fallback: number) {
  const value = parseFlag(name);
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function hasFlag(name: string) {
  return process.argv.includes(`--${name}`);
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  await withWorkerObservability(
    {
      route: "worker:automation-events",
      tenantId: parseFlag("tenantId") || undefined,
    },
    async () => {
      const db = getAutomationEventsDb();
      const logger = getLogger({ component: "worker.automation-events" });
      const watch = hasFlag("watch");
      const maxEvents = parseNumberFlag("maxEvents", 250);
      const maxDeliveries = parseNumberFlag("maxDeliveries", 25);
      const sinceHours = parseNumberFlag("sinceHours", 24);
      const pollMs = parseNumberFlag("pollMs", 15_000);
      const tenantId = parseFlag("tenantId") || undefined;

      logger.info(
        {
          watch,
          maxEvents,
          maxDeliveries,
          sinceHours,
          pollMs,
          tenantId: tenantId ?? null,
        },
        "Starting automation events worker",
      );

      do {
        const workerId = `automation-events-worker-${Date.now()}`;
        updateObservabilityContext({
          tenantId: tenantId ?? null,
          workerId,
        });

        await enqueueAutomationEventsRuntimeJob(db, {
          tenantId,
          maxEvents,
          maxDeliveries,
          sinceHours,
        });

        const result = await processJobs(db, {
          jobNames: ["automation-events.runtime"],
          maxJobs: 1,
          workerId,
          seedCrons: false,
        });

        logger.info(
          {
            tenantId: tenantId ?? null,
            workerId,
            processed: result.processed,
            succeeded: result.succeeded,
            failed: result.failed,
            deadLettered: result.deadLettered,
            retried: result.retried,
            errorCount: result.errors.length,
          },
          "Completed automation events worker iteration",
        );

        if (!watch) {
          return;
        }

        await sleep(pollMs);
      } while (true);
    },
  );
}

main().catch((error) => {
  const logger = getLogger({ component: "worker.automation-events" });
  logger.fatal({ err: serializeError(error) }, "Automation events worker failed");
  void captureException(error, {
    extra: {
      entrypoint: "src/workers/automation-events.ts",
    },
    flushTimeoutMs: 2_000,
  }).finally(() => {
    process.exit(1);
  });
});
