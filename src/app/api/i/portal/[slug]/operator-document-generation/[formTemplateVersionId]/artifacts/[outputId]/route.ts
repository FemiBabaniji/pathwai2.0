import { NextRequest, NextResponse } from "next/server";
import { loadImmigrationMatterGeneratedPdfArtifact } from "@/lib/immigration/smart-intakes/service";
import { toSmartIntakeSchemaMissingError } from "@/lib/immigration/smart-intakes/schema-setup";
import { loadAuthorizedPortalDocumentGenerationState } from "@/lib/public-runtime/immigration/operator-document-generation-auth";

const WRITE_ROLES = ["owner", "admin", "editor"] as const;

type Params = {
  params: Promise<{ slug: string; formTemplateVersionId: string; outputId: string }>;
};

function buildAttachmentDisposition(fileName: string) {
  const sanitized = fileName.replace(/["\r\n]/g, "_");
  return `attachment; filename="${sanitized}"`;
}

export async function GET(request: NextRequest, { params }: Params) {
  const { slug, formTemplateVersionId, outputId } = await params;
  const auth = await loadAuthorizedPortalDocumentGenerationState({
    request,
    slug,
    allowedRoles: WRITE_ROLES,
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const artifact = await loadImmigrationMatterGeneratedPdfArtifact({
      db: auth.state.db,
      portalId: auth.state.portalId,
      tenantId: auth.state.tenantId,
      formTemplateVersionId,
      outputId,
    });

    if (!artifact) {
      return NextResponse.json({ error: "Generated PDF not found" }, { status: 404 });
    }

    const arrayBuffer = artifact.bytes.buffer.slice(
      artifact.bytes.byteOffset,
      artifact.bytes.byteOffset + artifact.bytes.byteLength,
    ) as ArrayBuffer;

    return new NextResponse(arrayBuffer, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": buildAttachmentDisposition(artifact.fileName),
        "Content-Length": String(artifact.bytes.byteLength),
        "Content-Type": artifact.contentType || "application/pdf",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    const schemaError = toSmartIntakeSchemaMissingError(error);
    if (schemaError) {
      return NextResponse.json(
        {
          code: schemaError.code,
          missingTables: schemaError.missingTables,
          error: schemaError.message,
        },
        { status: 503 },
      );
    }

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to download generated PDF" },
      { status: 400 },
    );
  }
}
