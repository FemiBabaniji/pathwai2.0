import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const loadFounderPortalEditingSessionMock = vi.fn();
const buildAuthUrlMock = vi.fn();
const createClientMock = vi.fn();
const getDemoAdminClientMock = vi.fn();
const createOAuthStateMock = vi.fn();
const sanitizeOAuthReturnUrlMock = vi.fn();

vi.mock("@/lib/accelerator/founder-portal-session", () => ({
  loadFounderPortalEditingSession: loadFounderPortalEditingSessionMock,
}));

vi.mock("@/lib/integrations/providers", async () => {
  const actual = await vi.importActual<typeof import("@/lib/integrations/providers")>("@/lib/integrations/providers");
  return {
    ...actual,
    buildAuthUrl: buildAuthUrlMock,
  };
});

vi.mock("@/lib/integrations/crypto", () => ({
  createOAuthState: createOAuthStateMock,
  sanitizeOAuthReturnUrl: sanitizeOAuthReturnUrlMock,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

describe("portal discord route family boundaries", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    getDemoAdminClientMock.mockReturnValue({ from: vi.fn() });
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-1",
              email: "founder@example.com",
            },
          },
        }),
      },
    });
    loadFounderPortalEditingSessionMock.mockResolvedValue({
      ok: true,
      session: {
        canEdit: true,
        context: {
          portal: {
            id: "portal-1",
          },
        },
      },
    });
    buildAuthUrlMock.mockReturnValue("https://discord.example/oauth");
    createOAuthStateMock.mockReturnValue("signed-state");
    sanitizeOAuthReturnUrlMock.mockImplementation((value: string) => value);
  });

  it("uses the accelerator callback path for /api/t/portal discord linking", async () => {
    const { GET } = await import("@/app/api/t/portal/[slug]/discord/link/route");
    const response = await GET(
      new NextRequest("http://localhost/api/t/portal/demo/discord/link?token=share-token"),
      { params: Promise.resolve({ slug: "demo" }) },
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://discord.example/oauth");
    expect(buildAuthUrlMock).toHaveBeenCalledWith(
      "discord",
      expect.any(String),
      undefined,
      expect.objectContaining({
        redirectUri: "http://localhost:3000/api/t/portal/discord/callback",
        scopes: ["identify"],
      }),
    );
  });

  it("uses the immigration callback path for /api/i/portal discord linking", async () => {
    const { GET } = await import("@/app/api/i/portal/[slug]/discord/link/route");
    const response = await GET(
      new NextRequest("http://localhost/api/i/portal/demo/discord/link?token=share-token"),
      { params: Promise.resolve({ slug: "demo" }) },
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://discord.example/oauth");
    expect(buildAuthUrlMock).toHaveBeenCalledWith(
      "discord",
      expect.any(String),
      undefined,
      expect.objectContaining({
        redirectUri: "http://localhost:3000/api/i/portal/discord/callback",
        scopes: ["identify"],
      }),
    );
  });

  it("retires the shared callback without accelerator runtime work", async () => {
    const { GET } = await import("@/app/api/portal/discord/callback/route");
    const response = await GET();

    expect(response.status).toBe(410);
    await expect(response.json()).resolves.toEqual({
      error: "This callback route has been retired.",
    });
  });
});
