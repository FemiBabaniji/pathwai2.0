import { NextRequest, NextResponse } from "next/server";
import { loadImmigrationBrowserExtensionPortalStatus } from "@/lib/immigration/browser-extension/service";
import { loadAuthorizedPortalDocumentGenerationState } from "@/lib/public-runtime/immigration/operator-document-generation-auth";

const WRITE_ROLES = ["owner", "admin", "editor"] as const;

type Params = {
  params: Promise<{ slug: string }>;
};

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
    const status = await loadImmigrationBrowserExtensionPortalStatus({
      db: auth.state.db,
      portalId: auth.state.portalId,
      tenantId: auth.state.tenantId,
    });
    return NextResponse.json(status);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load browser extension status" },
      { status: 400 },
    );
  }
}
