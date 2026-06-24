import { NextResponse, type NextRequest } from "next/server";
import { submitImmigrationWorkspaceQuestionnaire } from "@/lib/immigration/workspace/write-service";
import { dispatchFounderRequestOpened, dispatchFounderQuestionnaireDraft, dispatchFounderQuestionnaireSubmission } from "@/lib/immigration/portfolio";
import { loadImmigrationPortalEditingSession } from "@/lib/immigration/portal-editing-session";
import { getPortalServiceRoleDb, type PortalServiceRoleDb } from "@/lib/public-runtime/shared/boundary";
import { createClient } from "@/lib/supabase/server";

type FounderQuestionnaireMode = "draft" | "submit" | "opened";

type FounderQuestionnaireSessionResult =
  | {
      ok: true;
      session: { canEdit: boolean; reason: string | null; requestInbox: ReadonlyArray<{ id: string; questionnaire: Record<string, unknown> | null }>; context: { portal: { id: string } } };
    }
  | {
      ok: false;
      status: number;
      error: string;
    };

type Params = { params: Promise<{ slug: string }> };

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readMode(value: unknown): FounderQuestionnaireMode | null {
  return value === "draft"
    ? "draft"
    : value === "submit"
      ? "submit"
      : value === "opened"
        ? "opened"
        : null;
}

function buildRouteParams(request: NextRequest, body?: Record<string, unknown>) {
  return {
    token: readString(body?.token) ?? readString(request.nextUrl.searchParams.get("token")),
    invite: readString(body?.invite) ?? readString(request.nextUrl.searchParams.get("invite")),
    host: request.headers.get("x-forwarded-host") || request.headers.get("host"),
  };
}

async function loadEditingSession(args: {
  db: PortalServiceRoleDb;
  slug: string;
  user: { id: string; email?: string | null } | null;
  token?: string | null;
  invite?: string | null;
  host?: string | null;
}) {
  return loadImmigrationPortalEditingSession(args as never) as Promise<FounderQuestionnaireSessionResult>;
}

export async function POST(request: NextRequest, { params }: Params) {
  const db = getPortalServiceRoleDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const { slug } = await params;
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
    const parsed = await request.json();
    const record = readRecord(parsed);
    if (!record) {
      return NextResponse.json({ error: "JSON body must be an object" }, { status: 400 });
    }
    body = record;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const requestId = readString(body.requestId);
  if (!requestId) {
    return NextResponse.json({ error: "requestId is required" }, { status: 400 });
  }
  const explicitMode = body.mode === undefined ? null : readMode(body.mode);
  if (body.mode !== undefined && explicitMode === null) {
    return NextResponse.json({ error: "mode must be one of draft, submit, or opened" }, { status: 400 });
  }
  const mode = explicitMode ?? "submit";
  const answers = readRecord(body.answers);
  const submissionLanguage = readString(body.submissionLanguage);
  if (mode !== "opened" && body.answers !== undefined && answers === null) {
    return NextResponse.json({ error: "answers must be an object" }, { status: 400 });
  }

  const routeParams = buildRouteParams(request, body);
  const immigrationWorkspaceResult = await submitImmigrationWorkspaceQuestionnaire({
    db,
    request,
    slug,
    user,
    token: routeParams.token,
    invite: routeParams.invite,
    requestId,
    answers: answers ?? {},
    submissionLanguage,
    mode,
  });

  if (immigrationWorkspaceResult.ok) {
    if (immigrationWorkspaceResult.result.kind === "opened") {
      return NextResponse.json({
        tracked: true,
        openedAt: immigrationWorkspaceResult.result.openedAt,
      });
    }

    if (immigrationWorkspaceResult.result.kind === "draft") {
      return NextResponse.json({
        draft: immigrationWorkspaceResult.result.draft,
        portal: {
          id: "immigration-workspace",
          portalState: immigrationWorkspaceResult.result.portalState,
        },
      });
    }

    return NextResponse.json({
      response: immigrationWorkspaceResult.result.response,
      profile: null,
      portal: {
        id: "immigration-workspace",
        portalState: immigrationWorkspaceResult.result.portalState,
      },
    });
  }

  if (immigrationWorkspaceResult.status !== 409) {
    return NextResponse.json({ error: immigrationWorkspaceResult.error }, { status: immigrationWorkspaceResult.status });
  }

  const sessionResult = await loadEditingSession({
    db,
    slug,
    user,
    ...routeParams,
  });

  if (!sessionResult.ok) {
    return NextResponse.json({ error: sessionResult.error }, { status: sessionResult.status });
  }

  if (!sessionResult.session.canEdit) {
    return NextResponse.json(
      {
        error: sessionResult.session.reason ?? "Only the portal owner account can answer this questionnaire.",
      },
      { status: 403 },
    );
  }

  const founderRequest = sessionResult.session.requestInbox.find((entry) => entry.id === requestId) ?? null;
  if (!founderRequest || !founderRequest.questionnaire) {
    return NextResponse.json({ error: "Questionnaire request not found" }, { status: 404 });
  }

  try {
    if (mode === "opened") {
      const result = await dispatchFounderRequestOpened({
        db,
        context: sessionResult.session.context,
        request: founderRequest,
        questionnaire: founderRequest.questionnaire,
        actorId: user.id,
        actorType: "user",
        metadata: {
          source: "founder_portal_request_opened",
        },
      } as never);

      return NextResponse.json({
        tracked: true,
        openedAt: result.openedAt,
      });
    }

    if (mode === "draft") {
      const result = await dispatchFounderQuestionnaireDraft({
        db,
        context: sessionResult.session.context,
        request: founderRequest,
        questionnaire: founderRequest.questionnaire,
        answers: answers ?? {},
        metadata: {
          source: "founder_portal_questionnaire_draft",
        },
      } as never);

      return NextResponse.json({
        draft: result.draft,
        portal: {
          id: sessionResult.session.context.portal.id,
          portalState: result.portalState,
        },
      });
    }

    const result = await dispatchFounderQuestionnaireSubmission({
      db,
      context: sessionResult.session.context,
      request: founderRequest,
      questionnaire: founderRequest.questionnaire,
      answers: answers ?? {},
      actorId: user.id,
      actorType: "user",
      submittedByActorType: "founder",
      submissionChannel: "portal",
      metadata: {
        source: "founder_portal_questionnaire",
      },
    } as never);

    return NextResponse.json({
      response: result.response,
      profile: result.profile,
      portal: {
        id: sessionResult.session.context.portal.id,
        portalState: result.portalState,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to save founder questionnaire" },
      { status: 400 },
    );
  }
}
