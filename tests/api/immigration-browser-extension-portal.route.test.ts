import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  loadAuthorizedPortalDocumentGenerationStateMock,
  loadImmigrationBrowserExtensionPortalStatusMock,
} = vi.hoisted(() => ({
  loadAuthorizedPortalDocumentGenerationStateMock: vi.fn(),
  loadImmigrationBrowserExtensionPortalStatusMock: vi.fn(),
}));

vi.mock("@/lib/public-runtime/immigration/operator-document-generation-auth", () => ({
  loadAuthorizedPortalDocumentGenerationState: loadAuthorizedPortalDocumentGenerationStateMock,
}));

vi.mock("@/lib/immigration/browser-extension/service", () => ({
  loadImmigrationBrowserExtensionPortalStatus: loadImmigrationBrowserExtensionPortalStatusMock,
}));

describe("immigration browser extension portal status route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    loadAuthorizedPortalDocumentGenerationStateMock.mockResolvedValue({
      ok: true,
      state: {
        db: { ok: true },
        portalId: "portal-1",
        tenantId: "tenant-1",
      },
    });
  });

  it("returns idle when no active Chrome session exists for the case", async () => {
    loadImmigrationBrowserExtensionPortalStatusMock.mockResolvedValue({ state: "idle" });

    const { GET } = await import("@/app/api/i/portal/[slug]/browser-extension-status/route");
    const response = await GET(new NextRequest("http://localhost/api/i/portal/priya/browser-extension-status"), {
      params: Promise.resolve({ slug: "priya" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ state: "idle" });
  });

  it("returns the active session summary when Chrome is already paired", async () => {
    loadImmigrationBrowserExtensionPortalStatusMock.mockResolvedValue({
      state: "active",
      sessionExpiresAt: "2026-05-16T12:00:00.000Z",
      pairedAt: "2026-05-09T12:00:00.000Z",
      pairingCodeDisplay: "3E58 1C55",
      caseDisplayName: "Priya Singh Immigration Workspace",
      streamLabel: "Federal Skilled Worker",
      browserLabel: "Chrome on Mac",
      clientLabel: "Work laptop",
    });

    const { GET } = await import("@/app/api/i/portal/[slug]/browser-extension-status/route");
    const response = await GET(new NextRequest("http://localhost/api/i/portal/priya/browser-extension-status"), {
      params: Promise.resolve({ slug: "priya" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      state: "active",
      pairingCodeDisplay: "3E58 1C55",
      browserLabel: "Chrome on Mac",
    });
  });
});
