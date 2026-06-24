import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  acceptTenantInvitationMock,
  findInvitationByTokenMock,
  getInvitationsAdminDbMock,
  listTenantInvitationsMock,
  requireAuthMock,
  requireTenantRequestRoleMock,
  revokeTenantInvitationMock,
  tenantMaybeSingleMock,
} = vi.hoisted(() => ({
  acceptTenantInvitationMock: vi.fn(),
  findInvitationByTokenMock: vi.fn(),
  getInvitationsAdminDbMock: vi.fn(),
  listTenantInvitationsMock: vi.fn(),
  requireAuthMock: vi.fn(),
  requireTenantRequestRoleMock: vi.fn(),
  revokeTenantInvitationMock: vi.fn(),
  tenantMaybeSingleMock: vi.fn(),
}));

vi.mock("@/lib/auth/requireAuth", () => ({
  requireAuth: requireAuthMock,
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/tenant/invitations", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/tenant/invitations")>();
  return {
    ...actual,
    acceptTenantInvitation: acceptTenantInvitationMock,
    findInvitationByToken: findInvitationByTokenMock,
    getInvitationsAdminDb: getInvitationsAdminDbMock,
    listTenantInvitations: listTenantInvitationsMock,
    revokeTenantInvitation: revokeTenantInvitationMock,
  };
});

function createDbMock() {
  const query = {
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    maybeSingle: tenantMaybeSingleMock,
    order: vi.fn().mockReturnThis(),
  };

  return {
    from: vi.fn(() => query),
  };
}

describe("tenant invitations routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1", slug: "bfn-uoft", name: "BFN UofT" },
        tenantRole: "owner",
        user: { id: "owner-1", email: "owner@example.com" },
      },
    });
    requireAuthMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "member-1", email: "member@example.com" },
      },
    });
    tenantMaybeSingleMock.mockResolvedValue({
      data: {
        slug: "bfn-uoft",
        name: "BFN UofT",
        settings: {},
        metadata: { provisioningType: "accelerator" },
      },
      error: null,
    });
    findInvitationByTokenMock.mockResolvedValue({
      id: "inv-1",
      tenantId: "tenant-1",
      email: "member@example.com",
      role: "admin",
      status: "pending",
      metadata: {},
    });
    getInvitationsAdminDbMock.mockReturnValue(createDbMock());
  });

  it("lists pending invitations and honors the historical query flag", async () => {
    listTenantInvitationsMock.mockResolvedValue([
      { id: "inv-1", email: "operator@example.com", role: "editor", status: "pending" },
    ]);

    const { GET } = await import("@/app/api/tenant/invitations/route");
    const response = await GET(new NextRequest("http://localhost/api/tenant/invitations?historical=1"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      invitations: [
        { id: "inv-1", email: "operator@example.com", role: "editor", status: "pending" },
      ],
    });
    expect(listTenantInvitationsMock).toHaveBeenCalledWith(expect.anything(), {
      tenantId: "tenant-1",
      includeHistorical: true,
    });
  });

  it("revokes a pending invitation by id", async () => {
    revokeTenantInvitationMock.mockResolvedValue({
      id: "inv-1",
      email: "operator@example.com",
      role: "editor",
      status: "revoked",
    });

    const { DELETE } = await import("@/app/api/tenant/invitations/[invitationId]/route");
    const response = await DELETE(
      new NextRequest("http://localhost/api/tenant/invitations/inv-1", { method: "DELETE" }),
      { params: Promise.resolve({ invitationId: "550e8400-e29b-41d4-a716-446655440000" }) },
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      invitation: {
        id: "inv-1",
        email: "operator@example.com",
        role: "editor",
        status: "revoked",
      },
    });
    expect(revokeTenantInvitationMock).toHaveBeenCalledWith(expect.anything(), {
      tenantId: "tenant-1",
      invitationId: "550e8400-e29b-41d4-a716-446655440000",
      actorUserId: "owner-1",
    });
  });

  it("accepts an invitation and returns the tenant-scoped redirect target", async () => {
    acceptTenantInvitationMock.mockResolvedValue({
      invitation: {
        id: "inv-1",
        tenantId: "tenant-1",
        email: "member@example.com",
        role: "admin",
        status: "accepted",
      },
      alreadyMember: false,
    });

    const { POST } = await import("@/app/api/tenant/invitations/accept/route");
    const response = await POST(new NextRequest("http://localhost/api/tenant/invitations/accept", {
      method: "POST",
      body: JSON.stringify({ token: "plain-token" }),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      alreadyMember: false,
      redirectHref: "/bfn-uoft/dashboard/onboarding",
      successMessage: "Workspace claimed. Redirecting to setup...",
      tenantName: "BFN UofT",
    });
    expect(acceptTenantInvitationMock).toHaveBeenCalledWith(expect.anything(), {
      token: "plain-token",
      userId: "member-1",
      userEmail: "member@example.com",
    });
  }, 10000);

  it("honors safe generated-app redirect metadata for operator invitations", async () => {
    const metadata = {
      invitationKind: "tenant_portal_app_operator_redirect",
      redirectHref: "/app/portal/portal-live?releaseId=release-live",
      successMessage: "Operator access accepted. Opening the community app...",
      summaryLabel: "Community app operator login",
    };
    findInvitationByTokenMock.mockResolvedValue({
      id: "inv-1",
      tenantId: "tenant-1",
      email: "member@example.com",
      role: "admin",
      status: "pending",
      metadata,
    });
    tenantMaybeSingleMock
      .mockResolvedValueOnce({
        data: buildCommunityPortalInstanceRow(),
        error: null,
      })
      .mockResolvedValueOnce({
        data: buildCommunityPortalInstanceRow(),
        error: null,
      });
    acceptTenantInvitationMock.mockResolvedValue({
      invitation: {
        id: "inv-1",
        tenantId: "tenant-1",
        email: "member@example.com",
        role: "admin",
        status: "accepted",
        metadata,
      },
      alreadyMember: false,
    });

    const { POST } = await import("@/app/api/tenant/invitations/accept/route");
    const response = await POST(new NextRequest("http://localhost/api/tenant/invitations/accept", {
      method: "POST",
      body: JSON.stringify({ token: "plain-token" }),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      redirectHref: "/app/portal/portal-live?releaseId=release-live",
      successMessage: "Operator access accepted. Opening the community app...",
    });
  }, 10000);

  it("rejects stale generated-app redirect metadata before accepting an operator invitation", async () => {
    findInvitationByTokenMock.mockResolvedValue({
      id: "inv-1",
      tenantId: "tenant-1",
      email: "member@example.com",
      role: "admin",
      status: "pending",
      metadata: {
        invitationKind: "tenant_portal_app_operator_redirect",
        redirectHref: "/app/portal/portal-missing?releaseId=release-missing",
        successMessage: "Operator access accepted. Opening the community app...",
        summaryLabel: "Community app operator login",
      },
    });
    tenantMaybeSingleMock.mockResolvedValueOnce({ data: null, error: null });

    const { POST } = await import("@/app/api/tenant/invitations/accept/route");
    const response = await POST(new NextRequest("http://localhost/api/tenant/invitations/accept", {
      method: "POST",
      body: JSON.stringify({ token: "plain-token" }),
    }));

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: "Community app login is no longer available. Ask an admin to send a fresh app login.",
    });
    expect(acceptTenantInvitationMock).not.toHaveBeenCalled();
  }, 10000);

  it("rejects operator invitations when the app no longer allows tenant admin operator login", async () => {
    findInvitationByTokenMock.mockResolvedValue({
      id: "inv-1",
      tenantId: "tenant-1",
      email: "member@example.com",
      role: "admin",
      status: "pending",
      metadata: {
        invitationKind: "tenant_portal_app_operator_redirect",
        redirectHref: "/app/portal/portal-live?releaseId=release-live",
        successMessage: "Operator access accepted. Opening the community app...",
        summaryLabel: "Community app operator login",
      },
    });
    tenantMaybeSingleMock.mockResolvedValueOnce({
      data: buildCommunityPortalInstanceRow({ allowTenantAdmins: false }),
      error: null,
    });

    const { POST } = await import("@/app/api/tenant/invitations/accept/route");
    const response = await POST(new NextRequest("http://localhost/api/tenant/invitations/accept", {
      method: "POST",
      body: JSON.stringify({ token: "plain-token" }),
    }));

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: "Community app login is no longer available. Ask an admin to send a fresh app login.",
    });
    expect(acceptTenantInvitationMock).not.toHaveBeenCalled();
  }, 10000);

  it("rejects operator invitations when the published app runtime contract is malformed", async () => {
    findInvitationByTokenMock.mockResolvedValue({
      id: "inv-1",
      tenantId: "tenant-1",
      email: "member@example.com",
      role: "admin",
      status: "pending",
      metadata: {
        invitationKind: "tenant_portal_app_operator_redirect",
        redirectHref: "/app/portal/portal-live?releaseId=release-live",
        successMessage: "Operator access accepted. Opening the community app...",
        summaryLabel: "Community app operator login",
      },
    });
    tenantMaybeSingleMock.mockResolvedValueOnce({
      data: buildCommunityPortalInstanceRow({
        runtimeOverrides: { schema: "legacy.portal_runtime", appId: "" },
      }),
      error: null,
    });

    const { POST } = await import("@/app/api/tenant/invitations/accept/route");
    const response = await POST(new NextRequest("http://localhost/api/tenant/invitations/accept", {
      method: "POST",
      body: JSON.stringify({ token: "plain-token" }),
    }));

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: "Community app login is no longer available. Ask an admin to send a fresh app login.",
    });
    expect(acceptTenantInvitationMock).not.toHaveBeenCalled();
  }, 10000);

  it("rejects operator invitations when the published app runtime has an empty app id", async () => {
    findInvitationByTokenMock.mockResolvedValue({
      id: "inv-1",
      tenantId: "tenant-1",
      email: "member@example.com",
      role: "admin",
      status: "pending",
      metadata: {
        invitationKind: "tenant_portal_app_operator_redirect",
        redirectHref: "/app/portal/portal-live?releaseId=release-live",
        successMessage: "Operator access accepted. Opening the community app...",
        summaryLabel: "Community app operator login",
      },
    });
    tenantMaybeSingleMock.mockResolvedValueOnce({
      data: buildCommunityPortalInstanceRow({
        runtimeOverrides: { appId: "" },
      }),
      error: null,
    });

    const { POST } = await import("@/app/api/tenant/invitations/accept/route");
    const response = await POST(new NextRequest("http://localhost/api/tenant/invitations/accept", {
      method: "POST",
      body: JSON.stringify({ token: "plain-token" }),
    }));

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: "Community app login is no longer available. Ask an admin to send a fresh app login.",
    });
    expect(acceptTenantInvitationMock).not.toHaveBeenCalled();
  }, 10000);

  it("rejects malformed operator redirect metadata before accepting the invitation", async () => {
    findInvitationByTokenMock.mockResolvedValue({
      id: "inv-1",
      tenantId: "tenant-1",
      email: "member@example.com",
      role: "admin",
      status: "pending",
      metadata: {
        invitationKind: "tenant_portal_app_operator_redirect",
        redirectHref: "https://evil.example/app/portal/portal-live?releaseId=release-live",
        successMessage: "Operator access accepted. Opening the community app...",
        summaryLabel: "Community app operator login",
      },
    });

    const { POST } = await import("@/app/api/tenant/invitations/accept/route");
    const response = await POST(new NextRequest("http://localhost/api/tenant/invitations/accept", {
      method: "POST",
      body: JSON.stringify({ token: "plain-token" }),
    }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Operator app invitation redirect is invalid.",
    });
    expect(acceptTenantInvitationMock).not.toHaveBeenCalled();
  }, 10000);

  it("rejects viewer-role operator redirect metadata before accepting the invitation", async () => {
    findInvitationByTokenMock.mockResolvedValue({
      id: "inv-1",
      tenantId: "tenant-1",
      email: "member@example.com",
      role: "viewer",
      status: "pending",
      metadata: {
        invitationKind: "tenant_portal_app_operator_redirect",
        redirectHref: "/app/portal/portal-live?releaseId=release-live",
        successMessage: "Operator access accepted. Opening the community app...",
        summaryLabel: "Community app operator login",
      },
    });

    const { POST } = await import("@/app/api/tenant/invitations/accept/route");
    const response = await POST(new NextRequest("http://localhost/api/tenant/invitations/accept", {
      method: "POST",
      body: JSON.stringify({ token: "plain-token" }),
    }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Community app operator logins require admin or editor role.",
    });
    expect(acceptTenantInvitationMock).not.toHaveBeenCalled();
  }, 10000);

  it("revalidates accepted operator redirect metadata before returning an app login redirect", async () => {
    const metadata = {
      invitationKind: "tenant_portal_app_operator_redirect",
      redirectHref: "/app/portal/portal-live?releaseId=release-live",
      successMessage: "Operator access accepted. Opening the community app...",
      summaryLabel: "Community app operator login",
    };
    findInvitationByTokenMock.mockResolvedValue({
      id: "inv-1",
      tenantId: "tenant-1",
      email: "member@example.com",
      role: "admin",
      status: "pending",
      metadata: {},
    });
    acceptTenantInvitationMock.mockResolvedValue({
      invitation: {
        id: "inv-1",
        tenantId: "tenant-1",
        email: "member@example.com",
        role: "admin",
        status: "accepted",
        metadata,
      },
      alreadyMember: false,
    });
    tenantMaybeSingleMock.mockResolvedValueOnce({ data: null, error: null });

    const { POST } = await import("@/app/api/tenant/invitations/accept/route");
    const response = await POST(new NextRequest("http://localhost/api/tenant/invitations/accept", {
      method: "POST",
      body: JSON.stringify({ token: "plain-token" }),
    }));

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: "Community app login is no longer available. Ask an admin to send a fresh app login.",
    });
    expect(acceptTenantInvitationMock).toHaveBeenCalled();
  }, 10000);

  it("rejects viewer-role operator redirect metadata after the atomic claim", async () => {
    const metadata = {
      invitationKind: "tenant_portal_app_operator_redirect",
      redirectHref: "/app/portal/portal-live?releaseId=release-live",
      successMessage: "Operator access accepted. Opening the community app...",
      summaryLabel: "Community app operator login",
    };
    findInvitationByTokenMock.mockResolvedValue({
      id: "inv-1",
      tenantId: "tenant-1",
      email: "member@example.com",
      role: "admin",
      status: "pending",
      metadata: {},
    });
    acceptTenantInvitationMock.mockResolvedValue({
      invitation: {
        id: "inv-1",
        tenantId: "tenant-1",
        email: "member@example.com",
        role: "viewer",
        status: "accepted",
        metadata,
      },
      alreadyMember: false,
    });

    const { POST } = await import("@/app/api/tenant/invitations/accept/route");
    const response = await POST(new NextRequest("http://localhost/api/tenant/invitations/accept", {
      method: "POST",
      body: JSON.stringify({ token: "plain-token" }),
    }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Community app operator logins require admin or editor role.",
    });
    expect(acceptTenantInvitationMock).toHaveBeenCalled();
  }, 10000);
});

function buildCommunityPortalInstanceRow(args: {
  allowTenantAdmins?: boolean;
  runtimeOverrides?: Record<string, unknown>;
} = {}) {
  return {
    app_runtime_json: {
      ...buildCommunityPortalAppRuntime(args),
      ...args.runtimeOverrides,
    },
    blueprint_release_id: "release-live",
    portal_id: "portal-live",
    tenant_id: "tenant-1",
  };
}

function buildCommunityPortalAppRuntime(args: { allowTenantAdmins?: boolean } = {}) {
  return {
    schema: "accelerator.tenant_portal_app_runtime",
    appId: "app-live",
    tenantId: "tenant-1",
    blueprintReleaseId: "release-live",
    hierarchy: { portalId: "portal-live" },
    login: {
      accessPolicy: {
        allowTenantAdmins: args.allowTenantAdmins ?? true,
        mode: "tenant_members",
      },
    },
  };
}
