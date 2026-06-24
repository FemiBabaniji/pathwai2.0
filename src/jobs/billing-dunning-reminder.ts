import type { BillingStatus } from "@/lib/billing/types";
import type { QueueJobDefinition } from "@/lib/queue/types";

type BillingSubscriptionSweepRow = {
  tenant_id: string;
  owner_user_id?: string | null;
  billing_email?: string | null;
  provider_subscription_id?: string | null;
  status?: string | null;
  grace_period_ends_at?: string | null;
  access_suspended_at?: string | null;
  last_payment_failed_at?: string | null;
  last_payment_succeeded_at?: string | null;
};

type TenantNameRow = { id: string; name?: string | null };

type DunningEventRow = { reminder_day?: number | null; event_type?: string | null };

const REMINDER_DAYS = [1, 3, 7] as const;

function asBillingStatus(value: unknown): BillingStatus {
  switch (value) {
    case "trialing":
    case "active":
    case "past_due":
    case "canceled":
    case "incomplete":
    case "incomplete_expired":
    case "unpaid":
      return value;
    default:
      return "inactive";
  }
}

function hoursSince(iso: string, now: Date) {
  return Math.max(0, now.getTime() - new Date(iso).getTime()) / 3_600_000;
}

function hasRecovered(row: BillingSubscriptionSweepRow, status: BillingStatus) {
  if (status === "active" || status === "trialing") {
    return true;
  }

  if (!row.last_payment_failed_at || !row.last_payment_succeeded_at) {
    return false;
  }

  return new Date(row.last_payment_succeeded_at).getTime() >= new Date(row.last_payment_failed_at).getTime();
}

async function listTenantNames(db: Parameters<QueueJobDefinition["handler"]>[0]["db"], tenantIds: string[]) {
  if (tenantIds.length === 0) return new Map<string, string>();

  const { data, error } = await db
    .from("tenants")
    .select("id, name")
    .in("id", tenantIds);

  if (error) {
    throw new Error(error.message || "Failed to load tenant names for dunning sweep");
  }

  return new Map(
    ((data ?? []) as TenantNameRow[]).filter((row) => typeof row.id === "string").map((row) => [row.id, row.name ?? "Workspace"]),
  );
}

async function listExistingDunningEvents(db: Parameters<QueueJobDefinition["handler"]>[0]["db"], tenantId: string, failureStartedAt: string) {
  const { data, error } = await db
    .from("billing_dunning_events")
    .select("reminder_day, event_type")
    .eq("tenant_id", tenantId)
    .eq("failure_started_at", failureStartedAt);

  if (error) {
    throw new Error(error.message || `Failed to load dunning events for tenant ${tenantId}`);
  }

  return new Set(
    ((data ?? []) as DunningEventRow[])
      .map((row) => {
        const reminderDay = typeof row.reminder_day === "number" ? row.reminder_day : null;
        const eventType = typeof row.event_type === "string" ? row.event_type : null;
        return reminderDay && eventType ? `${eventType}:${reminderDay}` : null;
      })
      .filter((value): value is string => Boolean(value)),
  );
}

async function recordDunningEvent(args: { db: Parameters<QueueJobDefinition["handler"]>[0]["db"]; tenantId: string; providerSubscriptionId?: string | null; failureStartedAt: string; reminderDay: 1 | 3 | 7 | 14; eventType: "payment_failed_email" | "access_suspended"; billingEmail?: string | null; status: string; metadata?: Record<string, unknown> }) {
  const { error } = await args.db
    .from("billing_dunning_events")
    .upsert({
      tenant_id: args.tenantId,
      provider_subscription_id: args.providerSubscriptionId ?? null,
      failure_started_at: args.failureStartedAt,
      reminder_day: args.reminderDay,
      event_type: args.eventType,
      billing_email: args.billingEmail ?? null,
      status: args.status,
      metadata_json: args.metadata ?? {},
      sent_at: args.status === "sent" || args.status === "completed" ? new Date().toISOString() : null,
    }, { onConflict: "tenant_id,failure_started_at,reminder_day,event_type" });

  if (error) {
    throw new Error(error.message || `Failed to record dunning event for tenant ${args.tenantId}`);
  }
}

export const billingDunningReminderJob: QueueJobDefinition<"billing.dunning-reminder"> = {
  jobName: "billing.dunning-reminder",
  async handler({ db, now, job }) {
    const { sendBillingDunningEmail, syncBillingMirror } = await import("@/lib/billing/subscriptions");
    const payload = job.payload;
    const tenantFilter = payload.tenantId ?? job.tenantId ?? null;
    let query = db
      .from("billing_subscriptions")
      .select(`
        tenant_id,
        owner_user_id,
        billing_email,
        provider_subscription_id,
        status,
        grace_period_ends_at,
        access_suspended_at,
        last_payment_failed_at,
        last_payment_succeeded_at
      `)
      .not("last_payment_failed_at", "is", null);

    if (tenantFilter) {
      query = query.eq("tenant_id", tenantFilter);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(error.message || "Failed to load billing subscriptions for dunning sweep");
    }

    const subscriptions = (data ?? []) as BillingSubscriptionSweepRow[];
    const tenantNames = await listTenantNames(
      db,
      subscriptions
        .map((row) => row.tenant_id)
        .filter((value): value is string => typeof value === "string" && value.length > 0),
    );

    let remindersSent = 0;
    let suspensionsApplied = 0;

    for (const row of subscriptions) {
      if (!row.tenant_id || !row.last_payment_failed_at) {
        continue;
      }

      const status = asBillingStatus(row.status);
      if (hasRecovered(row, status)) {
        if (row.access_suspended_at || row.grace_period_ends_at || row.last_payment_failed_at) {
          await syncBillingMirror(db, { tenantId: row.tenant_id, ownerUserId: row.owner_user_id ?? null, status, gracePeriodEndsAt: null, accessSuspendedAt: null, lastPaymentFailedAt: null });
        }
        continue;
      }

      const elapsedHours = hoursSince(row.last_payment_failed_at, now);
      const existingEvents = await listExistingDunningEvents(db, row.tenant_id, row.last_payment_failed_at);

      for (const reminderDay of REMINDER_DAYS) {
        const thresholdHours = reminderDay * 24;
        const eventKey = `payment_failed_email:${reminderDay}`;
        if (elapsedHours < thresholdHours || existingEvents.has(eventKey)) {
          continue;
        }

        if (!row.billing_email) {
          await recordDunningEvent({
            db,
            tenantId: row.tenant_id,
            providerSubscriptionId: row.provider_subscription_id ?? null,
            failureStartedAt: row.last_payment_failed_at,
            reminderDay,
            eventType: "payment_failed_email",
            billingEmail: null,
            status: "skipped",
            metadata: { reason: "missing_billing_email" },
          });
          continue;
        }

        const sendResult = await sendBillingDunningEmail({
          to: row.billing_email,
          tenantName: tenantNames.get(row.tenant_id) ?? "Workspace",
          reminderDay,
          currentPeriodEndAt: null,
          gracePeriodEndsAt: row.grace_period_ends_at ?? null,
        });

        await recordDunningEvent({
          db,
          tenantId: row.tenant_id,
          providerSubscriptionId: row.provider_subscription_id ?? null,
          failureStartedAt: row.last_payment_failed_at,
          reminderDay,
          eventType: "payment_failed_email",
          billingEmail: row.billing_email,
          status: sendResult.success ? "sent" : "failed",
          metadata: sendResult.success ? {} : { error: sendResult.error ?? "email_failed" },
        });

        if (sendResult.success) {
          remindersSent += 1;
        }
      }

      const suspensionKey = "access_suspended:14";
      if (elapsedHours >= 14 * 24 && !row.access_suspended_at && !existingEvents.has(suspensionKey)) {
        await syncBillingMirror(db, {
          tenantId: row.tenant_id,
          ownerUserId: row.owner_user_id ?? null,
          status: status === "inactive" ? "past_due" : status,
          accessSuspendedAt: now.toISOString(),
        });

        await recordDunningEvent({
          db,
          tenantId: row.tenant_id,
          providerSubscriptionId: row.provider_subscription_id ?? null,
          failureStartedAt: row.last_payment_failed_at,
          reminderDay: 14,
          eventType: "access_suspended",
          billingEmail: row.billing_email ?? null,
          status: "completed",
        });

        suspensionsApplied += 1;
      }
    }

    return {
      scannedSubscriptions: subscriptions.length,
      remindersSent,
      suspensionsApplied,
    };
  },
};
