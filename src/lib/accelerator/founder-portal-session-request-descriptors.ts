import { truncatePortfolioCopy, type PortfolioFounderRequestPurpose } from "@/lib/accelerator/portfolio/schema";
import { normalizeFounderQuestionnaireDefinition } from "@/lib/accelerator/questionnaires";
import {
  addDaysIso,
  asRecord,
  isFounderEditableWidgetId,
  readString,
  type FounderRequestDescriptor,
} from "./founder-portal-session-shared";

function readRequestPurpose(value: unknown): PortfolioFounderRequestPurpose | null {
  switch (value) {
    case "portal_ready":
    case "context_refresh":
    case "update_request":
    case "stale_profile_nudge":
    case "founder_help_request":
    case "proposal_review":
      return value;
    default:
      return null;
  }
}

function requestDescriptorForPurpose(purpose: PortfolioFounderRequestPurpose): FounderRequestDescriptor | null {
  switch (purpose) {
    case "portal_ready":
      return { purpose, title: "Your founder networking portal is ready", description: "Your portal is live. Review it, strengthen any thin sections, and start using it for introductions.", suggestedKind: "update", suggestedVisibilityScope: "publishable_to_portal", dueInDays: null };
    case "context_refresh":
      return { purpose, title: "Pathwai requested fresh context", description: "Share any new traction, positioning, or founder context so your profile stays current.", suggestedKind: "context", suggestedVisibilityScope: "ai_only", dueInDays: 7 };
    case "update_request":
      return { purpose, title: "Pathwai requested a founder update", description: "Confirm what changed so your portal and introductions reflect your current momentum.", suggestedKind: "update", suggestedVisibilityScope: "publishable_to_portal", dueInDays: 7 };
    case "stale_profile_nudge":
      return { purpose, title: "Pathwai requested a stronger profile signal", description: "Add one or two current updates so matching and operator support stay sharp.", suggestedKind: "update", suggestedVisibilityScope: "publishable_to_portal", dueInDays: 5 };
    case "founder_help_request":
      return { purpose, title: "Help request submitted", description: "You already sent this request to the team. Add follow-up context here if the situation changes.", suggestedKind: "context", suggestedVisibilityScope: "ai_only", dueInDays: null };
    default:
      return null;
  }
}

export function requestDescriptorForEvent(args: {
  eventType: string | null;
  payload: Record<string, unknown>;
}): FounderRequestDescriptor | null {
  switch (args.eventType) {
    case "founder_context_refresh_requested":
      return requestDescriptorForPurpose("context_refresh");
    case "founder_bulk_update_requested":
      return requestDescriptorForPurpose("update_request");
    case "founder_sparse_profile_nudge_requested":
      return requestDescriptorForPurpose("stale_profile_nudge");
    case "founder_notification_delivery_sent": {
      const purpose = readRequestPurpose(args.payload.purpose);
      return purpose ? requestDescriptorForPurpose(purpose) : null;
    }
    case "founder_requested_help":
      return requestDescriptorForPurpose("founder_help_request");
    default:
      return null;
  }
}

export function isDeliveryBackedPortalRequest(payload: Record<string, unknown>) {
  const channel = readString(payload.channel);
  return (channel === "email" || channel === "portal") && payload.dryRun !== true;
}

export function readRequestCampaignId(payload: Record<string, unknown>) {
  const campaign = asRecord(payload.campaign);
  return readString(payload.campaignId) ?? readString(campaign.id);
}

export function isLegacyFounderRequestEventType(eventType: string | null) {
  return eventType === "founder_context_refresh_requested"
    || eventType === "founder_bulk_update_requested"
    || eventType === "founder_sparse_profile_nudge_requested";
}

export function resolveRequestDescription(args: { payload: Record<string, unknown>; fallback: string }) {
  const campaign = asRecord(args.payload.campaign);
  return truncatePortfolioCopy(
    readString(args.payload.requestDescription)
      ?? readString(args.payload.rationale)
      ?? readString(campaign.body)
      ?? args.fallback,
    140,
  ) || args.fallback;
}

export function resolveRequestTitle(args: { payload: Record<string, unknown>; fallback: string }) {
  return readString(args.payload.requestTitle) ?? readString(asRecord(args.payload.campaign).subject) ?? args.fallback;
}

export function resolveRequestDueAt(args: {
  createdAt: string;
  payload: Record<string, unknown>;
  descriptor: FounderRequestDescriptor;
}) {
  if (args.descriptor.dueInDays == null) return null;
  const campaign = asRecord(args.payload.campaign);
  const explicitDueAt = readString(campaign.dueAt) ?? readString(args.payload.dueAt);
  return explicitDueAt ?? addDaysIso(args.createdAt, args.descriptor.dueInDays);
}

export function readRequestTargetWidgetId(payload: Record<string, unknown>) {
  return isFounderEditableWidgetId(payload.targetWidgetId) ? payload.targetWidgetId : null;
}

export function resolveRequestQuestionnaire(payload: Record<string, unknown>) {
  const campaign = asRecord(payload.campaign);
  return normalizeFounderQuestionnaireDefinition(campaign.questionnaire ?? payload.questionnaire);
}
