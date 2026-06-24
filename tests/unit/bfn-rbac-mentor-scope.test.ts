import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";
import { PORTFOLIO_FIELD_SCOPES } from "@/lib/accelerator/portfolio/field-scopes";

const {
  resolveTenantMembershipMock,
} = vi.hoisted(() => ({
  resolveTenantMembershipMock: vi.fn(),
}));

vi.mock("@/lib/tenant/auth", async () => {
  const actual = await vi.importActual<typeof import("@/lib/tenant/auth")>("@/lib/tenant/auth");
  return {
    ...actual,
    resolveTenantMembership: resolveTenantMembershipMock,
  };
});

import { resolveBfnAccessContext } from "@/lib/accelerator/bfn/rbac";

describe("BFN mentor scoped access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("treats an invited mentor with assigned portals as a scoped portal-access user", async () => {
    resolveTenantMembershipMock.mockResolvedValue({
      tenantRole: "viewer",
      isPlatformAdmin: false,
    });

    const db = createSupabaseMock((state) => {
      if (state.table === "engagement_participants" && state.action === "select") {
        return { data: [], error: null };
      }

      if (state.table === "accelerator_tenant_mentors" && state.action === "select") {
        return {
          data: [
            { id: "mentor-1" },
            { id: "mentor-2" },
          ],
          error: null,
        };
      }

      if (state.table === "accelerator_tenant_mentor_assignments" && state.action === "select") {
        return {
          data: [
            { portal_id: "portal-2" },
            { portal_id: "portal-1" },
          ],
          error: null,
        };
      }

      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [
            { id: "portal-1", slug: "atlas-health", tenant_id: "tenant-1" },
            { id: "portal-2", slug: "nova-labs", tenant_id: "tenant-1" },
          ],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const access = await resolveBfnAccessContext({
      db: db as never,
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "BFN UofT",
        ownerUserId: "owner-1",
        status: "active",
      },
      productConfig: {
        presetKey: "bfn_networking",
        rbac: null,
      },
      user: {
        id: "user-1",
        email: "mentor@example.com",
      },
    });

    expect(access).toEqual(expect.objectContaining({
      persona: "portal_owner",
      tenantRole: "viewer",
      capabilities: expect.objectContaining({
        canViewDirectory: true,
        canViewWorkspace: false,
        canEditOwnPortal: true,
        canManageSettings: false,
        accessiblePortalSlugs: ["atlas-health", "nova-labs"],
        primaryPortalSlug: "atlas-health",
      }),
    }));
  });

  it("does not grant mentor-scoped portal access before the user is a tenant member", async () => {
    resolveTenantMembershipMock.mockResolvedValue(null);

    const db = createSupabaseMock((state) => {
      if (state.table === "engagement_participants" && state.action === "select") {
        return { data: [], error: null };
      }

      return { data: null, error: null };
    });

    const access = await resolveBfnAccessContext({
      db: db as never,
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "BFN UofT",
        ownerUserId: "owner-1",
        status: "active",
      },
      productConfig: {
        presetKey: "bfn_networking",
        rbac: null,
      },
      user: {
        id: "user-1",
        email: "mentor@example.com",
      },
    });

    expect(access).toEqual(expect.objectContaining({
      persona: "none",
      tenantRole: null,
      capabilities: expect.objectContaining({
        canViewDirectory: false,
        accessiblePortalSlugs: [],
        primaryPortalSlug: null,
      }),
    }));
  });

  it("treats the synthetic BFN demo admin as a superadmin with full portal and field-scope access", async () => {
    resolveTenantMembershipMock.mockResolvedValue(null);

    const db = createSupabaseMock((state) => {
      if (state.table === "engagement_participants" && state.action === "select") {
        return { data: [], error: null };
      }

      return { data: null, error: null };
    });

    const access = await resolveBfnAccessContext({
      db: db as never,
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "BFN UofT",
        ownerUserId: "owner-1",
        status: "active",
      },
      productConfig: {
        presetKey: "bfn_networking",
        rbac: null,
      },
      user: {
        id: "demo-root",
        email: "demo@coarray.com",
        app_metadata: {
          provider: "bfn_demo_admin",
          providers: ["bfn_demo_admin"],
        },
      },
    });

    expect(access).toEqual(expect.objectContaining({
      persona: "superadmin",
      tenantRole: "owner",
      membership: null,
      capabilities: expect.objectContaining({
        canViewDirectory: true,
        canViewWorkspace: true,
        canViewAllPortals: true,
        canEditAnyPortal: true,
        canManageCampaigns: true,
        canManageQuestionnaires: true,
        canManageSettings: true,
        accessiblePortalSlugs: [],
      }),
    }));
    expect(access?.fieldScopes).toEqual(PORTFOLIO_FIELD_SCOPES);
  });

  it("resolves field scopes from role defaults and per-user grants for operator members", async () => {
    resolveTenantMembershipMock.mockResolvedValue({
      tenantRole: "admin",
      isPlatformAdmin: false,
    });

    const db = createSupabaseMock((state) => {
      if (state.table === "engagement_participants" && state.action === "select") {
        return { data: [], error: null };
      }

      if (state.table === "accelerator_tenant_mentors" && state.action === "select") {
        return { data: [], error: null };
      }

      if (state.table === "accelerator_user_field_scope_grants" && state.action === "select") {
        return {
          data: [{ scope: "operator:risk_signals" }],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const access = await resolveBfnAccessContext({
      db: db as never,
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "BFN UofT",
        ownerUserId: "owner-1",
        status: "active",
      },
      productConfig: {
        presetKey: "bfn_networking",
        rbac: {
          fieldScopesByTenantRole: {
            admin: ["admin:legal_disclosure", "operator:internal_notes"],
          },
        },
      },
      user: {
        id: "user-1",
        email: "mentor@example.com",
      },
    });

    expect(access?.fieldScopes).toEqual([
      "admin:legal_disclosure",
      "operator:internal_notes",
      "operator:risk_signals",
    ]);
    expect(access?.fieldScopes.every((scope) => PORTFOLIO_FIELD_SCOPES.includes(scope))).toBe(true);
  });
});
