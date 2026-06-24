import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

const {
  assertCanMutateMemberMock,
  createTenantInvitationMock,
  getInvitationsAdminDbMock,
  listTenantMembersMock,
  removeTenantMemberMock,
  requireTenantRequestRoleMock,
} = vi.hoisted(() => ({
  assertCanMutateMemberMock: vi.fn((args: {
    actorRole: "admin" | "editor" | "owner" | "viewer";
    grantedRole?: "admin" | "editor" | "owner" | "viewer" | null;
    targetRole: "admin" | "editor" | "owner" | "viewer";
  }) => {
    const rank = { owner: 3, admin: 2, editor: 1, viewer: 0 };
    if (rank[args.actorRole] <= rank[args.targetRole]) {
      throw new Error("Admins cannot modify other admins; only the workspace owner can");
    }
    if (args.grantedRole && rank[args.grantedRole] >= rank[args.actorRole]) {
      throw new Error("Cannot grant a role at or above your own");
    }
  }),
  createTenantInvitationMock: vi.fn(),
  getInvitationsAdminDbMock: vi.fn(),
  listTenantMembersMock: vi.fn(),
  removeTenantMemberMock: vi.fn(),
  requireTenantRequestRoleMock: vi.fn(),
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/tenant/invitations", () => ({
  assertCanMutateMember: assertCanMutateMemberMock,
  createTenantInvitation: createTenantInvitationMock,
  getInvitationsAdminDb: getInvitationsAdminDbMock,
  listTenantMembers: listTenantMembersMock,
  removeTenantMember: removeTenantMemberMock,
}));

describe("tenant members route", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    getInvitationsAdminDbMock.mockReturnValue({ ok: true });
    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1", slug: "bfn-uoft", name: "BFN UofT" },
        tenantRole: "owner",
        user: { id: "user-1", email: "owner@example.com" },
      },
    });
  });

  it("lists tenant members for owner and admin requests", async () => {
    listTenantMembersMock.mockResolvedValue([
      { userId: "member-1", role: "editor", email: "member@example.com" },
    ]);

    const { GET } = await import("@/app/api/tenant/members/route");
    const response = await GET(new NextRequest("http://localhost/api/tenant/members"));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      members: [
        { userId: "member-1", role: "editor", email: "member@example.com" },
      ],
    });
    expect(listTenantMembersMock).toHaveBeenCalledWith({ ok: true }, {
      tenantId: "tenant-1",
    });
  });

  it("creates a tenant invitation from the members collection POST surface", async () => {
    createTenantInvitationMock.mockResolvedValue({
      invitation: {
        id: "inv-1",
        email: "operator@example.com",
        role: "admin",
        status: "pending",
      },
      emailDelivery: { success: true },
    });

    const { POST } = await import("@/app/api/tenant/members/route");
    const response = await POST(new NextRequest("http://bfn-uoft.lvh.me:3000/api/tenant/members", {
      method: "POST",
      headers: {
        host: "bfn-uoft.lvh.me:3000",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        email: "operator@example.com",
        role: "admin",
      }),
    }));

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({
      invitation: {
        id: "inv-1",
        email: "operator@example.com",
        role: "admin",
        status: "pending",
      },
      emailDelivery: { success: true },
    });
    expect(createTenantInvitationMock).toHaveBeenCalledWith({ ok: true }, expect.objectContaining({
      tenantId: "tenant-1",
      tenantName: "BFN UofT",
      email: "operator@example.com",
      role: "admin",
      invitedByUserId: "user-1",
      inviterEmail: "owner@example.com",
      acceptUrlBase: "http://bfn-uoft.lvh.me:3000",
    }));
  });

  it("can route invited operators into a generated community app login", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_portal_instances" && state.action === "select") {
        return { data: buildCommunityPortalInstanceRow() };
      }
      return { data: null, error: null };
    });
    getInvitationsAdminDbMock.mockReturnValue(db);
    createTenantInvitationMock.mockResolvedValue({
      invitation: {
        id: "inv-1",
        email: "operator@example.com",
        role: "admin",
        status: "pending",
      },
      emailDelivery: { success: true },
    });

    const { POST } = await import("@/app/api/tenant/members/route");
    const response = await POST(new NextRequest("http://bfn-uoft.lvh.me:3000/api/tenant/members", {
      method: "POST",
      headers: {
        host: "bfn-uoft.lvh.me:3000",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        email: "operator@example.com",
        role: "admin",
        portalId: "portal-live",
        releaseId: "release-live",
      }),
    }));

    expect(response.status).toBe(201);
    expect(createTenantInvitationMock).toHaveBeenCalledWith(db, expect.objectContaining({
      metadata: {
        invitationKind: "tenant_portal_app_operator_redirect",
        redirectHref: "/app/portal/portal-live?releaseId=release-live",
        successMessage: "Operator access accepted. Opening the community app...",
        summaryLabel: "Community app operator login",
      },
    }));
  });

  it("rejects generated app login invites unless the portal is a published community app for the tenant", async () => {
    const db = createSupabaseMock(() => ({ data: null, error: null }));
    getInvitationsAdminDbMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/tenant/members/route");
    const response = await POST(new NextRequest("http://bfn-uoft.lvh.me:3000/api/tenant/members", {
      method: "POST",
      headers: {
        host: "bfn-uoft.lvh.me:3000",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        email: "operator@example.com",
        role: "admin",
        portalId: "portal-missing",
        releaseId: "release-missing",
      }),
    }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Choose a published community app with operator login enabled for this tenant before sending an app login.",
    });
    expect(createTenantInvitationMock).not.toHaveBeenCalled();
  });

  it("rejects generated app logins when the community app disables tenant admin operator access", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_portal_instances" && state.action === "select") {
        return { data: buildCommunityPortalInstanceRow({ allowTenantAdmins: false }) };
      }
      return { data: null, error: null };
    });
    getInvitationsAdminDbMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/tenant/members/route");
    const response = await POST(new NextRequest("http://bfn-uoft.lvh.me:3000/api/tenant/members", {
      method: "POST",
      headers: {
        host: "bfn-uoft.lvh.me:3000",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        email: "operator@example.com",
        role: "admin",
        portalId: "portal-live",
        releaseId: "release-live",
      }),
    }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Choose a published community app with operator login enabled for this tenant before sending an app login.",
    });
    expect(createTenantInvitationMock).not.toHaveBeenCalled();
  });

  it("rejects generated app logins when the published app runtime contract is malformed", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_portal_instances" && state.action === "select") {
        return {
          data: buildCommunityPortalInstanceRow({
            runtimeOverrides: { schema: "legacy.portal_runtime", appId: "" },
          }),
        };
      }
      return { data: null, error: null };
    });
    getInvitationsAdminDbMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/tenant/members/route");
    const response = await POST(new NextRequest("http://bfn-uoft.lvh.me:3000/api/tenant/members", {
      method: "POST",
      headers: {
        host: "bfn-uoft.lvh.me:3000",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        email: "operator@example.com",
        role: "admin",
        portalId: "portal-live",
        releaseId: "release-live",
      }),
    }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Choose a published community app with operator login enabled for this tenant before sending an app login.",
    });
    expect(createTenantInvitationMock).not.toHaveBeenCalled();
  });

  it("rejects generated app logins when the published app runtime has an empty app id", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_portal_instances" && state.action === "select") {
        return {
          data: buildCommunityPortalInstanceRow({
            runtimeOverrides: { appId: "" },
          }),
        };
      }
      return { data: null, error: null };
    });
    getInvitationsAdminDbMock.mockReturnValue(db);

    const { POST } = await import("@/app/api/tenant/members/route");
    const response = await POST(new NextRequest("http://bfn-uoft.lvh.me:3000/api/tenant/members", {
      method: "POST",
      headers: {
        host: "bfn-uoft.lvh.me:3000",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        email: "operator@example.com",
        role: "admin",
        portalId: "portal-live",
        releaseId: "release-live",
      }),
    }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Choose a published community app with operator login enabled for this tenant before sending an app login.",
    });
    expect(createTenantInvitationMock).not.toHaveBeenCalled();
  });

  it("rejects viewer-role generated app logins before portal validation", async () => {
    const { POST } = await import("@/app/api/tenant/members/route");
    const response = await POST(new NextRequest("http://bfn-uoft.lvh.me:3000/api/tenant/members", {
      method: "POST",
      headers: {
        host: "bfn-uoft.lvh.me:3000",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        email: "viewer@example.com",
        role: "viewer",
        portalId: "portal-live",
      }),
    }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Community app operator logins require admin or editor role.",
    });
    expect(createTenantInvitationMock).not.toHaveBeenCalled();
  });

  it("rejects tenant admins who try to mint admin-level generated app logins", async () => {
    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: { id: "tenant-1", slug: "bfn-uoft", name: "BFN UofT" },
        tenantRole: "admin",
        user: { id: "admin-1", email: "admin@example.com" },
      },
    });

    const { POST } = await import("@/app/api/tenant/members/route");
    const response = await POST(new NextRequest("http://bfn-uoft.lvh.me:3000/api/tenant/members", {
      method: "POST",
      headers: {
        host: "bfn-uoft.lvh.me:3000",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        email: "operator@example.com",
        role: "admin",
        portalId: "portal-live",
        releaseId: "release-live",
      }),
    }));

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({
      error: "Cannot grant a role at or above your own",
    });
    expect(createTenantInvitationMock).not.toHaveBeenCalled();
  });

  it("returns a conflict when an invitation already exists", async () => {
    createTenantInvitationMock.mockRejectedValue(new Error("A pending invitation already exists for that email"));

    const { POST } = await import("@/app/api/tenant/members/route");
    const response = await POST(new NextRequest("http://localhost/api/tenant/members", {
      method: "POST",
      body: JSON.stringify({
        email: "operator@example.com",
        role: "editor",
      }),
    }));

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: "A pending invitation already exists for that email",
    });
  });

  it("removes a tenant member from the collection DELETE surface", async () => {
    const { DELETE } = await import("@/app/api/tenant/members/route");
    const response = await DELETE(new NextRequest("http://localhost/api/tenant/members", {
      method: "DELETE",
      body: JSON.stringify({
        userId: "550e8400-e29b-41d4-a716-446655440000",
      }),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(removeTenantMemberMock).toHaveBeenCalledWith({ ok: true }, {
      tenantId: "tenant-1",
      userId: "550e8400-e29b-41d4-a716-446655440000",
      actorUserId: "user-1",
      actorRole: "owner",
    });
  });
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
  const allowTenantAdmins = args.allowTenantAdmins ?? true;
  return {
    schema: "accelerator.tenant_portal_app_runtime",
    version: 1,
    appId: "app-live",
    tenantId: "tenant-1",
    solutionId: "solution-live",
    solutionSlug: "community-data-room",
    blueprintId: "blueprint-live",
    blueprintReleaseId: "release-live",
    contractLanguage: {
      manifestHash: "hash",
      blockLanguageCount: 1,
      requiredSurfaces: ["compact", "sidebar", "workspace"],
    },
    hierarchy: {
      portalId: "portal-live",
      rootObjectId: "portal-live",
      objectNamespace: "community",
    },
    login: {
      surface: "member_portal",
      accessPolicy: {
        schema: "accelerator.portal_instance_access_policy",
        version: 1,
        mode: "tenant_members",
        loginSurface: "member_portal",
        allowTenantAdmins,
        selectedUserIds: [],
        requiredRelationship: { relation: "can_read", objectType: "portal_object" },
        createdFrom: "template_default",
      },
      selectedUserCount: 0,
    },
    memberSetup: {
      steps: [],
      formPrimitive: "accelerator.request.create",
      ingestionPrimitive: "accelerator.source.capture",
      portalSetupPrimitive: "accelerator.portal.instantiate_solution",
      sourceIntake: null,
    },
    provisioning: {
      supportsManyPortalInstances: true,
      idempotencyScope: "tenant:portal:release",
      maxSelectedUsersPerBatch: 50,
      releaseScoped: true,
    },
    security: {
      draftReadsAllowed: false,
      requiresRelationshipCheck: true,
      allowTenantAdmins,
    },
    sharedWidgets: { widgets: [] },
  };
}
