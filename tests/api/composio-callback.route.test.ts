import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

const verifyOAuthStateMock = vi.fn();

vi.mock("@/lib/integrations/crypto", () => ({
  verifyOAuthState: verifyOAuthStateMock,
  sanitizeOAuthReturnUrl: (value: string | null | undefined) => {
    if (typeof value !== "string") return "/dashboard";
    const trimmed = value.trim();
    return trimmed.startsWith("/") && !trimmed.startsWith("//") ? trimmed : "/dashboard";
  },
}));

describe("composio callback route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-key";
  });

  it("redirects invalid callback state to a safe local path", async () => {
    verifyOAuthStateMock.mockReturnValue(null);

    const { GET } = await import("@/app/api/integrations/composio/callback/route");
    const response = await GET(new NextRequest("http://localhost/api/integrations/composio/callback?state=bad-state"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3000/dashboard?error=invalid_state&message=Invalid+or+expired+OAuth+state.");
  });

  it("rejects provider error redirects that try to escape the app origin", async () => {
    verifyOAuthStateMock.mockReturnValue({
      provider: "whatsapp",
      engagementId: "eng-1",
      integrationId: "int-1",
      returnUrl: "https://evil.example/owned",
      nonce: "nonce",
      exp: Math.floor(Date.now() / 1000) + 600,
    });

    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagement_integrations" && state.action === "select") {
        return {
          data: {
            integration_type: "whatsapp",
            settings: {},
          },
        };
      }

      if (state.table === "engagement_integrations" && state.action === "update") {
        return { data: {} };
      }

      return { data: null };
    });

    vi.doMock("@supabase/supabase-js", () => ({
      createClient: vi.fn(() => supabase),
    }));

    const { GET } = await import("@/app/api/integrations/composio/callback/route");
    const response = await GET(new NextRequest("http://localhost/api/integrations/composio/callback?state=signed&status=error&error=denied"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3000/dashboard?error=oauth_failed&message=denied");
  });
});
