import type { SupabaseClient } from "@supabase/supabase-js";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import type {
  BillingInterval,
  BillingMirrorSnapshot,
  BillingProviderName,
  BillingStatus,
} from "./types";

export type BillingDb = SupabaseClient;

export type WorkspaceSettingsRow = {
  tenant_id?: string | null;
  full_name?: string | null;
  company?: string | null;
  billing_email?: string | null;
  billing_provider?: string | null;
  stripe_customer_id?: string | null;
  stripe_subscription_id?: string | null;
  stripe_price_id?: string | null;
  billing_status?: string | null;
  billing_plan?: string | null;
  billing_interval?: string | null;
  trial_started_at?: string | null;
  trial_ends_at?: string | null;
  subscription_started_at?: string | null;
  subscription_current_period_end?: string | null;
  billing_last_webhook_at?: string | null;
  subscription_grace_period_ends_at?: string | null;
  access_suspended_at?: string | null;
  billing_last_payment_failed_at?: string | null;
  billing_last_payment_succeeded_at?: string | null;
  pathwai_checkout_draft?: unknown;
};

export type TenantRow = {
  id: string;
  owner_user_id?: string | null;
  name?: string | null;
  billing_email?: string | null;
  billing_provider?: string | null;
  billing_customer_id?: string | null;
  billing_subscription_id?: string | null;
  billing_price_id?: string | null;
  subscription_status?: string | null;
  billing_plan?: string | null;
  billing_interval?: string | null;
  trial_started_at?: string | null;
  trial_ends_at?: string | null;
  subscription_started_at?: string | null;
  subscription_current_period_end?: string | null;
  billing_last_webhook_at?: string | null;
  subscription_grace_period_ends_at?: string | null;
  access_suspended_at?: string | null;
  billing_last_payment_failed_at?: string | null;
  billing_last_payment_succeeded_at?: string | null;
};

export type BillingSubscriptionRow = {
  tenant_id: string;
  owner_user_id?: string | null;
  provider?: string | null;
  billing_email?: string | null;
  provider_customer_id?: string | null;
  provider_subscription_id?: string | null;
  provider_price_id?: string | null;
  status?: string | null;
  plan_code?: string | null;
  interval?: string | null;
  trial_started_at?: string | null;
  trial_ends_at?: string | null;
  started_at?: string | null;
  current_period_end_at?: string | null;
  grace_period_ends_at?: string | null;
  access_suspended_at?: string | null;
  last_payment_failed_at?: string | null;
  last_payment_succeeded_at?: string | null;
  last_webhook_event_id?: string | null;
  last_webhook_at?: string | null;
};

export type WorkspaceBillingContext = {
  tenantId: string;
  ownerUserId: string;
  tenantName: string | null;
  workspaceSettings: WorkspaceSettingsRow | null;
  tenant: TenantRow | null;
};

export const DEFAULT_PROVIDER: BillingProviderName = "stripe";
export const DEFAULT_PLAN = "starter";
export const DEFAULT_STATUS: BillingStatus = "inactive";

const WORKSPACE_SETTINGS_SELECT_TIERS: ReadonlyArray<ReadonlyArray<string>> = [
  [
    "tenant_id",
    "full_name",
    "company",
    "billing_email",
    "billing_provider",
    "stripe_customer_id",
    "stripe_subscription_id",
    "stripe_price_id",
    "billing_status",
    "billing_plan",
    "billing_interval",
    "trial_started_at",
    "trial_ends_at",
    "subscription_started_at",
    "subscription_current_period_end",
    "billing_last_webhook_at",
    "subscription_grace_period_ends_at",
    "access_suspended_at",
    "billing_last_payment_failed_at",
    "billing_last_payment_succeeded_at",
    "pathwai_checkout_draft",
  ],
  [
    "tenant_id",
    "full_name",
    "company",
    "billing_email",
    "stripe_customer_id",
    "stripe_subscription_id",
    "stripe_price_id",
    "billing_status",
    "billing_plan",
    "billing_interval",
    "trial_started_at",
    "trial_ends_at",
    "subscription_started_at",
    "subscription_current_period_end",
    "billing_last_webhook_at",
  ],
  [
    "tenant_id",
    "full_name",
    "company",
    "billing_email",
    "stripe_customer_id",
    "stripe_subscription_id",
    "stripe_price_id",
    "billing_status",
    "billing_plan",
    "billing_interval",
  ],
  [
    "tenant_id",
    "full_name",
    "company",
  ],
  [
    "full_name",
    "company",
  ],
];

const TENANT_SELECT_TIERS: ReadonlyArray<ReadonlyArray<string>> = [
  [
    "id",
    "owner_user_id",
    "name",
    "billing_email",
    "billing_provider",
    "billing_customer_id",
    "billing_subscription_id",
    "billing_price_id",
    "subscription_status",
    "billing_plan",
    "billing_interval",
    "trial_started_at",
    "trial_ends_at",
    "subscription_started_at",
    "subscription_current_period_end",
    "billing_last_webhook_at",
    "subscription_grace_period_ends_at",
    "access_suspended_at",
    "billing_last_payment_failed_at",
    "billing_last_payment_succeeded_at",
  ],
  [
    "id",
    "owner_user_id",
    "name",
  ],
];

const BILLING_SUBSCRIPTION_SELECT_TIERS: ReadonlyArray<ReadonlyArray<string>> = [
  [
    "tenant_id",
    "owner_user_id",
    "provider",
    "billing_email",
    "provider_customer_id",
    "provider_subscription_id",
    "provider_price_id",
    "status",
    "plan_code",
    "interval",
    "trial_started_at",
    "trial_ends_at",
    "started_at",
    "current_period_end_at",
    "grace_period_ends_at",
    "access_suspended_at",
    "last_payment_failed_at",
    "last_payment_succeeded_at",
    "last_webhook_event_id",
    "last_webhook_at",
  ],
];

export function getAdminDb(db?: BillingDb | null) {
  return getDemoAdminClient() ?? db ?? null;
}

export function asBillingStatus(value: unknown): BillingStatus {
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
      return DEFAULT_STATUS;
  }
}

export function asBillingInterval(value: unknown): BillingInterval {
  switch (value) {
    case "month":
    case "year":
      return value;
    default:
      return null;
  }
}

export function asProviderName(value: unknown): BillingProviderName {
  switch (value) {
    case "stripe":
    default:
      return DEFAULT_PROVIDER;
  }
}

export function mergeValue<T>(next: T | undefined, current: T | null | undefined, fallback: T): T {
  if (next !== undefined) {
    return next as T;
  }

  if (current !== undefined && current !== null) {
    return current;
  }

  return fallback;
}

export function mergeNullable<T>(next: T | undefined, current: T | null | undefined): T | null {
  if (next !== undefined) {
    return next ?? null;
  }

  return current ?? null;
}

function formatSelect(fields: ReadonlyArray<string>) {
  return fields.join(",\n      ");
}

function readQueryErrorMessage(error: unknown) {
  if (typeof error === "string") return error;
  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return null;
}

function isMissingColumnError(message: string, table: string) {
  return message.includes(`column ${table}.`) && message.includes(" does not exist");
}

function isMissingRelationError(message: string, table: string) {
  return (
    message.includes(`relation "${table}" does not exist`)
    || message.includes(`relation "public.${table}" does not exist`)
    || message.includes(`Could not find the table 'public.${table}' in the schema cache`)
    || message.includes(`Could not find the table '${table}' in the schema cache`)
  );
}

async function maybeSingleWithSchemaFallback<T>(args: {
  db: BillingDb;
  table: string;
  entityName: string;
  selectTiers: ReadonlyArray<ReadonlyArray<string>>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- callers preserve the concrete Supabase builder shape they receive.
  applyFilters: (query: any) => any;
  missingRelationReturnsNull?: boolean;
}) {
  for (let index = 0; index < args.selectTiers.length; index += 1) {
    const fields = args.selectTiers[index];
    /* eslint-disable @typescript-eslint/no-explicit-any -- select tiers produce different typed builders, but we only need the shared query contract here. */
    const query = args.db.from(args.table).select(`
      ${formatSelect(fields)}
    `) as any;
    /* eslint-enable @typescript-eslint/no-explicit-any */
    const { data, error } = await args.applyFilters(query).maybeSingle();

    if (!error) {
      return (data as T | null) ?? null;
    }

    const message = readQueryErrorMessage(error) ?? `Failed to load ${args.entityName}`;
    if (args.missingRelationReturnsNull && isMissingRelationError(message, args.table)) {
      return null;
    }

    const canRetry =
      isMissingColumnError(message, args.table)
      || (args.missingRelationReturnsNull && isMissingRelationError(message, args.table));

    if (canRetry && index < args.selectTiers.length - 1) {
      continue;
    }

    throw new Error(message);
  }

  return null;
}

export async function loadWorkspaceSettingsByOwner(db: BillingDb, workspaceOwnerId: string) {
  return maybeSingleWithSchemaFallback<WorkspaceSettingsRow>({
    db,
    table: "workspace_settings",
    entityName: `workspace billing state for ${workspaceOwnerId}`,
    selectTiers: WORKSPACE_SETTINGS_SELECT_TIERS,
    applyFilters: (query) => query.eq("user_id", workspaceOwnerId),
  });
}

export async function loadWorkspaceSettingsByTenantId(db: BillingDb, tenantId: string) {
  return maybeSingleWithSchemaFallback<WorkspaceSettingsRow>({
    db,
    table: "workspace_settings",
    entityName: `workspace billing state for tenant ${tenantId}`,
    selectTiers: WORKSPACE_SETTINGS_SELECT_TIERS,
    applyFilters: (query) => query.eq("tenant_id", tenantId),
  });
}

export async function loadTenantByOwner(db: BillingDb, ownerUserId: string) {
  return maybeSingleWithSchemaFallback<TenantRow>({
    db,
    table: "tenants",
    entityName: `tenant for owner ${ownerUserId}`,
    selectTiers: TENANT_SELECT_TIERS,
    applyFilters: (query) => query.eq("owner_user_id", ownerUserId),
  });
}

export async function loadTenantById(db: BillingDb, tenantId: string) {
  return maybeSingleWithSchemaFallback<TenantRow>({
    db,
    table: "tenants",
    entityName: `tenant ${tenantId}`,
    selectTiers: TENANT_SELECT_TIERS,
    applyFilters: (query) => query.eq("id", tenantId),
  });
}

export async function loadBillingSubscriptionRow(db: BillingDb, tenantId: string) {
  return maybeSingleWithSchemaFallback<BillingSubscriptionRow>({
    db,
    table: "billing_subscriptions",
    entityName: `billing subscription for tenant ${tenantId}`,
    selectTiers: BILLING_SUBSCRIPTION_SELECT_TIERS,
    applyFilters: (query) => query.eq("tenant_id", tenantId),
    missingRelationReturnsNull: true,
  });
}

export function mapSnapshot(args: {
  tenantId: string;
  tenantName: string | null;
  ownerUserId: string | null;
  subscription?: BillingSubscriptionRow | null;
  tenant?: TenantRow | null;
  workspaceSettings?: WorkspaceSettingsRow | null;
}): BillingMirrorSnapshot {
  const subscription = args.subscription;
  const tenant = args.tenant;
  const workspaceSettings = args.workspaceSettings;

  return {
    tenantId: args.tenantId,
    ownerUserId: args.ownerUserId,
    tenantName: args.tenantName,
    provider: asProviderName(subscription?.provider ?? tenant?.billing_provider ?? workspaceSettings?.billing_provider),
    billingEmail: subscription?.billing_email ?? tenant?.billing_email ?? workspaceSettings?.billing_email ?? null,
    customerId: subscription?.provider_customer_id ?? tenant?.billing_customer_id ?? workspaceSettings?.stripe_customer_id ?? null,
    subscriptionId: subscription?.provider_subscription_id ?? tenant?.billing_subscription_id ?? workspaceSettings?.stripe_subscription_id ?? null,
    priceId: subscription?.provider_price_id ?? tenant?.billing_price_id ?? workspaceSettings?.stripe_price_id ?? null,
    status: asBillingStatus(subscription?.status ?? tenant?.subscription_status ?? workspaceSettings?.billing_status),
    planCode: subscription?.plan_code ?? tenant?.billing_plan ?? workspaceSettings?.billing_plan ?? DEFAULT_PLAN,
    interval: asBillingInterval(subscription?.interval ?? tenant?.billing_interval ?? workspaceSettings?.billing_interval),
    trialStartedAt: subscription?.trial_started_at ?? tenant?.trial_started_at ?? workspaceSettings?.trial_started_at ?? null,
    trialEndsAt: subscription?.trial_ends_at ?? tenant?.trial_ends_at ?? workspaceSettings?.trial_ends_at ?? null,
    subscriptionStartedAt: subscription?.started_at ?? tenant?.subscription_started_at ?? workspaceSettings?.subscription_started_at ?? null,
    currentPeriodEndAt: subscription?.current_period_end_at ?? tenant?.subscription_current_period_end ?? workspaceSettings?.subscription_current_period_end ?? null,
    gracePeriodEndsAt: subscription?.grace_period_ends_at ?? tenant?.subscription_grace_period_ends_at ?? workspaceSettings?.subscription_grace_period_ends_at ?? null,
    accessSuspendedAt: subscription?.access_suspended_at ?? tenant?.access_suspended_at ?? workspaceSettings?.access_suspended_at ?? null,
    lastPaymentFailedAt: subscription?.last_payment_failed_at ?? tenant?.billing_last_payment_failed_at ?? workspaceSettings?.billing_last_payment_failed_at ?? null,
    lastPaymentSucceededAt: subscription?.last_payment_succeeded_at ?? tenant?.billing_last_payment_succeeded_at ?? workspaceSettings?.billing_last_payment_succeeded_at ?? null,
    lastWebhookAt: subscription?.last_webhook_at ?? tenant?.billing_last_webhook_at ?? workspaceSettings?.billing_last_webhook_at ?? null,
    lastWebhookEventId: subscription?.last_webhook_event_id ?? null,
  };
}
