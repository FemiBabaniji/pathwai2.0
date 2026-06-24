import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeFounderQuestionnaireDefinition } from "@/lib/accelerator/questionnaires";
import { revalidateAcceleratorTenantSidebarCountsCache } from "@/lib/server/next-data-cache";
import type {
  FounderNotificationCampaignAudience,
  FounderNotificationCampaignChannel,
  FounderNotificationCampaignPurpose,
} from "./founder-campaigns";

type QueryableDb = SupabaseClient;

export type FounderNotificationCampaignTemplateRecord = {
  id: string;
  tenantId: string;
  templateKey: string;
  purpose: FounderNotificationCampaignPurpose;
  audience: FounderNotificationCampaignAudience;
  status: "active" | "inactive";
  title: string;
  description: string;
  deliveryChannel: FounderNotificationCampaignChannel;
  targetPortalIds: readonly string[];
  subject: string;
  body: string;
  questionnaire: ReturnType<typeof normalizeFounderQuestionnaireDefinition> | null;
  metadata: Record<string, unknown>;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

type TemplateRow = {
  id: string;
  tenant_id: string;
  template_key: string;
  purpose: FounderNotificationCampaignPurpose;
  audience: FounderNotificationCampaignAudience;
  status: "active" | "inactive";
  title: string;
  description: string | null;
  delivery_channel: FounderNotificationCampaignChannel;
  target_portal_ids: string[] | null;
  subject: string;
  body: string;
  questionnaire_json: unknown;
  metadata_json: unknown;
  created_by: string | null;
  updated_by: string | null;
  created_at: string | null;
  updated_at: string | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function mapRow(row: TemplateRow): FounderNotificationCampaignTemplateRecord {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    templateKey: row.template_key,
    purpose: row.purpose,
    audience: row.audience,
    status: row.status,
    title: row.title,
    description: readString(row.description) ?? "",
    deliveryChannel: row.delivery_channel,
    targetPortalIds: readStringArray(row.target_portal_ids),
    subject: row.subject,
    body: row.body,
    questionnaire: normalizeFounderQuestionnaireDefinition(row.questionnaire_json),
    metadata: asRecord(row.metadata_json),
    createdBy: readString(row.created_by),
    updatedBy: readString(row.updated_by),
    createdAt: readString(row.created_at),
    updatedAt: readString(row.updated_at),
  };
}

export async function loadFounderNotificationCampaignTemplates(args: {
  db: QueryableDb;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_founder_campaign_templates")
    .select([
      "id",
      "tenant_id",
      "template_key",
      "purpose",
      "audience",
      "status",
      "title",
      "description",
      "delivery_channel",
      "target_portal_ids",
      "subject",
      "body",
      "questionnaire_json",
      "metadata_json",
      "created_by",
      "updated_by",
      "created_at",
      "updated_at",
    ].join(", "))
    .eq("tenant_id", args.tenantId)
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(error.message || "Failed to load founder campaign templates.");
  }

  return ((data ?? []) as unknown as TemplateRow[]).map(mapRow);
}

export async function upsertFounderNotificationCampaignTemplate(args: {
  db: QueryableDb;
  tenantId: string;
  actorUserId: string;
  templateKey: string;
  purpose: FounderNotificationCampaignPurpose;
  audience: FounderNotificationCampaignAudience;
  status: "active" | "inactive";
  title: string;
  description?: string | null;
  deliveryChannel: FounderNotificationCampaignChannel;
  targetPortalIds: readonly string[];
  subject: string;
  body: string;
  questionnaire?: unknown;
  metadata?: Record<string, unknown>;
}) {
  const { data, error } = await args.db
    .from("accelerator_founder_campaign_templates")
    .upsert({
      tenant_id: args.tenantId,
      template_key: args.templateKey,
      purpose: args.purpose,
      audience: args.audience,
      status: args.status,
      title: args.title,
      description: readString(args.description) ?? "",
      delivery_channel: args.deliveryChannel,
      target_portal_ids: [...args.targetPortalIds],
      subject: args.subject,
      body: args.body,
      questionnaire_json: args.questionnaire ?? null,
      metadata_json: args.metadata ?? {},
      created_by: args.actorUserId,
      updated_by: args.actorUserId,
    }, {
      onConflict: "tenant_id,template_key",
    })
    .select([
      "id",
      "tenant_id",
      "template_key",
      "purpose",
      "audience",
      "status",
      "title",
      "description",
      "delivery_channel",
      "target_portal_ids",
      "subject",
      "body",
      "questionnaire_json",
      "metadata_json",
      "created_by",
      "updated_by",
      "created_at",
      "updated_at",
    ].join(", "))
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to save founder campaign template.");
  }

  revalidateAcceleratorTenantSidebarCountsCache(args.tenantId);
  return mapRow(data as unknown as TemplateRow);
}

export async function deleteFounderNotificationCampaignTemplate(args: {
  db: QueryableDb;
  tenantId: string;
  templateKey: string;
}) {
  const { error } = await args.db
    .from("accelerator_founder_campaign_templates")
    .delete()
    .eq("tenant_id", args.tenantId)
    .eq("template_key", args.templateKey);

  if (error) {
    throw new Error(error.message || "Failed to delete founder campaign template.");
  }

  revalidateAcceleratorTenantSidebarCountsCache(args.tenantId);
}
