import { NextRequest, NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { getPortalServiceRoleDb, type PortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import { createClient } from "@/lib/supabase/server";

type SessionResult<TFeedback, TSessionContext extends {
  portal: {
    id: string;
    tenant_id?: string | null;
    name: string;
  };
  snapshot: {
    portfolioState?: {
      matchFeedback?: readonly TFeedback[] | null;
    } | null;
  };
}> =
  | {
      ok: false;
      error: string;
      status: number;
    }
  | {
      ok: true;
      session: {
        founderClaimed: boolean;
        connection: unknown;
        context: TSessionContext;
      };
    };

type RolloutEvaluation = {
  features: {
    founder_intro_recommendations: {
      enabled: boolean;
    };
    founder_ai_search: {
      enabled: boolean;
    };
  };
};

type FounderNetworkRouteAdapter<
  TFeedback,
  TSessionContext extends {
    portal: {
      id: string;
      tenant_id?: string | null;
      name: string;
    };
    snapshot: {
      portfolioState?: {
        matchFeedback?: readonly TFeedback[] | null;
      } | null;
    };
  },
  TTenantIndexRecord extends {
    tenantId: string;
    portalId: string;
    portalSlug: string | null;
    founderName: string | null;
    startupName: string;
  },
  TTenantIndex extends {
    tenant: {
      name: string;
    };
    records: readonly TTenantIndexRecord[];
  },
  TMatch extends {
    id: string;
  },
  TSettings = unknown,
  TMatchEdges = readonly unknown[],
  TCapabilityProjection extends {
    matchEdges?: TMatchEdges | null;
  } | null = {
    matchEdges?: TMatchEdges | null;
  } | null,
  TRollout extends RolloutEvaluation = RolloutEvaluation,
  TFounderNetworkQueryResult extends {
    matches: readonly TMatch[];
    mode?: string | null;
    provider?: string | null;
    model?: string | null;
  } | null = {
    matches: readonly TMatch[];
    mode?: string | null;
    provider?: string | null;
    model?: string | null;
  } | null,
> = {
  analyticsEventTypes: {
    FOUNDER_NETWORK_MATCHES_VIEWED: string;
    FOUNDER_NETWORK_QUERY_EXECUTED: string;
  };
  analyticsRefreshKeyPrefix: string;
  buildFounderNetworkMatches: (args: {
    current: TTenantIndexRecord;
    candidates: readonly TTenantIndexRecord[];
    feedback: readonly TFeedback[];
    settings: TSettings;
  }) => readonly TMatch[];
  buildFounderNetworkMatchesForPortal: (args: {
    sourcePortalId: string;
    index: TTenantIndex;
    edges: TMatchEdges | null | undefined;
    feedback: readonly TFeedback[];
    settings: TSettings;
  }) => readonly TMatch[];
  composeFounderNetworkAnswer: (args: {
    founderName: string;
    message: string | null;
    matches: readonly TMatch[];
  }) => string;
  inferFounderNetworkMatches: (args: {
    tenantId: string;
    tenantName: string;
    sourcePortalId: string;
    query: string;
    index: TTenantIndex;
    feedback: readonly TFeedback[];
    settings: TSettings;
    limit: number;
  }) => Promise<TFounderNetworkQueryResult>;
  loadFounderPortalEditingSession: (args: {
    db: PortalServiceRoleDb;
    slug: string;
    user: User | null;
    token: string | null;
    invite: string | null;
    host: string | null;
  }) => Promise<SessionResult<TFeedback, TSessionContext>>;
  loadTenantRolloutEvaluation: (args: {
    db: PortalServiceRoleDb;
    tenantId: string;
  }) => Promise<TRollout>;
  buildTenantPortfolioIndexRecord: (args: {
    tenantId: string;
    portalId: string;
    portalSlug: string;
    portalName: string;
    snapshot: TSessionContext["snapshot"];
    founderClaimed: boolean;
  }) => TTenantIndexRecord;
  loadTenantPortfolioIndex: (args: {
    db: PortalServiceRoleDb;
    tenantId: string;
  }) => Promise<TTenantIndex | null>;
  loadPersistedTenantCapabilityProjection: (args: {
    db: PortalServiceRoleDb;
    tenantId: string;
  }) => Promise<TCapabilityProjection>;
  loadAcceleratorAdminSettingsForTenant: (args: {
    db: PortalServiceRoleDb;
    tenantId: string;
    tenantName: string;
  }) => Promise<TSettings>;
  requestAnalyticsHealthRefresh: (args: {
    db: PortalServiceRoleDb;
    tenantId: string;
    portalId: string;
    reason: string;
    triggerEventType: string;
    idempotencyKey: string;
  }) => Promise<unknown>;
};

type Params = {
  params: Promise<{ slug: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function buildRouteParams(request: NextRequest, body?: Record<string, unknown>) {
  return {
    token: readString(body?.token) ?? readString(request.nextUrl.searchParams.get("token")),
    invite: readString(body?.invite) ?? readString(request.nextUrl.searchParams.get("invite")),
    host: request.headers.get("x-forwarded-host") || request.headers.get("host"),
  };
}

function buildHourlyRefreshBucket() {
  return new Date().toISOString().slice(0, 13);
}

export function createFounderNetworkRouteHandlers<
  TFeedback,
  TSessionContext extends {
    portal: {
      id: string;
      tenant_id?: string | null;
      name: string;
    };
    snapshot: {
      portfolioState?: {
        matchFeedback?: readonly TFeedback[] | null;
      } | null;
    };
  },
  TTenantIndexRecord extends {
    tenantId: string;
    portalId: string;
    portalSlug: string | null;
    founderName: string | null;
    startupName: string;
  },
  TTenantIndex extends {
    tenant: {
      name: string;
    };
    records: readonly TTenantIndexRecord[];
  },
  TMatch extends {
    id: string;
  },
  TSettings = unknown,
  TMatchEdges = readonly unknown[],
  TCapabilityProjection extends {
    matchEdges?: TMatchEdges | null;
  } | null = {
    matchEdges?: TMatchEdges | null;
  } | null,
  TRollout extends RolloutEvaluation = RolloutEvaluation,
  TFounderNetworkQueryResult extends {
    matches: readonly TMatch[];
    mode?: string | null;
    provider?: string | null;
    model?: string | null;
  } | null = {
    matches: readonly TMatch[];
    mode?: string | null;
    provider?: string | null;
    model?: string | null;
  } | null,
>(
  adapters: FounderNetworkRouteAdapter<
    TFeedback,
    TSessionContext,
    TTenantIndexRecord,
    TTenantIndex,
    TMatch,
    TSettings,
    TMatchEdges,
    TCapabilityProjection,
    TRollout,
    TFounderNetworkQueryResult
  >,
) {
  async function loadMatches(args: {
    request: NextRequest;
    slug: string;
    body?: Record<string, unknown>;
  }) {
    const db = getPortalServiceRoleDb();
    if (!db) {
      return { error: "Database not configured", status: 500 as const };
    }

    const supabase = await createClient(args.request.headers.get("host"));
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const sessionResult = await adapters.loadFounderPortalEditingSession({
      db,
      slug: args.slug,
      user: user ?? null,
      ...buildRouteParams(args.request, args.body),
    });

    if (!sessionResult.ok) {
      return { error: sessionResult.error, status: sessionResult.status };
    }

    const context = sessionResult.session.context;
    const tenantId = readString(context.portal.tenant_id);
    if (!tenantId) {
      return { error: "Portal tenant could not be resolved", status: 500 as const };
    }

    const index = await adapters.loadTenantPortfolioIndex({
      db,
      tenantId,
    });

    if (!index) {
      return { error: "Failed to load founder network", status: 500 as const };
    }

    const capabilityProjection = await adapters.loadPersistedTenantCapabilityProjection({
      db,
      tenantId,
    });
    const rollout = await adapters.loadTenantRolloutEvaluation({
      db,
      tenantId,
    });
    const settings = await adapters.loadAcceleratorAdminSettingsForTenant({
      db,
      tenantId,
      tenantName: index.tenant.name,
    });

    const currentRecord = index.records.find((record) => record.portalId === context.portal.id)
      ?? adapters.buildTenantPortfolioIndexRecord({
        tenantId,
        portalId: context.portal.id,
        portalSlug: args.slug,
        portalName: context.portal.name,
        snapshot: context.snapshot,
        founderClaimed: sessionResult.session.founderClaimed,
      });

    const matchFeedback: readonly TFeedback[] = context.snapshot.portfolioState?.matchFeedback ?? [];
    const matches = rollout.features.founder_intro_recommendations.enabled
      ? index.records.some((record) => record.portalId === context.portal.id)
        ? adapters.buildFounderNetworkMatchesForPortal({
            sourcePortalId: context.portal.id,
            index,
            edges: capabilityProjection?.matchEdges,
            feedback: matchFeedback,
            settings,
          })
        : adapters.buildFounderNetworkMatches({
            current: currentRecord,
            candidates: index.records,
            feedback: matchFeedback,
            settings,
          })
      : [];

    return {
      status: 200 as const,
      db,
      index,
      connection: sessionResult.session.connection,
      currentRecord,
      currentFounderName: currentRecord.founderName ?? "Founder",
      matchFeedback,
      matches,
      settings,
      rollout,
      actorId: user?.id ?? null,
    };
  }

  async function recordFounderNetworkAnalytics(args: {
    db: PortalServiceRoleDb;
    tenantId: string;
    portalId: string;
    actorId: string | null;
    eventType: string;
    payload: Record<string, unknown>;
  }) {
    try {
      await args.db.rpc("insert_engagement_event", {
        p_engagement_id: args.portalId,
        p_event_type: args.eventType,
        p_payload: args.payload,
        p_actor_id: args.actorId,
        p_actor_type: args.actorId ? "user" : "system",
      });
    } catch (error) {
      console.error("[founder-network] analytics event failed:", error);
    }

    await adapters.requestAnalyticsHealthRefresh({
      db: args.db,
      tenantId: args.tenantId,
      portalId: args.portalId,
      reason: args.eventType,
      triggerEventType: args.eventType,
      idempotencyKey: `${adapters.analyticsRefreshKeyPrefix}:${args.tenantId}:founder-network:${buildHourlyRefreshBucket()}`,
    });
  }

  async function GET(request: NextRequest, { params }: Params) {
    const { slug } = await params;
    const result = await loadMatches({ request, slug });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    await recordFounderNetworkAnalytics({
      db: result.db,
      tenantId: result.currentRecord.tenantId,
      portalId: result.currentRecord.portalId,
      actorId: result.actorId,
      eventType: adapters.analyticsEventTypes.FOUNDER_NETWORK_MATCHES_VIEWED,
      payload: {
        sourcePortalId: result.currentRecord.portalId,
        resultCount: result.matches.length,
        matchedPortalIds: result.matches.map((match) => match.id),
        surface: "founder_network_get",
        mode: "rules",
      },
    });

    return NextResponse.json({
      matches: result.matches,
      disabled: !result.rollout.features.founder_intro_recommendations.enabled,
      connection: result.connection,
    });
  }

  async function POST(request: NextRequest, { params }: Params) {
    const { slug } = await params;
    let body: Record<string, unknown> = {};

    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      body = {};
    }

    const result = await loadMatches({ request, slug, body });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    const message = readString(body.message);
    const queryResult = message && result.rollout.features.founder_ai_search.enabled
      ? await adapters.inferFounderNetworkMatches({
          tenantId: result.currentRecord.tenantId,
          tenantName: result.index.tenant.name,
          sourcePortalId: result.currentRecord.portalId,
          query: message,
          index: result.index,
          feedback: result.matchFeedback,
          settings: result.settings,
          limit: result.matches.length || 6,
        })
      : null;
    const matches = queryResult?.matches ?? result.matches;

    if (message) {
      await recordFounderNetworkAnalytics({
        db: result.db,
        tenantId: result.currentRecord.tenantId,
        portalId: result.currentRecord.portalId,
        actorId: result.actorId,
        eventType: adapters.analyticsEventTypes.FOUNDER_NETWORK_QUERY_EXECUTED,
        payload: {
          sourcePortalId: result.currentRecord.portalId,
          query: message,
          resultCount: matches.length,
          matchedPortalIds: matches.map((match) => match.id),
          surface: "founder_network_post",
          mode: queryResult?.mode ?? "rules",
        },
      });
    }

    await recordFounderNetworkAnalytics({
      db: result.db,
      tenantId: result.currentRecord.tenantId,
      portalId: result.currentRecord.portalId,
      actorId: result.actorId,
      eventType: adapters.analyticsEventTypes.FOUNDER_NETWORK_MATCHES_VIEWED,
      payload: {
        sourcePortalId: result.currentRecord.portalId,
        query: message,
        resultCount: matches.length,
        matchedPortalIds: matches.map((match) => match.id),
        surface: "founder_network_post",
        mode: queryResult?.mode ?? "rules",
      },
    });

    return NextResponse.json({
      answer: adapters.composeFounderNetworkAnswer({
        founderName: result.currentFounderName,
        message,
        matches,
      }),
      matches,
      mode: queryResult?.mode ?? "rules",
      provider: queryResult?.provider ?? null,
      model: queryResult?.model ?? null,
      disabled: !result.rollout.features.founder_intro_recommendations.enabled && !result.rollout.features.founder_ai_search.enabled,
      connection: result.connection,
    });
  }

  return {
    GET,
    POST,
  };
}
