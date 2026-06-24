import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getDemoAdminClientMock = vi.fn();
const verifyOAuthStateMock = vi.fn();
const encryptCredentialsMock = vi.fn();
const exchangeCodeForTokensMock = vi.fn();
const fetchUserInfoMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/integrations/crypto", () => ({
  verifyOAuthState: verifyOAuthStateMock,
  encryptCredentials: encryptCredentialsMock,
}));

vi.mock("@/lib/integrations/providers", () => ({
  exchangeCodeForTokens: exchangeCodeForTokensMock,
  fetchUserInfo: fetchUserInfoMock,
}));

describe("OAuth callback route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("redirects provider-side OAuth errors back to the original return URL", async () => {
    verifyOAuthStateMock.mockReturnValue({
      provider: "notion",
      engagementId: "eng-1",
      integrationId: "int-1",
      returnUrl: "/workspace",
    });

    const { GET } = await import("@/app/api/integrations/oauth/callback/route");
    const response = await GET(new NextRequest("http://localhost/api/integrations/oauth/callback?state=encoded-state&error=access_denied&error_description=User%20denied"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3000/workspace?error=oauth_failed&message=User%20denied");
    expect(verifyOAuthStateMock).toHaveBeenCalledWith("encoded-state");
  });
});
