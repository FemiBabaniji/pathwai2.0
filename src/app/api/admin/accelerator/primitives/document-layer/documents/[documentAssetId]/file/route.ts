import { NextRequest, NextResponse } from "next/server";
import { getEngagementFileUrl } from "@/lib/engagement/storage";
import {
  readString,
  requireAdminSolutionsRouteContext,
} from "@/lib/accelerator/solutions/admin-route-helpers";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ documentAssetId: string }> },
) {
  const { documentAssetId } = await context.params;
  const tenantSlug = readString(request.nextUrl.searchParams.get("tenantSlug"));
  const recordId = readString(request.nextUrl.searchParams.get("recordId"));
  const routeContext = await requireAdminSolutionsRouteContext({ request, tenantSlug });
  if (!routeContext.success) return routeContext.response;
  if (!recordId) {
    return NextResponse.json({ error: "recordId is required." }, { status: 400 });
  }

  const { db, tenant } = routeContext.context;
  const { data, error } = await db
    .from("accelerator_document_assets")
    .select("document_asset_id, tenant_id, portal_id, managed_object_id, storage_path, file_name, content_type")
    .eq("document_asset_id", documentAssetId)
    .eq("tenant_id", tenant.id)
    .eq("managed_object_id", recordId)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message || "Failed to load document asset." }, { status: 500 });
  }
  const asset = data as Record<string, unknown> | null;
  const storagePath = readString(asset?.storage_path);
  if (!asset || !storagePath) {
    return NextResponse.json({ error: "Document asset not found." }, { status: 404 });
  }

  const url = await getEngagementFileUrl(db, storagePath);
  return NextResponse.redirect(url, {
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}
