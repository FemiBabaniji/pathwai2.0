import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
} from "@/lib/accelerator/tenant-controller/schema";
import {
  filterTenantCapabilityRecords,
} from "@/lib/accelerator/tenant-controller/capability-helpers";
import {
  isMissingSupabaseRelationError,
  warnSupabaseMissingRelation,
} from "@/lib/accelerator/schema-fallback";
import {
  buildStaleProfileSignal,
  compareStaleProfileSignals,
  normalizeStaleProfileSignalRow,
  readStaleProfileSignalsGeneratedAt,
} from "./stale-profile-signal-helpers";
import type {
  AcceleratorStaleProfileSignal,
  StaleProfileSignalRow,
} from "./stale-profile-signal-types";
export type { AcceleratorStaleProfileSignal } from "./stale-profile-signal-types";

export function buildStaleProfileSignals(args: {
  index: TenantPortfolioIndex | ReadonlyArray<TenantPortfolioIndexRecord>;
  now?: Date;
  generatedAt?: string | null;
}) {
  const now = args.now ?? new Date();
  const records = filterTenantCapabilityRecords(args.index);
  const generatedAt = readStaleProfileSignalsGeneratedAt(args.index, args.generatedAt) ?? now.toISOString();

  return records
    .map((record) => buildStaleProfileSignal({
      record,
      generatedAt,
      now,
    }))
    .sort(compareStaleProfileSignals);
}

export async function loadPersistedStaleProfileSignals(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_stale_profile_signals")
    .select("tenant_id, portal_id, portal_slug, founder_name, founder_email, startup_name, status, severity, target_widget_id, summary, rationale, last_activity_at, stale_since, stale_days, generated_at, detected_at, metadata_json, last_reason, last_trigger_event_type")
    .eq("tenant_id", args.tenantId)
    .order("status", { ascending: true })
    .order("stale_days", { ascending: false });

  if (error) {
    if (isMissingSupabaseRelationError(error, "accelerator_stale_profile_signals")) {
      warnSupabaseMissingRelation({
        error,
        table: "accelerator_stale_profile_signals",
        fallback: "runtime-generated stale-profile signals",
      });
      return [] as AcceleratorStaleProfileSignal[];
    }

    throw new Error(error.message || "Failed to load accelerator stale-profile signals");
  }

  return ((data ?? []) as StaleProfileSignalRow[])
    .map((row) => normalizeStaleProfileSignalRow(row))
    .filter((row): row is AcceleratorStaleProfileSignal => Boolean(row))
    .sort(compareStaleProfileSignals);
}

export function groupStaleProfileSignalsByPortalId(
  signals: readonly AcceleratorStaleProfileSignal[],
) {
  return new Map(signals.map((signal) => [signal.portalId, signal] as const)) as ReadonlyMap<string, AcceleratorStaleProfileSignal>;
}

export async function persistStaleProfileSignals(args: {
  db: SupabaseClient;
  tenantId: string;
  signals: readonly AcceleratorStaleProfileSignal[];
  reason?: string | null;
  triggerEventType?: string | null;
}) {
  const rows = args.signals.map((signal) => ({
    tenant_id: signal.tenantId,
    portal_id: signal.portalId,
    portal_slug: signal.portalSlug,
    founder_name: signal.founderName,
    founder_email: signal.founderEmail,
    startup_name: signal.startupName,
    status: signal.status,
    severity: signal.severity,
    target_widget_id: signal.targetWidgetId ?? null,
    summary: signal.summary,
    rationale: signal.rationale,
    last_activity_at: signal.lastActivityAt,
    stale_since: signal.staleSince,
    stale_days: signal.staleDays,
    generated_at: signal.generatedAt ?? new Date().toISOString(),
    detected_at: signal.detectedAt ?? new Date().toISOString(),
    metadata_json: signal.metadata,
    last_reason: args.reason ?? null,
    last_trigger_event_type: args.triggerEventType ?? null,
  }));

  if (rows.length === 0) {
    return {
      generatedAt: new Date().toISOString(),
      staleCount: 0,
      currentCount: 0,
    };
  }

  const { error } = await args.db
    .from("accelerator_stale_profile_signals")
    .upsert(rows, {
      onConflict: "tenant_id,portal_id",
    });

  if (error) {
    throw new Error(error.message || "Failed to persist accelerator stale-profile signals");
  }

  return {
    generatedAt: rows[0]?.generated_at ?? new Date().toISOString(),
    staleCount: rows.filter((row) => row.status === "stale").length,
    currentCount: rows.filter((row) => row.status === "current").length,
  };
}
