import type { BillingStatus } from "@/lib/billing/stripe";

export type WorkspacePlan = "free" | "starter" | "pro" | "enterprise";
export type LimitKey = "activeEngagements" | "connectedSources" | "teammates";

export type PlanLimits = Record<LimitKey, number | null>;

const PLAN_LIMITS: Record<WorkspacePlan, PlanLimits> = {
  free: {
    activeEngagements: 1,
    connectedSources: 1,
    teammates: 1,
  },
  starter: {
    activeEngagements: 25,
    connectedSources: 5,
    teammates: 3,
  },
  pro: {
    activeEngagements: 100,
    connectedSources: 15,
    teammates: 10,
  },
  enterprise: {
    activeEngagements: null,
    connectedSources: null,
    teammates: null,
  },
};

export function normalizeWorkspacePlan(value: unknown): WorkspacePlan {
  switch (value) {
    case "starter":
    case "pro":
    case "enterprise":
      return value;
    default:
      return "starter";
  }
}

export function getEffectiveWorkspacePlan(args: {
  billingStatus?: string | null;
  billingPlan?: string | null;
  accessSuspendedAt?: string | null;
}) {
  if (typeof args.accessSuspendedAt === "string" && args.accessSuspendedAt.length > 0) {
    return "free";
  }

  const status = args.billingStatus as BillingStatus | undefined;

  if (status === "trialing" || status === "active" || status === "past_due") {
    return normalizeWorkspacePlan(args.billingPlan);
  }

  return "free";
}

export function getPlanLimits(plan: WorkspacePlan): PlanLimits {
  return PLAN_LIMITS[plan];
}

export function isLimitExceeded(args: {
  plan: WorkspacePlan;
  key: LimitKey;
  current: number;
  increment?: number;
}) {
  const limit = PLAN_LIMITS[args.plan][args.key];
  const next = args.current + (args.increment ?? 1);

  return {
    limit,
    current: args.current,
    next,
    exceeded: limit !== null && next > limit,
  };
}
