import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorReadRequestRole } from "@/lib/accelerator/access";
import { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";
import { getTenantCrudDb } from "@/lib/tenant/crud";
import {
  listAcceleratorTemplatesForTenant,
} from "@/lib/accelerator/template-assistant/service";

export async function GET(request: NextRequest) {
  const auth = await requireAcceleratorReadRequestRole(request);
  if (!auth.success) return auth.response;

  const db = getTenantCrudDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  try {
    const vertical = await loadTenantVertical(db, auth.context.tenant.id);
    if (vertical !== "accelerator") {
      return NextResponse.json({ error: "Tenant vertical does not expose accelerator templates" }, { status: 404 });
    }

    const templates = await listAcceleratorTemplatesForTenant(db, auth.context.tenant.id);
    return NextResponse.json({ templates });
  } catch (error) {
    console.error("[accelerator-templates-api] list error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    );
  }
}
