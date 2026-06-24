import { NextRequest, NextResponse } from "next/server";
import {
  commitImmigrationSmartIntakeApprovedAnswers,
  createImmigrationSmartIntakeComment,
  loadImmigrationSmartIntake,
  queueImmigrationSmartIntakeGenerationRun,
  queueImmigrationSmartIntakeRenderRun,
  rebaseImmigrationSmartIntakeToLatestFormVersions,
  reshareFlaggedImmigrationSmartIntakeQuestions,
  sendImmigrationSmartIntake,
  updateImmigrationSmartIntakeQuestionThread,
} from "@/lib/immigration/smart-intakes/service";
import { requireTenantRequestRole } from "@/lib/tenant/auth";
import { getTenantCrudDb, loadTenantPortal } from "@/lib/tenant/crud";

const WRITE_ROLES = ["owner", "admin", "editor"] as const;

type Params = {
  params: Promise<{ portalId: string; requestId: string }>;
};

type SmartIntakeRouteContext =
  | {
      ok: false;
      response: NextResponse;
    }
  | {
      ok: true;
      db: NonNullable<ReturnType<typeof getTenantCrudDb>>;
      auth: Awaited<ReturnType<typeof requireTenantRequestRole>> & { success: true };
    };

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readAction(value: unknown) {
  return value === "send"
    || value === "flag_question"
    || value === "resolve_question"
    || value === "unflag_question"
    || value === "comment"
    || value === "commit_approved"
    || value === "reshare_flagged"
    || value === "queue_generation"
    || value === "queue_render"
    || value === "rebase_form_versions"
    ? value
    : null;
}

async function requireSmartIntakeContext(request: NextRequest, portalId: string): Promise<SmartIntakeRouteContext> {
  const auth = await requireTenantRequestRole(request, [...WRITE_ROLES]);
  if (!auth.success) {
    return {
      ok: false,
      response: auth.response,
    };
  }

  const db = getTenantCrudDb();
  if (!db) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Database not configured" }, { status: 500 }),
    };
  }

  const portal = await loadTenantPortal(db, auth.context.tenant.id, portalId);
  if (!portal?.id) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Portal not found" }, { status: 404 }),
    };
  }

  return {
    ok: true as const,
    db,
    auth,
  };
}

export async function GET(request: NextRequest, { params }: Params) {
  const { portalId, requestId } = await params;
  const context = await requireSmartIntakeContext(request, portalId);
  if (!context.ok) {
    return context.response;
  }

  try {
    const result = await loadImmigrationSmartIntake({
      db: context.db,
      portalId,
      tenantId: context.auth.context.tenant.id,
      requestId,
    });

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load Smart Intake" },
      { status: 404 },
    );
  }
}

export async function POST(request: NextRequest, { params }: Params) {
  const { portalId, requestId } = await params;
  const context = await requireSmartIntakeContext(request, portalId);
  if (!context.ok) {
    return context.response;
  }

  let body: Record<string, unknown>;
  try {
    body = readRecord(await request.json()) ?? {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const action = readAction(body.action);
  if (!action) {
    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  }

  try {
    if (action === "send") {
      return NextResponse.json(await sendImmigrationSmartIntake({
        db: context.db,
        portalId,
        tenantId: context.auth.context.tenant.id,
        actorUserId: context.auth.context.user.id,
        requestId,
      }));
    }

    if (action === "flag_question" || action === "resolve_question" || action === "unflag_question") {
      const submissionId = readString(body.submissionId);
      const questionId = readString(body.questionId);
      if (!submissionId || !questionId) {
        return NextResponse.json({ error: "submissionId and questionId are required" }, { status: 400 });
      }

      return NextResponse.json(await updateImmigrationSmartIntakeQuestionThread({
        db: context.db,
        portalId,
        tenantId: context.auth.context.tenant.id,
        actorUserId: context.auth.context.user.id,
        requestId,
        submissionId,
        questionId,
        action: action === "flag_question" ? "flag" : action === "resolve_question" ? "resolve" : "unflag",
        resolutionNote: readString(body.resolutionNote),
      }));
    }

    if (action === "comment") {
      const submissionId = readString(body.submissionId);
      const questionId = readString(body.questionId);
      const commentBody = readString(body.body);
      if (!submissionId || !questionId || !commentBody) {
        return NextResponse.json({ error: "submissionId, questionId, and body are required" }, { status: 400 });
      }

      return NextResponse.json(await createImmigrationSmartIntakeComment({
        db: context.db,
        portalId,
        tenantId: context.auth.context.tenant.id,
        actorUserId: context.auth.context.user.id,
        requestId,
        submissionId,
        questionId,
        body: commentBody,
      }));
    }

    if (action === "commit_approved") {
      return NextResponse.json(await commitImmigrationSmartIntakeApprovedAnswers({
        db: context.db,
        portalId,
        tenantId: context.auth.context.tenant.id,
        actorUserId: context.auth.context.user.id,
        requestId,
        submissionId: readString(body.submissionId),
        commitSummary: readString(body.commitSummary),
      }));
    }

    if (action === "reshare_flagged") {
      return NextResponse.json(await reshareFlaggedImmigrationSmartIntakeQuestions({
        db: context.db,
        portalId,
        tenantId: context.auth.context.tenant.id,
        actorUserId: context.auth.context.user.id,
        requestId,
        submissionId: readString(body.submissionId),
      }));
    }

    if (action === "rebase_form_versions") {
      return NextResponse.json(await rebaseImmigrationSmartIntakeToLatestFormVersions({
        db: context.db,
        portalId,
        tenantId: context.auth.context.tenant.id,
        actorUserId: context.auth.context.user.id,
        requestId,
      }));
    }

    return NextResponse.json(await (action === "queue_generation"
      ? queueImmigrationSmartIntakeGenerationRun({
          db: context.db,
          portalId,
          tenantId: context.auth.context.tenant.id,
          actorUserId: context.auth.context.user.id,
          requestId,
        })
      : queueImmigrationSmartIntakeRenderRun({
          db: context.db,
          portalId,
          tenantId: context.auth.context.tenant.id,
          actorUserId: context.auth.context.user.id,
          requestId,
        })));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to perform Smart Intake action" },
      { status: 400 },
    );
  }
}
