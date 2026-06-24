import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildAcceleratorPublishedSnapshot } from "./tenant-portfolio-index.fixtures";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const {
  getDemoAdminClientMock,
  isBfnDemoAdminGateEnabledMock,
  loadAcceleratorAdminSettingsForTenantMock,
  loadAcceleratorPortalIntakeReviewByPortalIdMock,
  loadAcceleratorNetworkDirectoryContextMock,
  loadClaimedPortalOwnershipsMock,
  loadPublishedAcceleratorPortalRuntimeByEngagementIdMock,
  loadPublishedImmigrationPortalRuntimeByEngagementIdMock,
  loadPortalRuntimeDescriptorForTenantIdMock,
  optionalAuthMock,
  resolveBfnDemoAdminPageContextMock,
  resolveTenantByHostnameMock,
  resolveTenantMembershipMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  isBfnDemoAdminGateEnabledMock: vi.fn(),
  loadAcceleratorAdminSettingsForTenantMock: vi.fn(),
  loadAcceleratorPortalIntakeReviewByPortalIdMock: vi.fn(),
  loadAcceleratorNetworkDirectoryContextMock: vi.fn(),
  loadClaimedPortalOwnershipsMock: vi.fn(),
  loadPublishedAcceleratorPortalRuntimeByEngagementIdMock: vi.fn(),
  loadPublishedImmigrationPortalRuntimeByEngagementIdMock: vi.fn(),
  loadPortalRuntimeDescriptorForTenantIdMock: vi.fn(),
  optionalAuthMock: vi.fn(),
  resolveBfnDemoAdminPageContextMock: vi.fn(),
  resolveTenantByHostnameMock: vi.fn(),
  resolveTenantMembershipMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/accelerator/admin-settings", () => ({
  loadAcceleratorAdminSettingsForTenant: loadAcceleratorAdminSettingsForTenantMock,
}));

vi.mock("@/lib/accelerator/bfn/demo-admin-access", () => ({
  isBfnDemoAdminGateEnabled: isBfnDemoAdminGateEnabledMock,
  resolveBfnDemoAdminPageContext: resolveBfnDemoAdminPageContextMock,
}));

vi.mock("@/lib/accelerator/intake-review", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/intake-review")>("@/lib/accelerator/intake-review");
  return {
    ...actual,
    loadAcceleratorPortalIntakeReviewByPortalId: loadAcceleratorPortalIntakeReviewByPortalIdMock,
  };
});

vi.mock("@/lib/accelerator/bfn/rbac-owned-portals", () => ({
  loadClaimedPortalOwnerships: loadClaimedPortalOwnershipsMock,
}));

vi.mock("@/lib/accelerator/network-directory/load", () => ({
  loadAcceleratorNetworkDirectoryContext: loadAcceleratorNetworkDirectoryContextMock,
}));

vi.mock("@/lib/portal/load-published-portal-runtime", () => ({
  loadPublishedAcceleratorPortalRuntimeByEngagementId:
    loadPublishedAcceleratorPortalRuntimeByEngagementIdMock,
  loadPublishedImmigrationPortalRuntimeByEngagementId:
    loadPublishedImmigrationPortalRuntimeByEngagementIdMock,
}));

vi.mock("@/lib/portal/load-published-founder-runtime", () => ({
  loadPublishedAcceleratorPortalRuntimeByEngagementId:
    loadPublishedAcceleratorPortalRuntimeByEngagementIdMock,
  loadPublishedImmigrationPortalRuntimeByEngagementId:
    loadPublishedImmigrationPortalRuntimeByEngagementIdMock,
}));

vi.mock("@/lib/portal/runtime-family", async () => {
  const actual = await vi.importActual<typeof import("@/lib/portal/runtime-family")>("@/lib/portal/runtime-family");
  return {
    ...actual,
    loadPortalRuntimeDescriptorForTenantId: loadPortalRuntimeDescriptorForTenantIdMock,
  };
});

vi.mock("@/lib/auth/requireAuth", () => ({
  optionalAuth: optionalAuthMock,
}));

vi.mock("@/lib/tenant/resolve", () => ({
  resolveTenantByHostname: resolveTenantByHostnameMock,
}));

vi.mock("@/lib/tenant/auth", () => ({
  resolveTenantMembership: resolveTenantMembershipMock,
}));

describe("accelerator portal access", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    resolveTenantByHostnameMock.mockResolvedValue(null);
    resolveTenantMembershipMock.mockResolvedValue(null);
    optionalAuthMock.mockResolvedValue(null);
    isBfnDemoAdminGateEnabledMock.mockReturnValue(false);
    resolveBfnDemoAdminPageContextMock.mockResolvedValue(null);
    loadAcceleratorPortalIntakeReviewByPortalIdMock.mockResolvedValue(null);
    loadAcceleratorNetworkDirectoryContextMock.mockResolvedValue(null);
    loadClaimedPortalOwnershipsMock.mockResolvedValue([]);
    loadPortalRuntimeDescriptorForTenantIdMock.mockResolvedValue({
      data: { runtimeFamily: "accelerator" },
      error: null,
    });
  });

  it("denies token access to accelerator portals when public profiles are disabled", async () => {
    const acceleratorSnapshot = buildAcceleratorPublishedSnapshot({
      startupName: "Atlas Health",
      founderName: "Alicia Stone",
    });
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [{
            id: "eng-1",
            slug: "atlas-health",
            name: "Atlas Health",
            tenant_id: "tenant-1",
            share_token: "share-token-1",
            share_token_expires_at: null,
            share_token_revoked_at: null,
          }],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(db);
    loadPublishedAcceleratorPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        runtimeFamily: "accelerator",
        publishedSnapshot: acceleratorSnapshot,
      },
      error: null,
    });
    loadAcceleratorAdminSettingsForTenantMock.mockResolvedValue({
      allowPublicProfiles: false,
    });

    const { resolveAcceleratorPortalAccessBySlug } = await import("@/lib/portal/accelerator-access");
    const result = await resolveAcceleratorPortalAccessBySlug({
      slug: "atlas-health",
      token: "share-token-1",
    });

    expect(result).toEqual({
      ok: false,
      status: 403,
      error: "Public accelerator profiles are disabled for this program.",
    });
    expect(loadAcceleratorAdminSettingsForTenantMock).toHaveBeenCalledWith({
      db,
      tenantId: "tenant-1",
      tenantName: "Atlas Health",
    });
    expect(optionalAuthMock).not.toHaveBeenCalled();
  });

  it("allows the BFN demo admin session to open published portals without Supabase auth or a share token", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [{
            id: "eng-1",
            slug: "atlas-health",
            name: "Atlas Health",
            tenant_id: "tenant-1",
            share_token: "share-token-1",
            share_token_expires_at: null,
            share_token_revoked_at: null,
          }],
          error: null,
        };
      }

      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
            id: "tenant-1",
            slug: "bfn-uoft",
            name: "BFN UofT",
            owner_user_id: "owner-1",
            status: "active",
          },
          error: null,
        };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(db);
    isBfnDemoAdminGateEnabledMock.mockReturnValue(true);
    resolveBfnDemoAdminPageContextMock.mockResolvedValue({
      tenantRole: "owner",
      user: { id: "demo-user-1" },
    });
    loadPublishedAcceleratorPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        runtimeFamily: "accelerator",
        publishedSnapshot: buildAcceleratorPublishedSnapshot({
          startupName: "Atlas Health",
          founderName: "Alicia Stone",
        }),
      },
      error: null,
    });

    const { resolveAcceleratorPortalAccessBySlug } = await import("@/lib/portal/accelerator-access");
    const result = await resolveAcceleratorPortalAccessBySlug({
      slug: "atlas-health",
    });

    expect(result).toMatchObject({
      ok: true,
      accessMode: "tenant_member",
      tenantRole: "owner",
      participant: null,
      engagement: {
        id: "eng-1",
        slug: "atlas-health",
      },
    });
    expect(resolveBfnDemoAdminPageContextMock).toHaveBeenCalledWith(expect.objectContaining({
      tenant: expect.objectContaining({
        slug: "bfn-uoft",
      }),
    }));
    expect(optionalAuthMock).not.toHaveBeenCalled();
  });

  it("returns a canonical wrong-family conflict when an immigration portal is requested through the accelerator namespace", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [{
            id: "eng-1",
            slug: "maple",
            name: "Maple Migration",
            tenant_id: "tenant-1",
            share_token: "share-token-1",
            share_token_expires_at: null,
            share_token_revoked_at: null,
          }],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(db);
    loadPortalRuntimeDescriptorForTenantIdMock.mockResolvedValue({
      data: { runtimeFamily: "immigration" },
      error: null,
    });

    const { resolveAcceleratorPortalAccessBySlug } = await import("@/lib/portal/accelerator-access");
    const result = await resolveAcceleratorPortalAccessBySlug({
      slug: "maple",
      token: "share-token-1",
      expectedRuntimeFamily: "accelerator",
    });

    expect(result).toEqual({
      ok: false,
      status: 409,
      code: "wrong_runtime_family",
      error: "This endpoint only serves accelerator portals.",
      runtimeFamily: "immigration",
      canonicalPagePath: "/i/portal/maple?token=share-token-1",
      canonicalApiPath: "/api/i/portal/maple?token=share-token-1",
    });
  });

  it("allows claimed founders to open another visible same-tenant portal in read-only mode", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [{
            id: "eng-1",
            slug: "atlas-health",
            name: "Atlas Health",
            tenant_id: "tenant-1",
            share_token: "share-token-1",
            share_token_expires_at: null,
            share_token_revoked_at: null,
          }],
          error: null,
        };
      }

      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
            id: "tenant-1",
            slug: "bfn-uoft",
            name: "BFN UofT",
            owner_user_id: "owner-1",
            status: "active",
          },
          error: null,
        };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(db);
    optionalAuthMock.mockResolvedValue({
      user: {
        id: "founder-user-1",
      },
    });
    loadPublishedAcceleratorPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        runtimeFamily: "accelerator",
        publishedSnapshot: buildAcceleratorPublishedSnapshot({
          startupName: "Atlas Health",
          founderName: "Alicia Stone",
        }),
      },
      error: null,
    });
    loadClaimedPortalOwnershipsMock.mockResolvedValue([
      {
        portalId: "eng-owned-1",
        portalSlug: "naomi-clarke",
      },
    ]);
    loadAcceleratorNetworkDirectoryContextMock.mockResolvedValue({
      visibleRecords: [
        {
          portalId: "eng-1",
          portalSlug: "atlas-health",
        },
      ],
    });

    const { resolveAcceleratorPortalAccessBySlug } = await import("@/lib/portal/accelerator-access");
    const result = await resolveAcceleratorPortalAccessBySlug({
      slug: "atlas-health",
    });

    expect(result).toMatchObject({
      ok: true,
      accessMode: "cross_portal_founder_readonly",
      tenantRole: null,
      participant: null,
      engagement: {
        id: "eng-1",
        slug: "atlas-health",
      },
    });
    expect(loadClaimedPortalOwnershipsMock).toHaveBeenCalledWith({
      db,
      tenantId: "tenant-1",
      userId: "founder-user-1",
      participantRole: "client_contact",
    });
  });

  it("denies cross-portal founder access when the target portal is not directory-visible", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [{
            id: "eng-1",
            slug: "atlas-health",
            name: "Atlas Health",
            tenant_id: "tenant-1",
            share_token: "share-token-1",
            share_token_expires_at: null,
            share_token_revoked_at: null,
          }],
          error: null,
        };
      }

      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
            id: "tenant-1",
            slug: "bfn-uoft",
            name: "BFN UofT",
            owner_user_id: "owner-1",
            status: "active",
          },
          error: null,
        };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(db);
    optionalAuthMock.mockResolvedValue({
      user: {
        id: "founder-user-1",
      },
    });
    loadPublishedAcceleratorPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        runtimeFamily: "accelerator",
        publishedSnapshot: buildAcceleratorPublishedSnapshot({
          startupName: "Atlas Health",
          founderName: "Alicia Stone",
        }),
      },
      error: null,
    });
    loadClaimedPortalOwnershipsMock.mockResolvedValue([
      {
        portalId: "eng-owned-1",
        portalSlug: "naomi-clarke",
      },
    ]);
    loadAcceleratorNetworkDirectoryContextMock.mockResolvedValue({
      visibleRecords: [
        {
          portalId: "eng-2",
          portalSlug: "other-startup",
        },
      ],
    });

    const { resolveAcceleratorPortalAccessBySlug } = await import("@/lib/portal/accelerator-access");
    const result = await resolveAcceleratorPortalAccessBySlug({
      slug: "atlas-health",
    });

    expect(result).toEqual({
      ok: false,
      status: 403,
      error: "Access denied",
    });
  });

  it("lets the submitted founder email claim its portal on first magic-link login", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [{
            id: "eng-1",
            slug: "sora-health",
            name: "Sora Health",
            tenant_id: "tenant-1",
            share_token: "share-token-1",
            share_token_expires_at: null,
            share_token_revoked_at: null,
          }],
          error: null,
        };
      }

      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
            id: "tenant-1",
            slug: "bfn-uoft",
            name: "BFN UofT",
            owner_user_id: "owner-1",
            status: "active",
          },
          error: null,
        };
      }

      if (state.table === "engagement_participants" && state.action === "select") {
        const userId = state.filters.find((filter) => filter.op === "eq" && filter.column === "user_id")?.value;
        if (userId === "founder-user-1") {
          return { data: null, error: null };
        }

        const email = state.filters.find((filter) => filter.op === "ilike" && filter.column === "email")?.value;
        if (email === "founder@example.com") {
          return {
            data: {
              id: "participant-1",
              name: "Founder Example",
              user_id: null,
              email: "founder@example.com",
              role: "client_contact",
              joined_at: null,
              last_active_at: null,
              client_contact_id: null,
            },
            error: null,
          };
        }
      }

      if (state.table === "engagement_participants" && state.action === "update") {
        return { data: state.values, error: null };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(db);
    optionalAuthMock.mockResolvedValue({
      user: {
        id: "founder-user-1",
        email: "founder@example.com",
      },
    });
    loadPublishedAcceleratorPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        runtimeFamily: "accelerator",
        publishedSnapshot: buildAcceleratorPublishedSnapshot({
          startupName: "Sora Health",
          founderName: "Founder Example",
        }),
      },
      error: null,
    });

    const { resolveAcceleratorPortalAccessBySlug } = await import("@/lib/portal/accelerator-access");
    const result = await resolveAcceleratorPortalAccessBySlug({
      slug: "sora-health",
    });

    expect(result).toMatchObject({
      ok: true,
      accessMode: "participant",
      participant: {
        id: "participant-1",
        userId: "founder-user-1",
        email: "founder@example.com",
        role: "client_contact",
      },
    });
    expect(findQuery(db.queries, "engagement_participants", "update", (query) => {
      const values = query.values as Record<string, unknown>;
      return values.user_id === "founder-user-1" && typeof values.joined_at === "string";
    })).toBeTruthy();
  });
});
