import { NextRequest, NextResponse } from "next/server";
import type { AcceleratorPortalObjectClass, AcceleratorSourceKind } from "@/lib/accelerator/object-system";
import type { PortalBlueprintKind } from "@/lib/accelerator/portal-builder";
import {
  buildClientPortalSolutionDraft,
  listClientPortalSolutionDrafts,
  saveClientPortalSolutionDraft,
  serializeClientPortalSolutionDraftForEditor,
  summarizeClientPortalSolution,
} from "@/lib/accelerator/solutions/client-portal-service";
import {
  readRecord,
  readString,
  readStringArray,
  requireAdminSolutionsRouteContext,
  resolvePlatformAdminWriteUserId,
} from "@/lib/accelerator/solutions/admin-route-helpers";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const routeContext = await requireAdminSolutionsRouteContext({
    request,
    tenantSlug: readString(request.nextUrl.searchParams.get("tenantSlug")),
  });
  if (!routeContext.success) return routeContext.response;

  const solutions = await listClientPortalSolutionDrafts({
    db: routeContext.context.db,
    tenantId: routeContext.context.tenant.id,
  });

  return NextResponse.json({
    tenant: {
      id: routeContext.context.tenant.id,
      slug: routeContext.context.tenant.slug,
      name: routeContext.context.tenant.name,
    },
    solutions: solutions.map(summarizeClientPortalSolution),
  });
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const routeContext = await requireAdminSolutionsRouteContext({
    request,
    tenantSlug: readString(body.tenantSlug),
  });
  if (!routeContext.success) return routeContext.response;
  const actorUserId = resolvePlatformAdminWriteUserId(routeContext.context);

  try {
    const draft = buildClientPortalSolutionDraft({
      tenantId: routeContext.context.tenant.id,
      actorUserId,
      title: readString(body.title),
      solutionSlug: readString(body.solutionSlug),
      solutionType: readString(body.solutionType) as PortalBlueprintKind | null,
      objectClass: readString(body.objectClass) as AcceleratorPortalObjectClass | null,
      selectedWidgetIds: readStringArray(body.selectedWidgetIds),
      sourceKinds: readStringArray(body.sourceKinds) as AcceleratorSourceKind[] | null,
      metadata: {
        ...(readRecord(body.metadata) ?? {}),
        createdFromSurface: "super_admin_solutions",
      },
      generatedAt: readString(body.generatedAt),
    });
    const saved = await saveClientPortalSolutionDraft({
      db: routeContext.context.db,
      draft,
      actorUserId,
    });

    return NextResponse.json({
      tenant: {
        id: routeContext.context.tenant.id,
        slug: routeContext.context.tenant.slug,
        name: routeContext.context.tenant.name,
      },
      solution: serializeClientPortalSolutionDraftForEditor(saved),
    }, { status: 201 });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Failed to create client portal solution.",
    }, { status: 400 });
  }
}
