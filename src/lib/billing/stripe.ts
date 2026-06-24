import crypto from "crypto";
import type {
  BillingCheckoutCompletion,
  BillingInterval,
  BillingNormalizedSubscription,
  BillingProviderName,
  BillingWebhookEvent,
} from "./types";

export type { BillingStatus } from "./types";

export type StripeEvent = BillingWebhookEvent;

export type StripeCustomer = {
  id: string;
  email?: string | null;
};

export type StripeCheckoutSession = {
  id: string;
  url?: string | null;
  customer?: string | null;
  subscription?: string | null;
  payment_status?: string | null;
  currency?: string | null;
  amount_total?: number | null;
  metadata?: Record<string, string> | null;
};

export type StripeBillingPortalSession = {
  url: string;
};

export type StripeSubscription = {
  id: string;
  customer?: string | null;
  trial_end?: number | null;
  start_date?: number | null;
  current_period_end?: number | null;
  items?: {
    data?: Array<{
      id?: string | null;
      price?: Record<string, unknown> | null;
    }>;
  } | null;
};

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing ${name}`);
  }
  return value;
}

function getStripeApiBase() {
  return process.env.STRIPE_API_BASE || "https://api.stripe.com/v1";
}

function getStripeSecretKey() {
  return requireEnv("STRIPE_SECRET_KEY");
}

function hasStripeSecretKey() {
  return typeof process.env.STRIPE_SECRET_KEY === "string" && process.env.STRIPE_SECRET_KEY.trim().length > 0;
}

function getPlanEnvCandidates(planCode?: string | null, interval?: BillingInterval) {
  if (!planCode) {
    return ["STRIPE_PRICE_ID"];
  }

  const normalized = planCode.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_");
  const withInterval = interval === "year"
    ? `STRIPE_PRICE_ID_${normalized}_YEAR`
    : interval === "month"
      ? `STRIPE_PRICE_ID_${normalized}_MONTH`
      : null;

  return [
    withInterval,
    `STRIPE_PRICE_ID_${normalized}`,
    "STRIPE_PRICE_ID",
  ].filter((candidate): candidate is string => Boolean(candidate));
}

export function getStripePriceId(args?: {
  planCode?: string | null;
  interval?: BillingInterval;
}) {
  for (const candidate of getPlanEnvCandidates(args?.planCode, args?.interval)) {
    const value = process.env[candidate];
    if (value) {
      return value;
    }
  }

  throw new Error("Missing STRIPE_PRICE_ID");
}

export function getStripeTrialDays() {
  const raw = process.env.STRIPE_TRIAL_DAYS;
  const parsed = raw ? Number.parseInt(raw, 10) : 14;
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 14;
}

export function getAppUrl() {
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

function buildFormBody(fields: Record<string, string | number | undefined | null>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue;
    params.set(key, String(value));
  }
  return params;
}

async function stripeRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${getStripeApiBase()}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${getStripeSecretKey()}`,
      ...(options?.body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
      ...(options?.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof data?.error?.message === "string"
      ? data.error.message
      : `Stripe request failed (${response.status})`;
    throw new Error(message);
  }

  return data as T;
}

const staticCheckoutSessions = new Map<string, StripeCheckoutSession>();

function createStaticCheckoutSession(params: {
  successUrl: string;
  amountMajor: number;
  currency: string;
  metadata?: Record<string, string | null | undefined>;
}) {
  const id = `static_checkout_${crypto.randomUUID()}`;
  const url = params.successUrl.replace("{CHECKOUT_SESSION_ID}", id);
  const session: StripeCheckoutSession = {
    id,
    url,
    payment_status: "paid",
    currency: params.currency.toLowerCase(),
    amount_total: Math.max(0, Math.round(params.amountMajor * 100)),
    metadata: Object.fromEntries(
      Object.entries(params.metadata ?? {}).filter((entry): entry is [string, string] => Boolean(entry[1])),
    ),
  };
  staticCheckoutSessions.set(id, session);
  return session;
}

export async function createStripeCustomer(params: {
  email?: string | null;
  name?: string | null;
  workspaceOwnerId: string;
  tenantId?: string | null;
  company?: string | null;
}) {
  return stripeRequest<StripeCustomer>("/customers", {
    method: "POST",
    body: buildFormBody({
      email: params.email ?? undefined,
      name: params.name ?? undefined,
      "metadata[userId]": params.workspaceOwnerId,
      "metadata[workspaceOwnerId]": params.workspaceOwnerId,
      "metadata[tenantId]": params.tenantId ?? undefined,
      "metadata[company]": params.company ?? undefined,
    }),
  });
}

export async function createCheckoutSession(params: {
  customerId: string;
  customerEmail?: string | null;
  workspaceOwnerId: string;
  tenantId?: string | null;
  successUrl: string;
  cancelUrl: string;
  planCode?: string | null;
  interval?: BillingInterval;
  trialDays?: number | null;
}) {
  const trialDays = params.trialDays === undefined ? getStripeTrialDays() : params.trialDays;
  return stripeRequest<StripeCheckoutSession>("/checkout/sessions", {
    method: "POST",
    body: buildFormBody({
      mode: "subscription",
      customer: params.customerId,
      customer_email: params.customerEmail ?? undefined,
      success_url: params.successUrl,
      cancel_url: params.cancelUrl,
      "line_items[0][price]": getStripePriceId({ planCode: params.planCode, interval: params.interval }),
      "line_items[0][quantity]": 1,
      subscription_data_trial_period_days: trialDays != null && trialDays > 0 ? trialDays : undefined,
      "subscription_data[metadata][userId]": params.workspaceOwnerId,
      "subscription_data[metadata][workspaceOwnerId]": params.workspaceOwnerId,
      "subscription_data[metadata][tenantId]": params.tenantId ?? undefined,
      "metadata[userId]": params.workspaceOwnerId,
      "metadata[workspaceOwnerId]": params.workspaceOwnerId,
      "metadata[tenantId]": params.tenantId ?? undefined,
    }),
  });
}

export async function createOneTimeCheckoutSession(params: {
  successUrl: string;
  cancelUrl: string;
  amountMajor: number;
  currency: string;
  description: string;
  customerEmail?: string | null;
  metadata?: Record<string, string | null | undefined>;
}) {
  if (!hasStripeSecretKey()) {
    return createStaticCheckoutSession(params);
  }

  const amountMinor = Math.max(0, Math.round(params.amountMajor * 100));
  const fields: Record<string, string | number | undefined | null> = {
    mode: "payment",
    success_url: params.successUrl,
    cancel_url: params.cancelUrl,
    "line_items[0][quantity]": 1,
    "line_items[0][price_data][currency]": params.currency.toLowerCase(),
    "line_items[0][price_data][unit_amount]": amountMinor,
    "line_items[0][price_data][product_data][name]": params.description,
    customer_email: params.customerEmail ?? undefined,
  };

  for (const [key, value] of Object.entries(params.metadata ?? {})) {
    if (!value) continue;
    fields[`metadata[${key}]`] = value;
  }

  return stripeRequest<StripeCheckoutSession>("/checkout/sessions", {
    method: "POST",
    body: buildFormBody(fields),
  });
}

export async function createBillingPortalSession(params: {
  customerId: string;
  returnUrl: string;
}) {
  return stripeRequest<StripeBillingPortalSession>("/billing_portal/sessions", {
    method: "POST",
    body: buildFormBody({
      customer: params.customerId,
      return_url: params.returnUrl,
    }),
  });
}

export async function getStripeSubscription(subscriptionId: string) {
  return stripeRequest<StripeSubscription>(`/subscriptions/${subscriptionId}`);
}

export async function getStripeCheckoutSession(sessionId: string) {
  if (!hasStripeSecretKey() && staticCheckoutSessions.has(sessionId)) {
    return staticCheckoutSessions.get(sessionId)!;
  }
  return stripeRequest<StripeCheckoutSession>(`/checkout/sessions/${sessionId}`);
}

export async function updateStripeSubscriptionTrialEnd(params: {
  subscriptionId: string;
  trialEnd: number;
}) {
  return stripeRequest<StripeSubscription>(`/subscriptions/${params.subscriptionId}`, {
    method: "POST",
    body: buildFormBody({
      trial_end: params.trialEnd,
      proration_behavior: "none",
    }),
  });
}

export async function replaceStripeSubscriptionPrice(params: {
  subscriptionId: string;
  subscriptionItemId: string;
  priceId: string;
}) {
  return stripeRequest<StripeSubscription>(`/subscriptions/${params.subscriptionId}`, {
    method: "POST",
    body: buildFormBody({
      "items[0][id]": params.subscriptionItemId,
      "items[0][price]": params.priceId,
      proration_behavior: "none",
    }),
  });
}

export function verifyStripeWebhookSignature(payload: string, signatureHeader: string | null) {
  const secret = requireEnv("STRIPE_WEBHOOK_SECRET");
  if (!signatureHeader) {
    throw new Error("Missing Stripe signature");
  }

  const entries = signatureHeader.split(",").map((entry) => entry.trim());
  const timestamp = entries.find((entry) => entry.startsWith("t="))?.slice(2);
  const signature = entries.find((entry) => entry.startsWith("v1="))?.slice(3);

  if (!timestamp || !signature) {
    throw new Error("Invalid Stripe signature header");
  }

  const signedPayload = `${timestamp}.${payload}`;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(signedPayload, "utf8")
    .digest("hex");

  const actualBuffer = Buffer.from(signature, "hex");
  const expectedBuffer = Buffer.from(expected, "hex");

  if (actualBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(actualBuffer, expectedBuffer)) {
    throw new Error("Invalid Stripe signature");
  }

  const parsed = JSON.parse(payload) as {
    id?: unknown;
    type?: unknown;
    created?: unknown;
    data?: { object?: unknown };
  };

  return {
    id: typeof parsed.id === "string" ? parsed.id : "unknown",
    type: typeof parsed.type === "string" ? parsed.type : "unknown",
    createdAt: typeof parsed.created === "number" ? new Date(parsed.created * 1000).toISOString() : null,
    data: {
      object: parsed.data?.object && typeof parsed.data.object === "object" && !Array.isArray(parsed.data.object)
        ? parsed.data.object as Record<string, unknown>
        : {},
    },
  };
}

function fromUnixTimestamp(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return null;
  }
  return new Date(value * 1000).toISOString();
}

function readStatus(value: unknown) {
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

function normalizeMetadata(value: unknown) {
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

function resolvePlanCode(price: Record<string, unknown> | null | undefined) {
  const metadata = normalizeMetadata(price?.metadata);
  if (typeof metadata.planCode === "string") {
    return metadata.planCode;
  }

  if (typeof metadata.plan === "string") {
    return metadata.plan;
  }

  if (typeof price?.nickname === "string" && price.nickname.trim().length > 0) {
    return price.nickname;
  }

  return "starter";
}

export function normalizeStripeSubscription(subscription: Record<string, unknown>): BillingNormalizedSubscription {
  const status = readStatus(subscription.status);
  const items = subscription.items as { data?: Array<{ price?: Record<string, unknown> | null }> } | undefined;
  const firstPrice = items?.data?.[0]?.price ?? null;
  const recurring = firstPrice?.recurring && typeof firstPrice.recurring === "object"
    ? firstPrice.recurring as Record<string, unknown>
    : null;

  return {
    subscriptionId: typeof subscription.id === "string" ? subscription.id : null,
    customerId: typeof subscription.customer === "string" ? subscription.customer : null,
    priceId: typeof firstPrice?.id === "string" ? firstPrice.id : null,
    status,
    planCode: resolvePlanCode(firstPrice),
    interval: recurring?.interval === "month" || recurring?.interval === "year" ? recurring.interval : null,
    trialEndsAt: fromUnixTimestamp(subscription.trial_end),
    subscriptionStartedAt: fromUnixTimestamp(subscription.start_date),
    currentPeriodEndAt: fromUnixTimestamp(subscription.current_period_end),
    metadata: normalizeMetadata(subscription.metadata),
  };
}

export function normalizeStripeCheckoutCompletion(session: Record<string, unknown>): BillingCheckoutCompletion {
  return {
    customerId: typeof session.customer === "string" ? session.customer : null,
    subscriptionId: typeof session.subscription === "string" ? session.subscription : null,
    metadata: normalizeMetadata(session.metadata),
  };
}

export const stripeBillingProvider = {
  name: "stripe" as BillingProviderName,
  createCustomer: createStripeCustomer,
  createCheckoutSession,
  createBillingPortalSession,
  verifyWebhookSignature: verifyStripeWebhookSignature,
  normalizeCheckoutCompletion: normalizeStripeCheckoutCompletion,
  normalizeSubscription: normalizeStripeSubscription,
};
