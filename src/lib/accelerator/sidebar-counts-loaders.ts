import type { SupabaseClient } from "@supabase/supabase-js";
import { loadFounderNotificationCampaignTemplates } from "@/lib/accelerator/notifications/founder-campaign-templates";
import { loadAcceleratorQuestionnaireTemplates } from "@/lib/accelerator/questionnaire-templates";
import {
  isMissingSupabaseFunctionError,
  isMissingSupabaseRelationError,
  warnSupabaseMissingFunction,
  warnSupabaseMissingRelation,
} from "@/lib/accelerator/schema-fallback";
import { buildRuntimeCacheKey, readThroughRuntimeCache } from "@/lib/server/runtime-cache";
import {
  normalizeSidebarCountInputs,
  readString,
  SIDEBAR_COUNTS_RPC,
  SIDEBAR_COUNTS_TTL_MS,
  type AcceleratorSidebarCountInputs,
  type AcceleratorSidebarQuestionnaireTemplateInput,
  type TenantIndexProjectionCountRow,
} from "./sidebar-counts-core";

async function loadProjectedDirectoryCount(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_tenant_index_projections")
    .select("record_count")
    .eq("tenant_id", args.tenantId)
    .maybeSingle();

  if (error) {
    if (isMissingSupabaseRelationError(error, "accelerator_tenant_index_projections")) {
      warnSupabaseMissingRelation({
        error,
        fallback: "live engagement count",
        table: "accelerator_tenant_index_projections",
      });
      return null;
    }

    throw new Error(error.message || "Failed to load accelerator tenant index projection count.");
  }

  const row = (data as TenantIndexProjectionCountRow | null) ?? null;
  return typeof row?.record_count === "number" ? row.record_count : null;
}

async function loadLiveDirectoryCount(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const { count, error } = await args.db
    .from("engagements")
    .select("id", { count: "exact", head: true })
    .eq("tenant_id", args.tenantId)
    .neq("phase", "archived");

  if (error) {
    throw new Error(error.message || "Failed to load accelerator directory count.");
  }

  return count ?? 0;
}

async function loadDirectoryCount(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const projectedCount = await loadProjectedDirectoryCount(args);
  if (projectedCount !== null) {
    return projectedCount;
  }

  return loadLiveDirectoryCount(args);
}

async function loadAskCount(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const { count, error } = await args.db
    .from("accelerator_ask_threads")
    .select("id", { count: "exact", head: true })
    .eq("tenant_id", args.tenantId);

  if (error) {
    if (isMissingSupabaseRelationError(error, "accelerator_ask_threads")) {
      warnSupabaseMissingRelation({
        error,
        fallback: "empty Ask count",
        table: "accelerator_ask_threads",
      });
      return 0;
    }

    throw new Error(error.message || "Failed to load accelerator Ask thread count.");
  }

  return count ?? 0;
}

async function loadGatedCount(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const { count, error } = await args.db
    .from("accelerator_field_access_gates")
    .select("id", { count: "exact", head: true })
    .eq("tenant_id", args.tenantId)
    .is("cleared_at", null);

  if (error) {
    if (isMissingSupabaseRelationError(error, "accelerator_field_access_gates")) {
      warnSupabaseMissingRelation({
        error,
        fallback: "empty gated field count",
        table: "accelerator_field_access_gates",
      });
      return 0;
    }

    throw new Error(error.message || "Failed to load accelerator gated field count.");
  }

  return count ?? 0;
}

async function loadFallbackSidebarCountInputs(args: {
  db: SupabaseClient;
  tenantId: string;
}): Promise<AcceleratorSidebarCountInputs> {
  const [directoryCount, askCount, gatedCount, questionnaireTemplates, questionnaireAutomationCampaignCount] = await Promise.all([
    loadDirectoryCount({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadAskCount({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadGatedCount({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadAcceleratorQuestionnaireTemplates({
      db: args.db,
      tenantId: args.tenantId,
    }).then((templates) => templates.map((template) => ({
      deliveryMode: template.deliveryMode,
      kind: template.kind,
      questionnaireSlug: template.questionnaireSlug,
    } satisfies AcceleratorSidebarQuestionnaireTemplateInput))),
    loadFounderNotificationCampaignTemplates({
      db: args.db,
      tenantId: args.tenantId,
    })
      .then((templates) => templates.filter((template) => (
        readString(template.metadata.source) === "questionnaire_automation"
        && template.purpose === "update_request"
        && template.templateKey !== template.purpose
        && Boolean(readString(template.metadata.questionnaireTemplateSlug))
      )).length)
      .catch((error: unknown) => {
        if (isMissingSupabaseRelationError(error, "accelerator_founder_campaign_templates")) {
          warnSupabaseMissingRelation({
            error,
            fallback: "empty questionnaire automation campaign count",
            table: "accelerator_founder_campaign_templates",
          });
          return 0;
        }

        throw error;
      }),
  ]);

  return {
    askCount,
    directoryCount,
    gatedCount,
    questionnaireAutomationCampaignCount,
    questionnaireTemplates,
  };
}

export async function loadSidebarCountInputs(args: {
  db: SupabaseClient;
  tenantId: string;
  tenantSlug: string;
}) {
  return readThroughRuntimeCache(
    buildRuntimeCacheKey([
      "accelerator-sidebar-count-inputs",
      args.tenantId,
      args.tenantSlug,
    ]),
    SIDEBAR_COUNTS_TTL_MS,
    async () => {
      const { data, error } = await args.db.rpc(SIDEBAR_COUNTS_RPC, {
        p_tenant_id: args.tenantId,
      });

      if (error) {
        if (isMissingSupabaseFunctionError(error, SIDEBAR_COUNTS_RPC)) {
          warnSupabaseMissingFunction({
            error,
            fallback: "live sidebar count loaders",
            fn: SIDEBAR_COUNTS_RPC,
          });
          return loadFallbackSidebarCountInputs({
            db: args.db,
            tenantId: args.tenantId,
          });
        }

        throw new Error(error.message || "Failed to load accelerator sidebar count inputs.");
      }

      return normalizeSidebarCountInputs(data) ?? loadFallbackSidebarCountInputs({
        db: args.db,
        tenantId: args.tenantId,
      });
    },
  );
}
