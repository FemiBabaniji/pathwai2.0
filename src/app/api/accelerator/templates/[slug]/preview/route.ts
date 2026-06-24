import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorReadRequestRole } from "@/lib/accelerator/access";
import { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";
import { getTenantCrudDb } from "@/lib/tenant/crud";
import {
  buildAcceleratorTemplatePreview,
  loadAcceleratorTemplateRowForTenant,
} from "@/lib/accelerator/template-assistant/service";

type Params = { params: Promise<{ slug: string }> };

async function handlePreview(request: NextRequest, slug: string, body?: Record<string, unknown>) {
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

    const templateRow = await loadAcceleratorTemplateRowForTenant(db, auth.context.tenant.id, slug);
    if (!templateRow) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    const preview = buildAcceleratorTemplatePreview({
      templateRow,
      tenantName: auth.context.tenant.name ?? null,
      draftOverride: body?.draft,
      dataPackPatch: body?.dataPack,
    });

    return NextResponse.json(preview);
  } catch (error) {
    console.error("[accelerator-template-preview-api] error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest, { params }: Params) {
  const { slug } = await params;
  return handlePreview(request, slug);
}

export async function POST(request: NextRequest, { params }: Params) {
  const { slug } = await params;

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  return handlePreview(request, slug, body);
}
