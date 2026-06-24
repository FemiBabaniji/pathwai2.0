import { NextRequest, NextResponse } from "next/server";
import {
  uploadImmigrationOperatorWorkspaceDocument,
} from "@/lib/immigration/workspace/write-service";
import type { ImmigrationWorkspaceStageKey } from "@/lib/immigration/workspace/types";
import { requireTenantRequestRole } from "@/lib/tenant/auth";
import { getTenantCrudDb, loadTenantPortal } from "@/lib/tenant/crud";

const WRITE_ROLES = ["owner", "admin", "editor"] as const;

type Params = {
  params: Promise<{ portalId: string }>;
};

function readString(value: FormDataEntryValue | null) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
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

  const { portalId } = await params;
  const portal = await loadTenantPortal(db, auth.context.tenant.id, portalId);
  if (!portal?.id) {
    return NextResponse.json({ error: "Portal not found" }, { status: 404 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart body" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "A document file is required" }, { status: 400 });
  }

  const result = await uploadImmigrationOperatorWorkspaceDocument({
    db,
    portalId,
    tenantId: auth.context.tenant.id,
    actorUserId: auth.context.user.id,
    actorLabel: readString(formData.get("actorLabel")) ?? auth.context.user.email ?? null,
    file,
    requestId: readString(formData.get("requestId")),
    personId: readString(formData.get("personId")),
    stageKey: readString(formData.get("stageKey")) as ImmigrationWorkspaceStageKey | null,
    label: readString(formData.get("label")),
    classification: readString(formData.get("classification")),
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    documentId: result.result.documentId,
    requestId: result.result.requestId,
    document: result.result.document,
    portalState: result.result.portalState,
  }, { status: 201 });
}
