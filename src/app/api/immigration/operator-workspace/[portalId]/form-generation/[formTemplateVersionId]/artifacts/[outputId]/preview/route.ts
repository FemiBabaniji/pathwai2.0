import { NextRequest, NextResponse } from "next/server";
import { loadImmigrationMatterGeneratedPreviewArtifact } from "@/lib/immigration/smart-intakes/service";
import { requireTenantRequestRole } from "@/lib/tenant/auth";
import { getTenantCrudDb, loadTenantPortal } from "@/lib/tenant/crud";

const WRITE_ROLES = ["owner", "admin", "editor"] as const;

type Params = {
  params: Promise<{ portalId: string; formTemplateVersionId: string; outputId: string }>;
};

function buildInlineDisposition(fileName: string) {
  const sanitized = fileName.replace(/["\r\n]/g, "_");
  return `inline; filename="${sanitized}"`;
}

export async function GET(request: NextRequest, { params }: Params) {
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
    const artifact = await loadImmigrationMatterGeneratedPreviewArtifact({
      db,
      portalId,
      tenantId: auth.context.tenant.id,
      formTemplateVersionId,
      outputId,
    });

    if (!artifact) {
      return NextResponse.json({ error: "Generated preview PDF not found" }, { status: 404 });
    }

    const arrayBuffer = artifact.bytes.buffer.slice(
      artifact.bytes.byteOffset,
      artifact.bytes.byteOffset + artifact.bytes.byteLength,
    ) as ArrayBuffer;

    return new NextResponse(arrayBuffer, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": buildInlineDisposition(artifact.fileName),
        "Content-Length": String(artifact.bytes.byteLength),
        "Content-Type": artifact.contentType || "application/pdf",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to preview generated PDF" },
      { status: 400 },
    );
  }
}
