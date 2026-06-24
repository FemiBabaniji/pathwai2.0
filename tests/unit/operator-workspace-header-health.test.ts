// @vitest-environment jsdom

import { createElement } from "react";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { OperatorWorkspaceHeader } from "@/components/dashboard/accelerator/operator-workspace/OperatorWorkspaceHeader";
import type { OperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace";

function buildSnapshot() {
  return {
    tenantId: "tenant-1",
    tenantName: "Tenant One",
    tenantSlug: "tenant-one",
    tenantHostname: null,
    productConfig: {
      presetKey: "bfn_founder_network",
      widgetSetKey: "founder_default",
      intakeMappingProfileKey: "network_default",
      notificationPresetKey: "founder_network",
      publicRouteStyle: "tenant_slug",
    },
    generatedAt: "2026-05-13T12:30:00.000Z",
    analyticsSummary: {
      tenantId: "tenant-1",
      tenantName: "Tenant One",
      generatedAt: "2026-05-13T12:15:00.000Z",
      cohortHealthScore: 82,
      completedPortalCount: 2,
      networkReadyCount: 1,
      staleProfileCount: 1,
      lowSignalProfileCount: 1,
      proposalConfirmRate: 67,
      campaignResponseRate: 50,
      medianTimeToStrongProfileHours: 36,
    },
    records: [
      { status: "needs_attention" },
      { status: "healthy" },
    ],
    reviewTasks: [{ id: "task-1" }],
    campaignSegments: [{ purpose: "stale_profile_nudge" }],
    connectionSummary: {
      health: {
        overallStatus: "needs_attention",
        healthyCount: 1,
        needsAttentionCount: 1,
        pendingAsyncCount: 0,
        blockedCount: 0,
        blockers: [],
        nextStep: "Refresh the stalled tenant index worker.",
      },
      audits: [],
      founderJourneyCoverageCount: 1,
      blockedDeliveryCount: 0,
      pendingFounderResponseCount: 2,
      staleProfileCount: 1,
      lowSignalProfileCount: 1,
    },
    tenantHealthSummary: {
      generatedAt: "2026-05-13T12:25:00.000Z",
      overallStatus: "blocked",
      jobLag: {
        status: "blocked",
        pendingCount: 3,
        overdueCount: 2,
        processingCount: 1,
        stuckCount: 1,
        failedCount: 1,
        deadLetterCount: 0,
        maxLagMinutes: 42,
        maxProcessingMinutes: 25,
        oldestPendingJobName: "accelerator.tenant-index.refresh",
        oldestPendingScheduledFor: "2026-05-13T11:43:00.000Z",
        oldestStuckJobName: "accelerator.document-context.process",
        oldestLockedAt: "2026-05-13T12:00:00.000Z",
      },
      projectionDrift: {
        status: "needs_attention",
        thresholdMinutes: 15,
        projectionGeneratedAt: "2026-05-13T11:45:00.000Z",
        latestPublishedRuntimeUpdatedAt: "2026-05-13T12:20:00.000Z",
        gapMinutes: 35,
        exceededThreshold: true,
        capabilityProjectionGeneratedAt: "2026-05-13T11:50:00.000Z",
        capabilityProjectionIndexGeneratedAt: "2026-05-13T11:45:00.000Z",
        capabilityProjectionLagMinutes: 0,
        analyticsSnapshotGeneratedAt: "2026-05-13T12:15:00.000Z",
        analyticsSnapshotLagMinutes: 0,
      },
      documentIndexing: {
        status: "blocked",
        totalCount: 4,
        readyCount: 2,
        pendingCount: 1,
        processingCount: 0,
        errorCount: 1,
        unsupportedCount: 0,
        stalledCount: 0,
        latestProcessedAt: "2026-05-13T12:10:00.000Z",
        oldestOutstandingAt: "2026-05-13T11:30:00.000Z",
      },
    },
    rolloutSummary: {
      rollout: {
        tenantId: "tenant-1",
        rolloutState: "enabled",
        features: {
          network_health_dashboard: {
            key: "network_health_dashboard",
            enabled: true,
            rolloutState: "enabled",
            source: "default",
            reason: "Enabled in test fixture.",
          },
          operator_recommendation_panel: {
            key: "operator_recommendation_panel",
            enabled: true,
            rolloutState: "enabled",
            source: "default",
            reason: "Enabled in test fixture.",
          },
        },
        experimentControls: [],
        updatedAt: "2026-05-13T12:15:00.000Z",
      },
      automationRules: [],
      health: null,
    },
  } as unknown as OperatorWorkspaceSnapshot;
}

describe("operator workspace header health surface", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("shows tenant health tags in the collapsed system surface", () => {
    const html = renderToStaticMarkup(
      createElement(OperatorWorkspaceHeader, {
        snapshot: buildSnapshot(),
      }),
    );

    expect(html).toContain("Job lag · 1 failure");
    expect(html).toContain("Projection drift · 35m behind");
    expect(html).toContain("Doc indexing · 1 error");
  });

  it("shows detailed lag, drift, and document indexing breakdowns when expanded", async () => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);

    await act(async () => {
      root.render(createElement(OperatorWorkspaceHeader, {
        snapshot: buildSnapshot(),
      }));
    });

    const toggle = Array.from(container.querySelectorAll("button"))
      .find((button) => button.textContent === "Show system") as HTMLButtonElement | undefined;

    await act(async () => {
      toggle?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });

    expect(container.textContent).toContain("Tenant health and staleness");
    expect(container.textContent).toContain("Overdue jobs");
    expect(container.textContent).toContain("Projection gap");
    expect(container.textContent).toContain("Last indexed doc");
    expect(container.textContent).toContain("Background jobs:");
    expect(container.textContent).toContain("Projection drift:");
    expect(container.textContent).toContain("Document indexing:");

    await act(async () => {
      root.unmount();
    });
  });
});
