import type { BillingInterval, BillingProviderName, BillingStatus } from "./types";
import { loadBillingSnapshotByTenantId } from "./snapshot";
import type { BillingDb } from "./shared";
import {
  DEFAULT_PLAN,
  DEFAULT_PROVIDER,
  DEFAULT_STATUS,
  getAdminDb,
  loadTenantById,
  mergeNullable,
  mergeValue,
} from "./shared";

export type SyncBillingMirrorArgs = {
  tenantId: string;
  ownerUserId?: string | null;
  provider?: BillingProviderName;
  billingEmail?: string | null;
  customerId?: string | null;
  subscriptionId?: string | null;
  priceId?: string | null;
  status?: BillingStatus;
  planCode?: string | null;
  interval?: BillingInterval;
  trialStartedAt?: string | null;
  trialEndsAt?: string | null;
  subscriptionStartedAt?: string | null;
  currentPeriodEndAt?: string | null;
  gracePeriodEndsAt?: string | null;
  accessSuspendedAt?: string | null;
  lastPaymentFailedAt?: string | null;
  lastPaymentSucceededAt?: string | null;
  lastWebhookAt?: string | null;
  lastWebhookEventId?: string | null;
  rawMetadata?: Record<string, unknown>;
};

export async function syncBillingMirror(db: BillingDb, args: SyncBillingMirrorArgs) {
  const adminDb = getAdminDb(db);
  if (!adminDb) {
    throw new Error("Database not configured");
  }

  const [existing, tenant] = await Promise.all([
    loadBillingSnapshotByTenantId(adminDb, args.tenantId),
    loadTenantById(adminDb, args.tenantId),
  ]);

  const ownerUserId = args.ownerUserId ?? tenant?.owner_user_id ?? existing.ownerUserId ?? null;
  const provider = mergeValue(args.provider, existing.provider, DEFAULT_PROVIDER);
  const billingEmail = mergeNullable(args.billingEmail, existing.billingEmail);
  const customerId = mergeNullable(args.customerId, existing.customerId);
  const subscriptionId = mergeNullable(args.subscriptionId, existing.subscriptionId);
  const priceId = mergeNullable(args.priceId, existing.priceId);
  const status = mergeValue(args.status, existing.status, DEFAULT_STATUS);
  const planCode = mergeValue(args.planCode, existing.planCode, DEFAULT_PLAN);
  const interval = mergeValue(args.interval, existing.interval, null);
  const trialStartedAt = mergeNullable(args.trialStartedAt, existing.trialStartedAt);
  const trialEndsAt = mergeNullable(args.trialEndsAt, existing.trialEndsAt);
  const subscriptionStartedAt = mergeNullable(args.subscriptionStartedAt, existing.subscriptionStartedAt);
  const currentPeriodEndAt = mergeNullable(args.currentPeriodEndAt, existing.currentPeriodEndAt);
  const gracePeriodEndsAt = mergeNullable(args.gracePeriodEndsAt, existing.gracePeriodEndsAt);
  const accessSuspendedAt = mergeNullable(args.accessSuspendedAt, existing.accessSuspendedAt);
  const lastPaymentFailedAt = mergeNullable(args.lastPaymentFailedAt, existing.lastPaymentFailedAt);
  const lastPaymentSucceededAt = mergeNullable(args.lastPaymentSucceededAt, existing.lastPaymentSucceededAt);
  const lastWebhookAt = mergeNullable(args.lastWebhookAt, existing.lastWebhookAt);
  const lastWebhookEventId = mergeNullable(args.lastWebhookEventId, existing.lastWebhookEventId);

  const { error: subscriptionError } = await adminDb
    .from("billing_subscriptions")
    .upsert({
      tenant_id: args.tenantId,
      owner_user_id: ownerUserId,
      provider,
      billing_email: billingEmail,
      provider_customer_id: customerId,
      provider_subscription_id: subscriptionId,
      provider_price_id: priceId,
      status,
      plan_code: planCode,
      interval,
      trial_started_at: trialStartedAt,
      trial_ends_at: trialEndsAt,
      started_at: subscriptionStartedAt,
      current_period_end_at: currentPeriodEndAt,
      grace_period_ends_at: gracePeriodEndsAt,
      access_suspended_at: accessSuspendedAt,
      last_payment_failed_at: lastPaymentFailedAt,
      last_payment_succeeded_at: lastPaymentSucceededAt,
      last_webhook_event_id: lastWebhookEventId,
      last_webhook_at: lastWebhookAt,
      raw_metadata: args.rawMetadata ?? {},
    }, { onConflict: "tenant_id" });

  if (subscriptionError) {
    throw new Error(subscriptionError.message || `Failed to persist billing subscription for tenant ${args.tenantId}`);
  }

  const { error: tenantError } = await adminDb
    .from("tenants")
    .update({
      billing_email: billingEmail,
      billing_provider: provider,
      billing_customer_id: customerId,
      billing_subscription_id: subscriptionId,
      billing_price_id: priceId,
      subscription_status: status,
      billing_plan: planCode,
      billing_interval: interval,
      trial_started_at: trialStartedAt,
      trial_ends_at: trialEndsAt,
      subscription_started_at: subscriptionStartedAt,
      subscription_current_period_end: currentPeriodEndAt,
      subscription_grace_period_ends_at: gracePeriodEndsAt,
      access_suspended_at: accessSuspendedAt,
      billing_last_payment_failed_at: lastPaymentFailedAt,
      billing_last_payment_succeeded_at: lastPaymentSucceededAt,
      billing_last_webhook_at: lastWebhookAt,
    })
    .eq("id", args.tenantId);

  if (tenantError) {
    throw new Error(tenantError.message || `Failed to update tenant billing mirror for ${args.tenantId}`);
  }

  if (ownerUserId) {
    const { error: workspaceError } = await adminDb
      .from("workspace_settings")
      .upsert({
        user_id: ownerUserId,
        tenant_id: args.tenantId,
        billing_email: billingEmail,
        billing_provider: provider,
        stripe_customer_id: customerId,
        stripe_subscription_id: subscriptionId,
        stripe_price_id: priceId,
        billing_status: status,
        billing_plan: planCode,
        billing_interval: interval,
        trial_started_at: trialStartedAt,
        trial_ends_at: trialEndsAt,
        subscription_started_at: subscriptionStartedAt,
        subscription_current_period_end: currentPeriodEndAt,
        subscription_grace_period_ends_at: gracePeriodEndsAt,
        access_suspended_at: accessSuspendedAt,
        billing_last_payment_failed_at: lastPaymentFailedAt,
        billing_last_payment_succeeded_at: lastPaymentSucceededAt,
        billing_last_webhook_at: lastWebhookAt,
      }, { onConflict: "user_id" });

    if (workspaceError) {
      throw new Error(workspaceError.message || `Failed to update workspace billing mirror for ${ownerUserId}`);
    }
  }

  return loadBillingSnapshotByTenantId(adminDb, args.tenantId);
}
