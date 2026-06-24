import type { User, SupabaseClient } from "@supabase/supabase-js";
import { loadPersistedTenantAnalyticsHealthSnapshot } from "@/lib/accelerator/background-jobs/tenant-analytics-health-snapshots";
import { loadPersistedTenantCapabilityProjection } from "@/lib/accelerator/background-jobs/tenant-capability-projections";
import { buildFounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import {
  loadTenantRolloutEvaluation,
  resolveNetworkingExperimentAssignments,
  type NetworkingExperimentKey,
  type NetworkingFeatureFlag,
} from "@/lib/accelerator/rollout-experiments";
import { buildFounderJourneyAudits } from "@/lib/accelerator/system-connection";
import { isTenantDiscordConnectionReadyForGuild, loadTenantDiscordConnection } from "@/lib/accelerator/discord-agent/operator-connection";
import { applyDiscordRuntimeState } from "@/lib/accelerator/discord-agent/published-config";
import { resolveAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/schema";
import { loadAcceleratorPortalContext } from "@/lib/accelerator/update-packet/service";
import { resolveAcceleratorPortalAccessBySlug } from "@/lib/portal/accelerator-access";
import type { PortalRuntimeFamily } from "@/lib/portal/runtime-family";
import { asAdminDb } from "@/lib/supabase/admin";
import { buildEditingReason, loadOperatorCanEdit, loadParticipantMatch } from "./founder-portal-session-access";
import { loadFounderPortalActivitySnapshot } from "./founder-portal-session-activity";
import { normalizeConnectionEventRows, readPrimaryGapFromRenderModel } from "./founder-portal-session-connection";
import { normalizeEmail, readString, type FounderPortalEditingSessionResult } from "./founder-portal-session-shared";

async function loadEditingDependencies(args: {
  db: SupabaseClient;
  tenantId: string;
  portalId: string;
  founderUserId: string | null | undefined;
  context: NonNullable<Awaited<ReturnType<typeof loadAcceleratorPortalContext>>>;
}) {
  const rolloutEvaluation = await loadTenantRolloutEvaluation({ db: args.db, tenantId: args.tenantId });
  const rolloutAssignments = resolveNetworkingExperimentAssignments({ rollout: rolloutEvaluation, tenantId: args.tenantId, founderId: args.founderUserId ?? null, portalId: args.portalId });
  const [activitySnapshot, capabilityProjection, analyticsSnapshot] = await Promise.all([
    loadFounderPortalActivitySnapshot({ db: args.db, context: args.context, portalId: args.portalId }),
    loadPersistedTenantCapabilityProjection({ db: args.db, tenantId: args.tenantId }),
    loadPersistedTenantAnalyticsHealthSnapshot({ db: args.db, tenantId: args.tenantId }),
  ]);
  return { rolloutEvaluation, rolloutAssignments, activitySnapshot, capabilityProjection, analyticsSnapshot };
}

function buildFounderPortalConnection(args: {
  canEdit: boolean;
  user: User | null;
  savedToAccount: boolean;
  emailMatchesFounder: boolean;
  context: NonNullable<Awaited<ReturnType<typeof loadAcceleratorPortalContext>>>;
  rolloutEvaluation: Awaited<ReturnType<typeof loadTenantRolloutEvaluation>>;
  capabilityProjection: Awaited<ReturnType<typeof loadPersistedTenantCapabilityProjection>>;
  analyticsSnapshot: Awaited<ReturnType<typeof loadPersistedTenantAnalyticsHealthSnapshot>>;
  connectionEvents: ReturnType<typeof normalizeConnectionEventRows>;
  submissionsCount: number;
  activeProposalStatus: string | null;
  portalId: string;
}) {
  const latestMeaningfulUpdateAt = args.connectionEvents
    .filter((event) => event.eventType === "founder_context_submitted" || event.eventType === "founder_questionnaire_submitted" || event.eventType === "founder_ai_enrichment_confirmed" || event.eventType === "founder_portal_updated")
    .map((event) => event.createdAt ?? null)
    .filter((value): value is string => Boolean(value))
    .sort((left, right) => new Date(right).getTime() - new Date(left).getTime())[0] ?? null;
  const analyticsProfile = args.analyticsSnapshot?.founderProfiles.find((profile) => profile.portalId === args.portalId) ?? null;
  const currentMatchCount = args.capabilityProjection ? args.capabilityProjection.matchEdges.filter((edge) => edge.sourcePortalId === args.portalId).length : null;
  const primaryGap = readPrimaryGapFromRenderModel({ context: args.context });
  return buildFounderJourneyAudits({
    canEdit: args.canEdit,
    editReason: args.canEdit ? null : buildEditingReason({ user: args.user, savedToAccount: args.savedToAccount, emailMatchesFounder: args.emailMatchesFounder }),
    founderClaimed: args.context.claimState.founderClaimed,
    activeProposalStatus: args.activeProposalStatus,
    hasContextSubmission: args.submissionsCount > 0,
    events: args.connectionEvents,
    currentMatchCount,
    capabilityGeneratedAt: args.capabilityProjection?.generatedAt ?? null,
    indexGeneratedAt: args.capabilityProjection?.indexGeneratedAt ?? null,
    latestMeaningfulUpdateAt,
    rolloutState: args.rolloutEvaluation.rolloutState,
    featureFlags: Object.fromEntries(Object.entries(args.rolloutEvaluation.features).map(([key, evaluation]) => [key, evaluation.enabled])) as Partial<Record<NetworkingFeatureFlag, boolean>>,
    primaryGap: primaryGap ? { widgetId: primaryGap.widgetId, reason: primaryGap.reason, suggestedAction: primaryGap.suggestedAction } : null,
    analyticsProfile: analyticsProfile ? { strongNetworkingProfile: analyticsProfile.strongNetworkingProfile, lowSignal: analyticsProfile.lowSignal, stale: analyticsProfile.stale } : null,
    hasProductConfig: Boolean((args.context.snapshot as { template?: { productConfig?: unknown } }).template?.productConfig),
  });
}

function buildRolloutState(args: {
  rolloutEvaluation: Awaited<ReturnType<typeof loadTenantRolloutEvaluation>>;
  rolloutAssignments: Awaited<ReturnType<typeof resolveNetworkingExperimentAssignments>>;
}) {
  return {
    tenantRolloutState: args.rolloutEvaluation.rolloutState,
    featureFlags: Object.fromEntries(Object.entries(args.rolloutEvaluation.features).map(([key, evaluation]) => [key, evaluation.enabled])) as Record<NetworkingFeatureFlag, boolean>,
    experimentAssignments: Object.fromEntries(args.rolloutAssignments.map((assignment) => [assignment.experimentKey, assignment.variant])) as Partial<Record<NetworkingExperimentKey, string>>,
    assignments: args.rolloutAssignments,
  };
}

export async function loadFounderPortalEditingSession(args: {
  db: SupabaseClient;
  slug: string;
  token?: string | null;
  invite?: string | null;
  host?: string | null;
  user: User | null;
  runtimeFamily?: Extract<PortalRuntimeFamily, "accelerator" | "immigration">;
}): Promise<FounderPortalEditingSessionResult> {
  const access = await resolveAcceleratorPortalAccessBySlug({ slug: args.slug, token: args.token ?? null, inviteToken: args.invite ?? null, hostname: args.host ?? null, expectedRuntimeFamily: args.runtimeFamily ?? "accelerator" });
  if (!access.ok) {
    return { ok: false, status: access.status, error: access.error, code: access.code, runtimeFamily: access.runtimeFamily ?? null, canonicalPagePath: access.canonicalPagePath ?? null, canonicalApiPath: access.canonicalApiPath ?? null };
  }
  const tenantId = readString(access.engagement.tenant_id);
  if (!tenantId) return { ok: false, status: 500, error: "Portal tenant could not be resolved" };
  const context = await loadAcceleratorPortalContext({ db: args.db, tenantId, portalId: access.engagement.id, viewer: { actorClass: "founder" } });
  if (!context) return { ok: false, status: 404, error: "Accelerator portal not found" };

  const participant = await loadParticipantMatch({ db: args.db, engagementId: access.engagement.id, user: args.user });
  const founderEmail = normalizeEmail(context.snapshot.acceleratorDataPack.founder.email);
  const currentUserEmail = normalizeEmail(args.user?.email);
  const savedToAccount = Boolean(participant?.user_id && args.user?.id && participant.user_id === args.user.id);
  const emailMatchesFounder = Boolean(founderEmail && currentUserEmail && founderEmail === currentUserEmail);
  const claimedByCurrentUser = Boolean(args.user?.id && context.claimState.claimantUserId === args.user.id);
  const operatorCanEdit = access.accessMode === "tenant_member" || await loadOperatorCanEdit({ db: args.db, tenantId, userId: args.user?.id });
  const canEdit = Boolean(operatorCanEdit || (args.user && savedToAccount && emailMatchesFounder && claimedByCurrentUser));
  const { rolloutEvaluation, rolloutAssignments, activitySnapshot, capabilityProjection, analyticsSnapshot } = await loadEditingDependencies({
    db: args.db,
    tenantId,
    portalId: access.engagement.id,
    founderUserId: args.user?.id,
    context,
  });
  const { events: rawEventRows, submissions, activeProposal, activeContextSubmission, requestInbox, questionnaireSubmissionLog, changeTimeline } = activitySnapshot;
  const connection = buildFounderPortalConnection({
    canEdit,
    user: args.user,
    savedToAccount,
    emailMatchesFounder,
    context,
    rolloutEvaluation,
    capabilityProjection,
    analyticsSnapshot,
    connectionEvents: normalizeConnectionEventRows(rawEventRows),
    submissionsCount: submissions.length,
    activeProposalStatus: activeProposal?.status ?? null,
    portalId: access.engagement.id,
  });
  const persistedDiscordAgentConfig = resolveAcceleratorDiscordAgentConfig(context.portal.portal_state ?? context.snapshot);
  const tenantDiscordConnection = await loadTenantDiscordConnection({ db: asAdminDb(args.db), tenantId });
  const discordAgentConfig = applyDiscordRuntimeState({
    config: persistedDiscordAgentConfig,
    operatorConnectionReady: isTenantDiscordConnectionReadyForGuild({ summary: tenantDiscordConnection?.summary ?? null, guildId: persistedDiscordAgentConfig.guildId ?? tenantDiscordConnection?.summary.selectedGuildId ?? null }),
  });

  return {
    ok: true,
    session: {
      canEdit,
      reason: canEdit ? null : buildEditingReason({ user: args.user, savedToAccount, emailMatchesFounder }),
      founderClaimed: context.claimState.founderClaimed,
      savedToAccount,
      emailMatchesFounder,
      founderEmail,
      currentUserEmail,
      profile: canEdit ? buildFounderProfileDraft(context.snapshot.acceleratorDataPack) : null,
      discordAgentConfig,
      activeProposal,
      activeContextSubmission,
      requestInbox,
      questionnaireSubmissionLog,
      changeTimeline,
      connection,
      rollout: buildRolloutState({ rolloutEvaluation, rolloutAssignments }),
      context,
    },
  };
}
