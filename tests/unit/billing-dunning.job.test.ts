import { beforeEach, describe, expect, it, vi } from "vitest";
import { billingDunningReminderJob } from "@/jobs/billing-dunning-reminder";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const mockSendBillingDunningEmail = vi.fn();
const mockSyncBillingMirror = vi.fn();

vi.mock("@/lib/billing/subscriptions", () => ({
  sendBillingDunningEmail: mockSendBillingDunningEmail,
  syncBillingMirror: mockSyncBillingMirror,
}));

describe("billingDunningReminderJob", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sends the day-1 reminder after a payment failure", async () => {
    mockSendBillingDunningEmail.mockResolvedValue({ success: true });
    const db = createSupabaseMock((state) => {
      if (state.table === "billing_subscriptions" && state.action === "select") {
        return {
          data: [
            {
              tenant_id: "tenant-1",
              owner_user_id: "owner-1",
              billing_email: "owner@example.com",
              provider_subscription_id: "sub_123",
              status: "past_due",
              grace_period_ends_at: "2026-05-11T10:00:00.000Z",
              access_suspended_at: null,
              last_payment_failed_at: "2026-04-26T09:00:00.000Z",
              last_payment_succeeded_at: null,
            },
          ],
        };
      }

      if (state.table === "tenants" && state.action === "select") {
        return { data: [{ id: "tenant-1", name: "Acme" }] };
      }

      if (state.table === "billing_dunning_events" && state.action === "select") {
        return { data: [] };
      }

      if (state.table === "billing_dunning_events" && state.action === "upsert") {
        return { data: [] };
      }

      return { data: [] };
    });

    const result = await billingDunningReminderJob.handler({
      db: db as never,
      job: {
        id: "job-1",
        jobName: "billing.dunning-reminder",
        payload: {},
        tenantId: null,
        attempts: 1,
        maxAttempts: 4,
        scheduledFor: "2026-04-27T10:00:00.000Z",
        lockedBy: null,
        idempotencyKey: null,
        status: "processing",
        errorMessage: null,
      },
      workerId: "worker-1",
      now: new Date("2026-04-27T10:00:00.000Z"),
    });

    expect(result).toMatchObject({
      scannedSubscriptions: 1,
      remindersSent: 1,
      suspensionsApplied: 0,
    });
    expect(mockSendBillingDunningEmail).toHaveBeenCalledWith(expect.objectContaining({
      to: "owner@example.com",
      tenantName: "Acme",
      reminderDay: 1,
    }));

    const upsert = findQuery(
      db.queries,
      "billing_dunning_events",
      "upsert",
      (query) => (query.values as { reminder_day?: number }).reminder_day === 1,
    );
    expect(upsert?.values).toMatchObject({
      tenant_id: "tenant-1",
      reminder_day: 1,
      event_type: "payment_failed_email",
      status: "sent",
    });
  });

  it("suspends access on day 14 when payment has not recovered", async () => {
    mockSendBillingDunningEmail.mockResolvedValue({ success: true });
    const db = createSupabaseMock((state) => {
      if (state.table === "billing_subscriptions" && state.action === "select") {
        return {
          data: [
            {
              tenant_id: "tenant-2",
              owner_user_id: "owner-2",
              billing_email: "ops@example.com",
              provider_subscription_id: "sub_999",
              status: "past_due",
              grace_period_ends_at: "2026-04-15T00:00:00.000Z",
              access_suspended_at: null,
              last_payment_failed_at: "2026-04-01T00:00:00.000Z",
              last_payment_succeeded_at: null,
            },
          ],
        };
      }

      if (state.table === "tenants" && state.action === "select") {
        return { data: [{ id: "tenant-2", name: "Santiago Ops" }] };
      }

      if (state.table === "billing_dunning_events" && state.action === "select") {
        return { data: [] };
      }

      if (state.table === "billing_dunning_events" && state.action === "upsert") {
        return { data: [] };
      }

      return { data: [] };
    });

    const result = await billingDunningReminderJob.handler({
      db: db as never,
      job: {
        id: "job-2",
        jobName: "billing.dunning-reminder",
        payload: {},
        tenantId: null,
        attempts: 1,
        maxAttempts: 4,
        scheduledFor: "2026-04-15T00:00:00.000Z",
        lockedBy: null,
        idempotencyKey: null,
        status: "processing",
        errorMessage: null,
      },
      workerId: "worker-1",
      now: new Date("2026-04-15T12:00:00.000Z"),
    });

    expect(result).toMatchObject({
      scannedSubscriptions: 1,
      suspensionsApplied: 1,
    });
    expect(mockSyncBillingMirror).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
      tenantId: "tenant-2",
      accessSuspendedAt: "2026-04-15T12:00:00.000Z",
    }));

    const suspensionEvent = findQuery(
      db.queries,
      "billing_dunning_events",
      "upsert",
      (query) => (query.values as { reminder_day?: number; event_type?: string }).reminder_day === 14,
    );
    expect(suspensionEvent?.values).toMatchObject({
      tenant_id: "tenant-2",
      reminder_day: 14,
      event_type: "access_suspended",
      status: "completed",
    });
  });
});
