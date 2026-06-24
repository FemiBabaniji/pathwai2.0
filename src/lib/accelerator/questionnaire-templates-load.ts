import {
  isMissingSupabaseRelationError,
  warnSupabaseMissingRelation,
} from "@/lib/accelerator/schema-fallback";
import { mapRow, normalizeAcceleratorQuestionnaireTemplateRecord } from "./questionnaire-templates-normalize";
import type {
  AcceleratorQuestionnaireDeliveryMode,
  AcceleratorQuestionnaireTemplateRecord,
  AcceleratorQuestionnaireTemplateStatus,
  QueryableDb,
  QuestionnaireTemplateRow,
} from "./questionnaire-templates-shared";

const QUESTIONNAIRE_TEMPLATE_SELECT = [
  "id", "tenant_id", "questionnaire_slug", "kind", "delivery_mode", "status", "title", "description",
  "sections_json", "distribution_json", "integration_json", "ui_json", "metadata_json",
  "created_by", "updated_by", "created_at", "updated_at",
].join(", ");

export async function loadAcceleratorQuestionnaireTemplates(args: {
  db: QueryableDb;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_questionnaire_templates")
    .select(QUESTIONNAIRE_TEMPLATE_SELECT)
    .eq("tenant_id", args.tenantId)
    .order("updated_at", { ascending: false });
  if (error) {
    if (isMissingSupabaseRelationError(error, "accelerator_questionnaire_templates")) {
      warnSupabaseMissingRelation({ error, table: "accelerator_questionnaire_templates", fallback: "built-in questionnaire templates" });
      return [] as AcceleratorQuestionnaireTemplateRecord[];
    }
    throw new Error(error.message || "Failed to load accelerator questionnaire templates.");
  }
  return ((data ?? []) as unknown as QuestionnaireTemplateRow[]).map(mapRow);
}

export async function loadAcceleratorQuestionnaireTemplatesAcrossTenants(args: {
  db: QueryableDb;
  status?: AcceleratorQuestionnaireTemplateStatus | null;
  deliveryMode?: AcceleratorQuestionnaireDeliveryMode | null;
}) {
  let query = args.db.from("accelerator_questionnaire_templates").select(QUESTIONNAIRE_TEMPLATE_SELECT);
  if (args.status) query = query.eq("status", args.status);
  if (args.deliveryMode) query = query.eq("delivery_mode", args.deliveryMode);
  const { data, error } = await query.order("updated_at", { ascending: false });
  if (error) {
    if (isMissingSupabaseRelationError(error, "accelerator_questionnaire_templates")) {
      warnSupabaseMissingRelation({ error, table: "accelerator_questionnaire_templates", fallback: "cross-tenant questionnaire template lookup" });
      return [] as AcceleratorQuestionnaireTemplateRecord[];
    }
    throw new Error(error.message || "Failed to load accelerator questionnaire templates.");
  }
  return ((data ?? []) as unknown as QuestionnaireTemplateRow[])
    .map((row) => normalizeAcceleratorQuestionnaireTemplateRecord(row))
    .filter((row): row is AcceleratorQuestionnaireTemplateRecord => Boolean(row));
}

export async function loadAcceleratorQuestionnaireTemplateBySlug(args: {
  db: QueryableDb;
  tenantId: string;
  questionnaireSlug: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_questionnaire_templates")
    .select(QUESTIONNAIRE_TEMPLATE_SELECT)
    .eq("tenant_id", args.tenantId)
    .eq("questionnaire_slug", args.questionnaireSlug)
    .maybeSingle();
  if (error) {
    if (isMissingSupabaseRelationError(error, "accelerator_questionnaire_templates")) {
      warnSupabaseMissingRelation({ error, table: "accelerator_questionnaire_templates", fallback: "built-in questionnaire template lookup" });
      return null;
    }
    throw new Error(error.message || "Failed to load accelerator questionnaire template.");
  }
  return data ? mapRow(data as unknown as QuestionnaireTemplateRow) : null;
}
