import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import { buildSuperAdminPortalAppFactoryTestRun } from "@/lib/accelerator/platform/super-admin-portal-app-test-route";

describe("accelerator superadmin app factory test route", () => {
  it("creates a tenant-design-app local harness dry run without production-ready claims", async () => {
    const run = await buildSuperAdminPortalAppFactoryTestRun({
      generatedAt: "2026-05-17T12:00:00.000Z",
      tenantName: "Route Test Tenant",
      selectedUserIds: ["member-1"],
    });

    expect(run.mode).toBe("local_harness");
    expect(run.runtimeMode).toBe("local_harness");
    expect(run.productionReady).toBe(false);
    expect(run.navigation.superAdminUrl).toContain("/admin/accelerator/solutions");
    expect(run.navigation.solutionDesignUrl).toContain(run.solutionDesign.solutionSlug);
    expect(run.requestedFlow).toEqual([
      "go_to_superadmin_solutions_page",
      "create_demo_tenant_local_harness",
      "build_portal_design",
      "generate_local_harness_app_preview",
    ]);
    expect(run.solutionDesign.selectedWidgetIds).toEqual([
      "announcements_feed",
      "tasks_list",
      "media_kit",
    ]);
    expect(run.generatedApp.portalApp.hierarchy.blockCount).toBe(3);
    expect(run.generatedApp.localHarnessOutputs).toMatchObject({
      runtimeMode: "local_harness",
      productionReady: false,
    });
    expect(run.generatedApp.localHarnessOutputs.persistedCounts).toEqual({
      artifacts: 1,
      memberAccessJobs: 3,
      memberIntakeRequests: 0,
      memberSetupSessions: 1,
      sharedWidgetSyncJobs: 1,
    });
    expect(run.generatedApp.archivePromotion.archive.archiveKind).toBe("zip_object_store_bundle");
    expect(run.generatedApp.archivePromotion.archive.objectStoreKey).toContain(".zip");
    expect(run.generatedApp.activityNegationAudit.blockingWeaknesses.map((weakness) => weakness.id))
      .not.toContain("no_physical_zip_artifact");
    expect(run.localHarnessPersistenceProof).toMatchObject({
      runtimeMode: "local_harness",
      productionReady: false,
    });
    expect(run.localHarnessPersistenceProof.appArtifacts[0]).toMatchObject({
      archiveKind: "zip_object_store_bundle",
      storageStatus: "stored",
      archiveMediaType: "application/zip",
      objectStoreKey: expect.stringContaining("accelerator/portal-apps/"),
    });
    expect(run.localHarnessPersistenceProof.memberAccessJobs.map((job) => job.jobKind)).toEqual([
      "invite",
      "membership",
      "relationship_tuple",
    ]);
    expect(run.localHarnessPersistenceProof.sharedWidgetSyncJobs[0]).toMatchObject({
      widgetId: "announcements_feed",
      status: "pending",
    });
    expect(run.temporalPlan.activities).toContain("promote_portal_app_archive_to_object_store");
    expect(run.temporalPlan.activities).toContain("verify_portal_app_archive_from_object_store");
    expect(run.temporalPlan.activities).toContain("persist_portal_app_artifact");
    expect(run.temporalPlan.activities).toContain("activate_portal_member_access");
    expect(run.temporalPlan.activities).toContain("queue_portal_member_setup");
  });

  it("keeps the JSON dev route closed unless explicitly enabled", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("ENABLE_ACCELERATOR_DEV_ROUTES", "");
    try {
      const { GET } = await import("@/app/api/dev/accelerator/superadmin-app-factory/route");

      const response = await GET(new NextRequest("http://localhost/api/dev/accelerator/superadmin-app-factory"));
      const json = await response.json();

      expect(response.status).toBe(404);
      expect(json).toEqual({ error: "Not found." });
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("does not expose the dev route in production even when the old enable flag is set", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ENABLE_ACCELERATOR_DEV_ROUTES", "true");
    try {
      const { GET } = await import("@/app/api/dev/accelerator/superadmin-app-factory/route");

      const response = await GET(new NextRequest("http://localhost/api/dev/accelerator/superadmin-app-factory"));
      const json = await response.json();

      expect(response.status).toBe(404);
      expect(json).toEqual({ error: "Not found." });
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
