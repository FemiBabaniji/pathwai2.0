import type { SupabaseClient } from "@supabase/supabase-js";

type BillingDb = SupabaseClient;
type BillingUsageMetricKey =
  | "engagements_created"
  | "documents_generated"
  | "active_engagements"
  | "connected_sources";

function startOfDayUtc(value: string) {
  return `${value}T00:00:00.000Z`;
}

function nextDayUtc(value: string) {
  const date = new Date(startOfDayUtc(value));
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString();
}

function isConnectedIntegration(row: Record<string, unknown>) {
  if (row.is_enabled === false) return false;
  if (row.lifecycle_state === "connected") return true;
  const settings = row.settings;
  return Boolean(
    settings
    && typeof settings === "object"
    && !Array.isArray(settings)
    && (settings as Record<string, unknown>).connectionStatus === "connected"
  );
}

export async function rollupDailyBillingUsage(args: {
  db: BillingDb;
  usageDate: string;
  tenantId?: string | null;
}) {
  const usageDate = args.usageDate;
  const windowStart = startOfDayUtc(usageDate);
  const windowEnd = nextDayUtc(usageDate);

  let tenants: Array<Record<string, unknown>> = [];
  if (!args.tenantId) {
    const { data, error } = await args.db
      .from("tenants")
      .select("id");

    if (error) {
      throw new Error(error.message || "Failed to load tenants for billing usage");
    }

    tenants = (data ?? []) as Array<Record<string, unknown>>;
  } else {
    tenants = [{ id: args.tenantId }];
  }

  const rows: Array<Record<string, unknown>> = [];

  for (const tenant of tenants) {
    const tenantId = typeof tenant.id === "string" ? tenant.id : null;
    if (!tenantId) continue;

    const [{ data: createdEngagements }, { data: activeEngagements }, { data: documents }, { data: integrations }] = await Promise.all([
      args.db
        .from("engagements")
        .select("id")
        .eq("tenant_id", tenantId)
        .gte("created_at", windowStart)
        .lt("created_at", windowEnd),
      args.db
        .from("engagements")
        .select("id")
        .eq("tenant_id", tenantId),
      args.db
        .from("document_generation_runs")
        .select("id, status")
        .eq("tenant_id", tenantId),
      args.db
        .from("engagement_integrations")
        .select("id, is_enabled, lifecycle_state, settings")
        .eq("tenant_id", tenantId),
    ]);

    const documentCount = ((documents ?? []) as Array<Record<string, unknown>>)
      .filter((row) => row.status === "completed" || row.status === "approved")
      .length;
    const connectedSources = ((integrations ?? []) as Array<Record<string, unknown>>)
      .filter((row) => isConnectedIntegration(row))
      .length;

    rows.push(
      {
        tenant_id: tenantId,
        usage_date: usageDate,
        metric_key: "engagements_created",
        quantity: (createdEngagements ?? []).length,
      },
      {
        tenant_id: tenantId,
        usage_date: usageDate,
        metric_key: "documents_generated",
        quantity: documentCount,
      },
      {
        tenant_id: tenantId,
        usage_date: usageDate,
        metric_key: "active_engagements",
        quantity: (activeEngagements ?? []).length,
      },
      {
        tenant_id: tenantId,
        usage_date: usageDate,
        metric_key: "connected_sources",
        quantity: connectedSources,
      },
    );
  }

  const { error: upsertError } = await args.db
    .from("billing_usage_daily")
    .upsert(rows, { onConflict: "tenant_id,usage_date,metric_key" });

  if (upsertError) {
    throw new Error(upsertError.message || "Failed to persist billing usage");
  }

  return {
    usageDate,
    tenantCount: tenants.length,
    metricCount: rows.length,
  };
}

export async function listBillingUsageRows(args: {
  db: BillingDb;
  tenantId: string;
  sinceDays?: number;
}) {
  const sinceDate = new Date();
  sinceDate.setUTCDate(sinceDate.getUTCDate() - (args.sinceDays ?? 14));
  const floor = sinceDate.toISOString().slice(0, 10);

  const { data, error } = await args.db
    .from("billing_usage_daily")
    .select("tenant_id, usage_date, metric_key, quantity, details_json")
    .eq("tenant_id", args.tenantId)
    .gte("usage_date", floor)
    .order("usage_date", { ascending: false });

  if (error) {
    throw new Error(error.message || `Failed to load billing usage rows for tenant ${args.tenantId}`);
  }

  return (data ?? []).map((row) => ({
    tenantId: typeof row?.tenant_id === "string" ? row.tenant_id : args.tenantId,
    usageDate: typeof row?.usage_date === "string" ? row.usage_date : floor,
    metricKey: typeof row?.metric_key === "string" ? row.metric_key as BillingUsageMetricKey : "engagements_created",
    quantity: typeof row?.quantity === "number" ? row.quantity : 0,
    details: row?.details_json && typeof row.details_json === "object"
      ? row.details_json as Record<string, unknown>
      : {},
  }));
}
