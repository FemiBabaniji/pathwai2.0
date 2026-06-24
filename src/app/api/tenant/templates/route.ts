import { NextRequest, NextResponse } from "next/server";
import {
  allowLocalReadOnlyAcceleratorTemplates,
  buildReadOnlyAcceleratorTemplateRows,
  listAcceleratorTemplateRows,
  mapAcceleratorTemplateRowToListItem,
} from "@/lib/accelerator/repositories/template-repository";
import { requireTenantRequestRole, type TenantRole } from "@/lib/tenant/auth";
import { getTenantCrudDb } from "@/lib/tenant/crud";
import { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";

const READ_ROLES: TenantRole[] = ["owner", "admin", "editor", "viewer"];

export async function GET(request: NextRequest) {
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

    const { data, error } = await listAcceleratorTemplateRows(db, {
      tenantId: auth.context.tenant.id,
      isAdmin: auth.context.isPlatformAdmin,
    });

    if (error) {
      console.error("[tenant-templates-api] accelerator list error:", error);
      if (allowLocalReadOnlyAcceleratorTemplates()) {
        return NextResponse.json({
          templates: buildReadOnlyAcceleratorTemplateRows().map((template) => ({
            ...template,
            vertical: "accelerator" as const,
            section: "Portfolio",
            isPlanned: false,
            publishedVersionId: null,
          })),
        });
      }
      return NextResponse.json({ error: "Failed to fetch templates" }, { status: 500 });
    }

    const templates = (data ?? []).map((row) => {
      const mapped = mapAcceleratorTemplateRowToListItem(row);
      return {
        ...mapped,
        vertical: "accelerator" as const,
        section: row.section ?? "Portfolio",
        isPlanned: Boolean(row.is_planned),
        publishedVersionId: row.active_published_version_id ?? null,
      };
    });

    if (templates.length === 0 && allowLocalReadOnlyAcceleratorTemplates()) {
      return NextResponse.json({
        templates: buildReadOnlyAcceleratorTemplateRows().map((template) => ({
          ...template,
          vertical: "accelerator" as const,
          section: "Portfolio",
          isPlanned: false,
          publishedVersionId: null,
        })),
      });
    }

    return NextResponse.json({ templates });
  } catch (error) {
    console.error("[tenant-templates-api] unexpected error:", error);
    return NextResponse.json({ error: error instanceof Error ? error.message : "Internal server error" }, { status: 500 });
  }
}
