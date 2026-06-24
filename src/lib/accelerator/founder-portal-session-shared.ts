import type {
  FounderQuestionnaireSubmissionLogEntry,
  PortfolioChangeTimelineItem,
  PortfolioContextSubmission,
  PortfolioContextVisibilityScope,
  PortfolioEnrichmentProposal,
  PortfolioFounderRequest,
  PortfolioFounderRequestPurpose,
  PortfolioFounderRequestStatus,
} from "@/lib/accelerator/portfolio/schema";
import type { FounderSystemConnectionSummary } from "@/lib/accelerator/system-connection";
import type { FounderEditableWidgetId, FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import type {
  NetworkingExperimentAssignment,
  NetworkingExperimentKey,
  NetworkingFeatureFlag,
  TenantRolloutState,
} from "@/lib/accelerator/rollout-experiments";
import type { AcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/types";
import type { AcceleratorPortalContext } from "@/lib/accelerator/update-packet/service";
import type { PortalRuntimeFamily } from "@/lib/portal/runtime-family";

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function normalizeEmail(value: unknown) {
  const email = readString(value);
  return email ? email.toLowerCase() : null;
}

export function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function addDaysIso(value: string, days: number) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

export function isFounderEditableWidgetId(value: unknown): value is FounderEditableWidgetId {
  return value === "founder_identity"
    || value === "metric_strip"
    || value === "founder_snapshot"
    || value === "venture_summary"
    || value === "program_goals"
    || value === "open_to"
    || value === "contact";
}

export type ParticipantMatchRow = { id: string; user_id?: string | null; email?: string | null; role?: string | null };
export type TenantMembershipRow = { role?: string | null };
export type TenantAccessRow = { owner_user_id?: string | null; status?: string | null };
export type FounderPortalEventRow = { id: string; eventType: string | null; payload: unknown; createdAt: string | null };
export type FounderRequestDescriptor = {
  purpose: PortfolioFounderRequestPurpose;
  title: string;
  description: string;
  suggestedKind: PortfolioContextSubmission["kind"];
  suggestedVisibilityScope: PortfolioContextVisibilityScope;
  dueInDays: number | null;
};

export type FounderPortalEditingSession = {
  canEdit: boolean;
  reason: string | null;
  founderClaimed: boolean;
  savedToAccount: boolean;
  emailMatchesFounder: boolean;
  founderEmail: string | null;
  currentUserEmail: string | null;
  profile: FounderProfileDraft | null;
  discordAgentConfig: AcceleratorDiscordAgentConfig;
  activeProposal: PortfolioEnrichmentProposal | null;
  activeContextSubmission: PortfolioContextSubmission | null;
  requestInbox: readonly PortfolioFounderRequest[];
  questionnaireSubmissionLog: readonly FounderQuestionnaireSubmissionLogEntry[];
  changeTimeline: readonly PortfolioChangeTimelineItem[];
  connection: FounderSystemConnectionSummary;
  rollout: {
    tenantRolloutState: TenantRolloutState;
    featureFlags: Record<NetworkingFeatureFlag, boolean>;
    experimentAssignments: Partial<Record<NetworkingExperimentKey, string>>;
    assignments: readonly NetworkingExperimentAssignment[];
  };
  context: AcceleratorPortalContext;
};

export type FounderPortalEditingSessionResult =
  | { ok: true; session: FounderPortalEditingSession }
  | {
      ok: false;
      status: number;
      error: string;
      code?: "wrong_runtime_family" | "not_found" | "gone";
      runtimeFamily?: PortalRuntimeFamily | null;
      canonicalPagePath?: string | null;
      canonicalApiPath?: string | null;
    };

export type FounderPortalActivitySnapshot = {
  events: readonly FounderPortalEventRow[];
  proposals: readonly PortfolioEnrichmentProposal[];
  submissions: readonly PortfolioContextSubmission[];
  activeProposal: PortfolioEnrichmentProposal | null;
  activeContextSubmission: PortfolioContextSubmission | null;
  requestInbox: readonly PortfolioFounderRequest[];
  questionnaireSubmissionLog: readonly FounderQuestionnaireSubmissionLogEntry[];
  changeTimeline: readonly PortfolioChangeTimelineItem[];
};

export type {
  AcceleratorPortalContext,
  FounderQuestionnaireSubmissionLogEntry,
  PortfolioChangeTimelineItem,
  PortfolioContextSubmission,
  PortfolioEnrichmentProposal,
  PortfolioFounderRequest,
  PortfolioFounderRequestStatus,
};
