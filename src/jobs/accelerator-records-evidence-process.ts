import { processAcceleratorRecordEvidence } from "@/lib/accelerator/records/service";
import type { QueueJobDefinition } from "@/lib/queue/types";

export const acceleratorRecordsEvidenceProcessJob: QueueJobDefinition<"accelerator.records.evidence.process"> = {
  jobName: "accelerator.records.evidence.process",
  async handler({ db, job }) {
    const payload = job.payload;
    const tenantId = payload.tenantId ?? job.tenantId ?? null;

    if (!tenantId) {
      throw new Error("Missing tenantId for records evidence processing job");
    }

    const processed = await processAcceleratorRecordEvidence({
      db,
      tenantId,
      evidenceId: payload.evidenceId ?? null,
      portalId: payload.portalId ?? null,
    });

    return {
      tenantId,
      processedCount: processed.length,
      evidenceIds: processed.map((item) => item.id),
    };
  },
};
