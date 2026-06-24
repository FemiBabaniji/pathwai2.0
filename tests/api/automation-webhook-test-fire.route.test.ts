import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAutomationAuthMock = vi.fn();
const decryptMock = vi.fn();

vi.mock("@/lib/automation-auth", () => ({
  requireAutomationAuth: requireAutomationAuthMock,
  decryptAutomationWebhookSecret: decryptMock,
}));

function makeDb(subscription: Record<string, unknown> | null) {
  return {
    from() {
      const api: Record<string, unknown> = {};
      api.select = () => api;
      api.eq = () => api;
      api.maybeSingle = async () => ({ data: subscription, error: null });
      return api;
    },
  };
}

const fetchMock = vi.fn();

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  decryptMock.mockReturnValue("test-secret");
  vi.stubGlobal("fetch", fetchMock);
});

describe("POST /api/automation/v1/webhook-subscriptions/[id]/test-fire", () => {
  it("signs and POSTs a synthetic webhook.test event", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 200 }));
    const db = makeDb({
      id: "sub-1",
      tenant_id: "tenant-1",
      automation_account_id: "auto-1",
      target_url: "https://example.com/webhook",
      secret_encrypted: "encrypted",
      status: "active",
    });
    requireAutomationAuthMock.mockResolvedValue({
      success: true,
      context: { db, tenantId: "tenant-1", automationAccountId: "auto-1", automationApiKeyId: "key-1", actingUserId: "user-1" },
    });

    const { POST } = await import("@/app/api/automation/v1/webhook-subscriptions/[subscriptionId]/test-fire/route");
    const response = await POST(
      new NextRequest("http://localhost/api/automation/v1/webhook-subscriptions/sub-1/test-fire", { method: "POST" }),
      { params: Promise.resolve({ subscriptionId: "sub-1" }) },
    );

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://example.com/webhook");
    expect((init as RequestInit).method).toBe("POST");
    const headers = (init as RequestInit).headers as Record<string, string>;
    expect(headers["x-coarray-event-type"]).toBe("webhook.test");
    expect(headers["x-coarray-signature"]).toMatch(/^sha256=/);
  });

  it("returns 502 on non-2xx response from target", async () => {
    fetchMock.mockResolvedValue(new Response("oops", { status: 500 }));
    const db = makeDb({
      id: "sub-1",
      tenant_id: "tenant-1",
      automation_account_id: "auto-1",
      target_url: "https://example.com/webhook",
      secret_encrypted: "encrypted",
      status: "active",
    });
    requireAutomationAuthMock.mockResolvedValue({
      success: true,
      context: { db, tenantId: "tenant-1", automationAccountId: "auto-1", automationApiKeyId: "key-1", actingUserId: "user-1" },
    });

    const { POST } = await import("@/app/api/automation/v1/webhook-subscriptions/[subscriptionId]/test-fire/route");
    const response = await POST(
      new NextRequest("http://localhost/api/automation/v1/webhook-subscriptions/sub-1/test-fire", { method: "POST" }),
      { params: Promise.resolve({ subscriptionId: "sub-1" }) },
    );

    expect(response.status).toBe(502);
    const json = await response.json();
    expect(json.data.responseStatus).toBe(500);
  });

  it("returns 404 when subscription not found", async () => {
    const db = makeDb(null);
    requireAutomationAuthMock.mockResolvedValue({
      success: true,
      context: { db, tenantId: "tenant-1", automationAccountId: "auto-1", automationApiKeyId: "key-1", actingUserId: "user-1" },
    });

    const { POST } = await import("@/app/api/automation/v1/webhook-subscriptions/[subscriptionId]/test-fire/route");
    const response = await POST(
      new NextRequest("http://localhost/api/automation/v1/webhook-subscriptions/missing/test-fire", { method: "POST" }),
      { params: Promise.resolve({ subscriptionId: "missing" }) },
    );
    expect(response.status).toBe(404);
  });
});
