import type { SupabaseClient } from "@supabase/supabase-js";
import {
  loadFounderNotificationCampaignDeliveries,
  type FounderCampaignDeliveryRecord,
} from "@/lib/accelerator/notifications/founder-campaign-deliveries";
import {
  loadFounderNotificationCampaignRecords,
} from "@/lib/accelerator/notifications/founder-campaign-records";
import {
  loadAcceleratorRequestWorkspace,
} from "@/lib/accelerator/request-workspace";
import {
  loadTenantPortfolioIndex,
} from "@/lib/accelerator/tenant-controller";
import {
  mapTenantPortfolioIndexRecordToNetworkDirectoryProfile,
} from "@/lib/accelerator/network-directory/profile-mapper";
import { buildRuntimeCacheKey, readThroughRuntimeCache } from "@/lib/server/runtime-cache";
import {
  buildCampaignFeedItems,
  buildDeliveryFailureItems,
} from "./results-workspace-campaign-items";
import {
  buildAcceleratorSponsorReport,
} from "./results-workspace-sponsor-report";
import {
  buildTelemetryFeedItems,
} from "./results-workspace-telemetry-items";
import {
  buildCycleProgressItems,
  buildFounderLookup,
  buildOperatorFeedCounts,
  buildRequestCycleLookup,
  dedupeOperatorFeedItems,
} from "./results-workspace-shared";
import type {
  AcceleratorResultsWorkspace,
  RequestCycleLookup,
  TelemetryEventRow,
} from "./results-workspace-types";

type QueryableDb = SupabaseClient;

export type {
  AcceleratorResultsWorkspace,
  AcceleratorSponsorReport,
  OperatorFeedFilter,
  OperatorFeedItem,
  OperatorFeedItemCategory,
  OperatorFeedItemLink,
  ResultsPortfolioRecord,
  SponsorReportCycle,
  SponsorReportHighlight,
  SponsorReportMetric,
  SponsorReportSpotlight,
} from "./results-workspace-types";

const RESULTS_WORKSPACE_TTL_MS = 15 * 1000;

export async function loadAcceleratorResultsWorkspace(args: {
  db: QueryableDb;
  tenantId: string;
  tenantSlug: string;
}) : Promise<AcceleratorResultsWorkspace> {
  return readThroughRuntimeCache(
    buildRuntimeCacheKey(["accelerator-results-workspace", args.tenantId, args.tenantSlug]),
    RESULTS_WORKSPACE_TTL_MS,
    async () => {
      const [requestWorkspace, campaignRecords, index] = await Promise.all([
        loadAcceleratorRequestWorkspace({
          db: args.db,
          tenantId: args.tenantId,
        }),
        loadFounderNotificationCampaignRecords({
          db: args.db,
          tenantId: args.tenantId,
          limit: 500,
        }),
        loadTenantPortfolioIndex({
          db: args.db,
          tenantId: args.tenantId,
          requireRawDataPack: false,
          skipSlowRuntimeBackfill: true,
        }),
      ]);
      if (!index) {
        throw new Error("Failed to load tenant founder index for sponsor reporting.");
      }

      const campaignIds = campaignRecords.map((record) => record.id);
      const deliveries: readonly FounderCampaignDeliveryRecord[] = campaignIds.length > 0
        ? await loadFounderNotificationCampaignDeliveries({
            db: args.db,
            tenantId: args.tenantId,
            campaignIds,
          })
        : [];
      const hasRequestCycles = requestWorkspace.requests.length > 0;
      const founderByPortalId = buildFounderLookup(requestWorkspace.founders);
      const cycleLookupByCampaignId = hasRequestCycles
        ? buildRequestCycleLookup(requestWorkspace.requests)
        : new Map<string, RequestCycleLookup>();
      const campaignsById = new Map(campaignRecords.map((campaign) => [campaign.id, campaign] as const));
      const portalIds = requestWorkspace.founders.map((founder) => founder.portalId);
      const { data, error } = hasRequestCycles && portalIds.length > 0
        ? await args.db
            .from("engagement_events")
            .select("engagement_id, event_type, payload, created_at")
            .in("engagement_id", portalIds)
            .in("event_type", [
              "founder_request_opened",
              "founder_questionnaire_draft_saved",
              "founder_questionnaire_submitted",
            ])
            .order("created_at", { ascending: false })
        : { data: [], error: null };

      if (error) {
        throw new Error(error.message || "Failed to load operator results feed events.");
      }

      const items = [
        ...buildCampaignFeedItems({
          tenantSlug: args.tenantSlug,
          campaignRecords,
          cycleLookupByCampaignId,
        }),
        ...buildDeliveryFailureItems({
          tenantSlug: args.tenantSlug,
          deliveries,
          founderByPortalId,
          cycleLookupByCampaignId,
          campaignsById,
        }),
        ...buildTelemetryFeedItems({
          rows: (Array.isArray(data) ? data : []) as TelemetryEventRow[],
          tenantSlug: args.tenantSlug,
          founderByPortalId,
          cycleLookupByCampaignId,
          campaignsById,
        }),
        ...(hasRequestCycles
          ? buildCycleProgressItems({
              requests: requestWorkspace.requests,
              tenantSlug: args.tenantSlug,
              campaignsById,
            })
          : []),
      ];
      const deduped = dedupeOperatorFeedItems(items);
      const counts = buildOperatorFeedCounts(deduped);
      const portfolioRecords = index.records.map((record) => ({
        cohort: record.cohort,
        directoryProfile: mapTenantPortfolioIndexRecordToNetworkDirectoryProfile(record),
        founderName: record.founderName,
        goals: record.goals,
        headline: record.headline,
        lastActivityAt: record.lastActivityAt,
        portalId: record.portalId,
        portalSlug: record.portalSlug,
        readinessLabel: record.readinessLabel,
        readinessScore: record.readinessScore,
        revenueStatus: record.revenueStatus,
        stage: record.stage,
        startupName: record.startupName,
        updatedAt: record.updatedAt,
      }));

      return {
        founderCount: index.records.length,
        generatedAt: new Date().toISOString(),
        items: deduped,
        counts,
        portfolioRecords,
        requestCount: requestWorkspace.requests.length,
        requests: requestWorkspace.requests,
        sponsorReport: buildAcceleratorSponsorReport({
          campaignRecords,
          index,
          items: deduped,
          requestWorkspace,
          tenantSlug: args.tenantSlug,
        }),
      };
    },
  );
}
