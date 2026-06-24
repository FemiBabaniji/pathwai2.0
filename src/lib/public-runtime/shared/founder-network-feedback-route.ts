import { NextRequest, NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { getPortalServiceRoleDb, type PortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import { createClient } from "@/lib/supabase/server";

type PortfolioMatchOutcome = "accepted" | "replied" | "met" | "useful" | "not_useful";

type SessionResult<TSessionContext extends {
  portal: {
    id: string;
    tenant_id?: string | null;
    name: string;
  };
  snapshot: unknown;
}> =
  | {
      ok: false;
      error: string;
      status: number;
    }
  | {
      ok: true;
      session: {
        canEdit: boolean;
        reason: string | null;
        context: TSessionContext;
      };
    };

type FounderMatchFeedbackRouteAdapter<
  TSessionContext extends {
    portal: {
      id: string;
      tenant_id?: string | null;
      name: string;
    };
    snapshot: unknown;
  },
  TTenantIndexRecord extends {
    portalId: string;
    founderName?: string | null;
    startupName: string;
  },
  TTenantIndex extends {
    records: readonly TTenantIndexRecord[];
  },
  TFeedback = unknown,
> = {
  loadFounderPortalEditingSession: (args: {
    db: PortalServiceRoleDb;
    slug: string;
    user: User | null;
    token: string | null;
    invite: string | null;
    host: string | null;
  }) => Promise<SessionResult<TSessionContext>>;
  loadTenantPortfolioIndex: (args: {
    db: PortalServiceRoleDb;
    tenantId: string;
  }) => Promise<TTenantIndex | null>;
  dispatchFounderMatchFeedback: (args: {
    db: PortalServiceRoleDb;
    context: TSessionContext;
    actorId: string;
    sourcePortalId: string;
    targetPortalId: string;
    targetFounderName: string | null | undefined;
    targetStartupName: string;
    outcome: PortfolioMatchOutcome;
    note: string | null;
  }) => Promise<{
    feedback: TFeedback;
  }>;
};

type Params = {
  params: Promise<{ slug: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readOutcome(value: unknown): PortfolioMatchOutcome | null {
  switch (value) {
    case "accepted":
    case "replied":
    case "met":
    case "useful":
    case "not_useful":
      return value;
    default:
      return null;
  }
}

function buildRouteParams(request: NextRequest, body?: Record<string, unknown>) {
  return {
    token: readString(body?.token) ?? readString(request.nextUrl.searchParams.get("token")),
    invite: readString(body?.invite) ?? readString(request.nextUrl.searchParams.get("invite")),
    host: request.headers.get("x-forwarded-host") || request.headers.get("host"),
  };
}

export function createFounderNetworkFeedbackPostHandler<
  TSessionContext extends {
    portal: {
      id: string;
      tenant_id?: string | null;
      name: string;
    };
    snapshot: unknown;
  },
  TTenantIndexRecord extends {
    portalId: string;
    founderName?: string | null;
    startupName: string;
  },
  TTenantIndex extends {
    records: readonly TTenantIndexRecord[];
  },
  TFeedback = unknown,
>(adapters: FounderMatchFeedbackRouteAdapter<TSessionContext, TTenantIndexRecord, TTenantIndex, TFeedback>) {
  return async function POST(request: NextRequest, { params }: Params) {
    const { slug } = await params;
    const db = getPortalServiceRoleDb();
    if (!db) {
      return NextResponse.json({ error: "Database not configured" }, { status: 500 });
    }

    const supabase = await createClient(request.headers.get("host"));
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    let body: Record<string, unknown> = {};
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const targetPortalId = readString(body.targetPortalId) ?? readString(body.matchId);
    const outcome = readOutcome(body.outcome);
    if (!targetPortalId || !outcome) {
      return NextResponse.json({ error: "A valid founder match outcome is required." }, { status: 400 });
    }

    const sessionResult = await adapters.loadFounderPortalEditingSession({
      db,
      slug,
      user,
      ...buildRouteParams(request, body),
    });

    if (!sessionResult.ok) {
      return NextResponse.json({ error: sessionResult.error }, { status: sessionResult.status });
    }

    if (!sessionResult.session.canEdit) {
      return NextResponse.json(
        {
          error: sessionResult.session.reason ?? "Only the portal owner account can track match outcomes.",
        },
        { status: 403 },
      );
    }

    const tenantId = readString(sessionResult.session.context.portal.tenant_id);
    if (!tenantId) {
      return NextResponse.json({ error: "Portal tenant could not be resolved" }, { status: 500 });
    }

    if (targetPortalId === sessionResult.session.context.portal.id) {
      return NextResponse.json({ error: "You cannot record match feedback against the same portal." }, { status: 400 });
    }

    const index = await adapters.loadTenantPortfolioIndex({
      db,
      tenantId,
    });
    if (!index) {
      return NextResponse.json({ error: "Failed to load founder network" }, { status: 500 });
    }

    const targetRecord = index.records.find((record) => record.portalId === targetPortalId) ?? null;
    if (!targetRecord) {
      return NextResponse.json({ error: "Founder match not found." }, { status: 404 });
    }

    try {
      const result = await adapters.dispatchFounderMatchFeedback({
        db,
        context: sessionResult.session.context,
        actorId: user.id,
        sourcePortalId: sessionResult.session.context.portal.id,
        targetPortalId,
        targetFounderName: targetRecord.founderName ?? targetRecord.startupName,
        targetStartupName: targetRecord.startupName,
        outcome,
        note: readString(body.note),
      });

      return NextResponse.json({
        feedback: result.feedback,
      });
    } catch (error) {
      console.error("[founder-network-feedback-api] update error:", error);
      return NextResponse.json({ error: "Failed to record founder match feedback." }, { status: 500 });
    }
  };
}
