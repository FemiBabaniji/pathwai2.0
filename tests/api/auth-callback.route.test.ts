import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const createClientMock = vi.fn();
const exchangeCodeForSessionMock = vi.fn();
const verifyOtpMock = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

describe("auth callback route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    createClientMock.mockResolvedValue({
      auth: {
        exchangeCodeForSession: exchangeCodeForSessionMock,
        verifyOtp: verifyOtpMock,
      },
    });
  });

  it("redirects to the next path stored in the OAuth cookie when no next query is present", async () => {
    exchangeCodeForSessionMock.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });

    const { GET } = await import("@/app/auth/callback/route");
    const request = new NextRequest("https://preview.coarray.test/auth/callback?code=test-code", {
      headers: {
        cookie: "coarray-auth-next=%2Fdashboard%2Fintake",
      },
    });

    const response = await GET(request);

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://preview.coarray.test/dashboard/intake");
    expect(response.cookies.get("coarray-auth-next")?.maxAge).toBe(0);
  });

  it("redirects magic-link callbacks back to the browser host instead of the internal dev origin", async () => {
    verifyOtpMock.mockResolvedValue({
      data: { user: { id: "founder-user-1" } },
      error: null,
    });

    const { GET } = await import("@/app/auth/callback/route");
    const request = new NextRequest("http://0.0.0.0:3000/auth/callback?token_hash=hash-1&type=magiclink&next=%2Ffounder-portal", {
      headers: {
        host: "bfn-uoft.lvh.me:3000",
      },
    });

    const response = await GET(request);

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://bfn-uoft.lvh.me:3000/founder-portal");
    expect(verifyOtpMock).toHaveBeenCalledWith({
      token_hash: "hash-1",
      type: "magiclink",
    });
  });
});
