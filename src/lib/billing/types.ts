export type BillingProviderName = "stripe";

export type BillingStatus =
  | "inactive"
  | "trialing"
  | "active"
  | "past_due"
  | "canceled"
  | "incomplete"
  | "incomplete_expired"
  | "unpaid";

export type BillingInterval = "month" | "year" | null;

export type BillingWebhookEvent = {
  id: string;
  type: string;
  createdAt: string | null;
  data: {
    object: Record<string, unknown>;
  };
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
  planCode: string;
  interval: BillingInterval;
  trialEndsAt: string | null;
  subscriptionStartedAt: string | null;
  currentPeriodEndAt: string | null;
  metadata: Record<string, string>;
};

export type BillingMirrorSnapshot = {
  tenantId: string;
  ownerUserId: string | null;
  tenantName: string | null;
  provider: BillingProviderName;
  billingEmail: string | null;
  customerId: string | null;
  subscriptionId: string | null;
  priceId: string | null;
  status: BillingStatus;
  planCode: string;
  interval: BillingInterval;
  trialStartedAt: string | null;
  trialEndsAt: string | null;
  subscriptionStartedAt: string | null;
  currentPeriodEndAt: string | null;
  gracePeriodEndsAt: string | null;
  accessSuspendedAt: string | null;
  lastPaymentFailedAt: string | null;
  lastPaymentSucceededAt: string | null;
  lastWebhookAt: string | null;
  lastWebhookEventId: string | null;
};

export type BillingUsageMetricKey =
  | "engagements_created"
  | "documents_generated"
  | "active_engagements"
  | "connected_sources";

export type BillingUsageDailyRow = {
  tenantId: string;
  usageDate: string;
  metricKey: BillingUsageMetricKey;
  quantity: number;
  details: Record<string, unknown>;
};
