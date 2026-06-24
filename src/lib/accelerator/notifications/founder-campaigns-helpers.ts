import crypto from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { FOUNDER_PORTAL_READY_EVENT_TYPES } from "@/lib/accelerator/intake/founder-portal-ready";
import type {
  AcceleratorNotificationPreset,
  AcceleratorNotificationPurposeKey,
} from "@/lib/accelerator/productization";
import type { TrustPolicyAuditContext } from "@/lib/accelerator/trust-policy";
import type {
  FounderNotificationCampaign,
  FounderNotificationCampaignDispatchResult,
  FounderNotificationCampaignPurpose,
  FounderNotificationCampaignTarget,
} from "./founder-campaigns";

export const FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES = {
  CREATED: "founder_notification_campaign_created",
  SCHEDULED: "founder_notification_campaign_scheduled",
  SENT: "founder_notification_campaign_sent",
  SPARSE_PROFILE_NUDGE_REQUESTED: "founder_sparse_profile_nudge_requested",
  CONTEXT_REFRESH_REQUESTED: "founder_context_refresh_requested",
  BULK_UPDATE_REQUESTED: "founder_bulk_update_requested",
} as const;

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function buildDefaultCampaignSubject(
  purpose: FounderNotificationCampaignPurpose,
  notificationPreset?: AcceleratorNotificationPreset | null,
) {
  const presetSubject = notificationPreset?.subjectTemplates[purpose as AcceleratorNotificationPurposeKey];
  if (presetSubject) {
    return presetSubject;
  }

  switch (purpose) {
    case "portal_ready":
      return "Your founder networking portal is ready";
    case "stale_profile_nudge":
      return "Your networking profile could use one more update";
    case "context_refresh":
      return "Share your latest founder update";
    default:
      return "Please refresh your founder networking profile";
  }
}

function buildDefaultCampaignBody(
  purpose: FounderNotificationCampaignPurpose,
  notificationPreset?: AcceleratorNotificationPreset | null,
) {
  const presetBody = notificationPreset?.bodyTemplates[purpose as AcceleratorNotificationPurposeKey];
  if (presetBody) {
    return presetBody;
  }

  switch (purpose) {
    case "portal_ready":
      return "Your founder networking portal is ready to review. Open it, strengthen any sections that need more signal, and start using it for introductions across the program.";
    case "stale_profile_nudge":
      return "Your networking profile is missing enough recent signal that matching and discovery quality are starting to drop. Add one or two current updates so the right people can find and help you.";
    case "context_refresh":
      return "Share any new traction, positioning, asks, or founder-development context so your networking profile stays current and the tenant controller can improve search and matching.";
    default:
      return "Please review your founder networking profile and add any new context that would make introductions, matching, and operator support more accurate.";
  }
}

function eventTypesForCampaign(campaign: FounderNotificationCampaign) {
  const eventTypes: string[] = [FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES.CREATED];
  if (campaign.status === "scheduled") {
    eventTypes.push(FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES.SCHEDULED);
  }

  if (campaign.status === "sent") {
    eventTypes.push(FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES.SENT);
  }

  if (campaign.purpose === "portal_ready" && (campaign.status === "scheduled" || campaign.status === "sent")) {
    eventTypes.push(FOUNDER_PORTAL_READY_EVENT_TYPES.PORTAL_READY_NOTIFICATION_REQUESTED);
  }

  if (campaign.purpose === "portal_ready" && campaign.status === "sent") {
    eventTypes.push(FOUNDER_PORTAL_READY_EVENT_TYPES.PORTAL_READY_NOTIFICATION_SENT);
  }

  if (campaign.status === "sent") {
    if (campaign.purpose === "stale_profile_nudge") {
      eventTypes.push(FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES.SPARSE_PROFILE_NUDGE_REQUESTED);
    } else if (campaign.purpose === "context_refresh") {
      eventTypes.push(FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES.CONTEXT_REFRESH_REQUESTED);
    } else if (campaign.purpose === "update_request") {
      eventTypes.push(FOUNDER_NOTIFICATION_CAMPAIGN_EVENT_TYPES.BULK_UPDATE_REQUESTED);
    }
  }

  return eventTypes;
}


export function buildFounderNotificationCampaign(args: {
  tenantId: string;
  audience: FounderNotificationCampaign["audience"];
  purpose: FounderNotificationCampaignPurpose;
  status?: FounderNotificationCampaign["status"];
  deliveryChannel?: FounderNotificationCampaign["deliveryChannel"];
  targetPortalIds: readonly string[];
  subject?: string | null;
  body?: string | null;
  questionnaire?: FounderNotificationCampaign["questionnaire"];
  scheduledAt?: string | null;
  sentAt?: string | null;
  notificationPreset?: AcceleratorNotificationPreset | null;
}) : FounderNotificationCampaign {
  return {
    id: crypto.randomUUID(),
    tenantId: args.tenantId,
    audience: args.audience,
    purpose: args.purpose,
    status: args.status ?? "draft",
    deliveryChannel: args.deliveryChannel ?? "email",
    targetPortalIds: [...args.targetPortalIds].sort((left, right) => left.localeCompare(right)),
    subject: readString(args.subject) ?? buildDefaultCampaignSubject(args.purpose, args.notificationPreset),
    body: readString(args.body) ?? buildDefaultCampaignBody(args.purpose, args.notificationPreset),
    questionnaire: args.questionnaire ?? null,
    scheduledAt: args.scheduledAt ?? null,
    sentAt: args.sentAt ?? null,
  };
}

export async function recordFounderNotificationCampaign(args: {
  db: SupabaseClient;
  campaign: FounderNotificationCampaign;
  targets: readonly FounderNotificationCampaignTarget[];
  actorId: string;
  actorType?: "user" | "system";
  policyContext?: TrustPolicyAuditContext;
}) : Promise<FounderNotificationCampaignDispatchResult> {
  const actorType = args.actorType ?? "user";
  const eventTypes = eventTypesForCampaign(args.campaign);
  const eventIds: string[] = [];

  for (const target of args.targets) {
    for (const eventType of eventTypes) {
      const { data, error } = await args.db.rpc("insert_engagement_event", {
        p_engagement_id: target.portalId,
        p_event_type: eventType,
        p_payload: {
          campaign: args.campaign,
          targetPortalId: target.portalId,
          portalSlug: target.portalSlug,
          founderName: target.founderName,
          founderEmail: target.founderEmail,
          startupName: target.startupName,
          targetWidgetId: target.targetWidgetId ?? null,
          rationale: target.rationale ?? null,
          trustPolicy: args.policyContext ?? null,
        },
        p_actor_id: args.actorId,
        p_actor_type: actorType,
      });

      if (error) {
        throw new Error(error.message || `Failed to record ${eventType}`);
      }

      if (typeof data === "string") {
        eventIds.push(data);
      }
    }
  }

  return {
    campaign: args.campaign,
    targets: args.targets,
    eventTypes,
    eventIds,
  };
}
