import { getDemoAdminClient } from "@/lib/supabase/admin";
import { getLogger } from "@/lib/observability/logger";
import type { AiBudgetState, AiProvider, AiTenantPolicy, AiUsage } from "./types";

type AiInteractionSpendRow = { cost_usd?: number | string | null; created_at?: string | null; status?: string | null };

type TenantSettingsRow = { settings?: unknown };

type ModelPricing = { inputCostPerMillion: number; outputCostPerMillion: number };

const DEFAULT_MODEL_PRICING: Record<AiProvider, Record<string, ModelPricing>> = {
  openai: {
    "gpt-4o": { inputCostPerMillion: 5, outputCostPerMillion: 15 },
    "gpt-4o-mini": { inputCostPerMillion: 0.15, outputCostPerMillion: 0.6 },
  },
  anthropic: {
    "claude-sonnet-4-20250514": { inputCostPerMillion: 3, outputCostPerMillion: 15 },
  },
};

function asObject(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function asFiniteNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return null;
}

function clampRatio(value: number | null, fallback: number) {
  if (value === null) return fallback;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

function roundUsd(value: number) {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function getMonthKey(value: Date) {
  return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, "0")}`;
}

function readDefaultMonthlyBudgetUsd() {
  const parsed = asFiniteNumber(process.env.AI_DEFAULT_MONTHLY_BUDGET_USD);
  return parsed === null || parsed <= 0 ? 25 : parsed;
}

function readDefaultSoftAlertThreshold() {
  return clampRatio(asFiniteNumber(process.env.AI_DEFAULT_SOFT_ALERT_THRESHOLD), 0.8);
}

function readPricingOverrides() {
  const raw = process.env.AI_MODEL_PRICING_JSON;
  if (!raw?.trim()) return null;

  try {
    const parsed = JSON.parse(raw) as unknown;
    return asObject(parsed);
  } catch {
    return null;
  }
}

function resolvePricing(provider: AiProvider, model: string) {
  const normalizedModel = model.trim().toLowerCase();
  const overrides = readPricingOverrides();
  const overridePricing = overrides
    ? asObject(overrides[normalizedModel] ?? overrides[model] ?? null)
    : null;

  const inputOverride = asFiniteNumber(overridePricing?.inputCostPerMillion);
  const outputOverride = asFiniteNumber(overridePricing?.outputCostPerMillion);
  if (inputOverride !== null && outputOverride !== null) {
    return {
      inputCostPerMillion: inputOverride,
      outputCostPerMillion: outputOverride,
    };
  }

  const builtIn = DEFAULT_MODEL_PRICING[provider][normalizedModel] ?? DEFAULT_MODEL_PRICING[provider][model];
  if (builtIn) {
    return builtIn;
  }

  return DEFAULT_MODEL_PRICING[provider]["gpt-4o-mini"] ?? {
    inputCostPerMillion: 0,
    outputCostPerMillion: 0,
  };
}

export function calculateAiUsageCost(args: { provider: AiProvider; model: string; tokensIn: number; tokensOut: number }) : AiUsage {
  const pricing = resolvePricing(args.provider, args.model);
  const tokensIn = Math.max(0, Math.floor(args.tokensIn));
  const tokensOut = Math.max(0, Math.floor(args.tokensOut));
  const costUsd = roundUsd(
    (tokensIn / 1_000_000) * pricing.inputCostPerMillion
    + (tokensOut / 1_000_000) * pricing.outputCostPerMillion,
  );

  return { tokensIn, tokensOut, totalTokens: tokensIn + tokensOut, costUsd };
}

export async function loadTenantAiPolicy(tenantId: string | null): Promise<AiTenantPolicy> {
  if (!tenantId) return { enabled: true, monthlyBudgetUsd: null, softAlertThreshold: readDefaultSoftAlertThreshold() };

  const db = getDemoAdminClient();
  if (!db) return { enabled: true, monthlyBudgetUsd: readDefaultMonthlyBudgetUsd(), softAlertThreshold: readDefaultSoftAlertThreshold() };

  const { data, error } = await (db as unknown as { from(table: string): { select(columns: string): { eq(column: string, value: unknown): { maybeSingle(): Promise<{ data: TenantSettingsRow | null; error: { message?: string } | null }> } } } })
    .from("tenants")
    .select("settings")
    .eq("id", tenantId)
    .maybeSingle();

  if (error) {
    getLogger({ component: "ai.cost-tracker" }).error(
      { error: error.message || error, tenantId },
      "Failed to load tenant AI settings",
    );
  }

  const settings = asObject(data?.settings);
  const aiSettings = asObject(settings?.ai);

  const enabledValue = aiSettings?.enabled ?? settings?.ai_features_enabled;
  const enabled = typeof enabledValue === "boolean" ? enabledValue : true;

  const monthlyBudgetValue =
    aiSettings?.monthlyBudgetUsd
    ?? aiSettings?.monthly_budget_usd
    ?? settings?.llm_monthly_budget_usd;
  const monthlyBudgetUsd = asFiniteNumber(monthlyBudgetValue);

  const softThresholdValue =
    aiSettings?.softAlertThreshold
    ?? aiSettings?.soft_alert_threshold;

  return {
    enabled,
    monthlyBudgetUsd: monthlyBudgetUsd === null || monthlyBudgetUsd <= 0
      ? readDefaultMonthlyBudgetUsd()
      : monthlyBudgetUsd,
    softAlertThreshold: clampRatio(asFiniteNumber(softThresholdValue), readDefaultSoftAlertThreshold()),
  };
}

export async function loadTenantMonthToDateAiSpend(tenantId: string | null, now = new Date()) {
  if (!tenantId) return 0;

  const db = getDemoAdminClient();
  if (!db) return 0;

  const { data, error } = await (db as unknown as { from(table: string): { select(columns: string): { eq(column: string, value: unknown): Promise<{ data: AiInteractionSpendRow[] | null; error: { message?: string } | null }> } } })
    .from("ai_interactions")
    .select("cost_usd, created_at, status")
    .eq("tenant_id", tenantId);

  if (error) {
    getLogger({ component: "ai.cost-tracker" }).error(
      { error: error.message || error, tenantId },
      "Failed to load tenant AI spend",
    );
    return 0;
  }

  const monthKey = getMonthKey(now);
  let total = 0;

  for (const row of data ?? []) {
    if (row.status !== "succeeded") continue;
    if (!row.created_at) continue;
    if (getMonthKey(new Date(row.created_at)) !== monthKey) continue;
    total += asFiniteNumber(row.cost_usd) ?? 0;
  }

  return roundUsd(total);
}

export function evaluateAiBudget(args: { policy: AiTenantPolicy; currentSpendUsd: number; additionalSpendUsd?: number }) : AiBudgetState {
  const currentSpendUsd = roundUsd(Math.max(0, args.currentSpendUsd));
  const additionalSpendUsd = roundUsd(Math.max(0, args.additionalSpendUsd ?? 0));
  const projectedSpendUsd = roundUsd(currentSpendUsd + additionalSpendUsd);
  const monthlyBudgetUsd = args.policy.monthlyBudgetUsd;
  const softLimitUsd = monthlyBudgetUsd === null
    ? null
    : roundUsd(monthlyBudgetUsd * args.policy.softAlertThreshold);

  if (!args.policy.enabled) {
    return {
      enabled: false,
      allowed: false,
      reason: "opt_out",
      monthlyBudgetUsd,
      softLimitUsd,
      currentSpendUsd,
      projectedSpendUsd,
      softAlertTriggered: false,
      hardLimitReached: false,
    };
  }

  const hardLimitReached = monthlyBudgetUsd !== null && currentSpendUsd >= monthlyBudgetUsd;
  const softAlertTriggered = softLimitUsd !== null
    && projectedSpendUsd >= softLimitUsd
    && currentSpendUsd < softLimitUsd;

  return {
    enabled: true,
    allowed: !hardLimitReached,
    reason: hardLimitReached ? "budget_exceeded" : null,
    monthlyBudgetUsd,
    softLimitUsd,
    currentSpendUsd,
    projectedSpendUsd,
    softAlertTriggered,
    hardLimitReached,
  };
}
