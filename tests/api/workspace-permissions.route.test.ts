import { beforeEach, describe, expect, it, vi } from "vitest";

const requireWorkspaceOwnerMock = vi.fn();
const requireWorkspaceRoleMock = vi.fn();
const enforceWorkspaceLimitMock = vi.fn();

vi.mock("@/lib/auth/requireAuth", () => ({
  requireWorkspaceOwner: requireWorkspaceOwnerMock,
  requireWorkspaceRole: requireWorkspaceRoleMock,
}));

vi.mock("@/lib/billing/workspace-limits", () => ({
  enforceWorkspaceLimit: enforceWorkspaceLimitMock,
}));

vi.mock("@/lib/workspace-membership", () => ({
  normalizeWorkspaceRole: (value: unknown) => value === "viewer" ? "viewer" : value === "editor" ? "editor" : "owner",
}));

describe("workspace permissions routes", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("blocks non-owners from creating a billing checkout session", async () => {
    requireWorkspaceOwnerMock.mockResolvedValue({
      success: false,
      response: Response.json({ error: "Forbidden" }, { status: 403 }),
    });

    const { POST } = await import("@/app/api/workspace/billing/checkout/route");
    const response = await POST(new Request("http://localhost/api/workspace/billing/checkout", {
      method: "POST",
    }) as never);

    expect(response.status).toBe(403);
  });

  it("invites a workspace editor under the owner workspace and enforces teammate seats there", async () => {
    const upsertSpy = vi.fn().mockReturnValue({
      select() {
        return {
          single: async () => ({
            data: { workspace_owner_id: "owner-1", user_id: "editor-2", role: "editor" },
            error: null,
          }),
        };
      },
    });

    requireWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "owner-1" },
        workspaceOwnerId: "owner-1",
        workspaceRole: "owner",
        supabase: {
          from() {
            return {
              upsert: upsertSpy,
            };
          },
        },
      },
    });
    enforceWorkspaceLimitMock.mockResolvedValue({
      effectivePlan: "starter",
      check: {
        exceeded: false,
        current: 1,
        next: 2,
        limit: 3,
      },
    });

    const { POST } = await import("@/app/api/workspace/members/route");
    const response = await POST(new Request("http://localhost/api/workspace/members", {
      method: "POST",
      body: JSON.stringify({ userId: "editor-2", role: "editor" }),
      headers: { "Content-Type": "application/json" },
    }) as never);
    const json = await response.json();

    expect(response.status).toBe(201);
    expect(enforceWorkspaceLimitMock).toHaveBeenCalledWith({
      supabase: expect.any(Object),
      workspaceOwnerId: "owner-1",
      key: "teammates",
    });
    expect(json.member.role).toBe("editor");
  });
});
