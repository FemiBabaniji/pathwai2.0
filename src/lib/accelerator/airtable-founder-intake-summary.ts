import type { SupabaseClient } from "@supabase/supabase-js";
import type { OperatorWorkspaceAirtableFounderIntakeSummary } from "@/lib/accelerator/operator-workspace/types";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function compareIso(left: string | null | undefined, right: string | null | undefined) {
  return new Date(left ?? 0).getTime() - new Date(right ?? 0).getTime();
}

function buildAirtableFounderIntakeWebhookUrl(tenantHostname: string | null) {
  const pathname = "/api/intake/founder/airtable";
  const configuredAppUrl = readString(process.env.NEXT_PUBLIC_APP_URL);

  if (configuredAppUrl) {
    try {
      return new URL(pathname, configuredAppUrl).toString();
    } catch {
      return `${configuredAppUrl.replace(/\/+$/, "")}${pathname}`;
    }
  }

  if (tenantHostname) {
    return `https://${tenantHostname}${pathname}`;
  }

  return pathname;
}

export async function loadAirtableFounderIntakeSummary(args: {
  db: SupabaseClient;
  tenantHostname: string | null;
  tenantId: string;
  tenantSlug: string;
}): Promise<OperatorWorkspaceAirtableFounderIntakeSummary> {
  const secretConfigured = Boolean(readString(process.env.AIRTABLE_INGESTION_SECRET));
  const webhookUrl = buildAirtableFounderIntakeWebhookUrl(args.tenantHostname);
  const fallbackStatus = secretConfigured ? "ready" : "attention";

  const { data, error } = await args.db
    .from("engagement_observation_sources")
    .select("engagement_id, status, last_seen_at, config_json")
    .eq("tenant_id", args.tenantId)
    .eq("source_kind", "airtable_ingestion")
    .eq("provider", "airtable_founder_intake");

  if (error) {
    return {
      status: "attention",
      webhookUrl,
      tenantSlug: args.tenantSlug,
      secretConfigured,
      activeSourceCount: 0,
      linkedPortalCount: 0,
      baseCount: 0,
      tableLabels: [],
      lastSeenAt: null,
      loadError: error.message || "Failed to load Airtable founder intake sources.",
    };
  }

  const rows = (data ?? []) as Array<Record<string, unknown>>;
  const linkedPortalIds = new Set<string>();
  const baseIds = new Set<string>();
  const tableLabels = new Set<string>();
  let lastSeenAt: string | null = null;
  let activeSourceCount = 0;

  for (const row of rows) {
    const engagementId = readString(row.engagement_id);
    if (engagementId) {
      linkedPortalIds.add(engagementId);
    }

    if (readString(row.status) === "active") {
      activeSourceCount += 1;
    }

    const seenAt = readString(row.last_seen_at);
    if (seenAt && (!lastSeenAt || compareIso(lastSeenAt, seenAt) < 0)) {
      lastSeenAt = seenAt;
    }

    const config = asRecord(row.config_json);
    const baseId = readString(config.baseId);
    if (baseId) {
      baseIds.add(baseId);
    }

    const tableLabel = readString(config.tableName) ?? readString(config.tableId);
    if (tableLabel) {
      tableLabels.add(tableLabel);
    }
  }

  return {
    status: activeSourceCount > 0 ? "live" : fallbackStatus,
    webhookUrl,
    tenantSlug: args.tenantSlug,
    secretConfigured,
    activeSourceCount,
    linkedPortalCount: linkedPortalIds.size,
    baseCount: baseIds.size,
    tableLabels: [...tableLabels].sort(),
    lastSeenAt,
    loadError: null,
  };
}
