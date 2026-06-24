import { getDemoAdminClient } from "@/lib/supabase/admin";
import { evaluateAiBudget, loadTenantAiPolicy } from "@/lib/ai/cost-tracker";

type TenantRow = {
  id: string;
};

type AiSpendRow = {
  tenant_id?: string | null;
  cost_usd?: number | string | null;
  created_at?: string | null;
  status?: string | null;
};

function asFiniteNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 0;
}

function monthKey(value: Date) {
  return `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, "0")}`;
}

export async function rollupTenantAiSpend(now = new Date()) {
  const db = getDemoAdminClient();
  if (!db) {
    return [];
  }

  const [{ data: tenants, error: tenantError }, { data: rows, error: spendError }] = await Promise.all([
    (db as unknown as {
      from(table: string): {
        select(columns: string): Promise<{ data: TenantRow[] | null; error: { message?: string } | null }>;
      };
    })
      .from("tenants")
      .select("id"),
    (db as unknown as {
      from(table: string): {
        select(columns: string): Promise<{ data: AiSpendRow[] | null; error: { message?: string } | null }>;
      };
    })
      .from("ai_interactions")
      .select("tenant_id, cost_usd, created_at, status"),
  ]);

  if (tenantError) {
    throw new Error(tenantError.message || "Failed to load tenants for AI cost rollup.");
  }
  if (spendError) {
    throw new Error(spendError.message || "Failed to load AI interaction spend.");
  }

  const activeMonth = monthKey(now);
  const spendByTenant = new Map<string, number>();

  for (const row of rows ?? []) {
    if (!row.tenant_id || row.status !== "succeeded" || !row.created_at) continue;
    if (monthKey(new Date(row.created_at)) !== activeMonth) continue;
    spendByTenant.set(
      row.tenant_id,
      (spendByTenant.get(row.tenant_id) ?? 0) + asFiniteNumber(row.cost_usd),
    );
  }

  const summaries = [];
  for (const tenant of tenants ?? []) {
    const currentSpendUsd = Math.round((spendByTenant.get(tenant.id) ?? 0) * 1_000_000) / 1_000_000;
    const policy = await loadTenantAiPolicy(tenant.id);
    const budget = evaluateAiBudget({
      policy,
      currentSpendUsd,
    });

    summaries.push({
      tenantId: tenant.id,
      currentSpendUsd,
      monthlyBudgetUsd: budget.monthlyBudgetUsd,
      softLimitUsd: budget.softLimitUsd,
      softAlertTriggered: budget.softLimitUsd !== null && currentSpendUsd >= budget.softLimitUsd,
      hardLimitReached: budget.monthlyBudgetUsd !== null && currentSpendUsd >= budget.monthlyBudgetUsd,
      enabled: budget.enabled,
    });
  }

  return summaries;
}
