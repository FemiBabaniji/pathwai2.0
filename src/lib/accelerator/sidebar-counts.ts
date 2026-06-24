import type { SupabaseClient } from "@supabase/supabase-js";
import type { AcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import type { ResolvedAcceleratorTenantProductConfig } from "@/lib/accelerator/productization";
import { getTenantCrudDb } from "@/lib/tenant/crud";
import {
  buildAcceleratorTenantSidebarCountsCacheTag,
  readThroughNextDataCache,
} from "@/lib/server/next-data-cache";
import {
  buildMergedQuestionnaireCounts,
  SIDEBAR_COUNTS_REVALIDATE_SECONDS,
  type AcceleratorSidebarCountMetric,
} from "./sidebar-counts-core";
import {
  computeManualCampaignCount,
  loadCampaignCountDependencies,
} from "./sidebar-counts-campaigns";
import { loadSidebarCountInputs } from "./sidebar-counts-loaders";

export type { AcceleratorSidebarCountMetric } from "./sidebar-counts-core";

export async function loadAcceleratorSidebarCounts(args: {
  db: SupabaseClient;
  include: readonly AcceleratorSidebarCountMetric[];
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  settings?: AcceleratorAdminSettings | null;
  productConfig?: ResolvedAcceleratorTenantProductConfig | null;
}) {
  return readThroughNextDataCache({
    keyParts: [
      "accelerator-sidebar-counts",
      args.tenantId,
      args.tenantSlug,
      [...args.include].sort().join(","),
    ],
    revalidate: SIDEBAR_COUNTS_REVALIDATE_SECONDS,
    tags: [buildAcceleratorTenantSidebarCountsCacheTag(args.tenantId)],
    load: async () => {
      const db = getTenantCrudDb() ?? args.db;
      const include = new Set(args.include);
      const counts: Partial<Record<AcceleratorSidebarCountMetric, number>> = {};
      const needsSidebarInputs = include.has("ask")
        || include.has("directory")
        || include.has("gated")
        || include.has("questionnaires")
        || include.has("requests")
        || include.has("campaigns");

      const [sidebarInputs, campaignDependencies] = await Promise.all([
        needsSidebarInputs
          ? loadSidebarCountInputs({
              db,
              tenantId: args.tenantId,
              tenantSlug: args.tenantSlug,
            })
          : Promise.resolve(null),
        include.has("campaigns")
          ? loadCampaignCountDependencies({
              db,
              productConfig: args.productConfig,
              settings: args.settings,
              tenantId: args.tenantId,
              tenantName: args.tenantName,
            })
          : Promise.resolve(null),
      ]);

      const questionnaireCounts = sidebarInputs && (include.has("questionnaires") || include.has("requests"))
        ? buildMergedQuestionnaireCounts({
            persisted: sidebarInputs.questionnaireTemplates,
            tenantSlug: args.tenantSlug,
          })
        : null;

      if (include.has("ask")) {
        counts.ask = sidebarInputs?.askCount ?? 0;
      }

      if (include.has("directory")) {
        counts.directory = sidebarInputs?.directoryCount ?? 0;
      }

      if (include.has("gated")) {
        counts.gated = sidebarInputs?.gatedCount ?? 0;
      }

      if (include.has("questionnaires")) {
        counts.questionnaires = questionnaireCounts?.questionnaires ?? 0;
      }

      if (include.has("requests")) {
        counts.requests = questionnaireCounts?.requests ?? 0;
      }

      if (include.has("campaigns")) {
        counts.campaigns = computeManualCampaignCount({
          productConfig: campaignDependencies?.productConfig,
          settings: campaignDependencies?.settings ?? null,
        }) + (sidebarInputs?.questionnaireAutomationCampaignCount ?? 0);
      }

      return counts;
    },
  });
}
