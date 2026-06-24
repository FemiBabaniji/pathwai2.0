import { getDemoAdminClient } from "@/lib/supabase/admin";
import { getLogger } from "@/lib/observability/logger";
import type { AiInteractionRecordInput } from "./types";

type InsertedAuditRow = {
  id: string;
};

type AuditListRow = {
  id: string;
  tenant_id: string;
  provider: string | null;
  model: string | null;
  purpose: string;
  status: string;
  tokens_in: number;
  tokens_out: number;
  cost_usd: number;
  budget_limit_usd: number | null;
  budget_spend_before_usd: number;
  budget_spend_after_usd: number;
  soft_alert_triggered: boolean;
  error_message: string | null;
  metadata_json: unknown;
  created_at: string;
};

export class AiAuditAccessError extends Error {
  constructor(message = "Cross-tenant AI audit access is not allowed.") {
    super(message);
    this.name = "AiAuditAccessError";
  }
}

export async function recordAiInteraction(args: AiInteractionRecordInput) {
  const db = getDemoAdminClient();
  if (!db) return null;

  const { data, error } = await (db as unknown as {
    from(table: string): {
      insert(values: unknown): {
        select(columns: string): {
          single(): Promise<{ data: InsertedAuditRow | null; error: { message?: string } | null }>;
        };
      };
    };
  })
    .from("ai_interactions")
    .insert({
      tenant_id: args.tenantId,
      provider: args.provider,
      model: args.model,
      purpose: args.purpose,
      status: args.status,
      tokens_in: args.tokensIn,
      tokens_out: args.tokensOut,
      cost_usd: args.costUsd,
      budget_limit_usd: args.budgetLimitUsd,
      budget_spend_before_usd: args.budgetSpendBeforeUsd,
      budget_spend_after_usd: args.budgetSpendAfterUsd,
      soft_alert_triggered: args.softAlertTriggered,
      error_message: args.errorMessage ?? null,
      metadata_json: args.metadata ?? {},
    })
    .select("id")
    .single();

  if (error) {
    getLogger({ component: "ai.audit" }).error(
      { error: error.message || error },
      "Failed to record AI interaction",
    );
    return null;
  }

  return data?.id ?? null;
}

export function assertTenantAiAuditAccess(args: {
  viewerTenantId: string | null;
  targetTenantId: string;
}) {
  if (!args.viewerTenantId || args.viewerTenantId !== args.targetTenantId) {
    throw new AiAuditAccessError();
  }
}

export async function listTenantAiAuditRows(args: {
  viewerTenantId: string | null;
  targetTenantId: string;
  limit?: number;
}) {
  assertTenantAiAuditAccess(args);

  const db = getDemoAdminClient();
  if (!db) return [];

  const { data, error } = await (db as unknown as {
    from(table: string): {
      select(columns: string): {
        eq(column: string, value: unknown): {
          order(column: string, options: { ascending: boolean }): {
            limit(value: number): Promise<{ data: AuditListRow[] | null; error: { message?: string } | null }>;
          };
        };
      };
    };
  })
    .from("ai_interactions")
    .select("id, tenant_id, provider, model, purpose, status, tokens_in, tokens_out, cost_usd, budget_limit_usd, budget_spend_before_usd, budget_spend_after_usd, soft_alert_triggered, error_message, metadata_json, created_at")
    .eq("tenant_id", args.targetTenantId)
    .order("created_at", { ascending: false })
    .limit(args.limit ?? 50);

  if (error) {
    throw new Error(error.message || "Failed to load AI audit rows.");
  }

  return data ?? [];
}
