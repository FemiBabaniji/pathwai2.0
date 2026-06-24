import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRequireWorkspaceOwner = vi.fn();
const mockCreateCheckoutSessionForWorkspace = vi.fn();
const mockCreateBillingPortalSessionForWorkspace = vi.fn();
const mockProcessBillingWebhook = vi.fn();
const mockCreateClient = vi.fn();

vi.mock("@/lib/auth/requireAuth", () => ({
  requireWorkspaceOwner: mockRequireWorkspaceOwner,
}));

vi.mock("@/lib/billing/subscriptions", () => ({
  createCheckoutSessionForWorkspace: mockCreateCheckoutSessionForWorkspace,
  createBillingPortalSessionForWorkspace: mockCreateBillingPortalSessionForWorkspace,
}));

vi.mock("@/lib/billing/webhook", () => ({
  processBillingWebhook: mockProcessBillingWebhook,
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: mockCreateClient,
}));

describe("workspace billing routes", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://supabase.test";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-test";
  });

  it("creates a checkout session through the billing subscriptions layer", async () => {
    mockRequireWorkspaceOwner.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1", email: "owner@example.com" },
        workspaceOwnerId: "user-1",
        workspaceRole: "owner",
        supabase: {},
      },
    });
    mockCreateCheckoutSessionForWorkspace.mockResolvedValue({
      id: "cs_123",
      url: "https://checkout.stripe.test/session",
    });

    const { POST } = await import("@/app/api/workspace/billing/checkout/route");
    const response = await POST(new Request("http://localhost/api/workspace/billing/checkout", { method: "POST" }) as never);
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(mockCreateCheckoutSessionForWorkspace).toHaveBeenCalledWith(expect.objectContaining({
      workspaceOwnerId: "user-1",
      userEmail: "owner@example.com",
      successUrl: "http://localhost:3000/workspace?billing=success",
      cancelUrl: "http://localhost:3000/workspace?billing=cancelled",
    }));
    expect(json.checkoutUrl).toBe("https://checkout.stripe.test/session");
  });

  it("creates a billing portal session through the billing subscriptions layer", async () => {
    mockRequireWorkspaceOwner.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1", email: "owner@example.com" },
        workspaceOwnerId: "user-1",
        workspaceRole: "owner",
        supabase: {},
      },
    });
    mockCreateBillingPortalSessionForWorkspace.mockResolvedValue({ url: "https://billing.stripe.test/portal" });

    const { POST } = await import("@/app/api/workspace/billing/portal/route");
    const response = await POST(new Request("http://localhost/api/workspace/billing/portal", { method: "POST" }) as never);
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(mockCreateBillingPortalSessionForWorkspace).toHaveBeenCalledWith({
      db: {},
      workspaceOwnerId: "user-1",
      returnUrl: "http://localhost:3000/workspace?billing=portal",
    });
    expect(json.portalUrl).toBe("https://billing.stripe.test/portal");
  });

  it("maps a Stripe webhook through the shared billing webhook processor", async () => {
    mockCreateClient.mockReturnValue({});
    mockProcessBillingWebhook.mockResolvedValue({
      received: true,
      tenantId: "tenant-1",
      eventId: "evt_123",
      eventType: "customer.subscription.updated",
    });

    const { POST } = await import("@/app/api/webhooks/stripe/route");
    const request = new Request("http://localhost/api/webhooks/stripe", {
      method: "POST",
      headers: {
        "stripe-signature": "t=123,v1=test",
      },
      body: JSON.stringify({ hello: "world" }),
    });
    const response = await POST(request as never);
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(mockProcessBillingWebhook).toHaveBeenCalledWith({
      db: {},
      payload: JSON.stringify({ hello: "world" }),
      signatureHeader: "t=123,v1=test",
      providerName: "stripe",
    });
    expect(json.received).toBe(true);
    expect(json.eventType).toBe("customer.subscription.updated");
  });

  it("rejects invalid webhook signatures", async () => {
    mockCreateClient.mockReturnValue({});
    mockProcessBillingWebhook.mockRejectedValue(new Error("Invalid Stripe signature"));

    const { POST } = await import("@/app/api/webhooks/stripe/route");
    const request = new Request("http://localhost/api/webhooks/stripe", {
      method: "POST",
      headers: {
        "stripe-signature": "t=123,v1=bad",
      },
      body: JSON.stringify({ hello: "world" }),
    });
    const response = await POST(request as never);
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.error).toBe("Invalid Stripe signature");
  });
});
