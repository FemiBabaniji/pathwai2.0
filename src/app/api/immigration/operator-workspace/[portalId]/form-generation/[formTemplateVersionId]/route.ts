import { NextRequest, NextResponse } from "next/server";
import {
  loadImmigrationMatterFormGenerationDetail,
  queueImmigrationMatterFormGenerationRun,
  requestImmigrationMatterFormMissingAnswers,
  saveImmigrationMatterFormOperatorAnswers,
} from "@/lib/immigration/smart-intakes/service";
import { reprocessImmigrationOperatorWorkspaceDocuments } from "@/lib/immigration/workspace/write-service";
import { requireTenantRequestRole } from "@/lib/tenant/auth";
import { getTenantCrudDb, loadTenantPortal } from "@/lib/tenant/crud";

const WRITE_ROLES = ["owner", "admin", "editor"] as const;

type Params = {
  params: Promise<{ portalId: string; formTemplateVersionId: string }>;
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
  return value === "generate"
    || value === "request_missing"
    || value === "save_operator_answers"
    || value === "process_documents"
    ? value
    : null;
}

function readAnswers(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((entry) => readRecord(entry))
    .filter((entry): entry is Record<string, unknown> => Boolean(entry))
    .map((entry) => ({
      canonicalPath: readString(entry.canonicalPath) ?? "",
      questionId: readString(entry.questionId),
      value: entry.value,
    }))
    .filter((entry) => entry.canonicalPath.length > 0);
}

function readCanonicalPaths(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

export async function GET(request: NextRequest, { params }: Params) {
  const auth = await requireTenantRequestRole(request, [...WRITE_ROLES]);
  if (!auth.success) {
    return auth.response;
  }

  const db = getTenantCrudDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const { portalId, formTemplateVersionId } = await params;
  const portal = await loadTenantPortal(db, auth.context.tenant.id, portalId);
  if (!portal?.id) {
    return NextResponse.json({ error: "Portal not found" }, { status: 404 });
  }

  try {
    const detail = await loadImmigrationMatterFormGenerationDetail({
      db,
      portalId,
      tenantId: auth.context.tenant.id,
      formTemplateVersionId,
    });

    if (!detail) {
      return NextResponse.json({ error: "Form not found on this matter" }, { status: 404 });
    }

    return NextResponse.json({ detail });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load form generation detail" },
      { status: 400 },
    );
  }
}

export async function POST(request: NextRequest, { params }: Params) {
  const auth = await requireTenantRequestRole(request, [...WRITE_ROLES]);
  if (!auth.success) {
    return auth.response;
  }

  const db = getTenantCrudDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const { portalId, formTemplateVersionId } = await params;
  const portal = await loadTenantPortal(db, auth.context.tenant.id, portalId);
  if (!portal?.id) {
    return NextResponse.json({ error: "Portal not found" }, { status: 404 });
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
    if (action === "generate") {
      const result = await queueImmigrationMatterFormGenerationRun({
        db,
        portalId,
        tenantId: auth.context.tenant.id,
        actorUserId: auth.context.user.id,
        formTemplateVersionId,
      });
      return NextResponse.json(result);
    }

    if (action === "request_missing") {
      const result = await requestImmigrationMatterFormMissingAnswers({
        db,
        portalId,
        tenantId: auth.context.tenant.id,
        actorUserId: auth.context.user.id,
        actorLabel: readString(body.actorLabel) ?? auth.context.user.email ?? null,
        formTemplateVersionId,
        canonicalPaths: readCanonicalPaths(body.canonicalPaths),
      });
      return NextResponse.json(result);
    }

    if (action === "save_operator_answers") {
      const result = await saveImmigrationMatterFormOperatorAnswers({
        db,
        portalId,
        tenantId: auth.context.tenant.id,
        actorUserId: auth.context.user.id,
        actorLabel: readString(body.actorLabel) ?? auth.context.user.email ?? null,
        formTemplateVersionId,
        answers: readAnswers(body.answers),
      });
      return NextResponse.json(result);
    }

    const detail = await loadImmigrationMatterFormGenerationDetail({
      db,
      portalId,
      tenantId: auth.context.tenant.id,
      formTemplateVersionId,
    });

    const result = await reprocessImmigrationOperatorWorkspaceDocuments({
      db,
      portalId,
      tenantId: auth.context.tenant.id,
      actorUserId: auth.context.user.id,
      actorLabel: readString(body.actorLabel) ?? auth.context.user.email ?? null,
      canonicalPaths: detail?.allFields.map((field) => field.canonicalPath) ?? [],
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      documentCount: result.result.documentCount,
      contextDocumentCount: result.result.contextDocumentCount,
      contextChunkCount: result.result.contextChunkCount,
      detail: await loadImmigrationMatterFormGenerationDetail({
        db,
        portalId,
        tenantId: auth.context.tenant.id,
        formTemplateVersionId,
      }),
      portalState: result.result.portalState,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update matter-bank form generation" },
      { status: 400 },
    );
  }
}
