import { NextRequest, NextResponse } from "next/server";
import { listImmigrationMatterFormGenerationReadiness } from "@/lib/immigration/smart-intakes/service";
import { toSmartIntakeSchemaMissingError } from "@/lib/immigration/smart-intakes/schema-setup";
import { loadAuthorizedPortalDocumentGenerationState } from "@/lib/public-runtime/immigration/operator-document-generation-auth";

const WRITE_ROLES = ["owner", "admin", "editor"] as const;

type Params = {
  params: Promise<{ slug: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export async function GET(request: NextRequest, { params }: Params) {
  const { slug } = await params;
  const auth = await loadAuthorizedPortalDocumentGenerationState({
    request,
    slug,
    allowedRoles: WRITE_ROLES,
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const selectedPersonId = readString(request.nextUrl.searchParams.get("personId"));
    const forms = await listImmigrationMatterFormGenerationReadiness({
      db: auth.state.db,
      portalId: auth.state.portalId,
      tenantId: auth.state.tenantId,
      selectedPersonId,
    });

    return NextResponse.json({ forms });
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
      { error: error instanceof Error ? error.message : "Failed to load matter-bank form readiness" },
      { status: 400 },
    );
  }
}
