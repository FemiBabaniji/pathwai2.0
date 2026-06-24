import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

const getDemoAdminClientMock = vi.fn();
const resolvePortalAccessFromBoundaryMock = vi.fn();
const resolvePortalRouteRuntimeBoundaryMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/portal/access", () => ({
  resolvePortalAccessFromBoundary: resolvePortalAccessFromBoundaryMock,
}));

vi.mock("@/lib/public-runtime/shared/boundary", () => ({
  resolvePortalRouteRuntimeBoundary: resolvePortalRouteRuntimeBoundaryMock,
}));

describe("portal signature link route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    resolvePortalRouteRuntimeBoundaryMock.mockResolvedValue({
      ok: true,
      boundary: {
        descriptor: { runtimeFamily: "hospitality" },
        engagementId: "eng-1",
        tenantId: "tenant-1",
        canonicalPagePath: "/portal/demo?token=share-token",
        canonicalApiPath: "/api/portal/demo/signature-link?token=share-token",
      },
      response: null,
    });
    resolvePortalAccessFromBoundaryMock.mockResolvedValue({
      ok: true,
      engagement: {
        id: "eng-1",
        tenant_id: "tenant-1",
      },
    });
  });

  it("returns the active agreement signing url from the live envelope", async () => {
    const db = createSupabaseMock((state) => {
      if (state.action === "select" && state.table === "engagements") {
        return {
          data: {
            portal_state: {
              hospitalityLifecycle: {
                recordState: {
                  agreementWorkflow: {
                    envelopeId: "env-1",
                  },
                },
              },
            },
          },
          error: null,
        };
      }

      if (state.action === "select" && state.table === "signature_envelopes") {
        return {
          data: {
            id: "env-1",
            provider: "dropbox_sign",
            status: "sent",
            embed_url: "https://sign.example/embedded",
            download_url: null,
            audit_url: "https://sign.example/audit",
          },
          error: null,
        };
      }

      return { data: null, error: null };
    });
    getDemoAdminClientMock.mockReturnValue(db);

    const { GET } = await import("@/app/api/portal/[slug]/signature-link/route");
    const response = await GET(new NextRequest("http://localhost/api/portal/demo/signature-link?token=share-token"), {
      params: Promise.resolve({ slug: "demo" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      url: "https://sign.example/embedded",
      agreementId: "env-1",
      provider: "dropbox_sign",
      status: "sent",
      auditUrl: "https://sign.example/audit",
    });
  });

  it("returns 409 when no live agreement envelope exists yet", async () => {
    const db = createSupabaseMock((state) => {
      if (state.action === "select" && state.table === "engagements") {
        return {
          data: {
            portal_state: {},
          },
          error: null,
        };
      }

      if (state.action === "select" && state.table === "signature_envelopes") {
        return { data: null, error: null };
      }

      return { data: null, error: null };
    });
    getDemoAdminClientMock.mockReturnValue(db);

    const { GET } = await import("@/app/api/portal/[slug]/signature-link/route");
    const response = await GET(new NextRequest("http://localhost/api/portal/demo/signature-link?token=share-token"), {
      params: Promise.resolve({ slug: "demo" }),
    });

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      error: "No agreement envelope is available yet",
    });
  });
});
