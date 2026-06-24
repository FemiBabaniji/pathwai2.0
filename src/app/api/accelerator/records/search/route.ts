import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorReadSlugRequestRole } from "@/lib/accelerator/access";
import { searchAcceleratorRecordSnapshots } from "@/lib/accelerator/records/service";
import { getTenantCrudDb } from "@/lib/tenant/crud";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export async function GET(request: NextRequest) {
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

  const results = await searchAcceleratorRecordSnapshots({
    db,
    tenantId: auth.context.tenant.id,
    query: readString(request.nextUrl.searchParams.get("q")),
    tenantRole: auth.context.tenantRole,
    includeAllScopes: auth.context.isPlatformAdmin,
  });

  return NextResponse.json({
    tenantId: auth.context.tenant.id,
    results,
  });
}
