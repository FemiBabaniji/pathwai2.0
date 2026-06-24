import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requirePlatformAdminRequestMock = vi.fn();

vi.mock("@/lib/platform-admin", () => ({
  requirePlatformAdminRequest: requirePlatformAdminRequestMock,
}));

describe("admin support workspace route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    requirePlatformAdminRequestMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "admin-1" },
        employeeEmail: "ops@coarray.com",
      },
    });
  });

  it("rejects lookups without a query", async () => {
    const { GET } = await import("../../src/app/api/admin/support/workspace/route");
    const request = new NextRequest("http://localhost/api/admin/support/workspace");
    const response = await GET(request);
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.error).toBe("lookup is required");
  });

  it("returns the upstream auth failure for non-admin callers", async () => {
    requirePlatformAdminRequestMock.mockResolvedValue({
      success: false,
      response: Response.json({ error: "Forbidden" }, { status: 403 }),
    });

    const { GET } = await import("../../src/app/api/admin/support/workspace/route");
    const request = new NextRequest("http://localhost/api/admin/support/workspace?lookup=tenant-1");
    const response = await GET(request);

    expect(response.status).toBe(403);
  });

  it("rejects unknown POST actions", async () => {
    const { POST } = await import("../../src/app/api/admin/support/workspace/route");
    const request = new NextRequest("http://localhost/api/admin/support/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "unknown" }),
    });
    const response = await POST(request);
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(typeof json.error).toBe("string");
    expect(json.error.length).toBeGreaterThan(0);
  });
});
