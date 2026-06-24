import type {
  JourneyAuditResult,
  SystemConnectionHealth,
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

export function buildSystemConnectionHealth(
  audits: readonly JourneyAuditResult[],
) : SystemConnectionHealth {
  const healthyCount = audits.filter((audit) => audit.status === "healthy").length;
  const needsAttentionCount = audits.filter((audit) => audit.status === "needs_attention").length;
  const pendingAsyncCount = audits.filter((audit) => audit.status === "pending_async").length;
  const blockedCount = audits.filter((audit) => audit.status === "blocked").length;
  const blockers = audits.flatMap((audit) => audit.blockers);
  const primaryAudit = [...audits].sort((left, right) => (
    statusRank(left.status) - statusRank(right.status)
    || left.title.localeCompare(right.title)
  ))[0] ?? null;

  return {
    overallStatus: primaryAudit?.status ?? "healthy",
    healthyCount,
    needsAttentionCount,
    pendingAsyncCount,
    blockedCount,
    blockers,
    nextStep: primaryAudit?.nextStep ?? null,
  };
}
