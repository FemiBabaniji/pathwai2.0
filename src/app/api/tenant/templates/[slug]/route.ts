import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  mergeAcceleratorTemplateDraft,
  validateAcceleratorTemplateDraftShape,
} from "@/lib/accelerator/templates";
import { resolveNextAcceleratorTemplateVersion } from "@/lib/accelerator/repositories/template-repository";
import { requireTenantRequestRole, type TenantRole } from "@/lib/tenant/auth";
import { getTenantCrudDb } from "@/lib/tenant/crud";
import { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";

const READ_ROLES: TenantRole[] = ["owner", "admin", "editor", "viewer"];
const WRITE_ROLES: TenantRole[] = ["owner", "admin", "editor"];

type Params = { params: Promise<{ slug: string }> };

function mapTemplateResponse(template: Record<string, unknown>) {
  return {
    ...template,
    vertical: "accelerator" as const,
    publishedVersionId: typeof template.active_published_version_id === "string"
      ? template.active_published_version_id
      : null,
  };
}

export async function GET(request: NextRequest, { params }: Params) {
  const { slug } = await params;
  const auth = await requireTenantRequestRole(request, READ_ROLES);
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

    const { data, error } = await db
      .from("portal_templates")
      .select("*")
      .eq("tenant_id", auth.context.tenant.id)
      .eq("slug", slug)
      .maybeSingle();

    if (error) {
      console.error("[tenant-template-api] get error:", error);
      return NextResponse.json({ error: "Failed to fetch template" }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    return NextResponse.json({ template: mapTemplateResponse(data as Record<string, unknown>) });
  } catch (error) {
    console.error("[tenant-template-api] unexpected get error:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { slug } = await params;
  const auth = await requireTenantRequestRole(request, WRITE_ROLES);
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

    const { data: existing, error: existingError } = await db
      .from("portal_templates")
      .select("id, name, summary, section, draft")
      .eq("tenant_id", auth.context.tenant.id)
      .eq("slug", slug)
      .maybeSingle();

    if (existingError) {
      console.error("[tenant-template-api] patch fetch error:", existingError);
      return NextResponse.json({ error: "Failed to fetch template" }, { status: 500 });
    }
    if (!existing) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    const updatePayload: Record<string, unknown> = {};
    if (body.draft !== undefined) {
      if (!validateAcceleratorTemplateDraftShape(body.draft)) {
        return NextResponse.json({ error: "Invalid draft shape" }, { status: 400 });
      }
      updatePayload.draft = mergeAcceleratorTemplateDraft(existing.draft, body.draft);
    }
    if (typeof body.name === "string") updatePayload.name = body.name.trim();
    if (typeof body.summary === "string") updatePayload.summary = body.summary;
    if (typeof body.section === "string") updatePayload.section = body.section.trim();

    if (Object.keys(updatePayload).length === 0) {
      return NextResponse.json({ error: "No editable fields in payload" }, { status: 400 });
    }

    const { data, error } = await db
      .from("portal_templates")
      .update(updatePayload)
      .eq("id", existing.id)
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("[tenant-template-api] patch error:", error);
      return NextResponse.json({ error: "Failed to update template" }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    return NextResponse.json({ template: mapTemplateResponse(data as Record<string, unknown>) });
  } catch (error) {
    console.error("[tenant-template-api] unexpected patch error:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest, { params }: Params) {
  const { slug } = await params;
  const auth = await requireTenantRequestRole(request, WRITE_ROLES);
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

    const { data: existing, error: existingError } = await db
      .from("portal_templates")
      .select("*")
      .eq("tenant_id", auth.context.tenant.id)
      .eq("slug", slug)
      .maybeSingle();

    if (existingError) {
      console.error("[tenant-template-api] post fetch error:", existingError);
      return NextResponse.json({ error: "Failed to fetch template" }, { status: 500 });
    }
    if (!existing) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    if (body.action === "publish") {
      const publishedAt = new Date().toISOString();
      const versionId = crypto.randomUUID();
      const nextVersion = await resolveNextAcceleratorTemplateVersion(db, existing.id as string);

      const { error: versionError } = await db
        .from("portal_template_versions")
        .insert({
          id: versionId,
          portal_template_id: existing.id,
          tenant_id: auth.context.tenant.id,
          version: nextVersion,
          status: "published",
          template_json: existing.draft,
          published_at: publishedAt,
          published_by: auth.context.user.id,
          created_by: auth.context.user.id,
        });

      if (versionError) {
        console.error("[tenant-template-api] publish version error:", versionError);
        return NextResponse.json({ error: "Failed to create template version" }, { status: 500 });
      }

      const { data, error } = await db
        .from("portal_templates")
        .update({
          published: existing.draft,
          published_at: publishedAt,
          version: nextVersion,
          active_published_version_id: versionId,
        })
        .eq("id", existing.id)
        .select("*")
        .maybeSingle();

      if (error) {
        console.error("[tenant-template-api] publish template error:", error);
        return NextResponse.json({ error: "Failed to publish template" }, { status: 500 });
      }
      if (!data) {
        return NextResponse.json({ error: "Template not found" }, { status: 404 });
      }

      return NextResponse.json({ template: mapTemplateResponse(data as Record<string, unknown>) });
    }

    const { data, error } = await db
      .from("portal_templates")
      .update({ draft: existing.published ?? existing.draft })
      .eq("id", existing.id)
      .select("*")
      .maybeSingle();

    if (error) {
      console.error("[tenant-template-api] revert error:", error);
      return NextResponse.json({ error: "Failed to revert template" }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    return NextResponse.json({ template: mapTemplateResponse(data as Record<string, unknown>) });
  } catch (error) {
    console.error("[tenant-template-api] unexpected post error:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Internal server error" }, { status: 500 });
  }
}
