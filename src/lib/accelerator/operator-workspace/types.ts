import type { AnalyticsHealthDashboardSummary } from "@/lib/accelerator/analytics-health";
import type { AcceleratorRecordAggregateSnapshot } from "@/lib/accelerator/records/types";
import type {
  FounderHistoryRecentChange,
  FounderHistorySummary,
  FounderHistoryTimelineEntry,
} from "@/lib/accelerator/founder-history";
import type { AcceleratorPortalIntakeReviewRecord } from "@/lib/accelerator/intake-review";
import type { AcceleratorMentorAssignmentRecommendationRecord } from "@/lib/accelerator/mentor-recommendations";
import type {
  FounderNotificationCampaignAudience,
  FounderNotificationCampaignPurpose,
  FounderNotificationCampaignTarget,
} from "@/lib/accelerator/notifications/founder-campaigns";
import type { FounderCampaignConsoleData } from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import type {
  PortfolioEnrichmentProposal,
} from "@/lib/accelerator/portfolio/schema";
import type {
  TenantControllerInsight,
  TenantControllerRecommendation,
  TenantFounderMatchEdge,
  TenantMentorAvailability,
  TenantMentorMatchEdge,
  TenantPortfolioIndex,
  TenantPortfolioIndexRecord,
} from "@/lib/accelerator/tenant-controller/schema";
import type { OnboardingState } from "@/lib/tenant/onboarding";
import type {
  AutomationRuleTrigger,
  OperatorAutomationRule,
  OperatorAutomationRequestResolutionStatus,
  OperatorAutomationRequestStatus,
  TenantRolloutEvaluation,
  TenantRolloutHealthSummary,
} from "@/lib/accelerator/rollout-experiments";
import type { OperatorSystemConnectionSummary } from "@/lib/accelerator/system-connection";
import type {
  OperatorAttentionReason,
  OperatorAttentionSeverity,
  OperatorWorkspaceActivityEntry,
  OperatorWorkspaceRecord,
  OperatorWorkspaceStatus,
  OperatorWorkspaceWidgetHealth,
} from "@/lib/accelerator/operator-workspace/base-types";
export type {
  OperatorAttentionReason,
  OperatorAttentionReasonKind,
  OperatorAttentionSeverity,
  OperatorWorkspaceActivityEntry,
  OperatorWorkspaceRecord,
  OperatorWorkspaceStatus,
  OperatorWorkspaceWidgetHealth,
} from "@/lib/accelerator/operator-workspace/base-types";

export type OperatorWorkspaceFounderDetail = {
  portalId: string;
  portalSlug: string;
  portalShareToken: string | null;
  founderName: string | null;
  founderEmail: string | null;
  startupName: string;
  headline: string | null;
  stage: string | null;
  founderLocation: string | null;
  founderBio: string | null;
  readinessScore: number | null;
  readinessLabel: string | null;
  record: TenantPortfolioIndexRecord;
  recordSnapshot: AcceleratorRecordAggregateSnapshot | null;
  historySummary: FounderHistorySummary | null;
  recentChanges: readonly FounderHistoryRecentChange[];
  historyTimelinePreview: readonly FounderHistoryTimelineEntry[];
  historyDepthScore: number | null;
  attentionReasons: readonly OperatorAttentionReason[];
  widgetHealth: readonly OperatorWorkspaceWidgetHealth[];
  latestActivity: readonly OperatorWorkspaceActivityEntry[];
  proposals: readonly PortfolioEnrichmentProposal[];
  recommendations: readonly TenantControllerRecommendation[];
  insights: readonly TenantControllerInsight[];
  matchEdges: readonly TenantFounderMatchEdge[];
  mentorAssignments: readonly OperatorWorkspaceMentorAssignment[];
  mentorMatches: readonly OperatorWorkspaceFounderMentorMatch[];
};

export type OperatorWorkspaceMentor = {
  mentorId: string;
  tenantId: string;
  mentorName: string;
  headline: string | null;
  email: string | null;
  linkedinUrl: string | null;
  industries: readonly string[];
  expertise: readonly string[];
  strengths: readonly string[];
  topics: readonly string[];
  compatibleStages: readonly string[];
  availability: TenantMentorAvailability;
  capacity: number | null;
  notes: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  assignmentCount: number;
  assignedPortalIds: readonly string[];
};

export type OperatorWorkspaceMentorAssignment = {
  id: string;
  tenantId: string;
  mentorId: string;
  mentorName: string;
  portalId: string;
  startupName: string;
  founderName: string | null;
  notes: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type OperatorWorkspaceFounderMentorMatch = TenantMentorMatchEdge & {
  mentorName: string;
  assigned: boolean;
};

export type OperatorReviewTaskType =
  | "proposal_review"
  | "nudge_review"
  | "intake_review"
  | "mentor_assignment_review"
  | "campaign_review"
  | "match_review";

export type OperatorReviewTaskAutomationResolution = {
  status: OperatorAutomationRequestResolutionStatus;
  actorUserId: string | null;
  note: string | null;
  updatedAt: string | null;
  historyCount: number;
};

export type OperatorReviewTask = {
  id: string;
  portalId: string | null;
  type: OperatorReviewTaskType;
  title: string;
  summary: string;
  priority: OperatorAttentionSeverity;
  createdAt: string | null;
  proposalId?: string | null;
  intakeReviewId?: string | null;
  mentorRecommendationId?: string | null;
  automationRequestId?: string | null;
  automationStatus?: OperatorAutomationRequestStatus | null;
  automationTrigger?: AutomationRuleTrigger | null;
  automationRationale?: string | null;
  automationResolution?: OperatorReviewTaskAutomationResolution | null;
};

export type OperatorWorkspaceCampaignSegment = {
  purpose: FounderNotificationCampaignPurpose;
  audience: FounderNotificationCampaignAudience;
  title: string;
  targetCount: number;
  targetPortalIds: readonly string[];
  previewTargets: readonly FounderNotificationCampaignTarget[];
};

export type OperatorWorkspacePendingFounderResponse = {
  portalId: string;
  portalSlug: string;
  founderName: string | null;
  founderEmail: string | null;
  startupName: string;
  sentAt: string;
  requestId: string | null;
  requestLabel: string;
  campaignId: string | null;
  questionnaireId: string | null;
  purpose: FounderNotificationCampaignPurpose | null;
  channel: string | null;
  actionUrl: string | null;
};

export type OperatorWorkspaceTenantHealthStatus =
  | "healthy"
  | "needs_attention"
  | "blocked";

export type OperatorWorkspaceJobLagSummary = {
  status: OperatorWorkspaceTenantHealthStatus;
  pendingCount: number;
  overdueCount: number;
  processingCount: number;
  stuckCount: number;
  failedCount: number;
  deadLetterCount: number;
  maxLagMinutes: number | null;
  maxProcessingMinutes: number | null;
  oldestPendingJobName: string | null;
  oldestPendingScheduledFor: string | null;
  oldestStuckJobName: string | null;
  oldestLockedAt: string | null;
};

export type OperatorWorkspaceProjectionDriftSummary = {
  status: OperatorWorkspaceTenantHealthStatus;
  thresholdMinutes: number;
  projectionGeneratedAt: string | null;
  latestPublishedRuntimeUpdatedAt: string | null;
  gapMinutes: number | null;
  exceededThreshold: boolean;
  capabilityProjectionGeneratedAt: string | null;
  capabilityProjectionIndexGeneratedAt: string | null;
  capabilityProjectionLagMinutes: number | null;
  analyticsSnapshotGeneratedAt: string | null;
  analyticsSnapshotLagMinutes: number | null;
};

export type OperatorWorkspaceDocumentIndexHealthSummary = {
  status: OperatorWorkspaceTenantHealthStatus;
  totalCount: number;
  readyCount: number;
  pendingCount: number;
  processingCount: number;
  errorCount: number;
  unsupportedCount: number;
  stalledCount: number;
  latestProcessedAt: string | null;
  oldestOutstandingAt: string | null;
};

export type OperatorWorkspaceTenantHealthSummary = {
  generatedAt: string;
  overallStatus: OperatorWorkspaceTenantHealthStatus;
  jobLag: OperatorWorkspaceJobLagSummary;
  projectionDrift: OperatorWorkspaceProjectionDriftSummary;
  documentIndexing: OperatorWorkspaceDocumentIndexHealthSummary;
};

export type OperatorWorkspaceAirtableFounderIntakeSummary = {
  status: "live" | "ready" | "attention";
  webhookUrl: string;
  tenantSlug: string;
  secretConfigured: boolean;
  activeSourceCount: number;
  linkedPortalCount: number;
  baseCount: number;
  tableLabels: readonly string[];
  lastSeenAt: string | null;
  loadError: string | null;
};

export type AcceleratorOnboardingFounderRosterRecord = {
  portalId: string;
  founderName: string | null;
  founderEmail: string | null;
  startupName: string;
  stage: string | null;
  status: OperatorWorkspaceStatus;
  readinessLabel: string | null;
  assignmentCount: number;
  assignedMentorNames: readonly string[];
};

export type AcceleratorOnboardingSetupSnapshot = {
  founders: readonly AcceleratorOnboardingFounderRosterRecord[];
  mentors: readonly OperatorWorkspaceMentor[];
  mentorAssignments: readonly OperatorWorkspaceMentorAssignment[];
};

export type OperatorWorkspaceSnapshot = {
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  tenantHostname: string | null;
  productConfig: {
    presetKey: string;
    widgetSetKey: string;
    intakeMappingProfileKey: string;
    notificationPresetKey: string;
    publicRouteStyle: string;
  } | null;
  generatedAt: string | null;
  analyticsSummary: AnalyticsHealthDashboardSummary | null;
  onboardingState: OnboardingState | null;
  index: TenantPortfolioIndex;
  records: readonly OperatorWorkspaceRecord[];
  reviewTasks: readonly OperatorReviewTask[];
  resolvedReviewTasks: readonly OperatorReviewTask[];
  intakeReviews: readonly AcceleratorPortalIntakeReviewRecord[];
  mentorAssignmentRecommendations: readonly AcceleratorMentorAssignmentRecommendationRecord[];
  recommendations: readonly TenantControllerRecommendation[];
  insights: readonly TenantControllerInsight[];
  matchEdges: readonly TenantFounderMatchEdge[];
  mentors: readonly OperatorWorkspaceMentor[];
  mentorAssignments: readonly OperatorWorkspaceMentorAssignment[];
  mentorMatches: readonly OperatorWorkspaceFounderMentorMatch[];
  founderDetails: readonly OperatorWorkspaceFounderDetail[];
  campaignSegments: readonly OperatorWorkspaceCampaignSegment[];
  pendingFounderResponses?: readonly OperatorWorkspacePendingFounderResponse[];
  campaignStudio: FounderCampaignConsoleData;
  connectionSummary: OperatorSystemConnectionSummary | null;
  tenantHealthSummary?: OperatorWorkspaceTenantHealthSummary | null;
  rolloutSummary: {
    rollout: TenantRolloutEvaluation;
    automationRules: readonly OperatorAutomationRule[];
    health: TenantRolloutHealthSummary | null;
    airtableFounderIntake?: OperatorWorkspaceAirtableFounderIntakeSummary | null;
  } | null;
};
