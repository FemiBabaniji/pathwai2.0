import { normalizeTenantVerticalPreset } from "@/lib/portal-vertical/types";
import { enqueueTenantIndexRefreshJob } from "@/lib/queue/wrappers";
import type { QueueJobDefinition } from "@/lib/queue/types";

type SafetyTenantRow = {
  id: string;
  slug?: string | null;
  status?: string | null;
  metadata?: unknown;
};

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function isActiveAcceleratorTenant(row: SafetyTenantRow) {
  if (row.status === "suspended" || row.status === "archived") {
    return false;
  }

  return normalizeTenantVerticalPreset(asRecord(row.metadata).vertical) === "accelerator";
}

export const acceleratorTenantIndexSafetyRebuildJob: QueueJobDefinition<"accelerator.tenant-index.safety-rebuild"> = {
  jobName: "accelerator.tenant-index.safety-rebuild",
  async handler({ db, job, now }) {
    const payload = job.payload;
    const scopedTenantId = payload.tenantId ?? job.tenantId ?? null;
    const { data, error } = scopedTenantId
      ? await db
          .from("tenants")
          .select("id, slug, status, metadata")
          .eq("id", scopedTenantId)
      : await db
          .from("tenants")
          .select("id, slug, status, metadata");

    if (error) {
      throw new Error(error.message || "Failed to load tenants for accelerator tenant index safety rebuild");
    }

    const tenants = ((data ?? []) as SafetyTenantRow[])
      .filter(isActiveAcceleratorTenant)
      .sort((left, right) => left.id.localeCompare(right.id));

    let queued = 0;
    const tenantIds: string[] = [];
    const slot = now.toISOString();

    for (const tenant of tenants) {
      const result = await enqueueTenantIndexRefreshJob(db, {
        tenantId: tenant.id,
        reason: payload.reason ?? "tenant_index_safety_rebuild",
        triggerEventType: "tenant_controller_index_refresh_requested",
        idempotencyKey: `accelerator.tenant-index.refresh:${tenant.id}:safety:${slot}`,
      });

      if (!result.duplicate) {
        queued += 1;
      }

      tenantIds.push(tenant.id);
    }

    return {
      queued,
      tenantIds,
      reason: payload.reason ?? "tenant_index_safety_rebuild",
      forceFullRebuild: payload.forceFullRebuild ?? false,
      scopedTenantId: readString(scopedTenantId),
    };
  },
};
