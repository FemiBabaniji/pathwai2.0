import { processAutomationEventRuntime } from "@/lib/automation-events/dispatcher";
import type { QueueJobDefinition } from "@/lib/queue/types";

export const automationEventsRuntimeJob: QueueJobDefinition<"automation-events.runtime"> = {
  jobName: "automation-events.runtime",
  async handler({ db, job, workerId }) {
    const payload = job.payload;
    const tenantId = payload.tenantId ?? job.tenantId ?? null;

    const result = await processAutomationEventRuntime(db, {
      tenantId,
      maxEvents: payload.maxEvents ?? 250,
      maxDeliveries: payload.maxDeliveries ?? 25,
      sinceHours: payload.sinceHours ?? 24,
      workerId,
    });

    return {
      workerId: result.workerId,
      projectedEvents: result.projectedEvents,
      queuedDeliveries: result.queuedDeliveries,
      delivered: result.delivered,
      retried: result.retried,
      deadLettered: result.deadLettered,
      errors: result.errors,
    };
  },
};
