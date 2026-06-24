import { NextRequest, NextResponse } from "next/server";
import type { FounderEditableWidgetId } from "@/lib/immigration/founder-profile-draft";
import {
  dispatchFounderProposalReview,
  type FounderProposalReviewAction,
} from "@/lib/immigration/portfolio/dispatch-founder-proposal-review";
import { loadImmigrationPortalEditingSession } from "@/lib/immigration/portal-editing-session";
import { getPortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import { createClient } from "@/lib/supabase/server";

type Params = {
  params: Promise<{ slug: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readAction(value: unknown): FounderProposalReviewAction | null {
  switch (value) {
    case "save_edit":
    case "confirm":
    case "reject":
    case "revert":
      return value;
    default:
      return null;
  }
}

function readWidgetId(value: unknown): FounderEditableWidgetId | null {
  switch (value) {
    case "founder_identity":
    case "metric_strip":
    case "founder_snapshot":
    case "venture_summary":
    case "program_goals":
    case "open_to":
    case "contact":
      return value;
    default:
      return null;
  }
}

function normalizeChanges(value: unknown) {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return null;
      }

      const record = item as Record<string, unknown>;
      const draftKey = readString(record.draftKey);
      const canonicalPath = readString(record.canonicalPath);
      if (!draftKey || !canonicalPath) return null;

      return {
        draftKey,
        canonicalPath,
        proposedValue: readString(record.proposedValue),
      };
    })
    .filter((item): item is {
      draftKey: string;
      canonicalPath: string;
      proposedValue: string | null;
    } => Boolean(item));
}

function normalizeSelectedWidgetIds(value: unknown) {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => readWidgetId(item))
    .filter((item, index, collection): item is FounderEditableWidgetId => (
      Boolean(item) && collection.indexOf(item) === index
    ));
}

function buildRouteParams(request: NextRequest, body?: Record<string, unknown>) {
  return {
    token: readString(body?.token) ?? readString(request.nextUrl.searchParams.get("token")),
    invite: readString(body?.invite) ?? readString(request.nextUrl.searchParams.get("invite")),
    host: request.headers.get("x-forwarded-host") || request.headers.get("host"),
  };
}

export async function POST(request: NextRequest, { params }: Params) {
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

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const action = readAction(body.action);
  const proposalId = readString(body.proposalId);
  if (!action || !proposalId) {
    return NextResponse.json({ error: "action and proposalId are required" }, { status: 400 });
  }

  const sessionResult = await loadImmigrationPortalEditingSession({
    db,
    slug,
    user,
    ...buildRouteParams(request, body),
  });

  if (!sessionResult.ok) {
    return NextResponse.json({ error: sessionResult.error }, { status: sessionResult.status });
  }

  if (!sessionResult.session.canEdit || !sessionResult.session.profile) {
    return NextResponse.json(
      {
        error: sessionResult.session.reason ?? "Only the signed-in workspace account can review proposed profile changes.",
      },
      { status: 403 },
    );
  }

  try {
    const result = await dispatchFounderProposalReview({
      db,
      context: sessionResult.session.context,
      currentDraft: sessionResult.session.profile,
      proposalId,
      action,
      actorId: user.id,
      changes: normalizeChanges(body.changes),
      selectedWidgetIds: normalizeSelectedWidgetIds(body.selectedWidgetIds),
    });

    return NextResponse.json({
      action: result.action,
      proposal: result.proposal,
      profile: result.profile,
      portal: {
        id: sessionResult.session.context.portal.id,
        portalState: result.portalState,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to review profile proposal";
    const status = message === "Proposal not found" ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
