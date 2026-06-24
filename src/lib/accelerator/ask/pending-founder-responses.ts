import type {
  OperatorWorkspaceActivityEntry,
  OperatorWorkspaceFounderDetail,
  OperatorWorkspacePendingFounderResponse,
  OperatorWorkspaceSnapshot,
} from "@/lib/accelerator/operator-workspace";

const RESPONSE_EVENT_TYPES = new Set([
  "founder_questionnaire_submitted",
  "founder_context_submitted",
  "founder_portal_updated",
  "founder_ai_enrichment_confirmed",
]);

function readTime(value: string | null | undefined) {
  if (!value) return 0;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function latestActivity(
  activities: readonly OperatorWorkspaceActivityEntry[],
  predicate: (activity: OperatorWorkspaceActivityEntry) => boolean,
) {
  return activities
    .filter((activity) => activity.at && predicate(activity))
    .sort((left, right) => readTime(right.at) - readTime(left.at))[0] ?? null;
}

function buildPendingFromActivity(detail: OperatorWorkspaceFounderDetail): OperatorWorkspacePendingFounderResponse | null {
  const latestDelivery = latestActivity(
    detail.latestActivity,
    (activity) => activity.eventType === "founder_notification_delivery_sent",
  );
  if (!latestDelivery?.at) return null;

  const sentAt = readTime(latestDelivery.at);
  const latestResponse = latestActivity(
    detail.latestActivity,
    (activity) => RESPONSE_EVENT_TYPES.has(activity.eventType ?? "") && readTime(activity.at) >= sentAt,
  );
  if (latestResponse) return null;

  return {
    portalId: detail.portalId,
    portalSlug: detail.portalSlug,
    founderName: detail.founderName,
    founderEmail: detail.founderEmail,
    startupName: detail.startupName,
    sentAt: latestDelivery.at,
    requestId: null,
    requestLabel: latestDelivery.summary,
    campaignId: null,
    questionnaireId: null,
    purpose: null,
    channel: null,
    actionUrl: null,
  };
}

export function listPendingFounderResponses(snapshot: OperatorWorkspaceSnapshot) {
  const explicit = snapshot.pendingFounderResponses;
  if (explicit) {
    return [...explicit].sort((left, right) => (
      readTime(left.sentAt) - readTime(right.sentAt)
      || left.startupName.localeCompare(right.startupName)
    ));
  }

  return snapshot.founderDetails
    .flatMap((detail) => {
      const pending = buildPendingFromActivity(detail);
      return pending ? [pending] : [];
    })
    .sort((left, right) => (
      readTime(left.sentAt) - readTime(right.sentAt)
      || left.startupName.localeCompare(right.startupName)
    ));
}

export function listScopedPendingFounderResponses(args: {
  snapshot: OperatorWorkspaceSnapshot;
  founderPortalId?: string | null;
  cohortLabel?: string | null;
}) {
  const pending = listPendingFounderResponses(args.snapshot);
  const normalizedCohort = args.cohortLabel?.trim().toLowerCase() ?? "";
  const detailByPortalId = new Map(args.snapshot.founderDetails.map((detail) => [detail.portalId, detail] as const));

  return pending.filter((entry) => {
    if (args.founderPortalId && entry.portalId !== args.founderPortalId) {
      return false;
    }

    if (normalizedCohort) {
      const detail = detailByPortalId.get(entry.portalId);
      return Boolean(detail?.record.cohort?.toLowerCase().includes(normalizedCohort));
    }

    return true;
  });
}
