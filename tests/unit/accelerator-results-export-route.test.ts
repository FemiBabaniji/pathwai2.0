import { NextRequest, NextResponse } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildAcceleratorPublishedSnapshot } from "./tenant-portfolio-index.fixtures";

const {
  createServerDocumentEnginesMock,
  createSupabaseDocumentStorageMock,
  generateDocumentMock,
  getDemoAdminClientMock,
  loadPublishedAcceleratorPortalRuntimeByEngagementIdMock,
  readResultsExportRuntimeConfigMock,
  requireAcceleratorReadSlugRequestRoleMock,
} = vi.hoisted(() => ({
  createServerDocumentEnginesMock: vi.fn(),
  createSupabaseDocumentStorageMock: vi.fn(),
  generateDocumentMock: vi.fn(),
  getDemoAdminClientMock: vi.fn(),
  loadPublishedAcceleratorPortalRuntimeByEngagementIdMock: vi.fn(),
  readResultsExportRuntimeConfigMock: vi.fn(),
  requireAcceleratorReadSlugRequestRoleMock: vi.fn(),
}));

vi.mock("@/lib/accelerator/access", () => ({
  requireAcceleratorReadSlugRequestRole: requireAcceleratorReadSlugRequestRoleMock,
}));

vi.mock("@/lib/accelerator/published-runtime", () => ({
  loadPublishedAcceleratorPortalRuntimeByEngagementId: loadPublishedAcceleratorPortalRuntimeByEngagementIdMock,
}));

vi.mock("@/lib/documents/generator", () => ({
  generateDocument: generateDocumentMock,
}));

vi.mock("@/lib/documents/provider-registry.server", () => ({
  createServerDocumentEngines: createServerDocumentEnginesMock,
  readResultsExportRuntimeConfig: readResultsExportRuntimeConfigMock,
  isResultsExportProvider: (value: string) => value === "claude" || value === "manus",
}));

vi.mock("@/lib/documents/storage", () => ({
  createSupabaseDocumentStorage: createSupabaseDocumentStorageMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

function buildRuntime(portalId: string, founderName: string, startupName: string) {
  return {
    publishedSnapshot: buildAcceleratorPublishedSnapshot({
      founderName,
      startupName,
    }),
    portalLedger: null,
    portalId,
  };
}

describe("accelerator results export route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    createServerDocumentEnginesMock.mockReturnValue({});
    createSupabaseDocumentStorageMock.mockReturnValue({});
    readResultsExportRuntimeConfigMock.mockReturnValue({
      availableProviders: { claude: true, manus: false },
      defaultProvider: "claude",
    });
    requireAcceleratorReadSlugRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1", slug: "bfn-uoft" },
        user: { id: "user-1" },
      },
    });
    getDemoAdminClientMock.mockReturnValue({
      storage: {
        from: () => ({
          download: async () => ({
            data: new Blob([new Uint8Array([1, 2, 3])], { type: "application/pdf" }),
            error: null,
          }),
        }),
      },
    });
    generateDocumentMock.mockResolvedValue({
      document: {
        storageBucket: "documents",
        storagePath: "tenant-1/export.pdf",
      },
    });
  });

  it("returns the auth response when the caller is not allowed", async () => {
    requireAcceleratorReadSlugRequestRoleMock.mockResolvedValue({
      success: false,
      response: NextResponse.json({ error: "forbidden" }, { status: 403 }),
    });

    const { POST } = await import("@/app/api/accelerator/results/export/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/results/export", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        provider: "claude",
        documentType: "founder_one_pager_pdf",
        portalIds: ["portal-1"],
        sourceView: "results",
      }),
    }));

    expect(response.status).toBe(403);
    expect(generateDocumentMock).not.toHaveBeenCalled();
  });

  it("rejects unconfigured providers before generation", async () => {
    const { POST } = await import("@/app/api/accelerator/results/export/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/results/export", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        provider: "manus",
        documentType: "founder_one_pager_pdf",
        portalIds: ["portal-1"],
        sourceView: "results",
      }),
    }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: "manus export is not configured.",
    });
  });

  it("preserves selected portal order and returns a combined PDF attachment", async () => {
    loadPublishedAcceleratorPortalRuntimeByEngagementIdMock
      .mockResolvedValueOnce({ data: buildRuntime("portal-2", "Nadia Cho", "Northline Carbon"), error: null })
      .mockResolvedValueOnce({ data: buildRuntime("portal-1", "Naomi Clarke", "Sora Health"), error: null });

    const { POST } = await import("@/app/api/accelerator/results/export/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/results/export", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        provider: "claude",
        documentType: "founder_one_pager_pdf",
        portalIds: ["portal-2", "portal-1"],
        sourceView: "directory",
      }),
    }));

    expect(loadPublishedAcceleratorPortalRuntimeByEngagementIdMock.mock.calls).toEqual([
      [{ db: expect.any(Object), engagementId: "portal-2" }],
      [{ db: expect.any(Object), engagementId: "portal-1" }],
    ]);
    expect(generateDocumentMock).toHaveBeenCalledWith(expect.any(Object), expect.objectContaining({
      provider: "claude",
      metadata: {
        selection: {
          documentType: "founder_one_pager_pdf",
          sourceView: "directory",
          members: [
            { portalId: "portal-2", label: "Nadia Cho - Northline Carbon" },
            { portalId: "portal-1", label: "Naomi Clarke - Sora Health" },
          ],
        },
      },
      payload: expect.objectContaining({
        members: [
          expect.objectContaining({ portalId: "portal-2", memberSlug: "northline-carbon" }),
          expect.objectContaining({ portalId: "portal-1", memberSlug: "sora-health" }),
        ],
      }),
    }));
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-disposition")).toContain("attachment;");
    expect(response.headers.get("content-disposition")).toContain(".pdf");
  });

  it("returns the provider failure message when document generation fails", async () => {
    loadPublishedAcceleratorPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: buildRuntime("portal-1", "Naomi Clarke", "Sora Health"),
      error: null,
    });
    generateDocumentMock.mockRejectedValue(new Error(
      '400 {"type":"error","error":{"type":"invalid_request_error","message":"Your credit balance is too low to access the Anthropic API."}}',
    ));

    const { POST } = await import("@/app/api/accelerator/results/export/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/results/export", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        provider: "claude",
        documentType: "founder_one_pager_pdf",
        portalIds: ["portal-1"],
        sourceView: "results",
      }),
    }));

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toMatchObject({
      error: "Claude export failed: Your credit balance is too low to access the Anthropic API.",
    });
  });

  it("returns 404 when a selected runtime is missing", async () => {
    loadPublishedAcceleratorPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: null,
      error: null,
    });

    const { POST } = await import("@/app/api/accelerator/results/export/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/results/export", {
      method: "POST",
      body: JSON.stringify({
        tenantSlug: "bfn-uoft",
        provider: "claude",
        documentType: "founder_one_pager_pdf",
        portalIds: ["portal-404"],
        sourceView: "results",
      }),
    }));

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({
      error: "Published accelerator runtime not found for portal-404.",
    });
  });
});
