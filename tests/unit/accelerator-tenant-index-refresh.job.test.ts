import { describe, expect, it } from "vitest";
import { findQuery } from "../helpers/supabase";
import {
  buildAcceleratorPublishedSnapshot,
  buildEngagementRow,
  buildTenantIndexFixture,
  createTenantIndexDb,
} from "./tenant-portfolio-index.fixtures";

describe("accelerator tenant index jobs", () => {
  it("refreshes the tenant index projection from published portals and queues a match recompute", async () => {
    const db = createTenantIndexDb(buildTenantIndexFixture({
      engagements: [
        buildEngagementRow({
          id: "portal-1",
          slug: "sora-health",
          name: "Sora Health",
          updatedAt: "2026-05-04T10:00:00.000Z",
          portalState: buildAcceleratorPublishedSnapshot({
            startupName: "Sora Health",
            founderName: "Sora Kim",
          }),
        }),
      ],
    }));

    const { acceleratorTenantIndexRefreshJob } = await import("@/jobs/accelerator-tenant-index-refresh");
    const result = await acceleratorTenantIndexRefreshJob.handler({
      db: db as never,
      job: {
        id: "job-refresh-1",
        jobName: "accelerator.tenant-index.refresh",
        payload: {
          tenantId: "tenant-1",
          portalId: "portal-1",
          reason: "founder_portal_updated",
          triggerEventType: "founder_portal_updated",
        },
        tenantId: "tenant-1",
        attempts: 1,
        maxAttempts: 4,
        scheduledFor: "2026-05-04T10:05:00.000Z",
        lockedBy: null,
        idempotencyKey: "refresh:event-1",
        status: "processing",
        errorMessage: null,
      },
      workerId: "worker-1",
      now: new Date("2026-05-04T10:05:00.000Z"),
    });

    expect(result).toMatchObject({
      tenantId: "tenant-1",
      recordCount: 1,
      queuedFounderHistoryRefresh: true,
    });

    expect(findQuery(db.queries, "accelerator_tenant_index_projections", "upsert")?.values).toMatchObject({
      tenant_id: "tenant-1",
      tenant_slug: "bfn-uoft",
      record_count: 1,
      last_refresh_reason: "founder_portal_updated",
      last_trigger_event_type: "founder_portal_updated",
      last_portal_id: "portal-1",
    });

    expect(findQuery(db.queries, "background_jobs", "insert", (query) => (
      (query.values as Record<string, unknown>).job_type === "accelerator.founder-history.refresh"
    ))?.values).toMatchObject({
      job_type: "accelerator.founder-history.refresh",
      tenant_id: "tenant-1",
      payload: expect.objectContaining({
        tenantId: "tenant-1",
        reason: "founder_portal_updated",
      }),
    });
  });

  it("safety rebuild queues tenant refresh work through the shared queue foundation", async () => {
    const db = createTenantIndexDb(buildTenantIndexFixture());

    const { acceleratorTenantIndexSafetyRebuildJob } = await import("@/jobs/accelerator-tenant-index-safety-rebuild");
    const result = await acceleratorTenantIndexSafetyRebuildJob.handler({
      db: db as never,
      job: {
        id: "job-safety-1",
        jobName: "accelerator.tenant-index.safety-rebuild",
        payload: {
          reason: "tenant_index_safety_rebuild",
          forceFullRebuild: true,
        },
        tenantId: null,
        attempts: 1,
        maxAttempts: 4,
        scheduledFor: "2026-05-04T12:00:00.000Z",
        lockedBy: null,
        idempotencyKey: "cron:accelerator.tenant-index.safety-rebuild:2026-05-04T12:00:00.000Z",
        status: "processing",
        errorMessage: null,
      },
      workerId: "worker-2",
      now: new Date("2026-05-04T12:00:00.000Z"),
    });

    expect(result).toMatchObject({
      queued: 1,
      tenantIds: ["tenant-1"],
      forceFullRebuild: true,
    });

    expect(findQuery(db.queries, "background_jobs", "insert", (query) => (
      (query.values as Record<string, unknown>).job_type === "accelerator.tenant-index.refresh"
    ))?.values).toMatchObject({
      job_type: "accelerator.tenant-index.refresh",
      tenant_id: "tenant-1",
      payload: expect.objectContaining({
        tenantId: "tenant-1",
        reason: "tenant_index_safety_rebuild",
        triggerEventType: "tenant_controller_index_refresh_requested",
      }),
    });
  });
});
