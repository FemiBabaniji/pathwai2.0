import type { SupabaseClient } from "@supabase/supabase-js";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import { loadPersistedFounderHistoryProjections } from "@/lib/accelerator/background-jobs/founder-history-projections";
import { normalizeTenantVerticalPreset } from "@/lib/portal-vertical/types";
import {
  groupPersistedPortfolioProposalProjectionsByPortalId,
  loadPersistedPortfolioProposalProjectionsForPortals,
} from "@/lib/accelerator/background-jobs/proposal-projections";
import {
  buildStaleProfileSignals,
  persistStaleProfileSignals,
} from "@/lib/accelerator/background-jobs/stale-profile-signals";
import { buildTenantFounderMatchEdges } from "@/lib/accelerator/tenant-controller/build-founder-match-edges";
import { loadTenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import {
  buildAutomationLastTriggeredAtByDedupeKey,
  dispatchOperatorAutomationRequests,
  evaluateOperatorAutomationRules,
  filterAutomationRequestsForRollout,
  loadOperatorAutomationRules,
  loadPersistedOperatorAutomationRequests,
  loadTenantRolloutEvaluation,
} from "@/lib/accelerator/rollout-experiments";
import type { PortfolioEnrichmentProposal } from "@/lib/accelerator/portfolio/schema";
import { getTenantOnboardingState } from "@/lib/tenant/onboarding";
import type { QueueJobDefinition } from "@/lib/queue/types";

type TenantRow = {
  id: string;
  status?: string | null;
  metadata?: unknown;
};

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function isActiveAcceleratorTenant(row: TenantRow) {
  if (row.status === "suspended" || row.status === "archived") {
    return false;
  }

  return normalizeTenantVerticalPreset(asRecord(row.metadata).vertical) === "accelerator";
}

async function runTenantStaleProfileDetection(args: {
  db: SupabaseClient;
  tenantId: string;
  now: Date;
  reason?: string | null;
}) {
  const index = await loadTenantPortfolioIndex({
    db: args.db,
    tenantId: args.tenantId,
  });

  if (!index) {
    return {
      tenantId: args.tenantId,
      skipped: true,
      reason: "Tenant portfolio index was unavailable",
    };
  }

  const signals = buildStaleProfileSignals({
    index,
    now: args.now,
    generatedAt: args.now.toISOString(),
  });
  const adminSettings = await loadAcceleratorAdminSettingsForTenant({
    db: args.db,
    tenantId: args.tenantId,
    tenantName: index.tenant.name,
  });
  const persisted = await persistStaleProfileSignals({
    db: args.db,
    tenantId: args.tenantId,
    signals,
    reason: args.reason ?? null,
    triggerEventType: "tenant_controller_index_refresh_requested",
  });
  const portalIds = index.records.map((record) => record.portalId);
  const [
    proposalProjections,
    rollout,
    rules,
    priorRequests,
    onboardingState,
  ] = await Promise.all([
    loadPersistedPortfolioProposalProjectionsForPortals({
      db: args.db,
      tenantId: args.tenantId,
      portalIds,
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
    }).catch(() => null),
  ]);
  const proposalsByPortalId = new Map(
    Array.from(groupPersistedPortfolioProposalProjectionsByPortalId(proposalProjections).entries())
      .map(([portalId, projections]) => [portalId, projections.map((projection) => projection.proposal)] as const),
  ) as ReadonlyMap<string, readonly PortfolioEnrichmentProposal[]>;
  const founderHistoryByPortalId = new Map(
    (await loadPersistedFounderHistoryProjections({
      db: args.db,
      tenantId: args.tenantId,
    })).map((projection) => [projection.portalId, projection] as const),
  );
  const matchEdges = buildTenantFounderMatchEdges({
    index,
    founderHistoryByPortalId,
  });
  const automationRequests = filterAutomationRequestsForRollout({
    rollout,
    adminSettings,
    requests: evaluateOperatorAutomationRules({
      tenantId: args.tenantId,
      index,
      rules,
      staleSignals: signals,
      proposalsByPortalId,
      matchEdges,
      onboardingIncomplete: onboardingState ? !onboardingState.isComplete : false,
      lastTriggeredAtByRulePortalKey: buildAutomationLastTriggeredAtByDedupeKey(priorRequests),
      now: args.now,
    }),
  });
  const dispatchedAutomation = await dispatchOperatorAutomationRequests({
    db: args.db,
    index,
    requests: automationRequests,
    adminSettings,
    now: args.now,
  });

  return {
    tenantId: args.tenantId,
    signalCount: signals.length,
    staleCount: persisted.staleCount,
    currentCount: persisted.currentCount,
    generatedAt: persisted.generatedAt,
    automationRequestCount: dispatchedAutomation.requests.length,
    draftedCampaignCount: dispatchedAutomation.draftedCampaignCount,
    operatorTaskCount: dispatchedAutomation.operatorTaskCount,
  };
}

export const acceleratorStaleProfileDetectJob: QueueJobDefinition<"accelerator.stale-profile.detect"> = {
  jobName: "accelerator.stale-profile.detect",
  async handler({ db, job, now }) {
    const payload = job.payload;
    const scopedTenantId = payload.tenantId ?? job.tenantId ?? null;

    if (scopedTenantId) {
      return runTenantStaleProfileDetection({
        db,
        tenantId: scopedTenantId,
        now,
        reason: payload.reason ?? null,
      });
    }

    const { data, error } = await db
      .from("tenants")
      .select("id, status, metadata");

    if (error) {
      throw new Error(error.message || "Failed to load tenants for accelerator stale-profile detection");
    }

    const tenants = ((data ?? []) as TenantRow[])
      .filter(isActiveAcceleratorTenant)
      .sort((left, right) => left.id.localeCompare(right.id));
    const results = [];

    for (const tenant of tenants) {
      results.push(await runTenantStaleProfileDetection({
        db,
        tenantId: tenant.id,
        now,
        reason: payload.reason ?? "stale_profile_detect_cron",
      }));
    }

    return {
      tenantIds: results.map((result) => result.tenantId),
      staleCount: results.reduce((sum, result) => sum + (result.staleCount ?? 0), 0),
      currentCount: results.reduce((sum, result) => sum + (result.currentCount ?? 0), 0),
      processedTenants: results.length,
    };
  },
};
