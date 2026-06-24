import { afterEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";
import { loadOperatorWorkspaceTenantHealthSummary } from "@/lib/accelerator/operator-workspace/tenant-health";

describe("operator workspace tenant health", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("summarizes job lag, projection drift, and document indexing health for operators", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-13T12:30:00.000Z"));

    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_tenant_index_projections" && state.action === "select") {
        return {
          data: {
            tenant_id: "tenant-1",
            tenant_slug: "tenant-one",
            tenant_name: "Tenant One",
            source: "controller_projection",
            generated_at: "2026-05-13T11:45:00.000Z",
            projection_json_light: {
              tenant: {
                id: "tenant-1",
                slug: "tenant-one",
                name: "Tenant One",
                hostname: null,
              },
              generatedAt: "2026-05-13T11:45:00.000Z",
              source: "controller_projection",
              records: [],
              recordCount: 0,
            },
          },
          error: null,
        };
      }

      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [
            {
              updated_at: "2026-05-13T12:20:00.000Z",
              published_runtime_updated_at: "2026-05-13T12:20:00.000Z",
            },
          ],
          error: null,
        };
      }

      if (state.table === "background_jobs" && state.action === "select") {
        return {
          data: [
            {
              job_type: "accelerator.tenant-index.refresh",
              status: "pending",
              scheduled_for: "2026-05-13T11:40:00.000Z",
              locked_at: null,
            },
            {
              job_type: "accelerator.document-context.process",
              status: "processing",
              scheduled_for: "2026-05-13T12:00:00.000Z",
              locked_at: "2026-05-13T12:05:00.000Z",
            },
            {
              job_type: "accelerator.records.projection.refresh",
              status: "dead_letter",
              scheduled_for: "2026-05-13T11:55:00.000Z",
              locked_at: null,
            },
          ],
          error: null,
        };
      }

      if (state.table === "accelerator_document_contexts" && state.action === "select") {
        return {
          data: [
            {
              processing_status: "ready",
              processed_at: "2026-05-13T12:10:00.000Z",
              uploaded_at: "2026-05-13T11:00:00.000Z",
              created_at: "2026-05-13T11:00:00.000Z",
              updated_at: "2026-05-13T12:10:00.000Z",
            },
            {
              processing_status: "pending",
              processed_at: null,
              uploaded_at: "2026-05-13T11:50:00.000Z",
              created_at: "2026-05-13T11:50:00.000Z",
              updated_at: "2026-05-13T11:50:00.000Z",
            },
            {
              processing_status: "error",
              processed_at: null,
              uploaded_at: "2026-05-13T11:30:00.000Z",
              created_at: "2026-05-13T11:30:00.000Z",
              updated_at: "2026-05-13T12:00:00.000Z",
            },
          ],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const summary = await loadOperatorWorkspaceTenantHealthSummary({
      db: db as never,
      tenantId: "tenant-1",
      capabilityProjectionGeneratedAt: "2026-05-13T11:47:00.000Z",
      capabilityProjectionIndexGeneratedAt: "2026-05-13T11:45:00.000Z",
      analyticsSnapshotGeneratedAt: "2026-05-13T12:15:00.000Z",
    });

    expect(summary).toEqual(expect.objectContaining({
      overallStatus: "blocked",
      jobLag: expect.objectContaining({
        status: "blocked",
        overdueCount: 1,
        processingCount: 1,
        stuckCount: 1,
        deadLetterCount: 1,
        maxLagMinutes: 50,
        oldestPendingJobName: "accelerator.tenant-index.refresh",
      }),
      projectionDrift: expect.objectContaining({
        status: "needs_attention",
        projectionGeneratedAt: "2026-05-13T11:45:00.000Z",
        latestPublishedRuntimeUpdatedAt: "2026-05-13T12:20:00.000Z",
        gapMinutes: 35,
        exceededThreshold: true,
      }),
      documentIndexing: expect.objectContaining({
        status: "blocked",
        totalCount: 3,
        readyCount: 1,
        pendingCount: 1,
        errorCount: 1,
        latestProcessedAt: "2026-05-13T12:10:00.000Z",
        oldestOutstandingAt: "2026-05-13T11:30:00.000Z",
      }),
    }));
  });
});
