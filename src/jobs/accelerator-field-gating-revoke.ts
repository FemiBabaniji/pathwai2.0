import type { SupabaseClient } from "@supabase/supabase-js";
import { revokeAcceleratorFieldAccessGate } from "@/lib/accelerator/records/service";
import { NonRetryableQueueJobError } from "@/lib/queue/errors";
import type { QueueJobDefinition } from "@/lib/queue/types";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

async function recordFieldUngatedEvent(args: {
  db: SupabaseClient;
  portalId: string;
  fieldPath: string;
  accessGateId: string;
  reason?: string | null;
  actorId?: string | null;
  actorType?: "user" | "system" | "operator" | null;
  restored: boolean;
}) {
  const { error } = await args.db.rpc("insert_engagement_event", {
    p_engagement_id: args.portalId,
    p_event_type: "field_ungated",
    p_payload: {
      fieldPath: args.fieldPath,
      accessGateId: args.accessGateId,
      reason: args.reason ?? null,
      restored: args.restored,
      actorType: args.actorType ?? null,
    },
    p_actor_id: args.actorId ?? null,
    p_actor_type: args.actorType === "system" ? "system" : "user",
    p_automation_account_id: null,
  });

  if (error) {
    throw new Error(error.message || "Failed to record field_ungated engagement event");
  }
}

export const acceleratorFieldGatingRevokeJob: QueueJobDefinition<"accelerator.field-gating.revoke"> = {
  jobName: "accelerator.field-gating.revoke",
  async handler({ db, job }) {
    const payload = job.payload;
    const tenantId = payload.tenantId ?? job.tenantId ?? null;
    const fieldPath = readString(payload.fieldPath);

    if (!tenantId) {
      throw new NonRetryableQueueJobError("Missing tenantId for accelerator field-gating revoke job", {
        code: "missing_tenant_id",
      });
    }

    if (!fieldPath) {
      throw new NonRetryableQueueJobError("Missing fieldPath for accelerator field-gating revoke job", {
        code: "missing_field_path",
        diagnostics: {
          tenantId,
        },
      });
    }

    const result = await revokeAcceleratorFieldAccessGate({
      db,
      tenantId,
      fieldPath,
      portalId: payload.portalId ?? null,
      actorId: payload.actorId ?? null,
      actorType: payload.actorType ?? "operator",
      reason: payload.reason ?? null,
      maxRecords: payload.maxRecords ?? null,
    });

    for (const operation of result.operations) {
      await recordFieldUngatedEvent({
        db,
        portalId: operation.portalId,
        fieldPath,
        accessGateId: operation.accessGateId,
        reason: payload.reason ?? null,
        actorId: payload.actorId ?? null,
        actorType: payload.actorType ?? "operator",
        restored: operation.restored,
      });
    }

    return {
      ...result,
      eventCount: result.operations.length,
    };
  },
};
