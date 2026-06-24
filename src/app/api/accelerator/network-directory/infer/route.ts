import { after, NextRequest, NextResponse } from "next/server";
import { requireAcceleratorReadSlugRequestRole } from "@/lib/accelerator/access";
import { ANALYTICS_HEALTH_EVENT_TYPES } from "@/lib/accelerator/analytics-health";
import { buildHourlyRefreshBucket } from "@/lib/accelerator/analytics-health/utils";
import { requestAnalyticsHealthRefresh } from "@/lib/accelerator/background-jobs/request-analytics-health-refresh";
import { resolveAcceleratorDirectoryAccess } from "@/lib/accelerator/directory-access";
import { projectAcceleratorNetworkDirectoryMatchForClient } from "@/lib/accelerator/network-directory/client-payload";
import {
  loadAcceleratorNetworkDirectoryContext,
} from "@/lib/accelerator/network-directory/load";
import { buildDefaultDirectoryBrowsePageFromRecords, buildDirectoryResultPage } from "@/lib/accelerator/network-directory/results";
import { isDirectoryScope, isDirectorySearchMode } from "@/lib/accelerator/network-directory/search-state";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { resolveTenantBySlug } from "@/lib/tenant/resolve";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readLimit(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.max(1, Math.min(12, Math.round(value)));
}

function readPositiveInteger(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.max(1, Math.round(value));
}

async function recordSearchAnalyticsEvent(args: {
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
  tenantId: string;
  portalId: string | null;
  actorId: string | null;
  eventType: string;
  payload: Record<string, unknown>;
}) {
  if (!args.portalId) return;

  try {
    await args.db.rpc("insert_engagement_event", {
      p_engagement_id: args.portalId,
      p_event_type: args.eventType,
      p_payload: args.payload,
      p_actor_id: args.actorId,
      p_actor_type: args.actorId ? "user" : "system",
    });
  } catch (error) {
    console.error("[accelerator-network-directory] analytics event failed:", error);
  }

  await requestAnalyticsHealthRefresh({
    db: args.db,
    tenantId: args.tenantId,
    portalId: args.portalId,
    reason: args.eventType,
    triggerEventType: args.eventType,
    idempotencyKey: `accelerator.analytics-health.refresh:${args.tenantId}:match-usage:${buildHourlyRefreshBucket()}`,
  });
}

function scheduleAfterResponse(task: () => Promise<void>) {
  try {
    after(() => {
      void task().catch((error) => {
        console.error("[accelerator-network-directory] deferred work failed:", error);
      });
    });
  } catch {
    void task().catch((error) => {
      console.error("[accelerator-network-directory] deferred work failed:", error);
    });
  }
}

export async function POST(request: NextRequest) {
  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const tenantSlug = readString(body.tenantSlug);
  if (!tenantSlug) {
    return NextResponse.json({ error: "tenantSlug is required" }, { status: 400 });
  }

  const tenant = await resolveTenantBySlug(tenantSlug);
  if (!tenant) {
    return NextResponse.json({ error: "Directory tenant not found" }, { status: 404 });
  }
  const productConfig = await loadAcceleratorTenantProductConfig({
    db,
    tenantId: tenant.id,
  });
  if (!productConfig) {
    return NextResponse.json({ error: "Directory tenant is not configured" }, { status: 404 });
  }

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const auth = productConfig.directoryAccessPolicy === "tenant_members_only"
    ? await requireAcceleratorReadSlugRequestRole(request, tenantSlug)
    : null;
  if (auth && !auth.success) {
    return auth.response;
  }

  const sourcePortalSlug = readString(body.fromSlug);
  const accessPortalSlug = readString(body.accessPortalSlug) ?? sourcePortalSlug;
  let actorId = auth?.success ? auth.context.user.id : null;

  if (productConfig.directoryAccessPolicy === "member_or_portal_holder") {
    const supabase = await createClient(host);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const access = await resolveAcceleratorDirectoryAccess({
      db,
      tenant,
      productConfig,
      user: user ?? null,
      accessPortalSlug,
      token: readString(body.token),
      invite: readString(body.invite),
      host,
    });

    if (!access.ok) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }

    if (access.accessMode === "member") {
      actorId = user?.id ?? actorId;
    }
  }

  const context = await loadAcceleratorNetworkDirectoryContext({
    db,
    tenantSlug: auth?.success ? auth.context.tenant.slug : tenant.slug,
    fromSlug: sourcePortalSlug,
    tenant: auth?.success ? auth.context.tenant : tenant,
    productConfig,
    profileHydration: "lazy",
  });

  if (!context) {
    return NextResponse.json({ error: "Directory tenant not found" }, { status: 404 });
  }

  const query = readString(body.query) ?? "";
  const limit = readLimit(body.limit);
  const requestedPage = readPositiveInteger(body.page);
  const requestedPageSize = readPositiveInteger(body.pageSize);
  const requestedScope = readString(body.scope);
  const requestedSearchMode = readString(body.searchMode);
  const searchMode = isDirectorySearchMode(requestedSearchMode) ? requestedSearchMode : "ai";
  const scope = isDirectoryScope(requestedScope)
    ? requestedScope
    : ((query.length > 0 || context.data.sourceProfile) ? "smart" : "all");
  const sourcePortalId = context.data.sourceProfile?.id ?? null;
  const shouldUseDefaultBrowse = query.length === 0 && !sourcePortalId;

  if (shouldUseDefaultBrowse) {
    const browsePage = buildDefaultDirectoryBrowsePageFromRecords({
      records: context.visibleRecords,
      scope,
      page: requestedPage,
      pageSize: requestedPageSize ?? limit,
    });

    return NextResponse.json({
      currentPage: browsePage.currentPage,
      matches: browsePage.matches.map((match) => projectAcceleratorNetworkDirectoryMatchForClient(match)),
      mode: "rules",
      model: null,
      pageSize: browsePage.pageSize,
      provider: null,
      scope,
      scopeCounts: browsePage.scopeCounts,
      searchMode,
      summary: null,
      totalMatches: browsePage.totalMatches,
      totalPages: browsePage.totalPages,
    });
  }

  const tenantId = auth?.success ? auth.context.tenant.id : tenant.id;
  const [
    { loadTenantRolloutEvaluation },
    { loadCachedAcceleratorNetworkDirectoryProfiles },
    { buildAcceleratorNetworkDirectoryRuleMatches },
    { inferAcceleratorNetworkDirectoryMatches },
  ] = await Promise.all([
    import("@/lib/accelerator/rollout-experiments"),
    import("@/lib/accelerator/network-directory/load-cached-profiles"),
    import("@/lib/accelerator/network-directory/build-surface-matches"),
    import("@/lib/accelerator/network-directory/inference"),
  ]);
  const rollout = tenantId
    ? await loadTenantRolloutEvaluation({
        db,
        tenantId,
      })
    : null;
  const introRecommendationsEnabled = rollout?.features.founder_intro_recommendations.enabled ?? true;
  const aiSearchEnabled = rollout?.features.founder_ai_search.enabled ?? true;
  const shouldAllowContextMatches = introRecommendationsEnabled;
  const shouldAllowQuerySearch = query.length > 0;
  const shouldRunAiSearch = aiSearchEnabled && searchMode === "ai" && query.length > 0;
  const resultLimit = requestedPage || requestedPageSize ? null : limit;
  const hydratedProfiles = await loadCachedAcceleratorNetworkDirectoryProfiles({
    tenantSlug: auth?.success ? auth.context.tenant.slug : tenant.slug,
    fromSlug: sourcePortalSlug,
    records: context.visibleRecords,
  });
  const fallbackMatches = buildAcceleratorNetworkDirectoryRuleMatches({
    index: shouldAllowContextMatches ? context.index : null,
    profiles: hydratedProfiles,
    query: shouldAllowQuerySearch ? query : "",
    sourceProfile: shouldAllowContextMatches ? context.data.sourceProfile : null,
    settings: shouldAllowContextMatches ? context.settings : null,
    limit: resultLimit,
  });

  const result = shouldRunAiSearch
    ? await inferAcceleratorNetworkDirectoryMatches({
        tenantId,
        tenantName: auth?.success ? auth.context.tenant.name : tenant.name,
        profiles: hydratedProfiles,
        query,
        sourceProfile: shouldAllowContextMatches ? context.data.sourceProfile : null,
        limit: resultLimit,
        fallbackMatches,
      })
    : {
        matches: fallbackMatches,
        mode: "rules" as const,
        provider: null,
        model: null,
      };
  const pagedResult = buildDirectoryResultPage({
    matches: result.matches,
    scope,
    page: requestedPage,
    pageSize: requestedPageSize,
  });
  const shouldPageResponse = Boolean(requestedScope || requestedPage || requestedPageSize);
  const matchedPortalIds = result.matches.map((match) => match.profile.id);

  // Keep search interactions snappy; analytics writes can finish after the response.
  scheduleAfterResponse(async () => {
    const events = [
      recordSearchAnalyticsEvent({
        db,
        tenantId,
        portalId: sourcePortalId,
        actorId,
        eventType: ANALYTICS_HEALTH_EVENT_TYPES.NETWORK_DIRECTORY_MATCHES_VIEWED,
        payload: {
          sourcePortalId,
          query,
          limit,
          resultCount: result.matches.length,
          matchedPortalIds,
          surface: "accelerator_network_directory_infer",
          mode: result.mode,
        },
      }),
    ];

    if (query.length > 0) {
      events.push(recordSearchAnalyticsEvent({
        db,
        tenantId,
        portalId: sourcePortalId,
        actorId,
        eventType: ANALYTICS_HEALTH_EVENT_TYPES.NETWORK_DIRECTORY_SEARCH_EXECUTED,
        payload: {
          sourcePortalId,
          query,
          limit,
          resultCount: result.matches.length,
          matchedPortalIds,
          surface: "accelerator_network_directory_infer",
          mode: result.mode,
        },
      }));
    }

    await Promise.allSettled(events);
  });

  return NextResponse.json({
    ...result,
    currentPage: pagedResult.currentPage,
    matches: (shouldPageResponse ? pagedResult.matches : result.matches)
      .map((match) => projectAcceleratorNetworkDirectoryMatchForClient(match)),
    pageSize: pagedResult.pageSize,
    scope,
    scopeCounts: pagedResult.scopeCounts,
    searchMode,
    totalMatches: shouldPageResponse ? pagedResult.totalMatches : result.matches.length,
    totalPages: shouldPageResponse ? pagedResult.totalPages : 1,
  });
}
