import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGetBillingProvider = vi.fn();
const mockLoadBillingSnapshotByTenantId = vi.fn();
const mockResolveWorkspaceBillingContext = vi.fn();
const mockSyncBillingMirror = vi.fn();
const mockGetDemoAdminClient = vi.fn();

vi.mock("@/lib/billing/provider", () => ({
  getBillingProvider: mockGetBillingProvider,
}));

vi.mock("@/lib/billing/subscriptions", () => ({
  loadBillingSnapshotByTenantId: mockLoadBillingSnapshotByTenantId,
  resolveWorkspaceBillingContext: mockResolveWorkspaceBillingContext,
  syncBillingMirror: mockSyncBillingMirror,
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: mockGetDemoAdminClient,
}));

function createDb() {
  return {
    from(table: string) {
      if (table === "billing_webhook_events") {
        const updateChain = {
          error: null,
          eq() {
            return updateChain;
          },
        };

        return {
          insert: async () => ({ error: null }),
          update() {
            return updateChain;
          },
          select() {
            return this;
          },
          eq() {
            return this;
          },
          maybeSingle: async () => ({ data: null, error: null }),
        };
      }

      return {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        maybeSingle: async () => ({ data: null, error: null }),
      };
    },
  };
}

describe("processBillingWebhook", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    mockGetDemoAdminClient.mockReturnValue(null);
    mockResolveWorkspaceBillingContext.mockResolvedValue({ tenantId: "tenant-1" });
    mockLoadBillingSnapshotByTenantId.mockResolvedValue({
      tenantId: "tenant-1",
      ownerUserId: "owner-1",
      tenantName: "Acme",
      provider: "stripe",
      billingEmail: "owner@example.com",
      customerId: "cus_123",
      subscriptionId: "sub_123",
      priceId: "price_123",
      status: "past_due",
      planCode: "starter",
      interval: "month",
      trialStartedAt: null,
      trialEndsAt: null,
      subscriptionStartedAt: null,
      currentPeriodEndAt: null,
      gracePeriodEndsAt: "2026-04-10T00:00:00.000Z",
      accessSuspendedAt: "2026-04-15T00:00:00.000Z",
      lastPaymentFailedAt: "2026-04-01T00:00:00.000Z",
      lastPaymentSucceededAt: null,
      lastWebhookAt: null,
      lastWebhookEventId: null,
    });
  });

  it("acks duplicate webhook events without replaying side effects", async () => {
    const duplicateDb = {
      from(table: string) {
        if (table === "billing_webhook_events") {
          return {
            insert: async () => ({ error: { code: "23505", message: "duplicate key value violates unique constraint" } }),
            select() {
              return this;
            },
            eq() {
              return this;
            },
            maybeSingle: async () => ({
              data: {
                tenant_id: "tenant-1",
                status: "processed",
                processed_at: "2026-04-27T10:05:00.000Z",
              },
              error: null,
            }),
          };
        }

        return {
          select() {
            return this;
          },
          eq() {
            return this;
          },
          maybeSingle: async () => ({ data: null, error: null }),
        };
      },
    };
    const event = {
      id: "evt_duplicate",
      type: "customer.subscription.updated",
      createdAt: "2026-04-27T10:00:00.000Z",
      data: {
        object: {
          metadata: { tenantId: "tenant-1" },
        },
      },
    };
    mockGetBillingProvider.mockReturnValue({
      verifyWebhookSignature: () => event,
      normalizeSubscription: vi.fn(),
    });

    const { processBillingWebhook } = await import("@/lib/billing/webhook");
    const result = await processBillingWebhook({
      db: duplicateDb as never,
      payload: "{}",
      signatureHeader: "t=1,v1=sig",
      providerName: "stripe",
    });

    expect(result).toMatchObject({
      received: true,
      alreadyProcessed: true,
      duplicate: false,
      tenantId: "tenant-1",
      eventId: "evt_duplicate",
      eventType: "customer.subscription.updated",
    });
    expect(mockSyncBillingMirror).not.toHaveBeenCalled();
  });

  it("syncs local billing state from subscription updates", async () => {
    const event = {
      id: "evt_1",
      type: "customer.subscription.updated",
      createdAt: "2026-04-27T10:00:00.000Z",
      data: {
        object: {
          metadata: { tenantId: "tenant-1" },
        },
      },
    };
    mockGetBillingProvider.mockReturnValue({
      verifyWebhookSignature: () => event,
      normalizeSubscription: () => ({
        customerId: "cus_123",
        subscriptionId: "sub_123",
        priceId: "price_456",
        status: "active",
        planCode: "pro",
        interval: "year",
        trialEndsAt: null,
        subscriptionStartedAt: "2026-04-01T00:00:00.000Z",
        currentPeriodEndAt: "2027-04-01T00:00:00.000Z",
        metadata: { tenantId: "tenant-1" },
      }),
    });

    const { processBillingWebhook } = await import("@/lib/billing/webhook");
    const result = await processBillingWebhook({
      db: createDb() as never,
      payload: "{}",
      signatureHeader: "t=1,v1=sig",
      providerName: "stripe",
    });

    expect(result.received).toBe(true);
    expect(mockSyncBillingMirror).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
      tenantId: "tenant-1",
      priceId: "price_456",
      status: "active",
      planCode: "pro",
      interval: "year",
      gracePeriodEndsAt: null,
      accessSuspendedAt: null,
    }));
  });

  it("starts a grace period on invoice payment failures", async () => {
    const event = {
      id: "evt_2",
      type: "invoice.payment_failed",
      createdAt: "2026-04-27T10:00:00.000Z",
      data: {
        object: {
          id: "in_123",
          customer: "cus_123",
          metadata: { tenantId: "tenant-1" },
          customer_email: "owner@example.com",
        },
      },
    };
    mockLoadBillingSnapshotByTenantId.mockResolvedValueOnce({
      status: "active",
    });
    mockGetBillingProvider.mockReturnValue({
      verifyWebhookSignature: () => event,
      normalizeSubscription: vi.fn(),
    });

    const { processBillingWebhook } = await import("@/lib/billing/webhook");
    await processBillingWebhook({
      db: createDb() as never,
      payload: "{}",
      signatureHeader: "t=1,v1=sig",
      providerName: "stripe",
    });

    expect(mockSyncBillingMirror).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
      tenantId: "tenant-1",
      status: "past_due",
      lastPaymentFailedAt: "2026-04-27T10:00:00.000Z",
      gracePeriodEndsAt: "2026-05-11T10:00:00.000Z",
    }));
  });

  it("clears suspension state when payment recovers", async () => {
    const event = {
      id: "evt_3",
      type: "invoice.payment_succeeded",
      createdAt: "2026-04-27T12:00:00.000Z",
      data: {
        object: {
          id: "in_456",
          customer: "cus_123",
          metadata: { tenantId: "tenant-1" },
        },
      },
    };
    mockLoadBillingSnapshotByTenantId.mockResolvedValueOnce({
      status: "past_due",
    });
    mockGetBillingProvider.mockReturnValue({
      verifyWebhookSignature: () => event,
      normalizeSubscription: vi.fn(),
    });

    const { processBillingWebhook } = await import("@/lib/billing/webhook");
    await processBillingWebhook({
      db: createDb() as never,
      payload: "{}",
      signatureHeader: "t=1,v1=sig",
      providerName: "stripe",
    });

    expect(mockSyncBillingMirror).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
      tenantId: "tenant-1",
      status: "active",
      gracePeriodEndsAt: null,
      accessSuspendedAt: null,
      lastPaymentFailedAt: null,
      lastPaymentSucceededAt: "2026-04-27T12:00:00.000Z",
    }));
  });
});
