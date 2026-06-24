import type { SupabaseClient } from "@supabase/supabase-js";
import type { FounderQuestionnaireResponse } from "@/lib/accelerator/portfolio/schema";
import { loadAcceleratorPortalIntakeReviews } from "@/lib/accelerator/intake-review";
import { loadFounderNotificationCampaignRecords } from "@/lib/accelerator/notifications/founder-campaign-records";
import { readFounderQuestionnaireProfileFromPortalState } from "@/lib/accelerator/questionnaires";
import {
  buildDefaultAcceleratorQuestionnaireTemplates,
  loadAcceleratorQuestionnaireTemplates,
  mergeAcceleratorQuestionnaireTemplatesWithDefaults,
  selectLivePublicIntakeQuestionnaireTemplate,
} from "@/lib/accelerator/questionnaire-templates";
import { buildRuntimeCacheKey, readThroughRuntimeCache } from "@/lib/server/runtime-cache";
import {
  buildAcceleratorQuestionnaireWorkspaceTemplate,
  normalizePortalRows,
} from "@/lib/accelerator/questionnaire-workspace-helpers";
export type {
  AcceleratorQuestionnaireWorkspaceResponseRow,
  AcceleratorQuestionnaireWorkspaceResponseSummary,
  AcceleratorQuestionnaireWorkspaceTemplate,
  QuestionnairePortalRow,
} from "@/lib/accelerator/questionnaire-workspace-types";

type QueryableDb = SupabaseClient;

const QUESTIONNAIRE_WORKSPACE_TTL_MS = 15 * 1000;

export async function loadAcceleratorQuestionnaireWorkspace(args: {
  db: QueryableDb;
  tenantId: string;
  tenantSlug: string;
}) {
  return readThroughRuntimeCache(
    buildRuntimeCacheKey(["accelerator-questionnaire-workspace", args.tenantId, args.tenantSlug]),
    QUESTIONNAIRE_WORKSPACE_TTL_MS,
    async () => {
      const [persistedTemplates, intakeReviews, founderCampaignRecords, portalsResult] = await Promise.all([
        loadAcceleratorQuestionnaireTemplates({
          db: args.db,
          tenantId: args.tenantId,
        }),
        loadAcceleratorPortalIntakeReviews({
          db: args.db,
          tenantId: args.tenantId,
        }),
        loadFounderNotificationCampaignRecords({
          db: args.db,
          tenantId: args.tenantId,
          limit: 200,
        }),
        args.db
          .from("engagements")
          .select("id, slug, name, portal_state, portal_state_gated")
          .eq("tenant_id", args.tenantId)
          .neq("phase", "archived")
          .order("updated_at", { ascending: false }),
      ]);

      if (portalsResult.error) {
        throw new Error(portalsResult.error.message || "Failed to load questionnaire workspace portals.");
      }

      const defaults = buildDefaultAcceleratorQuestionnaireTemplates({
        tenantSlug: args.tenantSlug,
      });
      const templates = mergeAcceleratorQuestionnaireTemplatesWithDefaults({
        defaults,
        persisted: persistedTemplates,
      });
      const livePublicIntake = selectLivePublicIntakeQuestionnaireTemplate({
        templates,
      });
      const portals = normalizePortalRows(portalsResult.data);
      const portalsById = new Map(portals.map((portal) => [portal.id, portal] as const));
      const questionnaireStateByPortalId = new Map<string, {
        responses: readonly FounderQuestionnaireResponse[];
      }>(
        portals.map((portal) => [
          portal.id,
          readFounderQuestionnaireProfileFromPortalState(portal.portalState),
        ] as const),
      );
      const templatesWithRows = templates.map((template) => (
        buildAcceleratorQuestionnaireWorkspaceTemplate({
          template,
          livePublicIntake,
          intakeReviews,
          founderCampaignRecords,
          portalsById,
          questionnaireStateByPortalId,
        })
      ));

      return {
        templates: templatesWithRows,
      };
    },
  );
}
