import type { SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import { loadPersistedStaleProfileSignals } from "@/lib/accelerator/background-jobs/stale-profile-signals";
import { resolveDiscordFounderCampaignRecipientFromPublishedState } from "@/lib/accelerator/discord-agent/campaigns";
import {
  buildFounderCampaignConsoleData,
  type FounderCampaignConsoleData,
} from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import { loadFounderNotificationCampaignRunSummaries } from "@/lib/accelerator/notifications/founder-campaign-records";
import { loadFounderNotificationCampaignTemplates } from "@/lib/accelerator/notifications/founder-campaign-templates";
import {
  resolveAcceleratorNotificationPresetFromConfig,
} from "@/lib/accelerator/productization";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import { loadPortalStateForViewer } from "@/lib/accelerator/portal-state-access";
import { loadTenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import { buildRuntimeCacheKey, readThroughRuntimeCache } from "@/lib/server/runtime-cache";

const CAMPAIGN_STUDIO_TTL_MS = 15 * 1000;

type QueryableDb = SupabaseClient;
type CampaignPortalRow = {
  id: string;
  slug?: string | null;
  portal_state?: unknown;
  portal_state_gated?: unknown;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function normalizeCampaignPortals(data: unknown) {
  if (!Array.isArray(data)) {
    return [] as CampaignPortalRow[];
  }

  return data
    .filter((entry) => entry && typeof entry === "object" && !Array.isArray(entry))
    .map((entry) => {
      const record = entry as Record<string, unknown>;
      return {
        id: String(record.id),
        slug: readString(record.slug),
        portal_state: loadPortalStateForViewer({
          portalState: record.portal_state,
          portalStateGated: record.portal_state_gated,
          viewer: {
            actorClass: "operator_owner",
          },
        }),
        portal_state_gated: record.portal_state_gated,
      } satisfies CampaignPortalRow;
    });
}

async function buildAcceleratorCampaignStudioSeed(args: {
  db: QueryableDb;
  tenantId: string;
  tenantName: string;
}) : Promise<FounderCampaignConsoleData> {
  const [
    index,
    settings,
    staleSignals,
    productConfig,
    templates,
    recentRuns,
    portalsResult,
  ] = await Promise.all([
    loadTenantPortfolioIndex({
      db: args.db,
      tenantId: args.tenantId,
      requireRawDataPack: false,
      skipSlowRuntimeBackfill: true,
    }),
    loadAcceleratorAdminSettingsForTenant({
      db: args.db,
      tenantId: args.tenantId,
      tenantName: args.tenantName,
    }),
    loadPersistedStaleProfileSignals({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadAcceleratorTenantProductConfig({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadFounderNotificationCampaignTemplates({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadFounderNotificationCampaignRunSummaries({
      db: args.db,
      tenantId: args.tenantId,
    }),
    args.db
      .from("engagements")
      .select("id, slug, portal_state, portal_state_gated")
      .eq("tenant_id", args.tenantId)
      .neq("phase", "archived"),
  ]);

  if (!index) {
    throw new Error("Failed to load tenant founder index for campaigns.");
  }

  if (portalsResult.error) {
    throw new Error(portalsResult.error.message || "Failed to load campaign portal delivery metadata.");
  }

  const notificationPreset = productConfig
    ? resolveAcceleratorNotificationPresetFromConfig(productConfig)
    : null;
  const portals = normalizeCampaignPortals(portalsResult.data);
  const discordEligibilityByPortalId = new Map(
    portals.map((portal) => [portal.id, {
      update_request: resolveDiscordFounderCampaignRecipientFromPublishedState({
        purpose: "update_request",
        portalId: portal.id,
        portalSlug: portal.slug ?? portal.id,
        publishedState: portal.portal_state,
      }),
      context_refresh: resolveDiscordFounderCampaignRecipientFromPublishedState({
        purpose: "context_refresh",
        portalId: portal.id,
        portalSlug: portal.slug ?? portal.id,
        publishedState: portal.portal_state,
      }),
      stale_profile_nudge: resolveDiscordFounderCampaignRecipientFromPublishedState({
        purpose: "stale_profile_nudge",
        portalId: portal.id,
        portalSlug: portal.slug ?? portal.id,
        publishedState: portal.portal_state,
      }),
      portal_ready: resolveDiscordFounderCampaignRecipientFromPublishedState({
        purpose: "portal_ready",
        portalId: portal.id,
        portalSlug: portal.slug ?? portal.id,
        publishedState: portal.portal_state,
      }),
    }] as const),
  );

  return buildFounderCampaignConsoleData({
    index,
    staleSignals,
    notificationPreset,
    settings,
    templates,
    recentRuns,
    discordEligibilityByPortalId,
  });
}

export const loadAcceleratorCampaignStudioSeed = cache(async (args: {
  db: QueryableDb;
  tenantId: string;
  tenantName: string;
}) => readThroughRuntimeCache(
  buildRuntimeCacheKey(["accelerator-campaign-studio-seed", args.tenantId]),
  CAMPAIGN_STUDIO_TTL_MS,
  () => buildAcceleratorCampaignStudioSeed(args),
));
