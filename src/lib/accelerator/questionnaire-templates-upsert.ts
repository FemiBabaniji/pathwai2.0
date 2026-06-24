import { isMissingSupabaseRelationError } from "@/lib/accelerator/schema-fallback";
import { revalidateAcceleratorTenantSidebarCountsCache } from "@/lib/server/next-data-cache";
import { mapRow } from "./questionnaire-templates-normalize";
import { readString, slugify } from "./questionnaire-templates-normalize-shared";
import type {
  AcceleratorQuestionnaireAirtableConfig,
  AcceleratorQuestionnaireDeliveryMode,
  AcceleratorQuestionnaireDistributionConfig,
  AcceleratorQuestionnaireSection,
  AcceleratorQuestionnaireTemplateKind,
  AcceleratorQuestionnaireTemplateStatus,
  AcceleratorQuestionnaireUiConfig,
  JsonRecord,
  QueryableDb,
  QuestionnaireTemplateRow,
} from "./questionnaire-templates-shared";

const QUESTIONNAIRE_TEMPLATE_SELECT = [
  "id", "tenant_id", "questionnaire_slug", "kind", "delivery_mode", "status", "title", "description",
  "sections_json", "distribution_json", "integration_json", "ui_json", "metadata_json",
  "created_by", "updated_by", "created_at", "updated_at",
].join(", ");

export async function upsertAcceleratorQuestionnaireTemplate(args: {
  db: QueryableDb;
  tenantId: string;
  actorUserId: string;
  questionnaireSlug: string;
  kind: AcceleratorQuestionnaireTemplateKind;
  deliveryMode: AcceleratorQuestionnaireDeliveryMode;
  status: AcceleratorQuestionnaireTemplateStatus;
  title: string;
  description?: string | null;
  sections: readonly AcceleratorQuestionnaireSection[];
  distribution?: Partial<AcceleratorQuestionnaireDistributionConfig>;
  integration?: { airtable?: AcceleratorQuestionnaireAirtableConfig | null };
  ui?: Partial<AcceleratorQuestionnaireUiConfig>;
  metadata?: JsonRecord;
}) {
  const questionnaireSlug = slugify(args.questionnaireSlug);
  if (!questionnaireSlug) throw new Error("Questionnaire slug is required.");

  if (args.kind === "public_intake" && args.status === "live") {
    const { error: conflictError } = await args.db
      .from("accelerator_questionnaire_templates")
      .update({ status: "draft", updated_by: args.actorUserId })
      .eq("tenant_id", args.tenantId)
      .eq("kind", "public_intake")
      .eq("status", "live")
      .neq("questionnaire_slug", questionnaireSlug);
    if (conflictError) {
      throw new Error(conflictError.message || "Failed to retire existing live intake questionnaire.");
    }
  }

  const { data, error } = await args.db
    .from("accelerator_questionnaire_templates")
    .upsert({
      tenant_id: args.tenantId,
      questionnaire_slug: questionnaireSlug,
      kind: args.kind,
      delivery_mode: args.deliveryMode,
      status: args.status,
      title: args.title.trim(),
      description: readString(args.description) ?? "",
      sections_json: args.sections,
      distribution_json: args.distribution ?? {},
      integration_json: { airtable: args.integration?.airtable ?? null },
      ui_json: args.ui ?? {},
      metadata_json: args.metadata ?? {},
      created_by: args.actorUserId,
      updated_by: args.actorUserId,
    }, { onConflict: "tenant_id,questionnaire_slug" })
    .select(QUESTIONNAIRE_TEMPLATE_SELECT)
    .single();

  if (error || !data) {
    if (error && isMissingSupabaseRelationError(error, "accelerator_questionnaire_templates")) {
      throw new Error("Questionnaire template storage is not available yet. Apply migration 137_accelerator_questionnaire_templates.sql and refresh the Supabase schema cache.");
    }
    throw new Error(error?.message || "Failed to save accelerator questionnaire template.");
  }

  revalidateAcceleratorTenantSidebarCountsCache(args.tenantId);
  return mapRow(data as unknown as QuestionnaireTemplateRow);
}
