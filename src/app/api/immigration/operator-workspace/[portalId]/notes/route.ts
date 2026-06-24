import { NextRequest, NextResponse } from "next/server";
import {
  createImmigrationOperatorWorkspaceNote,
} from "@/lib/immigration/workspace/write-service";
import { requireTenantRequestRole } from "@/lib/tenant/auth";
import { getTenantCrudDb, loadTenantPortal } from "@/lib/tenant/crud";

const WRITE_ROLES = ["owner", "admin", "editor"] as const;

type Params = {
  params: Promise<{ portalId: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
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

  let body: Record<string, unknown>;
  try {
    body = readRecord(await request.json()) ?? {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const noteBody = readString(body.body);
  if (!noteBody) {
    return NextResponse.json({ error: "body is required" }, { status: 400 });
  }

  const result = await createImmigrationOperatorWorkspaceNote({
    db,
    portalId,
    tenantId: auth.context.tenant.id,
    actorUserId: auth.context.user.id,
    actorLabel: readString(body.actorLabel) ?? readString(auth.context.user.email) ?? null,
    body: noteBody,
    pinned: Boolean(body.pinned),
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    noteId: result.result.noteId,
    portalState: result.result.portalState,
  }, { status: 201 });
}
