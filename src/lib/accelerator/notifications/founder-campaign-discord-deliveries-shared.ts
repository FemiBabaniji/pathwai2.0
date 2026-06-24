import type { AdminDb } from "@/lib/supabase/admin";
import {
  buildDiscordFounderCampaignMessage,
  type DiscordFounderCampaignRecipientResolution,
} from "@/lib/accelerator/discord-agent/campaigns";
import type { TrustPolicyAuditContext } from "@/lib/accelerator/trust-policy";
import { buildPortalUrl } from "@/lib/tenant/crud";
import type {
  FounderNotificationCampaign,
  FounderNotificationCampaignTarget,
} from "./founder-campaigns";

export type FounderCampaignDiscordResolvedTarget =
  FounderNotificationCampaignTarget & DiscordFounderCampaignRecipientResolution;

type PortalAccessRow = {
  id: string;
  slug: string;
  share_token: string | null;
  share_token_expires_at: string | null;
  share_token_revoked_at: string | null;
};

type DiscordDeliveryRow = {
  id: string;
  tenant_id: string;
  portal_id: string;
  campaign_id: string;
  campaign_purpose: FounderNotificationCampaign["purpose"];
  campaign_audience: FounderNotificationCampaign["audience"];
  campaign_status: FounderNotificationCampaign["status"];
  channel: "discord";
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
  status: "pending" | "skipped";
  scheduled_for: string;
  sent_at: null;
  processed_at: string | null;
  provider_message_id: null;
  from_address: null;
  error_message: string | null;
  metadata_json: Record<string, unknown>;
  created_by: string | null;
};

export type FounderCampaignDiscordQueueResult = {
  deliveryCount: number;
  queuedDeliveries: number;
  skippedDeliveries: number;
  jobId: string | null;
  scheduledFor: string | null;
  deliveryIds: readonly string[];
};

export type DiscordFounderCampaignSendResult =
  | {
    success: true;
    providerMessageId: string | null;
    discordChannelId: string;
    discordGuildId: string | null;
    discordUserId: string;
  }
  | {
    success: false;
    error: string;
    discordChannelId: string | null;
    discordGuildId: string | null;
    discordUserId: string | null;
  };

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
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

function buildDiscordNotificationKey(campaignId: string, portalId: string) {
  return `founder-campaign:${campaignId}:${portalId}:discord`;
}

export async function loadPortalAccessRows(args: {
  db: AdminDb;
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

export function buildDiscordDeliveryRows(args: {
  campaign: FounderNotificationCampaign;
  targets: readonly FounderCampaignDiscordResolvedTarget[];
  tenantName: string;
  tenantHostname: string;
  actorUserId: string;
  portalAccessByPortalId: ReadonlyMap<string, PortalAccessRow>;
  currentHost?: string | null;
  policyContext?: TrustPolicyAuditContext | null;
}) {
  const scheduledFor = args.campaign.status === "scheduled"
    ? normalizeScheduledFor(args.campaign.scheduledAt)
    : new Date().toISOString();

  return args.targets.map((target) => {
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
    const pending = target.deliverable && Boolean(target.discordUserId && target.discordChannelId);

    return {
      id: crypto.randomUUID(),
      tenant_id: args.campaign.tenantId,
      portal_id: target.portalId,
      campaign_id: args.campaign.id,
      campaign_purpose: args.campaign.purpose,
      campaign_audience: args.campaign.audience,
      campaign_status: args.campaign.status,
      channel: "discord" as const,
      notification_key: buildDiscordNotificationKey(args.campaign.id, target.portalId),
      founder_name: target.founderName ?? null,
      founder_email: target.founderEmail ?? null,
      startup_name: target.startupName,
      portal_slug: target.portalSlug,
      target_widget_id: target.targetWidgetId ?? null,
      rationale: target.rationale ?? null,
      action_url: actionUrl,
      subject: args.campaign.subject,
      body_text: pending
        ? buildDiscordFounderCampaignMessage({
            campaign: args.campaign,
            target,
            actionUrl,
            discordUserId: target.discordUserId!,
          })
        : args.campaign.body,
      body_html: "",
      status: pending ? "pending" as const : "skipped" as const,
      scheduled_for: scheduledFor,
      sent_at: null,
      processed_at: pending ? null : new Date().toISOString(),
      provider_message_id: null,
      from_address: null,
      error_message: pending ? null : target.reason ?? "Target founder does not have a Discord delivery path",
      metadata_json: {
        tenantName: args.tenantName,
        deliveryMode: "discord_agent",
        discordUserId: target.discordUserId,
        discordChannelId: target.discordChannelId,
        discordGuildId: target.discordGuildId,
        questionnaire: args.campaign.questionnaire ?? null,
        trustPolicy: args.policyContext ?? null,
      },
      created_by: args.actorUserId,
    } satisfies DiscordDeliveryRow;
  });
}
