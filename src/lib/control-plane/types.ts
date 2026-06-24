import type { EngagementSummary } from "@/types/engagement";

export type WorkspaceReadinessStatus = "not_ready" | "operational" | "degraded";

export type WorkspaceReadinessSummary = {
  status: WorkspaceReadinessStatus;
  title: string;
  detail: string;
  href: string;
  actionLabel: string;
};

export type ActionRequiredSummary = {
  reviewCount: number;
  sourceGapCount: number;
  stalePortalCount: number;
  automationExceptionCount: number;
  atRiskCount: number;
  needsUpdateCount: number;
  readyCount: number;
  liveCount: number;
};

export type BestNextMove = {
  label: string;
  title: string;
  detail: string;
  href: string;
  cta: string;
};

export type CriticalChangeItem = {
  engagementId: string;
  clientName: string;
  engagementName: string;
  phaseLabel: string;
  relativeTime: string;
};

export type FleetRow = {
  engagementId: string;
  clientName: string;
  engagementName: string;
  roomType: FleetRoomType;
  objective: string;
  phaseLabel: string;
  freshnessState: "current" | "aging" | "stale";
  reviewState: "clear" | "pending" | "overdue";
  sourceState: "healthy" | "degraded" | "missing";
  portalState: "live" | "draft" | "stale" | "blocked";
  sourceHealth: FleetSourceHealth;
  sourceHealthSummary: string;
  clientActivitySummary: string;
  risk: "Low" | "Medium" | "High";
  nextIssue: string;
  outputFlags: OutputFlags;
  outputState: OutputState;
  recommendedAction: FleetRowAction;
  href: string;
  engagement: EngagementSummary;
};

export type FleetRoomType =
  | "sales"
  | "onboarding"
  | "engagement"
  | "renewal";

export type RoomTypeSummary = {
  roomType: FleetRoomType;
  label: string;
  activeCount: number;
  atRiskCount: number;
  readyCount: number;
  liveCount: number;
  triageCount: number;
  insight: string;
  href: string;
};

export type FleetSourceHealth =
  | "healthy"
  | "missing_crm_data"
  | "sync_delayed"
  | "no_source";

export type OutputState =
  | "at_risk"
  | "needs_update"
  | "ready"
  | "live";

export type OutputFlags = {
  isStale: boolean;
  hasDraftChanges: boolean;
  hasValidationErrors: boolean;
  hasValidationWarnings: boolean;
  hasBlockedSources: boolean;
  hasPendingCriticalReview: boolean;
};

export type EngagementOpsMode = "fix" | "review";

export type FleetRowAction =
  | "fix"
  | "review"
  | "publish"
  | "monitor";

export type RoomOperationalStatus = OutputState;

export type RoomPublishStatus =
  | "draft_only"
  | "draft_matches_live"
  | "ready_to_publish"
  | "published";

export type RoomTruthHealth =
  | "healthy"
  | "stale"
  | "missing_required_source"
  | "override_conflict"
  | "blocked";

export type IntakeMatchStatus = "matched" | "possible_duplicate" | "unmatched";

export type IntakeRequiredDataStatus = "complete" | "missing_required" | "blocked";

export type IntakeTriageStatus = "auto_routed" | "needs_triage" | "held" | "rejected";

export type IntakeResolution = "create_room" | "update_room" | "merge_candidate" | "hold" | "reject";

export type IntakeRecord = {
  id: string;
  source: string;
  sourceRecordId: string;
  roomType: FleetRoomType;
  clientName: string;
  title: string;
  normalizedPayload: Record<string, unknown>;
  identityMatch: string;
  matchStatus: IntakeMatchStatus;
  requiredDataStatus: IntakeRequiredDataStatus;
  triageStatus: IntakeTriageStatus;
  resolution: IntakeResolution;
  reason: string;
  updatedAt?: string | null;
};

export type RoomTypeDefinition = {
  id: FleetRoomType;
  label: string;
  fleetLabel: string;
  entersFrom: string;
  defaultObjective: string;
  requiredBeforeLive: string[];
  entryRules: string[];
  defaults: string[];
  automation: string[];
  exceptions: string[];
};

export type HomeReadModel = {
  mode: "setup" | "operational" | "degraded";
  readiness: WorkspaceReadinessSummary;
  actions: ActionRequiredSummary;
  bestNextMove: BestNextMove;
  outputSummary: {
    atRiskCount: number;
    needsUpdateCount: number;
    readyCount: number;
    liveCount: number;
  };
  roomTypeSummary: RoomTypeSummary[];
  currentSourceCount: number;
  activeCount: number;
  livePortalCount: number;
  draftPortalCount: number;
  blockedPortalCount: number;
  snapshotRows: FleetRow[];
  recentChanges: CriticalChangeItem[];
};
