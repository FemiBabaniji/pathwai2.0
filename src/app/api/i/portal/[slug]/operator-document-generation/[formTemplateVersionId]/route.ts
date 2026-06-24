import { NextRequest, NextResponse } from "next/server";
import {
  loadImmigrationMatterFormGenerationDetail,
  queueImmigrationMatterFormGenerationRun,
  requestImmigrationMatterFormMissingAnswers,
  saveImmigrationMatterFormOperatorAnswers,
} from "@/lib/immigration/smart-intakes/service";
import { toSmartIntakeSchemaMissingError } from "@/lib/immigration/smart-intakes/schema-setup";
import { reprocessImmigrationOperatorWorkspaceDocuments } from "@/lib/immigration/workspace/write-service";
import { loadAuthorizedPortalDocumentGenerationState } from "@/lib/public-runtime/immigration/operator-document-generation-auth";

const WRITE_ROLES = ["owner", "admin", "editor"] as const;

type Params = {
  params: Promise<{ slug: string; formTemplateVersionId: string }>;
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
  const { slug, formTemplateVersionId } = await params;
  const selectedPersonId = readString(request.nextUrl.searchParams.get("personId"));
  const auth = await loadAuthorizedPortalDocumentGenerationState({
    request,
    slug,
    allowedRoles: WRITE_ROLES,
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const detail = await loadImmigrationMatterFormGenerationDetail({
      db: auth.state.db,
      portalId: auth.state.portalId,
      tenantId: auth.state.tenantId,
      formTemplateVersionId,
      selectedPersonId,
    });

    if (!detail) {
      return NextResponse.json({ error: "Form not found on this matter" }, { status: 404 });
    }

    return NextResponse.json({ detail });
  } catch (error) {
    const schemaError = toSmartIntakeSchemaMissingError(error);
    if (schemaError) {
      return NextResponse.json(
        {
          code: schemaError.code,
          missingTables: schemaError.missingTables,
          error: schemaError.message,
        },
        { status: 503 },
      );
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load form generation detail" },
      { status: 400 },
    );
  }
}

export async function POST(request: NextRequest, { params }: Params) {
  const { slug, formTemplateVersionId } = await params;
  const selectedPersonId = readString(request.nextUrl.searchParams.get("personId"));
  const auth = await loadAuthorizedPortalDocumentGenerationState({
    request,
    slug,
    allowedRoles: WRITE_ROLES,
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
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
        db: auth.state.db,
        portalId: auth.state.portalId,
        tenantId: auth.state.tenantId,
        actorUserId: auth.state.userId,
        formTemplateVersionId,
        selectedPersonId,
      });
      return NextResponse.json(result);
    }

    if (action === "request_missing") {
      const result = await requestImmigrationMatterFormMissingAnswers({
        db: auth.state.db,
        portalId: auth.state.portalId,
        tenantId: auth.state.tenantId,
        actorUserId: auth.state.userId,
        actorLabel: readString(body.actorLabel) ?? auth.state.userEmail,
        formTemplateVersionId,
        selectedPersonId,
        canonicalPaths: readCanonicalPaths(body.canonicalPaths),
      });
      return NextResponse.json(result);
    }

    if (action === "save_operator_answers") {
      const result = await saveImmigrationMatterFormOperatorAnswers({
        db: auth.state.db,
        portalId: auth.state.portalId,
        tenantId: auth.state.tenantId,
        actorUserId: auth.state.userId,
        actorLabel: readString(body.actorLabel) ?? auth.state.userEmail,
        formTemplateVersionId,
        selectedPersonId,
        answers: readAnswers(body.answers),
      });
      return NextResponse.json(result);
    }

    const detail = await loadImmigrationMatterFormGenerationDetail({
      db: auth.state.db,
      portalId: auth.state.portalId,
      tenantId: auth.state.tenantId,
      formTemplateVersionId,
      selectedPersonId,
    });

    const result = await reprocessImmigrationOperatorWorkspaceDocuments({
      db: auth.state.db,
      portalId: auth.state.portalId,
      tenantId: auth.state.tenantId,
      actorUserId: auth.state.userId,
      actorLabel: readString(body.actorLabel) ?? auth.state.userEmail,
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
        db: auth.state.db,
        portalId: auth.state.portalId,
        tenantId: auth.state.tenantId,
        formTemplateVersionId,
        selectedPersonId,
      }),
      portalState: result.result.portalState,
    });
  } catch (error) {
    const schemaError = toSmartIntakeSchemaMissingError(error);
    if (schemaError) {
      return NextResponse.json(
        {
          code: schemaError.code,
          missingTables: schemaError.missingTables,
          error: schemaError.message,
        },
        { status: 503 },
      );
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update matter-bank form generation" },
      { status: 400 },
    );
  }
}
