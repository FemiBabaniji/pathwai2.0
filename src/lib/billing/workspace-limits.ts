import { getEffectiveWorkspacePlan, getPlanLimits, isLimitExceeded } from "@/lib/billing/plans";
import {
  loadBillingSnapshotByTenantId,
  loadBillingSnapshotForWorkspaceOwner,
} from "@/lib/billing/subscriptions";
import { asAdminDb } from "@/lib/supabase/admin";
import { getWorkspaceAdminClient } from "@/lib/workspace-membership";

type QueryableSupabase = {
  from: (table: string) => {
    select: (..._args: unknown[]) => QueryChain;
  };
};

type MultiQueryResult = {
  data?: Record<string, unknown>[] | null;
  error?: unknown;
  count?: number | null;
};

type QueryChain = PromiseLike<MultiQueryResult> & {
  eq: (column: string, value: unknown) => QueryChain;
  neq: (column: string, value: unknown) => QueryChain;
  or: (filters: string) => QueryChain;
  in: (column: string, values: unknown[]) => QueryChain;
  maybeSingle: () => PromiseLike<{ data?: Record<string, unknown> | null; error?: unknown }>;
};

type CountChain = QueryChain;

export type WorkspaceUsage = {
  activeEngagements: number;
  connectedSources: number;
  teammates: number;
};

export function isWorkspaceUsageExemptSource(source: unknown) {
  if (typeof source !== "string") return false;
  const normalized = source.trim().toLowerCase();
  if (!normalized) return false;
  return normalized === "workspace_onboarding"
    || normalized === "coarray_owner_intake"
    || normalized.startsWith("hospitality_")
    || normalized.startsWith("tally:");
}

export async function getWorkspaceBillingSnapshot(
  supabase: QueryableSupabase,
  workspaceOwnerId: string,
  tenantId?: string | null,
) {
  const adminClient = await getWorkspaceAdminClient();
  const db = ((adminClient as unknown as QueryableSupabase | null) ?? supabase);
  const [billingSnapshot, workspaceSettings] = await Promise.all([
    tenantId
      ? loadBillingSnapshotByTenantId(asAdminDb(db), tenantId)
      : loadBillingSnapshotForWorkspaceOwner(asAdminDb(db), workspaceOwnerId),
    db
      .from("workspace_settings")
      .select("source_setup_engagement_id")
      .eq("user_id", workspaceOwnerId)
      .maybeSingle(),
  ]);

  if (workspaceSettings.error) {
    throw workspaceSettings.error;
  }

  const effectivePlan = getEffectiveWorkspacePlan({
    billingStatus: billingSnapshot.status,
    billingPlan: billingSnapshot.planCode,
    accessSuspendedAt: billingSnapshot.accessSuspendedAt,
  });

  return {
    billingStatus: billingSnapshot.status,
    billingPlan: billingSnapshot.planCode,
    effectivePlan,
    sourceSetupEngagementId: typeof workspaceSettings.data?.source_setup_engagement_id === "string"
      ? workspaceSettings.data.source_setup_engagement_id
      : null,
    limits: getPlanLimits(effectivePlan),
  };
}

async function countRows(chain: CountChain) {
  const result = await chain;
  if (result.error) {
    throw result.error;
  }
  return result.count ?? 0;
}

export async function getWorkspaceUsage(supabase: QueryableSupabase, workspaceOwnerId: string): Promise<WorkspaceUsage> {
  const adminClient = await getWorkspaceAdminClient();
  const db = ((adminClient as unknown as QueryableSupabase | null) ?? supabase);
  const { data: engagementRows, error: engagementError } = await db
    .from("engagements")
    .select("id, phase, source")
    .eq("owner_id", workspaceOwnerId);

  if (engagementError) {
    throw engagementError;
  }

  const normalizedEngagementRows = Array.isArray(engagementRows) ? engagementRows : [];
  const countedEngagements = normalizedEngagementRows.filter((row) => !isWorkspaceUsageExemptSource(row?.source));
  const activeEngagements = countedEngagements.filter((row) => row?.phase !== "archived").length;
  const engagementIds = countedEngagements
    .map((row) => (typeof row?.id === "string" ? row.id : null))
    .filter((id): id is string => Boolean(id));

  let connectedSources = 0;
  if (engagementIds.length > 0) {
    const integrationCountQuery = db
      .from("engagement_integrations")
      .select("id", { count: "exact", head: true })
      .eq("is_enabled", true)
      .or("lifecycle_state.eq.connected,settings->>connectionStatus.eq.connected");

    const integrationCount = integrationCountQuery.in("engagement_id", engagementIds);
    connectedSources = await countRows(integrationCount);
  }

  const teammateCountQuery = db
    .from("workspace_members")
    .select("user_id", { count: "exact", head: true })
    .eq("workspace_owner_id", workspaceOwnerId);
  const teammates = await countRows(teammateCountQuery);

  return {
    activeEngagements,
    connectedSources,
    teammates,
  };
}

export async function buildWorkspaceLimitState(
  supabase: QueryableSupabase,
  workspaceOwnerId: string,
  tenantId?: string | null,
) {
  const [billing, usage] = await Promise.all([
    getWorkspaceBillingSnapshot(supabase, workspaceOwnerId, tenantId),
    getWorkspaceUsage(supabase, workspaceOwnerId),
  ]);

  return {
    ...billing,
    usage,
  };
}

export async function enforceWorkspaceLimit(args: {
  supabase: QueryableSupabase;
  workspaceOwnerId?: string;
  userId?: string;
  tenantId?: string | null;
  key: keyof WorkspaceUsage;
  increment?: number;
}) {
  const workspaceOwnerId = args.workspaceOwnerId ?? args.userId;
  if (!workspaceOwnerId) {
    throw new Error("workspaceOwnerId is required");
  }

  const state = await buildWorkspaceLimitState(args.supabase, workspaceOwnerId, args.tenantId);
  const result = isLimitExceeded({
    plan: state.effectivePlan,
    key: args.key,
    current: state.usage[args.key],
    increment: args.increment,
  });

  return {
    ...state,
    check: result,
  };
}
