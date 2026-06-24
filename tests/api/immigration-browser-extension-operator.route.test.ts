import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requireTenantRequestRoleMock,
  getTenantCrudDbMock,
  loadTenantPortalMock,
  startImmigrationBrowserExtensionPairingMock,
} = vi.hoisted(() => ({
  requireTenantRequestRoleMock: vi.fn(),
  getTenantCrudDbMock: vi.fn(),
  loadTenantPortalMock: vi.fn(),
  startImmigrationBrowserExtensionPairingMock: vi.fn(),
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/tenant/crud", () => ({
  getTenantCrudDb: getTenantCrudDbMock,
  loadTenantPortal: loadTenantPortalMock,
}));

vi.mock("@/lib/immigration/browser-extension/service", () => ({
  startImmigrationBrowserExtensionPairing: startImmigrationBrowserExtensionPairingMock,
}));

describe("immigration browser extension operator pairing route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1" },
        user: { id: "user-1", email: "consultant@example.com" },
      },
    });
    getTenantCrudDbMock.mockReturnValue({ ok: true });
    loadTenantPortalMock.mockResolvedValue({ id: "portal-1" });
  });

  it("starts a case-bound browser extension pairing session", async () => {
    startImmigrationBrowserExtensionPairingMock.mockResolvedValue({
      pairingCode: "PAIR1234",
      pairingExpiresAt: "2026-05-08T12:10:00.000Z",
    });

    const { POST } = await import("@/app/api/immigration/operator-workspace/[portalId]/browser-extension/pair/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/operator-workspace/portal-1/browser-extension/pair", {
      method: "POST",
    }), {
      params: Promise.resolve({ portalId: "portal-1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      pairingCode: "PAIR1234",
      pairingExpiresAt: "2026-05-08T12:10:00.000Z",
    });
  });

  it("returns an error when pairing cannot start", async () => {
    startImmigrationBrowserExtensionPairingMock.mockRejectedValue(new Error("Operator access is required."));

    const { POST } = await import("@/app/api/immigration/operator-workspace/[portalId]/browser-extension/pair/route");
    const response = await POST(new NextRequest("http://localhost/api/immigration/operator-workspace/portal-1/browser-extension/pair", {
      method: "POST",
    }), {
      params: Promise.resolve({ portalId: "portal-1" }),
    });

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: "Operator access is required.",
    });
  });
});
