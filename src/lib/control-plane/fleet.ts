import type { EngagementPhase, EngagementSummary } from "@/types/engagement";
import type {
  FleetRoomType,
  FleetRow,
  FleetRowAction,
  FleetSourceHealth,
  OutputFlags,
  OutputState,
} from "./types";

export type FleetView = "All" | "At Risk" | "Needs Update" | "Ready" | "Live";

function isPipeline(phase: EngagementPhase) {
  return phase === "intake" || phase === "qualification" || phase === "proposal" || phase === "negotiation";
}

function isActive(phase: EngagementPhase) {
  return phase === "signed" || phase === "delivery";
}

export function isStale(dateValue?: string | null, days = 14) {
  if (!dateValue) return true;
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return true;
  return Date.now() - date.getTime() > days * 24 * 60 * 60 * 1000;
}

export function formatPhaseLabel(phase: EngagementPhase) {
  return phase.replace(/_/g, " ");
}

export function formatRelative(value?: string | null) {
  if (!value) return "No recent change";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No recent change";

  const diffMs = Date.now() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) return "Updated just now";
  if (diffHours < 24) return `Updated ${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `Updated ${diffDays}d ago`;
  return `Updated ${date.toLocaleDateString()}`;
}

export function getFreshnessState(engagement: EngagementSummary): FleetRow["freshnessState"] {
  if (isStale(engagement.lastActivityAt)) return "stale";
  if (isStale(engagement.lastActivityAt, 7)) return "aging";
  return "current";
}

export function getReviewState(engagement: EngagementSummary): FleetRow["reviewState"] {
  if ((engagement.pendingReviewCount ?? 0) > 3) return "overdue";
  if ((engagement.pendingReviewCount ?? 0) > 0) return "pending";
  return "clear";
}

export function getSourceState(engagement: EngagementSummary): FleetRow["sourceState"] {
  if ((engagement.connectedIntegrationCount ?? 0) === 0) return "missing";
  if (isStale(engagement.lastIntegrationSyncAt, 10)) return "degraded";
  return "healthy";
}

export function getPortalState(engagement: EngagementSummary): FleetRow["portalState"] {
  if (isActive(engagement.phase) && (getReviewState(engagement) !== "clear" || getSourceState(engagement) !== "healthy")) {
    return "blocked";
  }
  if (isActive(engagement.phase) && getFreshnessState(engagement) === "stale") return "stale";
  if (isActive(engagement.phase)) return "live";
  if (isPipeline(engagement.phase)) return "draft";
  return "draft";
}

export function getRoomType(engagement: EngagementSummary): FleetRoomType {
  if (engagement.phase === "proposal" || engagement.phase === "negotiation") return "sales";
  if (engagement.phase === "intake" || engagement.phase === "qualification" || engagement.phase === "signed") return "onboarding";
  if (engagement.phase === "delivery") return "engagement";
  if (engagement.phase === "completed" || engagement.phase === "archived") return "renewal";
  return "onboarding";
}

export function getObjective(engagement: EngagementSummary) {
  switch (engagement.phase) {
    case "intake":
      return "Confirm inquiry and next booking step";
    case "qualification":
      return "Confirm fit and shape the next step";
    case "proposal":
      return "Review proposal and align on scope";
    case "negotiation":
      return "Approve proposal and finalize terms";
    case "signed":
      return "Prepare kickoff and confirm handoff";
    case "delivery":
      return "Review progress and keep delivery moving";
    case "completed":
      return "Review outcomes and prepare renewal";
    case "archived":
      return "Monitor archive and renewal readiness";
    default:
      return "Review the current client room";
  }
}

export function getSourceHealth(engagement: EngagementSummary): FleetSourceHealth {
  if (!engagement.source) return "no_source";
  if ((engagement.connectedIntegrationCount ?? 0) === 0) return "missing_crm_data";
  if (isStale(engagement.lastIntegrationSyncAt, 10)) return "sync_delayed";
  return "healthy";
}

export function getSourceHealthSummary(engagement: EngagementSummary) {
  const sourceHealth = getSourceHealth(engagement);
  if (sourceHealth === "no_source") return "No source is connected for this room";
  if (sourceHealth === "missing_crm_data") return "CRM or required context is missing";
  if (sourceHealth === "sync_delayed") return "Source sync is delayed";
  return "CRM healthy and syncing";
}

export function getClientActivitySummary(engagement: EngagementSummary) {
  const freshnessState = getFreshnessState(engagement);
  if (freshnessState === "current") return "Viewed or updated recently";
  if (freshnessState === "aging") return "No recent client activity";
  return "No recent views or client signals";
}

export function getRiskState(engagement: EngagementSummary): FleetRow["risk"] {
  if ((engagement.pendingReviewCount ?? 0) > 0 && isActive(engagement.phase)) return "High";
  if ((engagement.connectedIntegrationCount ?? 0) === 0 && !isPipeline(engagement.phase)) return "High";
  if (isStale(engagement.lastActivityAt)) return "Medium";
  return "Low";
}

export function getNextIssue(engagement: EngagementSummary) {
  if ((engagement.pendingReviewCount ?? 0) > 0) return `${engagement.pendingReviewCount} review items`;
  if ((engagement.connectedIntegrationCount ?? 0) === 0) return "No connected source";
  if (getFreshnessState(engagement) === "stale") return "Freshness drift";
  return "Queue clear";
}

export function getOutputFlags(engagement: EngagementSummary): OutputFlags {
  const freshnessState = getFreshnessState(engagement);
  const reviewState = getReviewState(engagement);
  const sourceState = getSourceState(engagement);
  const portalState = getPortalState(engagement);
  const isActiveEngagement = isActive(engagement.phase);

  return {
    isStale: freshnessState === "stale",
    hasDraftChanges: isPipeline(engagement.phase) || portalState === "draft",
    hasValidationErrors: false,
    hasValidationWarnings: freshnessState === "aging",
    hasBlockedSources: sourceState === "missing" || (isActiveEngagement && sourceState === "degraded"),
    hasPendingCriticalReview: isActiveEngagement && reviewState !== "clear",
  };
}

export function getOutputState(engagement: EngagementSummary): OutputState {
  const flags = getOutputFlags(engagement);
  const freshnessState = getFreshnessState(engagement);

  if (flags.hasBlockedSources || flags.hasValidationErrors || flags.hasPendingCriticalReview) {
    return "at_risk";
  }

  if (flags.hasDraftChanges && !flags.hasValidationErrors && !flags.hasBlockedSources) {
    return "ready";
  }

  if (flags.isStale || freshnessState === "aging") {
    return "needs_update";
  }

  return "live";
}

export function getRecommendedAction(engagement: EngagementSummary): FleetRowAction {
  const outputState = getOutputState(engagement);

  if (outputState === "at_risk") return "fix";
  if (outputState === "ready") return "publish";
  if (outputState === "needs_update") return "review";
  return "monitor";
}

export function buildFleetRows(engagements: EngagementSummary[]): FleetRow[] {
  return engagements.map((engagement) => {
    const outputFlags = getOutputFlags(engagement);
    const outputState = getOutputState(engagement);
    const recommendedAction = getRecommendedAction(engagement);

    return {
      engagementId: engagement.id,
      clientName: engagement.clientName || "Unknown client",
      engagementName: engagement.name || "Untitled engagement",
      roomType: getRoomType(engagement),
      objective: getObjective(engagement),
      phaseLabel: engagement.phase ? formatPhaseLabel(engagement.phase) : "unknown",
      freshnessState: getFreshnessState(engagement),
      reviewState: getReviewState(engagement),
      sourceState: getSourceState(engagement),
      portalState: getPortalState(engagement),
      sourceHealth: getSourceHealth(engagement),
      sourceHealthSummary: getSourceHealthSummary(engagement),
      clientActivitySummary: getClientActivitySummary(engagement),
      risk: getRiskState(engagement),
      nextIssue: getNextIssue(engagement) || "Needs attention",
      outputFlags,
      outputState,
      recommendedAction,
      href: `/dashboard?engagementId=${engagement.id}`,
      engagement,
    };
  });
}

export function filterFleetRows(rows: FleetRow[], view: FleetView) {
  switch (view) {
    case "At Risk":
      return rows.filter((row) => row.outputState === "at_risk");
    case "Needs Update":
      return rows.filter((row) => row.outputState === "needs_update");
    case "Ready":
      return rows.filter((row) => row.outputState === "ready");
    case "Live":
      return rows.filter((row) => row.outputState === "live");
    case "All":
    default:
      return rows;
  }
}
