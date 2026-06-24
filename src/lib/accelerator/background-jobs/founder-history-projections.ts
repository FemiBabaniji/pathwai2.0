import type { SupabaseClient } from "@supabase/supabase-js";
import { loadPortalStateForViewer } from "@/lib/accelerator/portal-state-access";
import { parseAcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import {
  buildFounderHistoryProjections,
  listFounderHistoryEventTypes,
  mapFounderHistoryEventsByPortalId,
  mapFounderHistoryPortalStatesByPortalId,
  type FounderHistoryEngagementEvent,
  type FounderHistoryProjection,
} from "@/lib/accelerator/founder-history";
import {
  isMissingSupabaseRelationError,
  warnSupabaseMissingRelation,
} from "@/lib/accelerator/schema-fallback";
import { loadTenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import {
  mapProjectionRow,
  readPortalStatePortfolioState,
  readString,
  type FounderHistoryPortalRow,
  type FounderHistoryProjectionRow,
} from "./founder-history-projections-helpers";

// Service-role projection rebuild: raw engagement snapshots are loaded here,
// then immediately projected through loadPortalStateForViewer before use.
export async function loadPersistedFounderHistoryProjections(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_founder_history_projections")
    .select("tenant_id, portal_id, portal_slug, founder_name, startup_name, generated_at, refreshed_at, last_event_at, timeline_event_count, history_depth_score, projection_json")
    .eq("tenant_id", args.tenantId);

  if (error) {
    if (isMissingSupabaseRelationError(error, "accelerator_founder_history_projections")) {
      warnSupabaseMissingRelation({
        error,
        table: "accelerator_founder_history_projections",
        fallback: "empty founder history projection set",
      });
      return [];
    }

    throw new Error(error.message || "Failed to load accelerator founder history projections");
  }

  return ((data ?? []) as FounderHistoryProjectionRow[])
    .map((row) => mapProjectionRow(row))
    .filter((row): row is FounderHistoryProjection => Boolean(row));
}

export async function persistFounderHistoryProjections(args: {
  db: SupabaseClient;
  tenantId: string;
  projections: readonly FounderHistoryProjection[];
  reason?: string | null;
  triggerEventType?: string | null;
  generatedAt?: string | null;
}) {
  const generatedAt = args.generatedAt ?? new Date().toISOString();
  const refreshedAt = new Date().toISOString();
  const rows = args.projections.map((projection) => ({
    tenant_id: args.tenantId,
    portal_id: projection.portalId,
    portal_slug: projection.portalSlug,
    founder_name: projection.founderName ?? null,
    startup_name: projection.startupName,
    generated_at: generatedAt,
    refreshed_at: refreshedAt,
    last_event_at: projection.lastEventAt ?? null,
    timeline_event_count: projection.timelineEventCount,
    history_depth_score: projection.historyDepthScore,
    projection_json: {
      ...projection,
      generatedAt,
    },
    last_reason: args.reason ?? null,
    last_trigger_event_type: args.triggerEventType ?? null,
  }));

  if (rows.length === 0) {
    return {
      generatedAt,
      refreshedAt,
      projectionCount: 0,
      lastEventAt: null,
    };
  }

  const { error } = await args.db
    .from("accelerator_founder_history_projections")
    .upsert(rows, {
      onConflict: "tenant_id,portal_id",
    });

  if (error) {
    throw new Error(error.message || "Failed to persist accelerator founder history projections");
  }

  return {
    generatedAt,
    refreshedAt,
    projectionCount: rows.length,
    lastEventAt: rows.reduce<string | null>((latest, row) => {
      const next = readString(row.last_event_at);
      if (!latest) return next;
      if (!next) return latest;
      return Date.parse(next) >= Date.parse(latest) ? next : latest;
    }, null),
  };
}

export async function rebuildFounderHistoryProjectionsForTenant(args: {
  db: SupabaseClient;
  tenantId: string;
  reason?: string | null;
  triggerEventType?: string | null;
  generatedAt?: string | null;
}) {
  const index = await loadTenantPortfolioIndex({
    db: args.db,
    tenantId: args.tenantId,
  });

  if (!index) {
    return null;
  }

  const portalIds = index.records.map((record) => record.portalId);
  const [portalRows, eventRows] = await Promise.all([
    portalIds.length > 0
      ? args.db
          .from("engagements")
          .select("id, slug, portal_state, portal_state_gated")
          .in("id", portalIds)
      : Promise.resolve({ data: [], error: null }),
    portalIds.length > 0
      ? args.db
          .from("engagement_events")
          .select("id, engagement_id, event_type, payload, created_at")
          .in("engagement_id", portalIds)
          .in("event_type", listFounderHistoryEventTypes())
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (portalRows.error) {
    throw new Error(portalRows.error.message || "Failed to load founder history portal states");
  }
  if (eventRows.error) {
    throw new Error(eventRows.error.message || "Failed to load founder history engagement events");
  }

  const portalStatesByPortalId = mapFounderHistoryPortalStatesByPortalId(
    ((portalRows.data ?? []) as FounderHistoryPortalRow[]).map((row) => {
      const portalState = loadPortalStateForViewer({
        portalState: row.portal_state,
        portalStateGated: row.portal_state_gated,
        viewer: {
          actorClass: "operator_owner",
        },
      });
      const snapshot = parseAcceleratorPublishedSnapshot(portalState);
      const fallbackState = readPortalStatePortfolioState(portalState);
      return {
        portalId: row.id,
        portfolioState: snapshot?.portfolioState ?? fallbackState ?? null,
      };
    }),
  );
  const eventsByPortalId = mapFounderHistoryEventsByPortalId(
    ((eventRows.data ?? []) as Array<Record<string, unknown>>).map((row) => ({
      id: String(row.id),
      portalId: String(row.engagement_id),
      eventType: readString(row.event_type),
      payload: row.payload,
      createdAt: readString(row.created_at),
    }) satisfies FounderHistoryEngagementEvent),
  );
  const generatedAt = args.generatedAt ?? new Date().toISOString();
  const projections = buildFounderHistoryProjections({
    index,
    portalStatesByPortalId,
    eventsByPortalId,
    generatedAt,
  });
  const persisted = await persistFounderHistoryProjections({
    db: args.db,
    tenantId: args.tenantId,
    projections,
    reason: args.reason ?? null,
    triggerEventType: args.triggerEventType ?? null,
    generatedAt,
  });

  return {
    tenantId: args.tenantId,
    indexGeneratedAt: index.generatedAt ?? null,
    generatedAt: persisted.generatedAt,
    projectionCount: persisted.projectionCount,
    lastEventAt: persisted.lastEventAt,
    projections,
  };
}
