import type { User } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  resolveAcceleratorPortalAccessBySlugMock,
  resolveTenantMembershipMock,
} = vi.hoisted(() => ({
  resolveAcceleratorPortalAccessBySlugMock: vi.fn(),
  resolveTenantMembershipMock: vi.fn(),
}));

vi.mock("@/lib/portal/accelerator-access", () => ({
  resolveAcceleratorPortalAccessBySlug: resolveAcceleratorPortalAccessBySlugMock,
}));

vi.mock("@/lib/tenant/auth", () => ({
  resolveTenantMembership: resolveTenantMembershipMock,
}));

import { resolveAcceleratorDirectoryAccess } from "@/lib/accelerator/directory-access";

const TEST_TENANT = {
  id: "tenant-bfn",
  slug: "bfn-uoft",
  name: "BFN UofT",
  ownerUserId: "owner-1",
  status: "active",
  hostname: "bfn-uoft.coarray.test",
  domainKind: "subdomain",
  isPrimary: true,
};

const TEST_USER = {
  id: "user-1",
  email: "member@example.com",
} as User;

describe("accelerator directory access", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("allows a tenant member when the directory policy is tenant members only", async () => {
    resolveTenantMembershipMock.mockResolvedValue({
      tenantRole: "viewer",
      isPlatformAdmin: false,
    });

    const result = await resolveAcceleratorDirectoryAccess({
      db: {} as never,
      tenant: TEST_TENANT,
      productConfig: {
        brandName: "Atlas Accelerator",
        directoryAccessPolicy: "tenant_members_only",
        presetKey: "generic_accelerator",
        rbac: null,
        widgetSetKey: "accelerator_portfolio_v1",
        workspaceStructureKey: "generic_founder_portfolio_v1",
      },
      user: TEST_USER,
    });

    expect(result).toEqual({
      ok: true,
      accessMode: "member",
      tenantRole: "viewer",
    });
    expect(resolveAcceleratorPortalAccessBySlugMock).not.toHaveBeenCalled();
  });

  it("preserves portal-link access for read-only members when a valid founder portal link is present", async () => {
    resolveTenantMembershipMock.mockResolvedValue({
      tenantRole: "viewer",
      isPlatformAdmin: false,
    });
    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      engagement: {
        tenant_id: TEST_TENANT.id,
      },
    });

    const result = await resolveAcceleratorDirectoryAccess({
      db: {} as never,
      tenant: TEST_TENANT,
      productConfig: {
        brandName: "BFN Incubator UofT",
        directoryAccessPolicy: "member_or_portal_holder",
        presetKey: "bfn_networking",
        rbac: null,
        widgetSetKey: "bfn_founder_portfolio_v2",
        workspaceStructureKey: "founder_portfolio_editorial_v1",
      },
      user: TEST_USER,
      accessPortalSlug: "atlas-health",
      token: "share-123",
      host: "bfn-uoft.lvh.me:3000",
    });

    expect(result).toEqual({
      ok: true,
      accessMode: "portal_holder",
      tenantRole: null,
    });
    expect(resolveAcceleratorPortalAccessBySlugMock).toHaveBeenCalledTimes(1);
  });

  it("keeps operator members in member mode even when a founder portal link is present", async () => {
    resolveTenantMembershipMock.mockResolvedValue({
      tenantRole: "admin",
      isPlatformAdmin: false,
    });

    const result = await resolveAcceleratorDirectoryAccess({
      db: {} as never,
      tenant: TEST_TENANT,
      productConfig: {
        brandName: "BFN Incubator UofT",
        directoryAccessPolicy: "member_or_portal_holder",
        presetKey: "bfn_networking",
        rbac: null,
        widgetSetKey: "bfn_founder_portfolio_v2",
        workspaceStructureKey: "founder_portfolio_editorial_v1",
      },
      user: TEST_USER,
      accessPortalSlug: "atlas-health",
      token: "share-123",
      host: "bfn-uoft.lvh.me:3000",
    });

    expect(result).toEqual({
      ok: true,
      accessMode: "member",
      tenantRole: "admin",
    });
    expect(resolveAcceleratorPortalAccessBySlugMock).not.toHaveBeenCalled();
  });

  it("requires sign-in for member-only directories", async () => {
    const result = await resolveAcceleratorDirectoryAccess({
      db: {} as never,
      tenant: TEST_TENANT,
      productConfig: {
        brandName: "Atlas Accelerator",
        directoryAccessPolicy: "tenant_members_only",
        presetKey: "generic_accelerator",
        rbac: null,
        widgetSetKey: "accelerator_portfolio_v1",
        workspaceStructureKey: "generic_founder_portfolio_v1",
      },
      user: null,
    });

    expect(result).toEqual({
      ok: false,
      status: 401,
      error: "Sign in as a tenant member to view this directory.",
    });
  });

  it("allows a valid founder portal holder when the directory policy permits it", async () => {
    resolveTenantMembershipMock.mockResolvedValue(null);
    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      engagement: {
        tenant_id: TEST_TENANT.id,
      },
    });

    const result = await resolveAcceleratorDirectoryAccess({
      db: {} as never,
      tenant: TEST_TENANT,
      productConfig: {
        brandName: "BFN Incubator UofT",
        directoryAccessPolicy: "member_or_portal_holder",
        presetKey: "bfn_networking",
        rbac: null,
        widgetSetKey: "bfn_founder_portfolio_v2",
        workspaceStructureKey: "founder_portfolio_editorial_v1",
      },
      user: TEST_USER,
      accessPortalSlug: "atlas-health",
      token: "share-123",
      host: "bfn-uoft.lvh.me:3000",
    });

    expect(result).toEqual({
      ok: true,
      accessMode: "portal_holder",
      tenantRole: null,
    });
    expect(resolveAcceleratorPortalAccessBySlugMock).toHaveBeenCalledTimes(1);
    expect(resolveAcceleratorPortalAccessBySlugMock).toHaveBeenCalledWith({
      slug: "atlas-health",
      token: "share-123",
      inviteToken: null,
      hostname: "bfn-uoft.lvh.me:3000",
      expectedRuntimeFamily: "accelerator",
    });
  });

  it("rejects founder portal access for a portal that belongs to a different tenant", async () => {
    resolveTenantMembershipMock.mockResolvedValue(null);
    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      engagement: {
        tenant_id: "tenant-other",
      },
    });

    const result = await resolveAcceleratorDirectoryAccess({
      db: {} as never,
      tenant: TEST_TENANT,
      productConfig: {
        brandName: "BFN Incubator UofT",
        directoryAccessPolicy: "member_or_portal_holder",
        presetKey: "bfn_networking",
        rbac: null,
        widgetSetKey: "bfn_founder_portfolio_v2",
        workspaceStructureKey: "founder_portfolio_editorial_v1",
      },
      user: null,
      accessPortalSlug: "atlas-health",
      token: "share-123",
      host: "bfn-uoft.lvh.me:3000",
    });

    expect(result).toEqual({
      ok: false,
      status: 403,
      error: "This founder portal does not belong to this directory tenant.",
    });
  });

  it("uses the immigration portal session loader for immigration workspace tenants", async () => {
    resolveTenantMembershipMock.mockResolvedValue(null);
    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      engagement: {
        tenant_id: TEST_TENANT.id,
      },
    });

    const result = await resolveAcceleratorDirectoryAccess({
      db: {} as never,
      tenant: TEST_TENANT,
      productConfig: {
        brandName: "Immigration Workspace Demo",
        directoryAccessPolicy: "member_or_portal_holder",
        presetKey: "immigration_workspace_accelerator_v1",
        rbac: null,
        widgetSetKey: "immigration_workspace_matter_v2",
        workspaceStructureKey: "immigration_reference_stack_v1",
      },
      user: null,
      accessPortalSlug: "priya-singh-immigration-workspace",
      token: "share-123",
      host: "immigration-workspace-demo.lvh.me:3000",
    });

    expect(result).toEqual({
      ok: true,
      accessMode: "portal_holder",
      tenantRole: null,
    });
    expect(resolveAcceleratorPortalAccessBySlugMock).toHaveBeenCalledTimes(1);
    expect(resolveAcceleratorPortalAccessBySlugMock).toHaveBeenCalledWith({
      slug: "priya-singh-immigration-workspace",
      token: "share-123",
      inviteToken: null,
      hostname: "immigration-workspace-demo.lvh.me:3000",
      expectedRuntimeFamily: "immigration",
    });
  });
});
