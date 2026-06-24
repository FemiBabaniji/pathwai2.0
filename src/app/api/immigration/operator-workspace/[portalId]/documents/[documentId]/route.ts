import { NextRequest, NextResponse } from "next/server";
import {
  reviewImmigrationOperatorWorkspaceDocument,
} from "@/lib/immigration/workspace/write-service";
import { requireTenantRequestRole } from "@/lib/tenant/auth";
import { getTenantCrudDb, loadTenantPortal } from "@/lib/tenant/crud";

const WRITE_ROLES = ["owner", "admin", "editor"] as const;

type Params = {
  params: Promise<{ portalId: string; documentId: string }>;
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
  return value === "approve" || value === "needs_follow_up" || value === "reject"
    ? value
    : null;
}

function readEditedCanonicalAnswers(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  const latestByPath = new Map<string, { canonicalPath: string; value: string }>();
  value.forEach((entry) => {
    const record = readRecord(entry);
    const canonicalPath = readString(record?.canonicalPath);
    if (!canonicalPath) {
      return;
    }

    latestByPath.set(canonicalPath, {
      canonicalPath,
      value: typeof record?.value === "string" ? record.value : "",
    });
  });

  return [...latestByPath.values()];
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const auth = await requireTenantRequestRole(request, [...WRITE_ROLES]);
  if (!auth.success) {
    return auth.response;
  }

  const db = getTenantCrudDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const { portalId, documentId } = await params;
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
    return NextResponse.json({ error: "Unsupported review action" }, { status: 400 });
  }

  const result = await reviewImmigrationOperatorWorkspaceDocument({
    db,
    portalId,
    tenantId: auth.context.tenant.id,
    actorUserId: auth.context.user.id,
    actorLabel: readString(body.actorLabel) ?? auth.context.user.email ?? null,
    documentId,
    action,
    note: readString(body.note),
    editedCanonicalAnswers: readEditedCanonicalAnswers(body.editedCanonicalAnswers),
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    document: result.result.document,
    canonicalAnswerCount: result.result.canonicalAnswerCount,
    portalState: result.result.portalState,
  });
}
