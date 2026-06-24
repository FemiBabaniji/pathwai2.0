import type { SupabaseClient } from "@supabase/supabase-js";
import { loadAirtableFounderIntakeSummary } from "@/lib/accelerator/airtable-founder-intake-summary";
import { loadPersistedFounderHistoryProjections } from "@/lib/accelerator/background-jobs/founder-history-projections";
import { loadPersistedPortfolioProposalProjectionsForPortals } from "@/lib/accelerator/background-jobs/proposal-projections";
import { loadPersistedStaleProfileSignals } from "@/lib/accelerator/background-jobs/stale-profile-signals";
import { loadPersistedTenantAnalyticsHealthSnapshot } from "@/lib/accelerator/background-jobs/tenant-analytics-health-snapshots";
import { loadPersistedTenantCapabilityProjection } from "@/lib/accelerator/background-jobs/tenant-capability-projections";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import { loadAcceleratorPortalIntakeReviews } from "@/lib/accelerator/intake-review";
import { loadTenantMentorRegistry } from "@/lib/accelerator/mentors";
import { loadAcceleratorMentorAssignmentRecommendations } from "@/lib/accelerator/mentor-recommendations";
import {
  loadFounderNotificationCampaignRunSummaries,
} from "@/lib/accelerator/notifications/founder-campaign-records";
import {
  loadFounderNotificationCampaignTemplates,
} from "@/lib/accelerator/notifications/founder-campaign-templates";
import { loadAcceleratorRecordSnapshotsForTenant } from "@/lib/accelerator/records/service";
import {
  resolveAcceleratorNotificationPresetFromConfig,
} from "@/lib/accelerator/productization";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import {
  loadOperatorAutomationRules,
  loadPersistedOperatorAutomationRequests,
  loadTenantRolloutEvaluation,
} from "@/lib/accelerator/rollout-experiments";
import { getTenantOnboardingState } from "@/lib/tenant/onboarding";

export async function loadOperatorWorkspaceSnapshotDependencies(args: {
  db: SupabaseClient;
  tenantId: string;
  tenant: {
    id: string;
    name: string;
    slug?: string | null;
    hostname?: string | null;
  };
  portalIds: readonly string[];
}) {
  const [
    proposalProjections,
    founderHistoryProjections,
    staleSignals,
    capabilityProjection,
    analyticsSnapshot,
    rollout,
    automationRules,
    automationRequests,
    onboardingState,
    productConfig,
    airtableFounderIntake,
    mentorRegistry,
    recordSnapshots,
    intakeReviews,
    mentorRecommendations,
    founderCampaignTemplates,
    founderCampaignRuns,
    adminSettings,
  ] = await Promise.all([
    loadPersistedPortfolioProposalProjectionsForPortals({
      db: args.db,
      tenantId: args.tenantId,
      portalIds: args.portalIds,
    }),
    loadPersistedFounderHistoryProjections({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadPersistedStaleProfileSignals({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadPersistedTenantCapabilityProjection({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadPersistedTenantAnalyticsHealthSnapshot({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadTenantRolloutEvaluation({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadOperatorAutomationRules({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadPersistedOperatorAutomationRequests({
      db: args.db,
      tenantId: args.tenantId,
    }),
    getTenantOnboardingState(args.db, {
      tenantId: args.tenantId,
    }),
    loadAcceleratorTenantProductConfig({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadAirtableFounderIntakeSummary({
      db: args.db,
      tenantId: args.tenantId,
      tenantSlug: args.tenant.slug,
      tenantHostname: args.tenant.hostname,
    }),
    loadTenantMentorRegistry({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadAcceleratorRecordSnapshotsForTenant({
      db: args.db,
      tenantId: args.tenantId,
    }).catch(() => []),
    loadAcceleratorPortalIntakeReviews({
      db: args.db,
      tenantId: args.tenantId,
      portalIds: args.portalIds,
    }),
    loadAcceleratorMentorAssignmentRecommendations({
      db: args.db,
      tenantId: args.tenantId,
      portalIds: args.portalIds,
    }),
    loadFounderNotificationCampaignTemplates({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadFounderNotificationCampaignRunSummaries({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadAcceleratorAdminSettingsForTenant({
      db: args.db,
      tenantId: args.tenant.id,
      tenantName: args.tenant.name,
    }),
  ]);

  return {
    adminSettings,
    airtableFounderIntake,
    analyticsSnapshot,
    automationRequests,
    automationRules,
    capabilityProjection,
    founderCampaignRuns,
    founderCampaignTemplates,
    founderHistoryProjections,
    intakeReviews,
    mentorRecommendations,
    mentorRegistry,
    notificationPreset: productConfig
      ? resolveAcceleratorNotificationPresetFromConfig(productConfig)
      : null,
    onboardingState,
    productConfig,
    proposalProjections,
    recordSnapshots,
    rollout,
    staleSignals,
  };
}
