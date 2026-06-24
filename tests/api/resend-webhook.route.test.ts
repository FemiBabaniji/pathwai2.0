import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const resolveEmailAdminDbMock = vi.fn();
const captureExceptionMock = vi.fn();

vi.mock("@/lib/email/client", () => ({
  resolveEmailAdminDb: resolveEmailAdminDbMock,
  getResendWebhookVerifier: () => ({
    webhooks: {
      verify: vi.fn(),
    },
  }),
  extractEmailDomain: vi.fn(),
}));

vi.mock("@/lib/observability/logger", () => ({
  getLogger: () => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  }),
  serializeError: (error: unknown) => error,
  withRequestObservability: async (
    _args: unknown,
    callback: () => Promise<Response>,
  ) => callback(),
}));

vi.mock("@/lib/observability/sentry", () => ({
  captureException: captureExceptionMock,
}));

describe("Resend webhook route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.RESEND_WEBHOOK_SECRET = "whsec_test";
    resolveEmailAdminDbMock.mockReturnValue({});
  });

  it("rejects invalid webhook signatures", async () => {
    const { POST } = await import("@/app/api/webhooks/resend/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/resend", {
      method: "POST",
      body: "{}",
    }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Invalid signature" });
  });
});
