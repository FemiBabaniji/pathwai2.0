import type { FounderHistoryEngagementEvent } from "./build-founder-history-types";
import {
  asRecord,
  collectTrackedFieldsFromPayload,
  isAiLabeledProposalPayload,
  readString,
} from "./build-founder-history-payload";
import {
  readFounderHistoryFieldLabel,
  type FounderHistoryEventSource,
  type FounderHistoryTimelineEntry,
  type FounderHistoryTrackedField,
} from "./schema";

export function truncateText(value: string | null | undefined, limit = 140) {
  const text = readString(value);
  if (!text) return null;
  if (text.length <= limit) return text;
  return `${text.slice(0, Math.max(0, limit - 1)).trimEnd()}…`;
}

function humanizeFieldList(fieldKeys: readonly FounderHistoryTrackedField[]) {
  const labels = fieldKeys.map((fieldKey) => readFounderHistoryFieldLabel(fieldKey));
  if (labels.length === 0) return "profile fields";
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
  return `${labels.slice(0, 2).join(", ")}, and ${labels.length - 2} more fields`;
}

export function readTimelineSource(
  eventType: string | null,
  payload: Record<string, unknown>,
): FounderHistoryEventSource {
  switch (eventType) {
    case "founder_context_submitted":
    case "founder_questionnaire_submitted":
      return "founder_context";
    case "founder_ai_enrichment_proposed":
      return isAiLabeledProposalPayload(payload) ? "ai_proposal" : "founder_context";
    case "founder_ai_enrichment_confirmed":
    case "founder_ai_enrichment_edited":
    case "founder_ai_enrichment_rejected":
    case "founder_ai_enrichment_reverted":
      return "ai_confirmation";
    case "operator_proposal_approved":
    case "operator_proposal_rejected":
    case "operator_proposal_edited":
    case "operator_proposal_deferred":
      return "operator_review";
    case "accelerator_founder_network_outcome_recorded":
      return "match_feedback";
    default:
      return "founder_profile";
  }
}

export function buildContextTitle(kind: string | null) {
  switch (kind) {
    case "document":
      return "Founder shared a document";
    case "update":
      return "Founder shared an update";
    case "context":
      return "Founder shared background context";
    default:
      return "Founder submitted context";
  }
}

export function buildEventTitle(
  eventType: string | null,
  payload: Record<string, unknown>,
  fieldKeys: readonly FounderHistoryTrackedField[],
) {
  switch (eventType) {
    case "founder_questionnaire_submitted":
      return "Founder submitted a questionnaire";
    case "founder_context_submitted":
      return buildContextTitle(readString(payload.kind));
    case "founder_ai_enrichment_proposed":
      return isAiLabeledProposalPayload(payload)
        ? "AI proposed founder profile updates"
        : "Founder submitted profile updates for review";
    case "founder_ai_enrichment_confirmed":
      return "Founder confirmed profile updates";
    case "founder_ai_enrichment_edited":
      return "Founder edited a proposed profile update";
    case "founder_ai_enrichment_rejected":
      return "Founder rejected a proposed profile update";
    case "founder_ai_enrichment_reverted":
      return "Founder reverted a confirmed profile update";
    case "founder_portal_updated":
      return "Founder updated the profile";
    case "operator_proposal_approved":
      return "Operator approved a founder proposal";
    case "operator_proposal_rejected":
      return "Operator rejected a founder proposal";
    case "operator_proposal_edited":
      return "Operator edited a founder proposal";
    case "operator_proposal_deferred":
      return "Operator deferred a founder proposal";
    case "accelerator_founder_network_outcome_recorded": {
      const outcome = readString(payload.outcome);
      return outcome
        ? `Founder recorded a ${outcome.replace(/_/g, " ")} intro outcome`
        : "Founder recorded intro feedback";
    }
    default:
      return fieldKeys.length > 0
        ? `Founder changed ${humanizeFieldList(fieldKeys)}`
        : "Founder activity recorded";
  }
}

function buildFieldSummary(action: string, fieldKeys: readonly FounderHistoryTrackedField[]) {
  if (fieldKeys.length === 0) return null;
  return `${action} ${humanizeFieldList(fieldKeys)}.`;
}

export function buildEventSummary(
  eventType: string | null,
  payload: Record<string, unknown>,
  fieldKeys: readonly FounderHistoryTrackedField[],
) {
  const contextualSummary = truncateText(
    readString(payload.activitySummary)
      ?? readString(payload.summary)
      ?? readString(payload.message)
      ?? readString(payload.reason)
      ?? readString(payload.note)
      ?? readString(payload.text),
  );
  const fieldSummary = (() => {
    switch (eventType) {
      case "founder_ai_enrichment_proposed":
        return buildFieldSummary(
          isAiLabeledProposalPayload(payload) ? "Proposed updates to" : "Submitted updates to",
          fieldKeys,
        );
      case "founder_ai_enrichment_confirmed":
      case "founder_ai_enrichment_edited":
      case "founder_portal_updated":
        return buildFieldSummary("Updated", fieldKeys);
      case "founder_ai_enrichment_rejected":
        return buildFieldSummary("Rejected updates to", fieldKeys);
      case "founder_ai_enrichment_reverted":
        return buildFieldSummary("Reverted updates to", fieldKeys);
      case "operator_proposal_approved":
      case "operator_proposal_edited":
      case "operator_proposal_deferred":
      case "operator_proposal_rejected":
        return buildFieldSummary("Operator reviewed", fieldKeys);
      default:
        return buildFieldSummary("Changed", fieldKeys);
    }
  })();

  if (contextualSummary && fieldSummary) {
    return `${contextualSummary} ${fieldSummary}`;
  }

  return contextualSummary
    ?? fieldSummary
    ?? (eventType === "founder_context_submitted"
      ? "Founder shared new context for review."
      : eventType === "accelerator_founder_network_outcome_recorded"
        ? "Founder recorded feedback on a suggested introduction."
        : "Founder history updated.");
}

export function buildTimelineEntryFromEvent(event: FounderHistoryEngagementEvent) {
  if (!event.createdAt) {
    return null;
  }

  const payload = asRecord(event.payload);
  const fieldKeys = collectTrackedFieldsFromPayload(payload);
  return {
    id: event.id,
    at: event.createdAt,
    eventType: event.eventType,
    source: readTimelineSource(event.eventType, payload),
    title: buildEventTitle(event.eventType, payload, fieldKeys),
    summary: buildEventSummary(event.eventType, payload, fieldKeys),
    fieldKeys,
    widgetId: readString(payload.widgetId),
    actorLabel: event.eventType === "founder_ai_enrichment_proposed" && isAiLabeledProposalPayload(payload)
      ? "Pathwai AI"
      : event.eventType?.startsWith("operator_proposal_")
        ? "Operator"
        : "Founder",
  } satisfies FounderHistoryTimelineEntry;
}

export function mapFounderHistoryEventsByPortalId(events: readonly FounderHistoryEngagementEvent[]) {
  const grouped = new Map<string, FounderHistoryEngagementEvent[]>();
  for (const event of events) {
    const bucket = grouped.get(event.portalId) ?? [];
    bucket.push(event);
    grouped.set(event.portalId, bucket);
  }
  return grouped as ReadonlyMap<string, readonly FounderHistoryEngagementEvent[]>;
}
