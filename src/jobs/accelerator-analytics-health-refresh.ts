import { buildAnalyticsHealthSnapshot, type AnalyticsHealthEventRow } from "@/lib/accelerator/analytics-health";
import { persistTenantAnalyticsHealthSnapshot } from "@/lib/accelerator/background-jobs/tenant-analytics-health-snapshots";
import { loadPersistedTenantCapabilityProjection } from "@/lib/accelerator/background-jobs/tenant-capability-projections";
import { loadPortalStateForViewer } from "@/lib/accelerator/portal-state-access";
import { parseAcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import { buildTenantControllerRecommendations } from "@/lib/accelerator/tenant-controller/build-controller-recommendations";
import { buildTenantCohortInsights } from "@/lib/accelerator/tenant-controller/build-cohort-insights";
import { buildTenantFounderMatchEdges } from "@/lib/accelerator/tenant-controller/build-founder-match-edges";
import { loadTenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import type { QueueJobDefinition } from "@/lib/queue/types";
import { ANALYTICS_HEALTH_RELEVANT_EVENT_TYPES } from "@/lib/accelerator/analytics-health/metric-definitions";
import { asRecord, readString } from "@/lib/accelerator/analytics-health/utils";

// Service-role job: raw portal_state sidecars are allowed here only so the job
// can rebuild owner-scoped analytics inputs before deriving projections.
type PortalRow = {
  id: string;
  slug?: string | null;
  name?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  portal_state?: unknown;
  portal_state_gated?: unknown;
};

type DeliveryRow = Record<string, unknown>;

function mapDeliveryRow(row: DeliveryRow) {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    portalId: String(row.portal_id),
    campaignId: String(row.campaign_id),
    campaignPurpose: row.campaign_purpose as "portal_ready" | "update_request" | "context_refresh" | "stale_profile_nudge",
    campaignAudience: row.campaign_audience as "all_founders" | "segment" | "specific_portals",
    campaignStatus: row.campaign_status as "draft" | "scheduled" | "sent" | "cancelled",
    channel: "email" as const,
    notificationKey: String(row.notification_key),
    founderName: readString(row.founder_name),
    founderEmail: readString(row.founder_email),
    startupName: String(row.startup_name),
    portalSlug: String(row.portal_slug),
    targetWidgetId: readString(row.target_widget_id),
    rationale: readString(row.rationale),
    actionUrl: String(row.action_url ?? ""),
    subject: String(row.subject ?? ""),
    bodyText: String(row.body_text ?? ""),
    bodyHtml: String(row.body_html ?? ""),
    status: row.status as "pending" | "sent" | "failed" | "suppressed" | "skipped",
    scheduledFor: String(row.scheduled_for),
    sentAt: readString(row.sent_at),
    processedAt: readString(row.processed_at),
    providerMessageId: readString(row.provider_message_id),
    fromAddress: readString(row.from_address),
    errorMessage: readString(row.error_message),
    metadataJson: asRecord(row.metadata_json),
    createdBy: readString(row.created_by),
  };
}

export const acceleratorAnalyticsHealthRefreshJob: QueueJobDefinition<"accelerator.analytics-health.refresh"> = {
  jobName: "accelerator.analytics-health.refresh",
  async handler({ db, job }) {
    const payload = job.payload;
    const tenantId = payload.tenantId ?? job.tenantId ?? null;

    if (!tenantId) {
      throw new Error("Missing tenantId for accelerator analytics-health refresh job");
    }

    const index = await loadTenantPortfolioIndex({
      db,
      tenantId,
    });

    if (!index) {
      return {
        tenantId,
        skipped: true,
        reason: "Tenant portfolio index was unavailable",
      };
    }

    const capabilityProjection = await loadPersistedTenantCapabilityProjection({
      db,
      tenantId,
    });

    const { data: portals, error: portalsError } = await db
      .from("engagements")
      .select("id, slug, name, created_at, updated_at, portal_state, portal_state_gated")
      .eq("tenant_id", tenantId)
      .neq("phase", "archived")
      .order("updated_at", { ascending: false });

    if (portalsError) {
      throw new Error(portalsError.message || "Failed to load accelerator analytics-health portals");
    }

    const portalRows = ((portals ?? []) as PortalRow[])
      .map((portal) => {
        const record = index.records.find((item) => item.portalId === portal.id) ?? null;
        const snapshot = parseAcceleratorPublishedSnapshot(loadPortalStateForViewer({
          portalState: portal.portal_state,
          portalStateGated: portal.portal_state_gated,
          viewer: {
            actorClass: "operator_owner",
          },
        }));
        if (!record) return null;

        return {
          portalId: portal.id,
          portalSlug: readString(portal.slug) ?? portal.id,
          portalName: readString(portal.name),
          createdAt: readString(portal.created_at),
          updatedAt: readString(portal.updated_at),
          record,
          snapshot,
          portfolioState: snapshot?.portfolioState ?? null,
        };
      })
      .filter((portal): portal is NonNullable<typeof portal> => Boolean(portal));

    const portalIds = portalRows.map((portal) => portal.portalId);
    const { data: events, error: eventsError } = portalIds.length > 0
      ? await db
          .from("engagement_events")
          .select("engagement_id, event_type, payload, created_at")
          .in("engagement_id", portalIds)
          .in("event_type", [...ANALYTICS_HEALTH_RELEVANT_EVENT_TYPES])
          .order("created_at", { ascending: true })
      : { data: [], error: null };

    if (eventsError) {
      throw new Error(eventsError.message || "Failed to load accelerator analytics-health events");
    }

    const { data: deliveries, error: deliveriesError } = await db
      .from("accelerator_founder_campaign_deliveries")
      .select("*")
      .eq("tenant_id", tenantId);

    if (deliveriesError) {
      throw new Error(deliveriesError.message || "Failed to load accelerator analytics-health deliveries");
    }

    const eventRows = ((events ?? []) as Array<Record<string, unknown>>).map((event) => ({
      portalId: String(event.engagement_id),
      eventType: readString(event.event_type) ?? "activity_recorded",
      payload: asRecord(event.payload),
      createdAt: readString(event.created_at),
    }) satisfies AnalyticsHealthEventRow);
    const deliveryRows = ((deliveries ?? []) as DeliveryRow[]).map(mapDeliveryRow);
    const matchEdges = capabilityProjection?.matchEdges ?? buildTenantFounderMatchEdges({ index });
    const insights = capabilityProjection?.insights ?? buildTenantCohortInsights({ index });
    const recommendations = capabilityProjection?.recommendations ?? buildTenantControllerRecommendations({
      index,
      matchEdges,
      insights,
    });
    const snapshot = buildAnalyticsHealthSnapshot({
      index,
      portalStates: portalRows,
      events: eventRows,
      deliveries: deliveryRows,
      matchEdges,
      insights,
      recommendations,
      campaigns: [],
      capabilityGeneratedAt: capabilityProjection?.generatedAt ?? null,
    });
    const persisted = await persistTenantAnalyticsHealthSnapshot({
      db,
      snapshot,
      reason: payload.reason ?? null,
      triggerEventType: payload.triggerEventType ?? null,
      portalId: payload.portalId ?? null,
    });

    return {
      tenantId,
      founderProfileCount: persisted.founderProfileCount,
      generatedAt: persisted.generatedAt,
      overallHealthScore: persisted.overallHealthScore,
      refreshedAt: persisted.refreshedAt,
    };
  },
};
