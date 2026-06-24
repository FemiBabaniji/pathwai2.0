import { beforeEach, describe, expect, it, vi } from "vitest";

const requireWorkspaceRoleMock = vi.fn();
const getWorkspaceAdminClientMock = vi.fn();
const buildWorkspaceOperationsReportMock = vi.fn();

vi.mock("@/lib/auth/requireAuth", () => ({
  requireWorkspaceRole: requireWorkspaceRoleMock,
}));

vi.mock("@/lib/workspace-membership", () => ({
  getWorkspaceAdminClient: getWorkspaceAdminClientMock,
}));

vi.mock("@/lib/operations/monitoring", () => ({
  buildWorkspaceOperationsReport: buildWorkspaceOperationsReportMock,
}));

describe("workspace operations route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("returns the workspace operations report for an authenticated workspace member", async () => {
    requireWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        workspaceOwnerId: "owner-1",
        supabase: { tag: "scoped-db" },
      },
    });
    getWorkspaceAdminClientMock.mockResolvedValue({ tag: "admin-db" });
    buildWorkspaceOperationsReportMock.mockResolvedValue({
      summary: {
        degradedIntegrations: 1,
        staleIntegrations: 0,
        failedJobs: 1,
        stuckJobs: 0,
        pendingIngestion: 2,
        stalledIngestion: 1,
        failedWebhooks: 0,
        portalPublishFailures: 1,
        unpublishedPortals: 3,
      },
      monitors: [],
      alerts: [],
    });

    const { GET } = await import("@/app/api/workspace/operations/route");
    const response = await GET();
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(buildWorkspaceOperationsReportMock).toHaveBeenCalledWith({ tag: "admin-db" }, "owner-1");
    expect(json.operations.summary.failedJobs).toBe(1);
  });
});
