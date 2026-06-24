import { NextRequest, NextResponse } from "next/server";
import { startImmigrationBrowserExtensionPairing } from "@/lib/immigration/browser-extension/service";
import { requireTenantRequestRole } from "@/lib/tenant/auth";
import { getTenantCrudDb, loadTenantPortal } from "@/lib/tenant/crud";

const WRITE_ROLES = ["owner", "admin", "editor"] as const;

type Params = {
  params: Promise<{ portalId: string }>;
};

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

  try {
    const result = await startImmigrationBrowserExtensionPairing({
      db,
      portalId,
      tenantId: auth.context.tenant.id,
      actorUserId: auth.context.user.id,
      actorLabel: auth.context.user.email ?? null,
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to start browser extension pairing" },
      { status: 400 },
    );
  }
}
