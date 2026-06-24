import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeFounderQuestionnaireDefinition } from "@/lib/accelerator/questionnaires";
import type {
  FounderNotificationCampaign,
  FounderNotificationCampaignChannel,
  FounderNotificationCampaignTarget,
} from "./founder-campaigns";
import type { FounderCampaignDeliveryQueueResult } from "./founder-campaign-deliveries";

export type FounderNotificationCampaignRecord = FounderNotificationCampaign & {
  targetCount: number;
  deliverySummary: Record<string, unknown>;
  metadata: Record<string, unknown>;
  createdBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type FounderNotificationCampaignRunSummary = {
  id: string;
  purpose: FounderNotificationCampaign["purpose"];
  status: FounderNotificationCampaign["status"];
  deliveryChannel: FounderNotificationCampaign["deliveryChannel"];
  targetCount: number;
  scheduledAt: string | null;
  sentAt: string | null;
  createdAt: string | null;
  templateKey: string | null;
  source: string | null;
  questionnaireTemplateId: string | null;
  questionnaireTemplateSlug: string | null;
  questionnaireTemplateTitle: string | null;
  requestType: string | null;
  cycleKey: string | null;
  cycleLabel: string | null;
};

type CampaignRow = {
  id: string;
  tenant_id: string;
  audience: FounderNotificationCampaign["audience"];
  purpose: FounderNotificationCampaign["purpose"];
  status: FounderNotificationCampaign["status"];
  target_portal_ids: string[] | null;
  subject: string;
  body: string;
  scheduled_at: string | null;
  sent_at: string | null;
  target_count: number | null;
  delivery_summary_json: Record<string, unknown> | null;
  metadata_json: Record<string, unknown> | null;
  created_by: string | null;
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

function readDeliveryChannel(value: unknown): FounderNotificationCampaignChannel {
  if (value === "discord") return "discord";
  if (value === "portal") return "portal";
  return "email";
}

function mapCampaignRow(row: CampaignRow): FounderNotificationCampaignRecord {
  const metadata = asRecord(row.metadata_json);
  return {
    id: row.id,
    tenantId: row.tenant_id,
    audience: row.audience,
    purpose: row.purpose,
    status: row.status,
    deliveryChannel: readDeliveryChannel(metadata.deliveryChannel),
    targetPortalIds: readStringArray(row.target_portal_ids),
    subject: row.subject,
    body: row.body,
    questionnaire: normalizeFounderQuestionnaireDefinition(metadata.questionnaire),
    scheduledAt: row.scheduled_at,
    sentAt: row.sent_at,
    targetCount: typeof row.target_count === "number" ? row.target_count : readStringArray(row.target_portal_ids).length,
    deliverySummary: asRecord(row.delivery_summary_json),
    metadata,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function persistFounderNotificationCampaignRecord(args: {
  db: SupabaseClient;
  campaign: FounderNotificationCampaign;
  targets?: readonly FounderNotificationCampaignTarget[];
  targetCount?: number;
  actorUserId?: string | null;
  deliverySummary?: FounderCampaignDeliveryQueueResult | null;
  metadata?: Record<string, unknown>;
}) {
  const targetCount = typeof args.targetCount === "number"
    ? args.targetCount
    : args.targets?.length ?? args.campaign.targetPortalIds.length;
  const { data, error } = await args.db
    .from("accelerator_founder_notification_campaigns")
    .upsert({
      id: args.campaign.id,
      tenant_id: args.campaign.tenantId,
      audience: args.campaign.audience,
      purpose: args.campaign.purpose,
      status: args.campaign.status,
      target_portal_ids: [...args.campaign.targetPortalIds],
      subject: args.campaign.subject,
      body: args.campaign.body,
      scheduled_at: args.campaign.scheduledAt ?? null,
      sent_at: args.campaign.sentAt ?? null,
      target_count: targetCount,
      delivery_summary_json: args.deliverySummary ?? {},
      metadata_json: {
        ...(args.metadata ?? {}),
        deliveryChannel: args.campaign.deliveryChannel,
        questionnaire: args.campaign.questionnaire ?? null,
      },
      created_by: args.actorUserId ?? null,
    }, {
      onConflict: "id",
    })
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to persist founder notification campaign");
  }

  return data ? mapCampaignRow(data as CampaignRow) : null;
}

export async function loadFounderNotificationCampaignRecord(args: {
  db: SupabaseClient;
  campaignId: string;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_founder_notification_campaigns")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .eq("id", args.campaignId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load founder notification campaign");
  }

  return data ? mapCampaignRow(data as CampaignRow) : null;
}

export async function loadFounderNotificationCampaignRunSummaries(args: {
  db: SupabaseClient;
  tenantId: string;
  limit?: number;
}) {
  const { data, error } = await args.db
    .from("accelerator_founder_notification_campaigns")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .order("created_at", { ascending: false })
    .limit(args.limit ?? 24);

  if (error) {
    throw new Error(error.message || "Failed to load founder campaign run summaries.");
  }

  return ((data ?? []) as CampaignRow[]).map((row) => {
    const campaign = mapCampaignRow(row);
    return {
      id: campaign.id,
      purpose: campaign.purpose,
      status: campaign.status,
      deliveryChannel: campaign.deliveryChannel,
      targetCount: campaign.targetCount,
      scheduledAt: campaign.scheduledAt ?? null,
      sentAt: campaign.sentAt ?? null,
      createdAt: campaign.createdAt ?? null,
      templateKey: readString(campaign.metadata.templateKey),
      source: readString(campaign.metadata.source),
      questionnaireTemplateId: readString(campaign.metadata.questionnaireTemplateId),
      questionnaireTemplateSlug: readString(campaign.metadata.questionnaireTemplateSlug),
      questionnaireTemplateTitle: readString(campaign.metadata.questionnaireTemplateTitle),
      requestType: readString(campaign.metadata.requestType),
      cycleKey: readString(campaign.metadata.cycleKey),
      cycleLabel: readString(campaign.metadata.cycleLabel),
    } satisfies FounderNotificationCampaignRunSummary;
  });
}

export async function loadFounderNotificationCampaignRecords(args: {
  db: SupabaseClient;
  tenantId: string;
  limit?: number;
}) {
  const { data, error } = await args.db
    .from("accelerator_founder_notification_campaigns")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .order("created_at", { ascending: false })
    .limit(args.limit ?? 200);

  if (error) {
    throw new Error(error.message || "Failed to load founder campaign records.");
  }

  return ((data ?? []) as CampaignRow[]).map(mapCampaignRow);
}
