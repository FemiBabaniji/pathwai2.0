import { describe, expect, it } from "vitest";
import {
  buildStaleProfileSignals,
  loadPersistedStaleProfileSignals,
  persistStaleProfileSignals,
} from "@/lib/accelerator/background-jobs/stale-profile-signals";
import { buildTenantCapabilityFixtureIndex, buildTenantCapabilityRecord } from "./tenant-controller-capabilities.fixtures";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

describe("accelerator stale profile signals", () => {
  it("builds deterministic stale and current signals from tenant index records", () => {
    const index = buildTenantCapabilityFixtureIndex([
      buildTenantCapabilityRecord({
        portalId: "portal-stale",
        portalSlug: "stale-health",
        startupName: "Stale Health",
        founderName: "Sam North",
        founderEmail: "sam@stale.example.com",
        openTo: [],
        supportAreas: [],
        updatedAt: "2026-01-01T12:00:00.000Z",
      }),
      buildTenantCapabilityRecord({
        portalId: "portal-current",
        portalSlug: "current-care",
        startupName: "Current Care",
        founderName: "Casey Vale",
        founderEmail: "casey@current.example.com",
        openTo: ["Investors"],
        supportAreas: ["Fundraising"],
        updatedAt: "2026-05-01T12:00:00.000Z",
      }),
    ]);

    const signals = buildStaleProfileSignals({
      index,
      now: new Date("2026-05-12T12:00:00.000Z"),
      generatedAt: "2026-05-12T12:00:00.000Z",
    });

    expect(signals[0]).toMatchObject({
      portalId: "portal-stale",
      status: "stale",
      severity: "high",
      targetWidgetId: "open_to",
    });
    expect(signals[1]).toMatchObject({
      portalId: "portal-current",
      status: "current",
      severity: "low",
    });
  });

  it("persists and reloads durable stale-profile rows", async () => {
    const signals = [
      {
        tenantId: "tenant-1",
        portalId: "portal-stale",
        portalSlug: "stale-health",
        founderName: "Sam North",
        founderEmail: "sam@stale.example.com",
        startupName: "Stale Health",
        status: "stale" as const,
        severity: "high" as const,
        targetWidgetId: "open_to" as const,
        summary: "Stale Health has stale networking profile signals (120 days since the last meaningful update).",
        rationale: "Refresh founder positioning, recent traction, or current asks so search and matching stay accurate.",
        lastActivityAt: "2026-01-01T12:00:00.000Z",
        staleSince: "2026-01-01T12:00:00.000Z",
        staleDays: 120,
        generatedAt: "2026-05-12T12:00:00.000Z",
        detectedAt: "2026-05-12T12:00:00.000Z",
        metadata: {
          readinessScore: 35,
        },
        lastReason: null,
        lastTriggerEventType: null,
      },
    ];
    let storedRows: Record<string, unknown>[] = [];

    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_stale_profile_signals" && state.action === "upsert") {
        storedRows = state.values as Record<string, unknown>[];
        return { data: null, error: null };
      }

      if (state.table === "accelerator_stale_profile_signals" && state.action === "select") {
        return { data: storedRows, error: null };
      }

      return { data: null, error: null };
    });

    const persisted = await persistStaleProfileSignals({
      db: db as never,
      tenantId: "tenant-1",
      signals,
      reason: "tenant_index_refreshed",
      triggerEventType: "tenant_controller_index_refresh_requested",
    });

    expect(persisted).toMatchObject({
      staleCount: 1,
      currentCount: 0,
    });
    expect(findQuery(db.queries, "accelerator_stale_profile_signals", "upsert")?.values).toEqual(expect.arrayContaining([
      expect.objectContaining({
        tenant_id: "tenant-1",
        portal_id: "portal-stale",
        status: "stale",
      }),
    ]));

    const loaded = await loadPersistedStaleProfileSignals({
      db: db as never,
      tenantId: "tenant-1",
    });

    expect(loaded).toEqual([
      expect.objectContaining({
        portalId: "portal-stale",
        status: "stale",
        severity: "high",
      }),
    ]);
  });
});
