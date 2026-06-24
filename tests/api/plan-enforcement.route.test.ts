import { beforeEach, describe, expect, it, vi } from "vitest";

const requireWorkspaceRoleMock = vi.fn();
const enforceWorkspaceLimitMock = vi.fn();
const createLiveDealRoomMock = vi.fn();

vi.mock("@/lib/auth/requireAuth", () => ({
  requireWorkspaceRole: requireWorkspaceRoleMock,
}));

vi.mock("@/lib/billing/workspace-limits", () => ({
  enforceWorkspaceLimit: enforceWorkspaceLimitMock,
}));

vi.mock("@/lib/live-deal-room/commands/create-room", () => ({
  createLiveDealRoom: createLiveDealRoomMock,
}));

describe("plan enforcement routes", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("blocks creating a normal engagement when the active engagement limit is exceeded", async () => {
    requireWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        workspaceOwnerId: "user-1",
        workspaceRole: "owner",
        supabase: {},
      },
    });
    enforceWorkspaceLimitMock.mockResolvedValue({
      effectivePlan: "free",
      check: {
        exceeded: true,
        current: 1,
        next: 2,
        limit: 1,
      },
    });
    createLiveDealRoomMock.mockImplementation(async () => {
      const limitState = await enforceWorkspaceLimitMock({
        supabase: {},
        workspaceOwnerId: "user-1",
        key: "activeEngagements",
      });
      return {
        kind: "plan_limit_exceeded",
        limitState,
      };
    });

    const { POST } = await import("@/app/api/engagements/route");
    const response = await POST(new Request("http://localhost/api/engagements", {
      method: "POST",
      body: JSON.stringify({ name: "New engagement" }),
      headers: { "Content-Type": "application/json" },
    }) as never);
    const json = await response.json();

    expect(response.status).toBe(403);
    expect(json.code).toBe("plan_limit_exceeded");
    expect(enforceWorkspaceLimitMock).toHaveBeenCalledWith({
      supabase: {},
      workspaceOwnerId: "user-1",
      key: "activeEngagements",
    });
  });

  it("allows the hidden workspace onboarding engagement to bypass active engagement limits", async () => {
    requireWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        workspaceOwnerId: "user-1",
        workspaceRole: "owner",
        supabase: {
          from() {
            const chain = {
              select() {
                return this;
              },
              like() {
                return Promise.resolve({ data: [], error: null });
              },
              insert() {
                return {
                  select() {
                    return {
                      single: async () => ({ data: { id: "eng-1" }, error: null }),
                    };
                  },
                };
              },
              rpc: async () => ({ error: null }),
            };
            return chain;
          },
          rpc: async () => ({ error: null }),
        },
      },
    });
    enforceWorkspaceLimitMock.mockResolvedValue({
      effectivePlan: "free",
      check: {
        exceeded: true,
        current: 1,
        next: 2,
        limit: 1,
      },
    });
    createLiveDealRoomMock.mockResolvedValue({
      kind: "ok",
      engagement: { id: "eng-1" },
    });

    const { POST } = await import("@/app/api/engagements/route");
    const response = await POST(new Request("http://localhost/api/engagements", {
      method: "POST",
      body: JSON.stringify({
        name: "Workspace source setup",
        source: "workspace_onboarding",
      }),
      headers: { "Content-Type": "application/json" },
    }) as never);

    expect(response.status).toBe(201);
    expect(enforceWorkspaceLimitMock).not.toHaveBeenCalled();
  });
});
