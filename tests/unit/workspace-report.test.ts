import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

const buildWorkspaceOperationsReportMock = vi.fn();

vi.mock("@/lib/operations/monitoring", () => ({
  buildWorkspaceOperationsReport: buildWorkspaceOperationsReportMock,
}));

describe("workspace support report", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    buildWorkspaceOperationsReportMock.mockResolvedValue({
      summary: {
        degradedIntegrations: 0,
        staleIntegrations: 0,
        failedJobs: 0,
        stuckJobs: 0,
        pendingIngestion: 0,
        stalledIngestion: 0,
        failedWebhooks: 0,
        portalPublishFailures: 0,
        unpublishedPortals: 0,
      },
      alerts: [],
    });
  });

  it("reports engagement runtime family from tenant descriptors and keeps hospitality-only fields scoped", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "workspace_settings" && state.action === "select") {
        return {
          data: {
            full_name: "Naomi Clarke",
            company: "CoArray",
            domain: "coarray.com",
            referral: "",
            billing_status: "active",
            billing_plan: "starter",
            billing_interval: "month",
            stripe_customer_id: "cus_123",
            onboarding_started: true,
            onboarding_step: 3,
            onboarding_completed_steps: ["welcome"],
            onboarding_completed_at: null,
            source_setup_engagement_id: null,
            updated_at: "2026-05-07T12:00:00.000Z",
          },
          error: null,
        };
      }

      if (state.table === "workspace_members" && state.action === "select") {
        return { data: [{ user_id: "member-1" }], error: null };
      }

      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [
            {
              id: "eng-hospitality",
              tenant_id: "tenant-hospitality",
              name: "Hospitality Room",
              phase: "proposal",
              source: "manual",
              updated_at: "2026-05-06T12:00:00.000Z",
              portal_state: {
                runtimeFamily: "hospitality",
                publishedAt: "2026-05-05T12:00:00.000Z",
                draft: { currentStage: "discovery" },
                published: { currentStage: "decision" },
              },
            },
            {
              id: "eng-immigration",
              tenant_id: "tenant-immigration",
              name: "Immigration Case",
              phase: "intake",
              source: "manual",
              updated_at: "2026-05-07T09:00:00.000Z",
              portal_state: {
                runtimeFamily: "immigration",
                publishedAt: null,
              },
            },
          ],
          error: null,
        };
      }

      if (state.table === "engagement_integrations" && state.action === "select") {
        return { data: [], error: null };
      }

      if (state.table === "ingestion_queue" && state.action === "select") {
        return { data: [], error: null };
      }

      if (state.table === "engagement_events" && state.action === "select") {
        return { data: [], error: null };
      }

      if (state.table === "tenants" && state.action === "select") {
        return {
          data: [
            {
              id: "tenant-hospitality",
              slug: "hotel-alpha",
              metadata: {
                provisioningType: "hospitality",
                vertical: "hospitality",
              },
              settings: {},
            },
            {
              id: "tenant-immigration",
              slug: "global-bridge",
              metadata: {
                provisioningType: "immigration_workspace",
                vertical: "immigration",
              },
              settings: {},
            },
          ],
          error: null,
        };
      }

      if (state.table === "portal_instances" && state.action === "select") {
        return {
          data: [{ engagement_id: "eng-hospitality" }],
          error: null,
        };
      }

      return { data: [], error: null };
    });

    const { buildWorkspaceSupportReport } = await import("@/lib/support/workspace-report");
    const report = await buildWorkspaceSupportReport(db as never, "owner-1");

    expect(report.engagements).toEqual(expect.arrayContaining([
      expect.objectContaining({
        id: "eng-hospitality",
        runtimeFamily: "hospitality",
        portalStage: "discovery",
        hasPublishedPortal: true,
        hasPendingPortalChanges: true,
      }),
      expect.objectContaining({
        id: "eng-immigration",
        runtimeFamily: "immigration",
        portalStage: null,
        hasPublishedPortal: false,
        hasPendingPortalChanges: false,
      }),
    ]));
    expect(buildWorkspaceOperationsReportMock).toHaveBeenCalledWith(db, "owner-1");
  });
});
