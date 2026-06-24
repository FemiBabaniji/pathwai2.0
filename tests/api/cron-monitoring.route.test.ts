import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getDemoAdminClientMock = vi.fn();
const syncAllIntegrationsMock = vi.fn();
const recordOperationRunMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/integrations/sync", () => ({
  syncAllIntegrations: syncAllIntegrationsMock,
}));

vi.mock("@/lib/operations/monitoring", () => ({
  recordOperationRun: recordOperationRunMock,
}));

describe("cron monitoring routes", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.CRON_SECRET = "secret";
  });

  it("records a failed sync run when sync-integrations returns errors", async () => {
    getDemoAdminClientMock.mockReturnValue({ tag: "admin-db" });
    syncAllIntegrationsMock.mockResolvedValue({
      synced: 2,
      errors: ["provider timeout"],
      results: [],
    });

    const { GET } = await import("@/app/api/cron/sync-integrations/route");
    const response = await GET(new NextRequest("http://localhost/api/cron/sync-integrations", {
      headers: { Authorization: "Bearer secret" },
    }));

    expect(response.status).toBe(200);
    expect(recordOperationRunMock).toHaveBeenCalledWith({ tag: "admin-db" }, expect.objectContaining({
      operationType: "sync_integrations",
      status: "failed",
    }));
  });
});
