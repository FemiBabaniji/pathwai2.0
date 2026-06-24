import type {
  JourneyAuditResult,
  SystemJourneyStatus,
} from "./journey-schema";

function statusRank(status: SystemJourneyStatus) {
  switch (status) {
    case "blocked":
      return 0;
    case "needs_attention":
      return 1;
    case "pending_async":
      return 2;
    default:
      return 3;
  }
}

export function sortJourneyAudits(
  audits: readonly JourneyAuditResult[],
) {
  return [...audits].sort((left, right) => (
    statusRank(left.status) - statusRank(right.status)
    || left.title.localeCompare(right.title)
  ));
}

export function selectPrimaryJourneyAudit(
  audits: readonly JourneyAuditResult[],
) {
  return sortJourneyAudits(audits)[0] ?? null;
}
