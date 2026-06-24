import { describe, expect, it, vi } from "vitest";
import { rollupDailyBillingUsage } from "@/lib/billing/usage";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: () => null,
}));

describe("rollupDailyBillingUsage", () => {
  it("aggregates usage metrics and upserts daily rows", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "tenants" && state.action === "select") {
        return { data: [{ id: "tenant-1" }] };
      }

      if (state.table === "engagements" && state.action === "select") {
        const isDailyWindow = state.filters.some((filter) => filter.op === "gte" && filter.column === "created_at");
        if (isDailyWindow) {
          return { data: [{ id: "eng-1" }, { id: "eng-2" }] };
        }

        return { data: [{ id: "eng-1" }, { id: "eng-2" }, { id: "eng-3" }] };
      }

      if (state.table === "document_generation_runs" && state.action === "select") {
        return {
          data: [
            { id: "doc-1", status: "completed" },
            { id: "doc-2", status: "approved" },
            { id: "doc-3", status: "failed" },
          ],
        };
      }

      if (state.table === "engagement_integrations" && state.action === "select") {
        return {
          data: [
            { id: "int-1", is_enabled: true, lifecycle_state: "connected", settings: {} },
            { id: "int-2", is_enabled: true, lifecycle_state: "pending", settings: { connectionStatus: "connected" } },
            { id: "int-3", is_enabled: false, lifecycle_state: "connected", settings: {} },
          ],
        };
      }

      if (state.table === "billing_usage_daily" && state.action === "upsert") {
        return { data: [] };
      }

      return { data: [] };
    });

    const result = await rollupDailyBillingUsage({
      db: db as never,
      usageDate: "2026-04-26",
    });

    expect(result).toMatchObject({
      usageDate: "2026-04-26",
      tenantCount: 1,
      metricCount: 4,
    });

    const upsert = findQuery(db.queries, "billing_usage_daily", "upsert");
    expect(upsert?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({
        tenant_id: "tenant-1",
        usage_date: "2026-04-26",
        metric_key: "engagements_created",
        quantity: 2,
      }),
      expect.objectContaining({
        tenant_id: "tenant-1",
        usage_date: "2026-04-26",
        metric_key: "documents_generated",
        quantity: 2,
      }),
      expect.objectContaining({
        tenant_id: "tenant-1",
        usage_date: "2026-04-26",
        metric_key: "active_engagements",
        quantity: 3,
      }),
      expect.objectContaining({
        tenant_id: "tenant-1",
        usage_date: "2026-04-26",
        metric_key: "connected_sources",
        quantity: 2,
      }),
    ]));
  });
});
