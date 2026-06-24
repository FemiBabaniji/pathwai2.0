import { NextRequest, NextResponse } from "next/server";
import {
  requireAcceleratorReadSlugRequestRole,
  requireAcceleratorWriteSlugRequestRole,
} from "@/lib/accelerator/access";
import {
  loadAcceleratorRecordSnapshotByFounderId,
  patchAcceleratorRecordFounderAggregate,
} from "@/lib/accelerator/records/service";
import { projectAcceleratorRecordSnapshotForViewer } from "@/lib/accelerator/portfolio/viewer-state";
import { getTenantCrudDb } from "@/lib/tenant/crud";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const tenantSlug = readString(request.nextUrl.searchParams.get("tenantSlug"));
  if (!tenantSlug) {
    return NextResponse.json({ error: "tenantSlug is required." }, { status: 400 });
  }

  const auth = await requireAcceleratorReadSlugRequestRole(request, tenantSlug);
  if (!auth.success) {
    return auth.response;
  }

  const db = getTenantCrudDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured." }, { status: 500 });
  }

  const snapshot = await loadAcceleratorRecordSnapshotByFounderId({
    db,
    tenantId: auth.context.tenant.id,
    founderId: id,
  });
  if (!snapshot) {
    return NextResponse.json({ error: "Record not found." }, { status: 404 });
  }

  return NextResponse.json(projectAcceleratorRecordSnapshotForViewer({
    snapshot,
    tenantRole: auth.context.tenantRole,
    includeAllScopes: auth.context.isPlatformAdmin,
  }).snapshot);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const tenantSlug = readString(body.tenantSlug);
  if (!tenantSlug) {
    return NextResponse.json({ error: "tenantSlug is required." }, { status: 400 });
  }

  const auth = await requireAcceleratorWriteSlugRequestRole(request, tenantSlug);
  if (!auth.success) {
    return auth.response;
  }

  const patch = readRecord(body.patch);
  if (!patch) {
    return NextResponse.json({ error: "patch is required." }, { status: 400 });
  }

  const db = getTenantCrudDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured." }, { status: 500 });
  }

  const snapshot = await patchAcceleratorRecordFounderAggregate({
    db,
    tenantId: auth.context.tenant.id,
    founderId: id,
    actorUserId: auth.context.user.id,
    portalId: readString(body.portalId),
    patch,
    summary: readString(body.summary),
  });

  return NextResponse.json(snapshot);
}
