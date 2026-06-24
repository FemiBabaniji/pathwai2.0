import { applyAcceleratorFieldAccessGate } from "@/lib/accelerator/records/service";
import { NonRetryableQueueJobError } from "@/lib/queue/errors";
import type { QueueJobDefinition } from "@/lib/queue/types";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export const acceleratorFieldGatingApplyJob: QueueJobDefinition<"accelerator.field-gating.apply"> = {
  jobName: "accelerator.field-gating.apply",
  async handler({ db, job }) {
    const payload = job.payload;
    const tenantId = payload.tenantId ?? job.tenantId ?? null;
    const fieldPath = readString(payload.fieldPath);

    if (!tenantId) {
      throw new NonRetryableQueueJobError("Missing tenantId for accelerator field-gating apply job", {
        code: "missing_tenant_id",
      });
    }

    if (!fieldPath) {
      throw new NonRetryableQueueJobError("Missing fieldPath for accelerator field-gating apply job", {
        code: "missing_field_path",
        diagnostics: {
          tenantId,
        },
      });
    }

    return applyAcceleratorFieldAccessGate({
      db,
      tenantId,
      fieldPath,
      portalId: payload.portalId ?? null,
      actorId: payload.actorId ?? null,
      actorType: payload.actorType ?? "system",
      reason: payload.reason ?? null,
      maxRecords: payload.maxRecords ?? null,
    });
  },
};
