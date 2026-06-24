import type { SupabaseClient } from "@supabase/supabase-js";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { getBillingProvider } from "./provider";
import { loadBillingSnapshotByTenantId, resolveWorkspaceBillingContext, syncBillingMirror } from "./subscriptions";
import type { BillingProviderName, BillingWebhookEvent } from "./types";

type BillingDb = SupabaseClient;
type BillingWebhookEventRecord = {
  status?: string | null;
  processed_at?: string | null;
  tenant_id?: string | null;
};

function getAdminDb(db?: BillingDb | null) {
  return getDemoAdminClient() ?? db ?? null;
}

function addDays(iso: string, days: number) {
  const date = new Date(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

function asMetadata(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  const metadata: Record<string, string> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (typeof entry === "string" && entry.trim().length > 0) {
      metadata[key] = entry;
    }
  }
  return metadata;
}

function readBillingEmail(object: Record<string, unknown>) {
  if (typeof object.customer_email === "string" && object.customer_email.trim().length > 0) {
    return object.customer_email;
  }

  const customerDetails = object.customer_details;
  if (customerDetails && typeof customerDetails === "object" && !Array.isArray(customerDetails)) {
    const email = (customerDetails as Record<string, unknown>).email;
    if (typeof email === "string" && email.trim().length > 0) {
      return email;
    }
  }

  return null;
}

function isDuplicateKeyError(error: { code?: string | null; message?: string | null } | null | undefined) {
  if (!error) {
    return false;
  }

  return error.code === "23505" || /duplicate key/i.test(error.message ?? "");
}

async function findTenantIdForEvent(
  db: BillingDb,
  event: BillingWebhookEvent,
) {
  const object = event.data.object;
  const metadata = asMetadata(object.metadata);
  const tenantId = metadata.tenantId ?? null;
  if (tenantId) {
    return tenantId;
  }

  const workspaceOwnerId = metadata.workspaceOwnerId ?? metadata.userId ?? null;
  if (workspaceOwnerId) {
    const workspaceTable = db.from("workspace_settings");
    if (typeof (workspaceTable as { select?: unknown }).select === "function") {
      const context = await resolveWorkspaceBillingContext(db, workspaceOwnerId);
      return context.tenantId;
    }

    return null;
  }

  const customerId = typeof object.customer === "string" ? object.customer : null;
  if (customerId) {
    let query = db
      .from("billing_subscriptions")
      .select("tenant_id")
      .eq("provider", "stripe")
      .eq("provider_customer_id", customerId);

    if (typeof (query as { limit?: unknown }).limit === "function") {
      query = (query as { limit: (value: number) => typeof query }).limit(1);
    }

    const { data, error } = await query.maybeSingle();

    if (error) {
      throw new Error(error.message || `Failed to resolve tenant from billing customer ${customerId}`);
    }

    if (typeof data?.tenant_id === "string") {
      return data.tenant_id;
    }
  }

  const subscriptionId = typeof object.subscription === "string"
    ? object.subscription
    : typeof object.id === "string" && event.type.startsWith("customer.subscription.")
      ? object.id
      : null;

  if (subscriptionId) {
    let query = db
      .from("billing_subscriptions")
      .select("tenant_id")
      .eq("provider", "stripe")
      .eq("provider_subscription_id", subscriptionId);

    if (typeof (query as { limit?: unknown }).limit === "function") {
      query = (query as { limit: (value: number) => typeof query }).limit(1);
    }

    const { data, error } = await query.maybeSingle();

    if (error) {
      throw new Error(error.message || `Failed to resolve tenant from billing subscription ${subscriptionId}`);
    }

    if (typeof data?.tenant_id === "string") {
      return data.tenant_id;
    }
  }

  return null;
}

async function syncWorkspaceSettingsByOwner(args: {
  db: BillingDb;
  userId: string;
  customerId?: string | null;
  subscriptionId?: string | null;
  priceId?: string | null;
  status?: string | null;
  planCode?: string | null;
  interval?: string | null;
  trialEndsAt?: string | null;
  subscriptionStartedAt?: string | null;
  currentPeriodEndAt?: string | null;
  lastWebhookAt: string;
}) {
  const { error } = await args.db
    .from("workspace_settings")
    .upsert({
      user_id: args.userId,
      stripe_customer_id: args.customerId ?? null,
      stripe_subscription_id: args.subscriptionId ?? null,
      stripe_price_id: args.priceId ?? null,
      billing_status: args.status ?? null,
      billing_plan: args.planCode ?? null,
      billing_interval: args.interval ?? null,
      trial_ends_at: args.trialEndsAt ?? null,
      subscription_started_at: args.subscriptionStartedAt ?? null,
      subscription_current_period_end: args.currentPeriodEndAt ?? null,
      billing_last_webhook_at: args.lastWebhookAt,
    }, { onConflict: "user_id" });

  if (error) {
    throw new Error(error.message || `Failed to sync workspace billing state for ${args.userId}`);
  }
}

async function recordWebhookEvent(args: {
  db: BillingDb;
  provider: BillingProviderName;
  event: BillingWebhookEvent;
  tenantId: string | null;
}) {
  const { error } = await args.db
    .from("billing_webhook_events")
    .insert({
      provider: args.provider,
      provider_event_id: args.event.id,
      tenant_id: args.tenantId,
      event_type: args.event.type,
      payload_json: args.event.data.object,
      status: "received",
      error_message: null,
      received_at: args.event.createdAt ?? new Date().toISOString(),
      processed_at: null,
    });

  if (!error) {
    return "inserted" as const;
  }

  if (isDuplicateKeyError(error)) {
    return "duplicate" as const;
  }

  throw new Error(error.message || `Failed to record billing webhook event ${args.event.id}`);
}

async function loadWebhookEventRecord(args: {
  db: BillingDb;
  provider: BillingProviderName;
  event: BillingWebhookEvent;
}) {
  const { data, error } = await args.db
    .from("billing_webhook_events")
    .select("status, processed_at, tenant_id")
    .eq("provider", args.provider)
    .eq("provider_event_id", args.event.id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || `Failed to load billing webhook event ${args.event.id}`);
  }

  return (data ?? null) as BillingWebhookEventRecord | null;
}

async function updateWebhookEvent(args: {
  db: BillingDb;
  provider: BillingProviderName;
  event: BillingWebhookEvent;
  tenantId: string | null;
  status: string;
  errorMessage?: string | null;
}) {
  const { error } = await args.db
    .from("billing_webhook_events")
    .update({
      tenant_id: args.tenantId,
      status: args.status,
      error_message: args.errorMessage ?? null,
      processed_at: args.status === "processed" || args.status === "skipped" ? new Date().toISOString() : null,
    })
    .eq("provider", args.provider)
    .eq("provider_event_id", args.event.id);

  if (error) {
    throw new Error(error.message || `Failed to update billing webhook event ${args.event.id}`);
  }
}

export async function processBillingWebhook(args: {
  db: BillingDb;
  payload: string;
  signatureHeader: string | null;
  providerName?: BillingProviderName;
}) {
  const adminDb = getAdminDb(args.db);
  if (!adminDb) {
    throw new Error("Database not configured");
  }

  const providerName = args.providerName ?? "stripe";
  const provider = getBillingProvider(providerName);
  const event = provider.verifyWebhookSignature(args.payload, args.signatureHeader);
  const metadata = asMetadata(event.data.object.metadata);
  const workspaceOwnerId = metadata.workspaceOwnerId ?? metadata.userId ?? null;
  const tenantId = await findTenantIdForEvent(adminDb, event);

  const receiveResult = await recordWebhookEvent({
    db: adminDb,
    provider: providerName,
    event,
    tenantId,
  });

  if (receiveResult === "duplicate") {
    const existingEvent = await loadWebhookEventRecord({
      db: adminDb,
      provider: providerName,
      event,
    });

    return {
      received: true,
      duplicate: !existingEvent?.processed_at,
      alreadyProcessed: Boolean(existingEvent?.processed_at),
      tenantId: typeof existingEvent?.tenant_id === "string" ? existingEvent.tenant_id : tenantId ?? undefined,
      eventId: event.id,
      eventType: event.type,
    };
  }

  if (!tenantId) {
    await updateWebhookEvent({
      db: adminDb,
      provider: providerName,
      event,
      tenantId: null,
      status: "skipped",
      errorMessage: "unmapped_tenant",
    });

    return {
      received: true,
      skipped: "unmapped_tenant",
      eventId: event.id,
    };
  }

  const object = event.data.object;
  const nowIso = event.createdAt ?? new Date().toISOString();
  const billingEmail = readBillingEmail(object);

  try {
    if (!tenantId && workspaceOwnerId) {
      if (event.type === "checkout.session.completed") {
        const checkout = provider.normalizeCheckoutCompletion(object);
        await syncWorkspaceSettingsByOwner({
          db: adminDb,
          userId: workspaceOwnerId,
          customerId: checkout.customerId,
          subscriptionId: checkout.subscriptionId,
          status: "incomplete",
          lastWebhookAt: nowIso,
        });
      } else if (
        event.type === "customer.subscription.created"
        || event.type === "customer.subscription.updated"
        || event.type === "customer.subscription.deleted"
      ) {
        const subscription = provider.normalizeSubscription(object);
        await syncWorkspaceSettingsByOwner({
          db: adminDb,
          userId: workspaceOwnerId,
          customerId: subscription.customerId,
          subscriptionId: subscription.subscriptionId,
          priceId: subscription.priceId,
          status: subscription.status,
          planCode: subscription.planCode,
          interval: subscription.interval,
          trialEndsAt: subscription.trialEndsAt,
          subscriptionStartedAt: subscription.subscriptionStartedAt,
          currentPeriodEndAt: subscription.currentPeriodEndAt,
          lastWebhookAt: nowIso,
        });
      }

      await updateWebhookEvent({
        db: adminDb,
        provider: providerName,
        event,
        tenantId: null,
        status: "processed",
      });

      return {
        received: true,
        eventId: event.id,
        eventType: event.type,
      };
    }

    if (event.type === "checkout.session.completed") {
      const checkout = provider.normalizeCheckoutCompletion(object);
      await syncBillingMirror(adminDb, {
        tenantId,
        provider: providerName,
        billingEmail: billingEmail ?? undefined,
        customerId: checkout.customerId,
        subscriptionId: checkout.subscriptionId,
        status: "incomplete",
        lastWebhookAt: nowIso,
        lastWebhookEventId: event.id,
        rawMetadata: checkout.metadata,
      });
    } else if (
      event.type === "customer.subscription.created"
      || event.type === "customer.subscription.updated"
      || event.type === "customer.subscription.deleted"
    ) {
      const subscription = provider.normalizeSubscription(object);
      const current = await loadBillingSnapshotByTenantId(adminDb, tenantId);
      const recovered = (subscription.status === "active" || subscription.status === "trialing")
        && Boolean(current.lastPaymentFailedAt || current.accessSuspendedAt);

      await syncBillingMirror(adminDb, {
        tenantId,
        provider: providerName,
        customerId: subscription.customerId,
        subscriptionId: subscription.subscriptionId,
        priceId: subscription.priceId,
        status: subscription.status,
        planCode: subscription.planCode,
        interval: subscription.interval,
        trialEndsAt: subscription.trialEndsAt,
        subscriptionStartedAt: subscription.subscriptionStartedAt,
        currentPeriodEndAt: subscription.currentPeriodEndAt,
        gracePeriodEndsAt: recovered ? null : undefined,
        accessSuspendedAt: recovered ? null : undefined,
        lastPaymentFailedAt: recovered ? null : undefined,
        lastPaymentSucceededAt: recovered ? nowIso : undefined,
        lastWebhookAt: nowIso,
        lastWebhookEventId: event.id,
        rawMetadata: subscription.metadata,
      });
    } else if (event.type === "invoice.payment_failed") {
      const current = await loadBillingSnapshotByTenantId(adminDb, tenantId);
      const failedAt = nowIso;
      await syncBillingMirror(adminDb, {
        tenantId,
        provider: providerName,
        billingEmail: billingEmail ?? undefined,
        customerId: typeof object.customer === "string" ? object.customer : undefined,
        status: current.status === "trialing" ? "past_due" : current.status === "active" ? "past_due" : current.status,
        gracePeriodEndsAt: addDays(failedAt, 14),
        lastPaymentFailedAt: failedAt,
        lastWebhookAt: nowIso,
        lastWebhookEventId: event.id,
        rawMetadata: {
          invoiceId: typeof object.id === "string" ? object.id : null,
        },
      });
    } else if (event.type === "invoice.payment_succeeded") {
      const current = await loadBillingSnapshotByTenantId(adminDb, tenantId);
      await syncBillingMirror(adminDb, {
        tenantId,
        provider: providerName,
        billingEmail: billingEmail ?? undefined,
        customerId: typeof object.customer === "string" ? object.customer : undefined,
        status: current.status === "inactive" ? "active" : current.status === "past_due" || current.status === "unpaid" ? "active" : current.status,
        gracePeriodEndsAt: null,
        accessSuspendedAt: null,
        lastPaymentFailedAt: null,
        lastPaymentSucceededAt: nowIso,
        lastWebhookAt: nowIso,
        lastWebhookEventId: event.id,
        rawMetadata: {
          invoiceId: typeof object.id === "string" ? object.id : null,
        },
      });
    }

    await updateWebhookEvent({
      db: adminDb,
      provider: providerName,
      event,
      tenantId,
      status: "processed",
    });

    return {
      received: true,
      tenantId,
      eventId: event.id,
      eventType: event.type,
      };
  } catch (error) {
    await updateWebhookEvent({
      db: adminDb,
      provider: providerName,
      event,
      tenantId,
      status: "failed",
      errorMessage: error instanceof Error ? error.message : "billing_webhook_processing_failed",
    });
    throw error;
  }
}
