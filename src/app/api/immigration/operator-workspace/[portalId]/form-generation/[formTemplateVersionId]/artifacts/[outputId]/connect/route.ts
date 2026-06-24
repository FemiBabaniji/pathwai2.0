import { NextRequest, NextResponse } from "next/server";
import { connectImmigrationMatterGeneratedPdfToExtensionServer } from "@/lib/immigration/smart-intakes/service";
import { requireTenantRequestRole } from "@/lib/tenant/auth";
import { getTenantCrudDb, loadTenantPortal } from "@/lib/tenant/crud";

const WRITE_ROLES = ["owner", "admin", "editor"] as const;

type Params = {
  params: Promise<{ portalId: string; formTemplateVersionId: string; outputId: string }>;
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

  const { portalId, formTemplateVersionId, outputId } = await params;
  const portal = await loadTenantPortal(db, auth.context.tenant.id, portalId);
  if (!portal?.id) {
    return NextResponse.json({ error: "Portal not found" }, { status: 404 });
  }

  try {
    const result = await connectImmigrationMatterGeneratedPdfToExtensionServer({
      db,
      portalId,
      tenantId: auth.context.tenant.id,
      formTemplateVersionId,
      outputId,
      actorUserId: auth.context.user.id,
      actorLabel: auth.context.user.email ?? null,
    });

    if (!result) {
      return NextResponse.json({ error: "Generated PDF not found" }, { status: 404 });
    }

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to connect generated PDF to the browser extension server" },
      { status: 400 },
    );
  }
}
