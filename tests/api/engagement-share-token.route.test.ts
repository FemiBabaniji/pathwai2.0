import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildAcceleratorPublishedSnapshot } from "../unit/tenant-portfolio-index.fixtures";
import { createSupabaseMock } from "../helpers/supabase";

const requireAuthMock = vi.fn();
const loadAcceleratorAdminSettingsForTenantMock = vi.fn();
const getDemoAdminClientMock = vi.fn();
const loadPortalRuntimeDescriptorForTenantIdMock = vi.fn();

vi.mock("@/lib/auth/requireAuth", () => ({
  requireAuth: requireAuthMock,
}));

vi.mock("@/lib/accelerator/admin-settings", () => ({
  loadAcceleratorAdminSettingsForTenant: loadAcceleratorAdminSettingsForTenantMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/portal/runtime-family", async () => {
  const actual = await vi.importActual<typeof import("@/lib/portal/runtime-family")>("@/lib/portal/runtime-family");
  return {
    ...actual,
    loadPortalRuntimeDescriptorForTenantId: loadPortalRuntimeDescriptorForTenantIdMock,
  };
});

describe("engagement share token route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    getDemoAdminClientMock.mockReturnValue(null);
    loadAcceleratorAdminSettingsForTenantMock.mockResolvedValue({
      allowPublicProfiles: false,
    });
    loadPortalRuntimeDescriptorForTenantIdMock.mockResolvedValue({
      data: { runtimeFamily: "accelerator" },
      error: null,
    });
  });

  it("blocks accelerator share-token reads when public profiles are disabled", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            slug: "atlas-health",
            name: "Atlas Health",
            tenant_id: "tenant-1",
            portal_state: buildAcceleratorPublishedSnapshot({
              startupName: "Atlas Health",
              founderName: "Alicia Stone",
            }),
            share_token: "share-token-1",
            share_token_expires_at: null,
            share_token_revoked_at: null,
          },
          error: null,
        };
      }

      return { data: null, error: null };
    });

    requireAuthMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        supabase,
      },
    });

    const { GET } = await import("@/app/api/engagements/[id]/share-token/route");
    const response = await GET(
      new NextRequest("http://localhost/api/engagements/eng-1/share-token"),
      { params: Promise.resolve({ id: "eng-1" }) },
    );

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({
      error: "Public accelerator profiles are disabled for this program.",
    });
  });

  it("blocks accelerator share-token regeneration when public profiles are disabled", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            slug: "atlas-health",
            name: "Atlas Health",
            tenant_id: "tenant-1",
            portal_state: buildAcceleratorPublishedSnapshot({
              startupName: "Atlas Health",
              founderName: "Alicia Stone",
            }),
            share_token: "share-token-1",
          },
          error: null,
        };
      }

      return { data: null, error: null };
    });

    requireAuthMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        supabase,
      },
    });

    const { POST } = await import("@/app/api/engagements/[id]/share-token/route");
    const response = await POST(
      new NextRequest("http://localhost/api/engagements/eng-1/share-token", {
        method: "POST",
        body: JSON.stringify({ expiresInDays: 30 }),
      }),
      { params: Promise.resolve({ id: "eng-1" }) },
    );

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({
      error: "Public accelerator profiles are disabled for this program.",
    });
  });

  it("returns accelerator share links on the accelerator namespace", async () => {
    loadAcceleratorAdminSettingsForTenantMock.mockResolvedValue({
      allowPublicProfiles: true,
    });
    loadPortalRuntimeDescriptorForTenantIdMock.mockResolvedValue({
      data: { runtimeFamily: "accelerator" },
      error: null,
    });

    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            slug: "atlas-health",
            name: "Atlas Health",
            tenant_id: "tenant-1",
            portal_state: {
              ...buildAcceleratorPublishedSnapshot({
                startupName: "Atlas Health",
                founderName: "Alicia Stone",
              }),
              runtimeFamily: "accelerator",
            },
            share_token: "share-token-1",
            share_token_expires_at: null,
            share_token_revoked_at: null,
          },
          error: null,
        };
      }
      return { data: null, error: null };
    });

    requireAuthMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        supabase,
      },
    });

    const { GET } = await import("@/app/api/engagements/[id]/share-token/route");
    const response = await GET(
      new NextRequest("http://localhost/api/engagements/eng-1/share-token"),
      { params: Promise.resolve({ id: "eng-1" }) },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      portalUrl: "/t/portal/atlas-health?token=share-token-1",
    });
  });

  it("returns immigration share links on the immigration namespace", async () => {
    loadAcceleratorAdminSettingsForTenantMock.mockResolvedValue({
      allowPublicProfiles: true,
    });
    loadPortalRuntimeDescriptorForTenantIdMock.mockResolvedValue({
      data: { runtimeFamily: "immigration" },
      error: null,
    });

    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            slug: "case-review",
            name: "Case Review",
            tenant_id: "tenant-1",
            portal_state: {
              ...buildAcceleratorPublishedSnapshot({
                startupName: "Case Review",
                founderName: "Alicia Stone",
              }),
              runtimeFamily: "immigration",
            },
            share_token: "share-token-1",
            share_token_expires_at: null,
            share_token_revoked_at: null,
          },
          error: null,
        };
      }
      return { data: null, error: null };
    });

    requireAuthMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        supabase,
      },
    });

    const { GET } = await import("@/app/api/engagements/[id]/share-token/route");
    const response = await GET(
      new NextRequest("http://localhost/api/engagements/eng-1/share-token"),
      { params: Promise.resolve({ id: "eng-1" }) },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      portalUrl: "/i/portal/case-review?token=share-token-1",
    });
  });
});
