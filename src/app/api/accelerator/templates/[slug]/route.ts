import { NextRequest, NextResponse } from "next/server";
import {
  requireAcceleratorReadRequestRole,
  requireAcceleratorWriteRequestRole,
} from "@/lib/accelerator/access";
import { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";
import { getTenantCrudDb } from "@/lib/tenant/crud";
import {
  loadAcceleratorTemplateRowForTenant,
  mapAcceleratorTemplateResponse,
  publishAcceleratorTemplateForTenant,
  revertAcceleratorTemplateToPublished,
  updateAcceleratorTemplateForTenant,
} from "@/lib/accelerator/template-assistant/service";

type Params = { params: Promise<{ slug: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const { slug } = await params;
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

    const template = await loadAcceleratorTemplateRowForTenant(db, auth.context.tenant.id, slug);
    if (!template) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    return NextResponse.json({ template: mapAcceleratorTemplateResponse(template) });
  } catch (error) {
    console.error("[accelerator-template-api] get error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { slug } = await params;
  const auth = await requireAcceleratorWriteRequestRole(request);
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

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const template = await updateAcceleratorTemplateForTenant({
      db,
      tenantId: auth.context.tenant.id,
      slug,
      body,
    });

    if (!template) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    return NextResponse.json({ template: mapAcceleratorTemplateResponse(template) });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal server error";
    const status = message === "Invalid draft shape" || message === "No editable fields in payload" ? 400 : 500;
    console.error("[accelerator-template-api] patch error:", error);
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(request: NextRequest, { params }: Params) {
  const { slug } = await params;
  const auth = await requireAcceleratorWriteRequestRole(request);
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

    let body: { action?: unknown } = {};
    try {
      body = (await request.json()) as { action?: unknown };
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    if (body.action !== "publish" && body.action !== "revert_to_published") {
      return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
    }

    const template = body.action === "publish"
      ? await publishAcceleratorTemplateForTenant({
          db,
          tenantId: auth.context.tenant.id,
          slug,
          userId: auth.context.user.id,
        })
      : await revertAcceleratorTemplateToPublished({
          db,
          tenantId: auth.context.tenant.id,
          slug,
        });

    if (!template) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    return NextResponse.json({ template: mapAcceleratorTemplateResponse(template) });
  } catch (error) {
    console.error("[accelerator-template-api] post error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    );
  }
}
