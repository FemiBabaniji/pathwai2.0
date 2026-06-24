import type { SupabaseClient } from "@supabase/supabase-js";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import { loadAirtableFounderIntakeSummary } from "@/lib/accelerator/airtable-founder-intake-summary";
import {
  groupPersistedPortfolioProposalProjectionsByPortalId,
  loadPersistedPortfolioProposalProjectionsForPortals,
} from "@/lib/accelerator/background-jobs/proposal-projections";
import { loadAcceleratorPortalIntakeReviews } from "@/lib/accelerator/intake-review";
import { loadAcceleratorMentorAssignmentRecommendations } from "@/lib/accelerator/mentor-recommendations";
import {
  loadAcceleratorMentorWorkspaceAccessSummaries,
  loadTenantMentorRegistry,
} from "@/lib/accelerator/mentors";
import { buildOperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace/selectors";
import { loadPortalStateForViewer } from "@/lib/accelerator/portal-state-access";
import { loadPersistedOperatorAutomationRequests } from "@/lib/accelerator/rollout-experiments";
import { loadTenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import { buildRuntimeCacheKey, readThroughRuntimeCache } from "@/lib/server/runtime-cache";

const SETTINGS_PAGE_SEED_TTL_MS = 15 * 1000;

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function countRecordsNeedingAttention(records: readonly { status: string }[]) {
  return records.filter((record) => (
    record.status === "needs_attention"
    || record.status === "blocked"
    || record.status === "in_review"
  )).length;
}

export async function loadAcceleratorSettingsPageSeed(args: {
  db: SupabaseClient;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  tenantHostname?: string | null;
}) {
  return readThroughRuntimeCache(
    buildRuntimeCacheKey(["accelerator-settings-page-seed", args.tenantId]),
    SETTINGS_PAGE_SEED_TTL_MS,
    async () => {
      const index = await loadTenantPortfolioIndex({
        db: args.db,
        tenantId: args.tenantId,
        requireRawDataPack: false,
        skipSlowRuntimeBackfill: true,
      });

      if (!index) {
        throw new Error("Failed to load settings workspace tenant portfolio index");
      }

      const { data: portals, error: portalsError } = await args.db
        .from("engagements")
        .select("id, slug, name, updated_at, portal_state, portal_state_gated, share_token, share_token_expires_at, share_token_revoked_at")
        .eq("tenant_id", args.tenantId)
        .neq("phase", "archived")
        .order("updated_at", { ascending: false });

      if (portalsError) {
        throw new Error(portalsError.message || "Failed to load settings workspace portals");
      }

      const portalRows = ((portals ?? []) as Array<Record<string, unknown>>).map((portal) => ({
        id: String(portal.id),
        slug: readString(portal.slug) ?? String(portal.id),
        name: readString(portal.name),
        updatedAt: readString(portal.updated_at),
        portalState: loadPortalStateForViewer({
          portalState: portal.portal_state,
          portalStateGated: portal.portal_state_gated,
          viewer: {
            actorClass: "operator_owner",
          },
        }),
        shareToken: readString(portal.share_token),
        shareTokenExpiresAt: readString(portal.share_token_expires_at),
        shareTokenRevokedAt: readString(portal.share_token_revoked_at),
      }));
      const portalIds = portalRows.map((portal) => portal.id);

      const mentorRegistryPromise = loadTenantMentorRegistry({
        db: args.db,
        tenantId: args.tenantId,
      });

      const [
        proposalProjections,
        mentorRegistry,
        mentorAccess,
        intakeReviews,
        mentorRecommendations,
        automationRequests,
        adminSettings,
        airtableFounderIntake,
      ] = await Promise.all([
        loadPersistedPortfolioProposalProjectionsForPortals({
          db: args.db,
          tenantId: args.tenantId,
          portalIds,
        }),
        mentorRegistryPromise,
        mentorRegistryPromise.then((registry) => loadAcceleratorMentorWorkspaceAccessSummaries({
          db: args.db,
          tenantId: args.tenantId,
          registry,
        })),
        loadAcceleratorPortalIntakeReviews({
          db: args.db,
          tenantId: args.tenantId,
          portalIds,
        }),
        loadAcceleratorMentorAssignmentRecommendations({
          db: args.db,
          tenantId: args.tenantId,
          portalIds,
        }),
        loadPersistedOperatorAutomationRequests({
          db: args.db,
          tenantId: args.tenantId,
        }),
        loadAcceleratorAdminSettingsForTenant({
          db: args.db,
          tenantId: args.tenantId,
          tenantName: args.tenantName,
        }),
        loadAirtableFounderIntakeSummary({
          db: args.db,
          tenantId: args.tenantId,
          tenantSlug: args.tenantSlug,
          tenantHostname: args.tenantHostname ?? index.tenant.hostname,
        }),
      ]);
      const proposalProjectionsByPortalId = groupPersistedPortfolioProposalProjectionsByPortalId(proposalProjections);

      const snapshot = buildOperatorWorkspaceSnapshot({
        index,
        portals: portalRows.map((portal) => ({
          ...portal,
          proposalProjections: proposalProjectionsByPortalId.get(portal.id) ?? [],
        })),
        mentors: mentorRegistry.mentors,
        mentorAssignments: mentorRegistry.assignments,
        recommendations: [],
        insights: [],
        matchEdges: [],
        mentorMatches: [],
        automationRequests,
        intakeReviews,
        mentorRecommendations,
        founderCampaignTemplates: [],
        founderCampaignRuns: [],
        adminSettings,
      });

      const founderDetailByPortalId = new Map(snapshot.founderDetails.map((detail) => [detail.portalId, detail] as const));
      const founders = snapshot.records.map((record) => ({
        portalId: record.portalId,
        founderEmail: record.founderEmail,
        founderName: record.founderName,
        stage: founderDetailByPortalId.get(record.portalId)?.stage ?? null,
        startupName: record.startupName,
      }));

      return {
        airtableFounderIntake,
        founderDetails: snapshot.founderDetails.map((detail) => ({
          portalId: detail.portalId,
          portalSlug: detail.portalSlug,
          startupName: detail.startupName,
          founderName: detail.founderName,
          proposals: detail.proposals,
        })),
        founders,
        founderCount: snapshot.records.length,
        initialAssignments: snapshot.mentorAssignments,
        initialMentorAccess: mentorAccess,
        initialIntakeReviews: snapshot.intakeReviews,
        initialMentorRecommendations: snapshot.mentorAssignmentRecommendations,
        initialMentors: snapshot.mentors,
        recordsNeedingAttention: countRecordsNeedingAttention(snapshot.records),
        reviewTaskCount: snapshot.reviewTasks.length,
      };
    },
  );
}
