import { describe, expect, it } from "vitest";
import { buildDefaultAcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import { buildMultiFounderTenantIndexFixture } from "./tenant-controller-capabilities.fixtures";
import {
  buildTenantIndexFixture,
  createTenantIndexDb,
} from "./tenant-portfolio-index.fixtures";
import { findQuery } from "../helpers/supabase";

describe("accelerator tenant matches recompute job", () => {
  it("persists durable match, insight, and recommendation outputs from the tenant-controller builders", async () => {
    const index = buildMultiFounderTenantIndexFixture();
    const projectionIndex = {
      ...index,
      records: index.records.map((record) => ({
        ...record,
        rawDataPack: null,
      })),
    };
    const defaults = buildDefaultAcceleratorAdminSettings(index.tenant.name);
    const fixture = buildTenantIndexFixture({
      projection: {
        tenant_id: "tenant-1",
        tenant_slug: index.tenant.slug,
        tenant_name: index.tenant.name,
        tenant_hostname: index.tenant.hostname,
        source: "controller_projection" as const,
        record_count: projectionIndex.recordCount,
        projection_json: projectionIndex,
        generated_at: projectionIndex.generatedAt,
        refreshed_at: projectionIndex.generatedAt,
      },
    });
    fixture.tenant = {
      ...fixture.tenant,
      settings: {
        acceleratorAdmin: {
          ...defaults,
          completionThreshold: 50,
          profileRequirements: {
            founderIdentity: "optional",
            founderSnapshot: "optional",
            ventureSummary: "optional",
            documents: "optional",
            links: "optional",
            tractionMetrics: "optional",
          },
        },
      },
    } as typeof fixture.tenant;
    const db = createTenantIndexDb(fixture);

    const { acceleratorTenantMatchesRecomputeJob } = await import("@/jobs/accelerator-tenant-matches-recompute");
    const result = await acceleratorTenantMatchesRecomputeJob.handler({
      db: db as never,
      job: {
        id: "job-matches-1",
        jobName: "accelerator.tenant-matches.recompute",
        payload: {
          tenantId: "tenant-1",
          reason: "tenant_index_refreshed",
          indexGeneratedAt: index.generatedAt,
        },
        tenantId: "tenant-1",
        attempts: 1,
        maxAttempts: 4,
        scheduledFor: "2026-04-30T18:00:00.000Z",
        lockedBy: null,
        idempotencyKey: "matches:tenant-1:index-1",
        status: "processing",
        errorMessage: null,
      },
      workerId: "worker-1",
      now: new Date("2026-04-30T18:00:00.000Z"),
    });

    expect(result).not.toBeNull();
    expect(result).toMatchObject({
      tenantId: "tenant-1",
      recordCount: index.recordCount,
    });
    if (!result) {
      throw new Error("Expected recompute result");
    }
    const normalizedResult = result as {
      matchEdgeCount: number;
      recommendationCount: number;
    };
    expect(normalizedResult.matchEdgeCount > 0).toBe(true);
    expect(normalizedResult.recommendationCount > 0).toBe(true);

    const projectionUpsert = findQuery(
      db.queries,
      "accelerator_tenant_capability_projections",
      "upsert",
    );
    expect(projectionUpsert?.values).toMatchObject({
      tenant_id: "tenant-1",
      record_count: index.recordCount,
      last_reason: "tenant_index_refreshed",
    });
    expect(Array.isArray((projectionUpsert?.values as Record<string, unknown>)?.match_edges_json)).toBe(true);
    expect(Array.isArray((projectionUpsert?.values as Record<string, unknown>)?.insights_json)).toBe(true);
    expect(Array.isArray((projectionUpsert?.values as Record<string, unknown>)?.recommendations_json)).toBe(true);
    expect(findQuery(
      db.queries,
      "background_jobs",
      "insert",
      (query) => (query.values as Record<string, unknown>).job_type === "accelerator.analytics-health.refresh",
    )?.values).toMatchObject({
      tenant_id: "tenant-1",
      payload: {
        tenantId: "tenant-1",
        portalId: null,
        reason: "tenant_index_refreshed",
        triggerEventType: "tenant_controller_matches_recomputed",
      },
    });
  });
});
