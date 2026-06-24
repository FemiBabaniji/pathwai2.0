import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createDurableBlockPocketMcpScopeAuthorizer } from "@/lib/accelerator/block-pocket-mcp-scope-authorization";
import { POST } from "@/app/api/app/portal/[portalId]/mcp-scope-authorization/route";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const {
  getPortalServiceRoleDbMock,
  loadServerUserContextMock,
} = vi.hoisted(() => ({
  getPortalServiceRoleDbMock: vi.fn(),
  loadServerUserContextMock: vi.fn(),
}));

vi.mock("@/lib/auth/server-user", () => ({
  loadServerUserContext: loadServerUserContextMock,
}));

vi.mock("@/lib/portal/service-role-boundary", () => ({
  getPortalServiceRoleDb: getPortalServiceRoleDbMock,
}));

const SECRET = "test-mcp-scope-route-secret-0000000000000000";
const TENANT_ID = "11111111-1111-4111-8111-111111111111";
const PORTAL_ID = "22222222-2222-4222-8222-222222222222";
const RELEASE_ID = "release-1";
const USER_ID = "33333333-3333-4333-8333-333333333333";

describe("generated portal MCP scope authorization route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ACCELERATOR_MCP_SCOPE_AUTH_SECRET = SECRET;
    loadServerUserContextMock.mockResolvedValue({ user: { id: USER_ID } });
  });

  it("issues a short-lived signed MCP scope only after durable portal relationship authorization", async () => {
    const db = createMcpScopeRouteDb({ relationshipRows: [{ relation: "can_read", expires_at: null }] });
    getPortalServiceRoleDbMock.mockReturnValue(db);

    const response = await POST(
      new NextRequest(`http://localhost/api/app/portal/${PORTAL_ID}/mcp-scope-authorization?releaseId=${RELEASE_ID}`, {
        method: "POST",
      }),
      { params: Promise.resolve({ portalId: PORTAL_ID }) },
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.scope).toEqual({ tenantId: TENANT_ID, portalId: PORTAL_ID, releaseId: RELEASE_ID });
    expect(json.authorization).toMatchObject({
      actorId: USER_ID,
      audience: "accelerator-block-pocket-context",
      subjectUserId: USER_ID,
    });
    expect(Date.parse(json.authorization.expiresAt) - Date.parse(json.authorization.issuedAt)).toBeLessThanOrEqual(5 * 60 * 1000);
    await expect(createDurableBlockPocketMcpScopeAuthorizer(db as never, SECRET)({
      authorization: json.authorization,
      scope: json.scope,
    })).resolves.toEqual({ actorId: USER_ID, subjectUserId: USER_ID });
    expect(findQuery(db.queries, "admin_audit_events", "insert", (query) => (
      (query.values as { action?: string }).action === "accelerator.mcp_scope_authorization.issued"
    ))).toMatchObject({
      values: expect.objectContaining({
        actor_user_id: USER_ID,
        target_tenant_id: TENANT_ID,
        target_user_id: USER_ID,
        metadata_json: expect.objectContaining({
          portalId: PORTAL_ID,
          releaseId: RELEASE_ID,
        }),
      }),
    });
    expect(findQuery(db.queries, "admin_audit_events", "insert", (query) => (
      (query.values as { action?: string }).action === "accelerator.mcp_scope_authorization.used"
    ))).toBeTruthy();
    expect(findQuery(db.queries, "tenant_relationship_tuples", "select")).toMatchObject({
      filters: expect.arrayContaining([
        { op: "eq", column: "portal_id", value: PORTAL_ID },
        { op: "eq", column: "object_id", value: PORTAL_ID },
      ]),
    });
  });

  it("denies MCP scope issuance when the portal relationship is expired", async () => {
    const db = createMcpScopeRouteDb({
      relationshipRows: [{ relation: "can_read", expires_at: "2000-01-01T00:00:00.000Z" }],
    });
    getPortalServiceRoleDbMock.mockReturnValue(db);

    const response = await POST(
      new NextRequest(`http://localhost/api/app/portal/${PORTAL_ID}/mcp-scope-authorization`, {
        method: "POST",
        body: JSON.stringify({ releaseId: RELEASE_ID }),
      }),
      { params: Promise.resolve({ portalId: PORTAL_ID }) },
    );
    const json = await response.json();

    expect(response.status).toBe(403);
    expect(json.error).toContain("denied by portal access policy");
  });

  it("does not issue MCP scope authorization when durable audit recording fails", async () => {
    const db = createMcpScopeRouteDb({
      auditErrorAction: "accelerator.mcp_scope_authorization.issued",
      relationshipRows: [{ relation: "can_read", expires_at: null }],
    });
    getPortalServiceRoleDbMock.mockReturnValue(db);

    const response = await POST(
      new NextRequest(`http://localhost/api/app/portal/${PORTAL_ID}/mcp-scope-authorization?releaseId=${RELEASE_ID}`, {
        method: "POST",
      }),
      { params: Promise.resolve({ portalId: PORTAL_ID }) },
    );
    const json = await response.json();

    expect(response.status).toBe(500);
    expect(json.error).toContain("audit failed");
    expect(json.authorization).toBeUndefined();
  });

  it("denies MCP scope use when durable use-audit recording fails", async () => {
    const routeDb = createMcpScopeRouteDb({ relationshipRows: [{ relation: "can_read", expires_at: null }] });
    getPortalServiceRoleDbMock.mockReturnValue(routeDb);
    const response = await POST(
      new NextRequest(`http://localhost/api/app/portal/${PORTAL_ID}/mcp-scope-authorization?releaseId=${RELEASE_ID}`, {
        method: "POST",
      }),
      { params: Promise.resolve({ portalId: PORTAL_ID }) },
    );
    const json = await response.json();
    const useDb = createMcpScopeRouteDb({
      auditErrorAction: "accelerator.mcp_scope_authorization.used",
      relationshipRows: [{ relation: "can_read", expires_at: null }],
    });

    await expect(createDurableBlockPocketMcpScopeAuthorizer(useDb as never, SECRET)({
      authorization: json.authorization,
      scope: json.scope,
    })).rejects.toThrow("forced audit failure");
  });

  it("denies MCP scope issuance when the current selected-user release omits the subject", async () => {
    const db = createMcpScopeRouteDb({
      relationshipRows: [{ relation: "can_read", expires_at: null }],
      selectedUserIds: ["44444444-4444-4444-8444-444444444444"],
    });
    getPortalServiceRoleDbMock.mockReturnValue(db);

    const response = await POST(
      new NextRequest(`http://localhost/api/app/portal/${PORTAL_ID}/mcp-scope-authorization`, {
        method: "POST",
        body: JSON.stringify({ releaseId: RELEASE_ID }),
      }),
      { params: Promise.resolve({ portalId: PORTAL_ID }) },
    );
    const json = await response.json();

    expect(response.status).toBe(403);
    expect(json.error).toContain("denied by portal access policy");
    expect(findQuery(db.queries, "tenant_relationship_tuples", "select")).toBeFalsy();
  });

  it("does not issue MCP scope authorization without a logged-in user or signing secret", async () => {
    getPortalServiceRoleDbMock.mockReturnValue(createMcpScopeRouteDb({ relationshipRows: [] }));
    loadServerUserContextMock.mockResolvedValueOnce({ user: null });

    const unauthenticated = await POST(
      new NextRequest(`http://localhost/api/app/portal/${PORTAL_ID}/mcp-scope-authorization?releaseId=${RELEASE_ID}`, {
        method: "POST",
      }),
      { params: Promise.resolve({ portalId: PORTAL_ID }) },
    );
    expect(unauthenticated.status).toBe(401);

    process.env.ACCELERATOR_MCP_SCOPE_AUTH_SECRET = "";
    const unsigned = await POST(
      new NextRequest(`http://localhost/api/app/portal/${PORTAL_ID}/mcp-scope-authorization?releaseId=${RELEASE_ID}`, {
        method: "POST",
      }),
      { params: Promise.resolve({ portalId: PORTAL_ID }) },
    );
    expect(unsigned.status).toBe(503);
  });
});

function createMcpScopeRouteDb(args: {
  auditErrorAction?: string;
  relationshipRows: Array<{ relation: string; expires_at: string | null }>;
  selectedUserIds?: string[];
}) {
  return createSupabaseMock((state) => {
    if (state.table === "admin_audit_events" && state.action === "insert") {
      const action = (state.values as { action?: unknown }).action;
      return action === args.auditErrorAction
        ? { error: { message: "forced audit failure" } }
        : { data: state.values, error: null };
    }
    if (state.table === "accelerator_portal_instances" && state.action === "select") {
      return {
        data: {
          tenant_id: TENANT_ID,
          portal_id: PORTAL_ID,
          blueprint_release_id: RELEASE_ID,
          runtime_state: "published",
          access_policy_json: {
            allowTenantAdmins: false,
            mode: "selected_users",
            requiredRelationship: { relation: "can_read", objectType: "portal_object" },
            selectedUserIds: args.selectedUserIds ?? [USER_ID],
          },
        },
      };
    }
    if (state.table === "tenant_members" && state.action === "select") {
      return { data: null };
    }
    if (state.table === "tenant_relationship_tuples" && state.action === "select") {
      return { data: args.relationshipRows };
    }
    return { data: null, error: null };
  });
}
