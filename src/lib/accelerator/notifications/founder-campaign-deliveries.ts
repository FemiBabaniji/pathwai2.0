import type { SupabaseClient } from "@supabase/supabase-js";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import { sendFounderNotificationCampaignDiscordMessage } from "@/lib/accelerator/notifications/founder-campaign-discord-deliveries";
import { FOUNDER_PORTAL_READY_EVENT_TYPES } from "@/lib/accelerator/intake/founder-portal-ready";
import type { AcceleratorNotificationPreset } from "@/lib/accelerator/productization";
import {
  getNetworkingExperimentAssignmentVariant,
  loadTenantRolloutEvaluation,
  resolveNetworkingExperimentAssignments,
  type NetworkingExperimentAssignment,
} from "@/lib/accelerator/rollout-experiments";
import type { TrustPolicyAuditContext } from "@/lib/accelerator/trust-policy";
import { buildFounderCampaignTrustPolicyAuditContext } from "@/lib/accelerator/trust-policy";
import { sendManagedEmail } from "@/lib/email/client";
import { enqueueFounderCampaignDispatchJob } from "@/lib/queue/wrappers";
import { buildPortalUrl } from "@/lib/tenant/crud";
import { renderFounderCampaignEmail } from "./founder-campaign-email-templates";
import { loadFounderNotificationCampaignRecord } from "./founder-campaign-records";
import {
  FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES,
  isFounderNotificationPurposeAllowedByAdminSettings,
  isFounderReminderCampaignPurpose,
  type FounderNotificationCampaignChannel,
  type FounderNotificationCampaign,
  type FounderNotificationCampaignPurpose,
  type FounderNotificationCampaignStatus,
  type FounderNotificationCampaignTarget,
} from "./founder-campaigns";

export type FounderCampaignDeliveryStatus =
  | "pending"
  | "sent"
  | "failed"
  | "suppressed"
  | "skipped";

export type FounderCampaignDeliveryRecord = {
  id: string;
  tenantId: string;
  portalId: string;
  campaignId: string;
  campaignPurpose: FounderNotificationCampaignPurpose;
  campaignAudience: FounderNotificationCampaign["audience"];
  campaignStatus: FounderNotificationCampaignStatus;
  channel: FounderNotificationCampaignChannel;
  notificationKey: string;
  founderName: string | null;
  founderEmail: string | null;
  startupName: string;
  portalSlug: string;
  targetWidgetId: string | null;
  rationale: string | null;
  actionUrl: string;
  subject: string;
  bodyText: string;
  bodyHtml: string;
  status: FounderCampaignDeliveryStatus;
  scheduledFor: string;
  sentAt: string | null;
  processedAt: string | null;
  providerMessageId: string | null;
  fromAddress: string | null;
  errorMessage: string | null;
  metadataJson: Record<string, unknown>;
  createdBy: string | null;
};

export type FounderCampaignDeliveryQueueResult = {
  deliveryCount: number;
  queuedDeliveries: number;
  skippedDeliveries: number;
  jobId: string | null;
  scheduledFor: string | null;
  deliveryIds: readonly string[];
};

type CampaignAction = "create" | "schedule" | "send";

type PortalAccessRow = {
  id: string;
  slug: string;
  share_token: string | null;
  share_token_expires_at: string | null;
  share_token_revoked_at: string | null;
};

type DeliveryRow = {
  id: string;
  tenant_id: string;
  portal_id: string;
  campaign_id: string;
  campaign_purpose: FounderNotificationCampaignPurpose;
  campaign_audience: FounderNotificationCampaign["audience"];
  campaign_status: FounderNotificationCampaignStatus;
  channel: FounderNotificationCampaignChannel;
  notification_key: string;
  founder_name: string | null;
  founder_email: string | null;
  startup_name: string;
  portal_slug: string;
  target_widget_id: string | null;
  rationale: string | null;
  action_url: string;
  subject: string;
  body_text: string;
  body_html: string;
  status: FounderCampaignDeliveryStatus;
  scheduled_for: string;
  sent_at: string | null;
  processed_at: string | null;
  provider_message_id: string | null;
  from_address: string | null;
  error_message: string | null;
  metadata_json: Record<string, unknown>;
  created_by: string | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function normalizeEmail(value: string | null) {
  return value?.trim().toLowerCase() ?? null;
}

function isExpired(value?: string | null) {
  if (!value) return false;
  const expiresAt = new Date(value).getTime();
  if (Number.isNaN(expiresAt)) return false;
  return expiresAt < Date.now();
}

function normalizeScheduledFor(value?: string | null) {
  if (!value) return new Date().toISOString();
  const scheduledFor = new Date(value);
  if (Number.isNaN(scheduledFor.getTime())) return new Date().toISOString();
  return scheduledFor.toISOString();
}

function buildNotificationKey(
  campaignId: string,
  portalId: string,
  channel: FounderNotificationCampaignChannel = "email",
) {
  return `founder-campaign:${campaignId}:${portalId}:${channel}`;
}

function buildScheduledFollowthroughEventTypes(
  purpose: FounderNotificationCampaignPurpose,
) {
  if (purpose === "portal_ready") {
    return [
      FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES.SENT,
      FOUNDER_PORTAL_READY_EVENT_TYPES.PORTAL_READY_NOTIFICATION_SENT,
    ] as const;
  }

  if (purpose === "stale_profile_nudge") {
    return [
      FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES.SENT,
      FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES.SPARSE_PROFILE_NUDGE_REQUESTED,
    ] as const;
  }

  if (purpose === "context_refresh") {
    return [
      FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES.SENT,
      FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES.CONTEXT_REFRESH_REQUESTED,
    ] as const;
  }

  return [
    FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES.SENT,
    FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES.BULK_UPDATE_REQUESTED,
  ] as const;
}

function resolveCampaignActionFromStatus(
  status: FounderNotificationCampaignStatus,
): CampaignAction {
  switch (status) {
    case "scheduled":
      return "schedule";
    case "sent":
      return "send";
    default:
      return "create";
  }
}

async function loadPortalAccessRows(args: {
  db: SupabaseClient;
  tenantId: string;
  portalIds: readonly string[];
}) {
  const { data, error } = await args.db
    .from("engagements")
    .select("id, slug, share_token, share_token_expires_at, share_token_revoked_at")
    .eq("tenant_id", args.tenantId)
    .in("id", [...new Set(args.portalIds)]);

  if (error) {
    throw new Error(error.message || "Failed to load founder campaign portal access rows");
  }

  const rows = Array.isArray(data) ? data as PortalAccessRow[] : [];
  return new Map(rows.map((row) => [row.id, row] as const));
}

function buildPortalActionUrl(args: {
  tenantHostname: string;
  portalSlug: string;
  portalAccess: PortalAccessRow | null;
  currentHost?: string | null;
}) {
  const activeToken = Boolean(
    args.portalAccess?.share_token
    && !args.portalAccess.share_token_revoked_at
    && !isExpired(args.portalAccess.share_token_expires_at),
  );

  return buildPortalUrl(
    args.tenantHostname,
    args.portalAccess?.slug ?? args.portalSlug,
    activeToken ? args.portalAccess?.share_token ?? null : null,
    args.currentHost ?? null,
  );
}

function appendCampaignRequestParams(args: {
  actionUrl: string;
  campaign: FounderNotificationCampaign;
}) {
  if (args.campaign.purpose === "portal_ready") {
    return args.actionUrl;
  }

  try {
    const url = new URL(args.actionUrl);
    url.searchParams.set("panel", "requests");
    url.searchParams.set("requestCampaignId", args.campaign.id);
    return url.toString();
  } catch {
    const separator = args.actionUrl.includes("?") ? "&" : "?";
    return `${args.actionUrl}${separator}panel=requests&requestCampaignId=${encodeURIComponent(args.campaign.id)}`;
  }
}

function buildDeliveryRows(args: {
  campaign: FounderNotificationCampaign;
  targets: readonly FounderNotificationCampaignTarget[];
  tenantName: string;
  tenantHostname: string;
  actorUserId: string;
  currentHost?: string | null;
  portalAccessByPortalId: ReadonlyMap<string, PortalAccessRow>;
  policyContext?: TrustPolicyAuditContext | null;
  experimentAssignmentsByPortalId?: ReadonlyMap<string, readonly NetworkingExperimentAssignment[]>;
  notificationPreset?: AcceleratorNotificationPreset | null;
}) {
  const scheduledFor = args.campaign.status === "scheduled"
    ? normalizeScheduledFor(args.campaign.scheduledAt)
    : new Date().toISOString();

  return args.targets.map((target) => {
    const founderEmail = normalizeEmail(target.founderEmail ?? null);
    const portalAccess = args.portalAccessByPortalId.get(target.portalId) ?? null;
    const actionUrl = appendCampaignRequestParams({
      actionUrl: buildPortalActionUrl({
        tenantHostname: args.tenantHostname,
        portalSlug: target.portalSlug,
        portalAccess,
        currentHost: args.currentHost ?? null,
      }),
      campaign: args.campaign,
    });
    const rendered = args.campaign.deliveryChannel === "email"
        ? renderFounderCampaignEmail({
          campaign: args.campaign,
          target,
          tenantName: args.tenantName,
          portalUrl: actionUrl,
          copyFamily: args.notificationPreset?.copyFamilies[args.campaign.purpose] ?? null,
          terminologyProfileKey: args.notificationPreset?.terminologyProfileKey ?? null,
          copyVariant:
            args.campaign.purpose === "portal_ready"
              ? getNetworkingExperimentAssignmentVariant({
                  assignments: args.experimentAssignmentsByPortalId?.get(target.portalId) ?? [],
                  key: "portal_ready_email",
                })
              : args.campaign.purpose === "stale_profile_nudge" || args.campaign.purpose === "context_refresh"
                ? getNetworkingExperimentAssignmentVariant({
                    assignments: args.experimentAssignmentsByPortalId?.get(target.portalId) ?? [],
                    key: "stale_profile_nudge_copy",
                  })
                : null,
        })
      : null;
    const skipped = args.campaign.deliveryChannel === "email" && founderEmail == null;

    return {
      id: crypto.randomUUID(),
      tenant_id: args.campaign.tenantId,
      portal_id: target.portalId,
      campaign_id: args.campaign.id,
      campaign_purpose: args.campaign.purpose,
      campaign_audience: args.campaign.audience,
      campaign_status: args.campaign.status,
      channel: args.campaign.deliveryChannel,
      notification_key: buildNotificationKey(args.campaign.id, target.portalId, args.campaign.deliveryChannel),
      founder_name: target.founderName ?? null,
      founder_email: founderEmail,
      startup_name: target.startupName,
      portal_slug: target.portalSlug,
      target_widget_id: target.targetWidgetId ?? null,
      rationale: target.rationale ?? null,
      action_url: rendered?.actionUrl ?? actionUrl,
      subject: rendered?.subject ?? args.campaign.subject,
      body_text: rendered?.text ?? args.campaign.body,
      body_html: rendered?.html ?? "",
      status: skipped ? "skipped" as const : "pending" as const,
      scheduled_for: scheduledFor,
      sent_at: null,
      processed_at: skipped ? new Date().toISOString() : null,
      provider_message_id: null,
      from_address: null,
      error_message: skipped ? "Target founder email is missing" : null,
      metadata_json: {
        tenantName: args.tenantName,
        targetWidgetLabel: rendered?.targetWidgetLabel ?? null,
        copyFamily: args.notificationPreset?.copyFamilies[args.campaign.purpose] ?? null,
        deliveryMode: args.campaign.deliveryChannel === "portal" ? "portal_request" : "email",
        questionnaire: args.campaign.questionnaire ?? null,
        trustPolicy: args.policyContext ?? null,
      },
      created_by: args.actorUserId,
    } satisfies DeliveryRow;
  });
}

async function recordDeliveryEvent(args: {
  db: SupabaseClient;
  portalId: string;
  actorId: string | null;
  eventType: string;
  payload: Record<string, unknown>;
}) {
  const { error } = await args.db.rpc("insert_engagement_event", {
    p_engagement_id: args.portalId,
    p_event_type: args.eventType,
    p_payload: args.payload,
    p_actor_id: args.actorId,
    p_actor_type: args.actorId ? "user" : "system",
  });

  if (error) {
    throw new Error(error.message || `Failed to record ${args.eventType}`);
  }
}

async function updateDeliveryStatus(args: {
  db: SupabaseClient;
  deliveryId: string;
  updates: Partial<DeliveryRow>;
}) {
  const { error } = await args.db
    .from("accelerator_founder_campaign_deliveries")
    .update(args.updates)
    .eq("id", args.deliveryId);

  if (error) {
    throw new Error(error.message || "Failed to update founder campaign delivery");
  }
}

function mapDeliveryRow(row: Record<string, unknown>): FounderCampaignDeliveryRecord {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    portalId: String(row.portal_id),
    campaignId: String(row.campaign_id),
    campaignPurpose: row.campaign_purpose as FounderNotificationCampaignPurpose,
    campaignAudience: row.campaign_audience as FounderNotificationCampaign["audience"],
    campaignStatus: row.campaign_status as FounderNotificationCampaignStatus,
    channel: row.channel === "discord" ? "discord" : row.channel === "portal" ? "portal" : "email",
    notificationKey: String(row.notification_key),
    founderName: readString(row.founder_name),
    founderEmail: readString(row.founder_email),
    startupName: String(row.startup_name),
    portalSlug: String(row.portal_slug),
    targetWidgetId: readString(row.target_widget_id),
    rationale: readString(row.rationale),
    actionUrl: String(row.action_url),
    subject: String(row.subject),
    bodyText: String(row.body_text),
    bodyHtml: String(row.body_html ?? ""),
    status: row.status as FounderCampaignDeliveryStatus,
    scheduledFor: String(row.scheduled_for),
    sentAt: readString(row.sent_at),
    processedAt: readString(row.processed_at),
    providerMessageId: readString(row.provider_message_id),
    fromAddress: readString(row.from_address),
    errorMessage: readString(row.error_message),
    metadataJson: row.metadata_json && typeof row.metadata_json === "object" && !Array.isArray(row.metadata_json)
      ? row.metadata_json as Record<string, unknown>
      : {},
    createdBy: readString(row.created_by),
  };
}

export async function loadFounderNotificationCampaignDeliveries(args: {
  db: SupabaseClient;
  tenantId: string;
  campaignIds?: readonly string[];
  limit?: number;
}) {
  let query = args.db
    .from("accelerator_founder_campaign_deliveries")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .order("scheduled_for", { ascending: false });

  if (args.campaignIds && args.campaignIds.length > 0) {
    query = query.in("campaign_id", [...new Set(args.campaignIds)]);
  }
  if (typeof args.limit === "number" && Number.isFinite(args.limit)) {
    query = query.limit(args.limit);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message || "Failed to load founder campaign deliveries.");
  }

  return Array.isArray(data)
    ? data.map((row) => mapDeliveryRow(row as Record<string, unknown>))
    : [] as FounderCampaignDeliveryRecord[];
}

export async function queueFounderNotificationCampaignDeliveries(args: {
  db: SupabaseClient;
  campaign: FounderNotificationCampaign;
  targets: readonly FounderNotificationCampaignTarget[];
  tenantName: string;
  tenantSlug: string;
  tenantHostname?: string | null;
  actorUserId: string;
  currentHost?: string | null;
  policyContext?: TrustPolicyAuditContext;
  notificationPreset?: AcceleratorNotificationPreset | null;
}) : Promise<FounderCampaignDeliveryQueueResult> {
  const tenantHostname = readString(args.tenantHostname) ?? `${args.tenantSlug}.coarray.com`;
  const rollout = await loadTenantRolloutEvaluation({
    db: args.db,
    tenantId: args.campaign.tenantId,
  });
  const portalAccessByPortalId = await loadPortalAccessRows({
    db: args.db,
    tenantId: args.campaign.tenantId,
    portalIds: args.targets.map((target) => target.portalId),
  });
  const experimentAssignmentsByPortalId = new Map(
    args.targets.map((target) => [target.portalId, resolveNetworkingExperimentAssignments({
      rollout,
      tenantId: args.campaign.tenantId,
      portalId: target.portalId,
    })] as const),
  );

  const rows = buildDeliveryRows({
    campaign: args.campaign,
    targets: args.targets,
    tenantName: args.tenantName,
    tenantHostname,
    actorUserId: args.actorUserId,
    currentHost: args.currentHost ?? null,
    portalAccessByPortalId,
    policyContext: args.policyContext ?? null,
    experimentAssignmentsByPortalId,
    notificationPreset: args.notificationPreset ?? null,
  });

  const queuedRows = rows.filter((row) => row.status === "pending");
  const skippedRows = rows.filter((row) => row.status === "skipped");

  if (queuedRows.length === 0) {
    throw new Error("No founder campaign recipients had a deliverable path");
  }

  const { error: insertError } = await args.db
    .from("accelerator_founder_campaign_deliveries")
    .insert(rows);

  if (insertError) {
    throw new Error(insertError.message || "Failed to save founder campaign deliveries");
  }

  try {
    const jobResult = await enqueueFounderCampaignDispatchJob(args.db, {
      tenantId: args.campaign.tenantId,
      campaignId: args.campaign.id,
      scheduledFor: queuedRows[0]?.scheduled_for ?? null,
    });

    return {
      deliveryCount: rows.length,
      queuedDeliveries: queuedRows.length,
      skippedDeliveries: skippedRows.length,
      jobId: jobResult.jobId,
      scheduledFor: jobResult.scheduledFor,
      deliveryIds: rows.map((row) => row.id),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to queue founder campaign delivery job";

    await args.db
      .from("accelerator_founder_campaign_deliveries")
      .update({
        status: "failed",
        error_message: message,
        processed_at: new Date().toISOString(),
      })
      .eq("tenant_id", args.campaign.tenantId)
      .eq("campaign_id", args.campaign.id)
      .eq("status", "pending");

    throw error;
  }
}

export async function processFounderNotificationCampaignDeliveries(args: {
  db: SupabaseClient;
  tenantId: string;
  campaignId: string;
  now?: Date;
}) {
  const now = args.now ?? new Date();
  const nowIso = now.toISOString();
  const campaignRecord = await loadFounderNotificationCampaignRecord({
    db: args.db,
    tenantId: args.tenantId,
    campaignId: args.campaignId,
  });

  if (!campaignRecord) {
    throw new Error("Founder campaign record was not found for this delivery job");
  }

  if (campaignRecord.status !== "scheduled" && campaignRecord.status !== "sent") {
    throw new Error("Only scheduled or sent founder campaigns can be dispatched by background jobs");
  }

  const reminderPurposeDisabled = isFounderReminderCampaignPurpose(campaignRecord.purpose)
    ? !isFounderNotificationPurposeAllowedByAdminSettings({
        purpose: campaignRecord.purpose,
        settings: await loadAcceleratorAdminSettingsForTenant({
          db: args.db,
          tenantId: args.tenantId,
          tenantName: args.tenantId,
        }),
      })
    : false;
  const reminderDisabledReason = "Founder reminders are disabled in accelerator settings.";

  const trustPolicy = campaignRecord.metadata?.trustPolicy && typeof campaignRecord.metadata.trustPolicy === "object"
    ? campaignRecord.metadata.trustPolicy as TrustPolicyAuditContext
    : buildFounderCampaignTrustPolicyAuditContext({
        campaign: campaignRecord,
        action: resolveCampaignActionFromStatus(campaignRecord.status),
      });
  const { data, error } = await args.db
    .from("accelerator_founder_campaign_deliveries")
    .select("*")
    .eq("tenant_id", args.tenantId)
    .eq("campaign_id", args.campaignId)
    .eq("status", "pending")
    .lte("scheduled_for", nowIso)
    .order("scheduled_for", { ascending: true });

  if (error) {
    throw new Error(error.message || "Failed to load founder campaign deliveries");
  }

  const deliveries = Array.isArray(data)
    ? data
      .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === "object" && !Array.isArray(row))
      .map(mapDeliveryRow)
    : [];

  const result = {
    campaignId: args.campaignId,
    considered: deliveries.length,
    sent: 0,
    suppressed: 0,
    failed: 0,
    skipped: 0,
  };

  for (const delivery of deliveries) {
    const founderEmail = normalizeEmail(delivery.founderEmail);

    if (reminderPurposeDisabled) {
      await updateDeliveryStatus({
        db: args.db,
        deliveryId: delivery.id,
        updates: {
          status: "suppressed",
          processed_at: nowIso,
          error_message: reminderDisabledReason,
        },
      });

      await recordDeliveryEvent({
        db: args.db,
        portalId: delivery.portalId,
        actorId: delivery.createdBy,
        eventType: "founder_notification_delivery_suppressed",
        payload: {
          campaignId: delivery.campaignId,
          purpose: delivery.campaignPurpose,
          audience: delivery.campaignAudience,
          founderEmail,
          channel: delivery.channel,
          actionUrl: delivery.actionUrl,
          error: reminderDisabledReason,
          suppressedRecipients: founderEmail ? [founderEmail] : [],
          discordChannelId: delivery.channel === "discord"
            ? readString(delivery.metadataJson.discordChannelId)
            : null,
          discordGuildId: delivery.channel === "discord"
            ? readString(delivery.metadataJson.discordGuildId)
            : null,
          discordUserId: delivery.channel === "discord"
            ? readString(delivery.metadataJson.discordUserId)
            : null,
          trustPolicy,
        },
      });

      result.suppressed += 1;
      continue;
    }

    const sendResult = delivery.channel === "discord"
      ? await sendFounderNotificationCampaignDiscordMessage({
          deliveryId: delivery.id,
          bodyText: delivery.bodyText,
          actionUrl: delivery.actionUrl,
          discordChannelId: readString(delivery.metadataJson.discordChannelId),
          discordGuildId: readString(delivery.metadataJson.discordGuildId),
          discordUserId: readString(delivery.metadataJson.discordUserId),
          metadataJson: delivery.metadataJson,
        })
      : delivery.channel === "portal"
        ? {
            success: true as const,
            providerMessageId: null,
            fromAddress: null,
          }
        : founderEmail
          ? await sendManagedEmail({
              tenantId: delivery.tenantId,
              to: founderEmail,
              subject: delivery.subject,
              html: delivery.bodyHtml || undefined,
              text: delivery.bodyText || undefined,
              tags: [
                { name: "campaign_id", value: delivery.campaignId },
                { name: "portal_id", value: delivery.portalId },
                { name: "campaign_purpose", value: delivery.campaignPurpose },
              ],
            })
          : {
              success: false as const,
              error: "Target founder email is missing",
              fromAddress: null,
              suppressedRecipients: [],
            };

    if (delivery.channel === "email" && !founderEmail) {
      await updateDeliveryStatus({
        db: args.db,
        deliveryId: delivery.id,
        updates: {
          status: "skipped",
          processed_at: nowIso,
          error_message: "Target founder email is missing",
        },
      });
      result.skipped += 1;
      continue;
    }

    if (sendResult.success) {
      await updateDeliveryStatus({
        db: args.db,
        deliveryId: delivery.id,
        updates: {
          status: "sent",
          sent_at: nowIso,
          processed_at: nowIso,
          provider_message_id: sendResult.providerMessageId,
          from_address: "fromAddress" in sendResult ? sendResult.fromAddress : null,
          error_message: null,
          metadata_json: {
            ...delivery.metadataJson,
            ...(delivery.channel === "email" && "dryRun" in sendResult
              ? { dryRun: sendResult.dryRun === true }
              : {}),
          },
        },
      });

      await recordDeliveryEvent({
        db: args.db,
        portalId: delivery.portalId,
        actorId: delivery.createdBy,
        eventType: "founder_notification_delivery_sent",
        payload: {
          campaignId: delivery.campaignId,
          purpose: delivery.campaignPurpose,
          audience: delivery.campaignAudience,
          notificationKey: delivery.notificationKey,
          founderEmail,
          channel: delivery.channel,
          actionUrl: delivery.actionUrl,
          providerMessageId: sendResult.providerMessageId,
          fromAddress: "fromAddress" in sendResult ? sendResult.fromAddress : null,
          dryRun: "dryRun" in sendResult ? sendResult.dryRun === true : false,
          targetWidgetId: delivery.targetWidgetId,
          rationale: delivery.rationale,
          startupName: delivery.startupName,
          founderName: delivery.founderName,
          campaign: {
            id: delivery.campaignId,
            purpose: delivery.campaignPurpose,
            audience: delivery.campaignAudience,
            subject: delivery.subject,
            body: delivery.bodyText,
            questionnaire: delivery.metadataJson.questionnaire ?? null,
          },
          discordChannelId: delivery.channel === "discord"
            ? readString(delivery.metadataJson.discordChannelId)
            : null,
          discordGuildId: delivery.channel === "discord"
            ? readString(delivery.metadataJson.discordGuildId)
            : null,
          discordUserId: delivery.channel === "discord"
            ? readString(delivery.metadataJson.discordUserId)
            : null,
          trustPolicy,
        },
      });

      if (delivery.campaignStatus === "scheduled") {
        for (const eventType of buildScheduledFollowthroughEventTypes(delivery.campaignPurpose)) {
          await recordDeliveryEvent({
            db: args.db,
            portalId: delivery.portalId,
            actorId: delivery.createdBy,
            eventType,
            payload: {
              campaignId: delivery.campaignId,
              purpose: delivery.campaignPurpose,
              audience: delivery.campaignAudience,
              founderEmail,
              channel: delivery.channel,
              actionUrl: delivery.actionUrl,
              deliveredAt: nowIso,
              trustPolicy,
            },
          });
        }
      }

      result.sent += 1;
      continue;
    }

    const suppressedRecipients = "suppressedRecipients" in sendResult
      ? sendResult.suppressedRecipients ?? []
      : [];
    const suppressed = delivery.channel === "email" && suppressedRecipients.length > 0;
    await updateDeliveryStatus({
      db: args.db,
      deliveryId: delivery.id,
      updates: {
        status: suppressed ? "suppressed" : "failed",
        processed_at: nowIso,
        from_address: "fromAddress" in sendResult ? sendResult.fromAddress ?? null : null,
        error_message: sendResult.error,
        metadata_json: suppressed
          ? {
              ...delivery.metadataJson,
              suppressedRecipients,
            }
          : delivery.metadataJson,
      },
    });

    await recordDeliveryEvent({
      db: args.db,
      portalId: delivery.portalId,
      actorId: delivery.createdBy,
      eventType: suppressed
        ? "founder_notification_delivery_suppressed"
        : "founder_notification_delivery_failed",
      payload: {
        campaignId: delivery.campaignId,
        purpose: delivery.campaignPurpose,
        audience: delivery.campaignAudience,
        founderEmail,
        channel: delivery.channel,
        actionUrl: delivery.actionUrl,
        error: sendResult.error,
        suppressedRecipients,
        discordChannelId: delivery.channel === "discord"
          ? readString(delivery.metadataJson.discordChannelId)
          : null,
        discordGuildId: delivery.channel === "discord"
          ? readString(delivery.metadataJson.discordGuildId)
          : null,
        discordUserId: delivery.channel === "discord"
          ? readString(delivery.metadataJson.discordUserId)
          : null,
        trustPolicy,
      },
    });

    if (suppressed) {
      result.suppressed += 1;
    } else {
      result.failed += 1;
    }
  }

  return result;
}
