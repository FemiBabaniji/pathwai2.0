import { NextRequest, NextResponse } from "next/server";
import {
  listImmigrationCaseBlueprints,
} from "@/lib/immigration/workspace/instantiation-contract";
import { requireTenantRequestRole } from "@/lib/tenant/auth";
import { getTenantCrudDb } from "@/lib/tenant/crud";

const READ_ROLES = ["owner", "admin", "editor", "viewer"] as const;

export async function GET(request: NextRequest) {
  const auth = await requireTenantRequestRole(request, [...READ_ROLES]);
  if (!auth.success) {
    return auth.response;
  }

  const db = getTenantCrudDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const blueprints = await listImmigrationCaseBlueprints({
    db,
    tenantId: auth.context.tenant.id,
  });

  return NextResponse.json({ blueprints });
}
