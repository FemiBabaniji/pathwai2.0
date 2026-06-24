import {
  createBillingPortalSession,
  createCheckoutSession,
  createStripeCustomer,
  normalizeStripeCheckoutCompletion,
  normalizeStripeSubscription,
  verifyStripeWebhookSignature,
  type BillingStatus,
  type StripeBillingPortalSession,
  type StripeCheckoutSession,
  type StripeCustomer,
  type StripeEvent,
} from "./stripe";

export type BillingProviderName = "stripe";
export type BillingInterval = "month" | "year" | null;

export type BillingWebhookEvent = StripeEvent & {
  createdAt: string | null;
};

export type BillingCheckoutCompletion = {
  customerId: string | null;
  subscriptionId: string | null;
  metadata: Record<string, string>;
};

export type BillingNormalizedSubscription = {
  customerId: string | null;
  subscriptionId: string | null;
  priceId: string | null;
  status: BillingStatus;
  planCode: string | null;
  interval: BillingInterval;
  trialEndsAt: string | null;
  subscriptionStartedAt: string | null;
  currentPeriodEndAt: string | null;
  metadata: Record<string, string>;
};

export type BillingCustomer = StripeCustomer;
export type BillingCheckoutSession = StripeCheckoutSession;
export type BillingPortalSession = StripeBillingPortalSession;

export interface BillingProvider {
  createCustomer(args: {
    email?: string | null;
    name?: string | null;
    workspaceOwnerId: string;
    tenantId?: string | null;
    company?: string | null;
  }): Promise<BillingCustomer>;
  createCheckoutSession(args: {
    customerId: string;
    customerEmail?: string | null;
    workspaceOwnerId: string;
    tenantId?: string | null;
    successUrl: string;
    cancelUrl: string;
    planCode?: string | null;
    interval?: BillingInterval;
    trialDays?: number | null;
  }): Promise<BillingCheckoutSession>;
  createBillingPortalSession(args: {
    customerId: string;
    returnUrl: string;
  }): Promise<BillingPortalSession>;
  verifyWebhookSignature(payload: string, signatureHeader: string | null): BillingWebhookEvent;
  normalizeCheckoutCompletion(object: Record<string, unknown>): BillingCheckoutCompletion;
  normalizeSubscription(object: Record<string, unknown>): BillingNormalizedSubscription;
}

export const stripeBillingProvider: BillingProvider = {
  createCustomer(args) {
    return createStripeCustomer({
      email: args.email ?? null,
      name: args.name ?? null,
      workspaceOwnerId: args.workspaceOwnerId,
      tenantId: args.tenantId ?? null,
      company: args.company ?? null,
    });
  },
  createCheckoutSession(args) {
    return createCheckoutSession({
      customerId: args.customerId,
      customerEmail: args.customerEmail ?? null,
      workspaceOwnerId: args.workspaceOwnerId,
      tenantId: args.tenantId ?? null,
      successUrl: args.successUrl,
      cancelUrl: args.cancelUrl,
      planCode: args.planCode ?? null,
      interval: args.interval,
      trialDays: args.trialDays,
    });
  },
  createBillingPortalSession(args) {
    return createBillingPortalSession({
      customerId: args.customerId,
      returnUrl: args.returnUrl,
    });
  },
  verifyWebhookSignature(payload, signatureHeader) {
    const event = verifyStripeWebhookSignature(payload, signatureHeader) as StripeEvent & { created?: unknown };
    return {
      ...event,
      createdAt: typeof event.created === "number"
        ? new Date(event.created * 1000).toISOString()
        : null,
    };
  },
  normalizeCheckoutCompletion(object) {
    return normalizeStripeCheckoutCompletion(object);
  },
  normalizeSubscription(object) {
    return normalizeStripeSubscription(object);
  },
};

export function getBillingProvider(providerName: BillingProviderName = "stripe") {
  switch (providerName) {
    case "stripe":
    default:
      return stripeBillingProvider;
  }
}
