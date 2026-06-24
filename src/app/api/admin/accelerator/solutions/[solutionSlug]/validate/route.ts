import { NextRequest, NextResponse } from "next/server";
import type { AcceleratorSourceKind } from "@/lib/accelerator/object-system";
import type { AcceleratorConnectorBindingInput } from "@/lib/accelerator/state-engine";
import type { PortalBlockInstance, PortalBlueprint, PortalSourceMapping } from "@/lib/accelerator/portal-builder";
import type { ClientPortalSolutionMetricContract } from "@/lib/accelerator/solutions/metric-contracts";
import {
  loadClientPortalSolutionDraft,
  serializeClientPortalSolutionDraftForEditor,
  updateClientPortalSolutionDraftFromEditor,
  validateClientPortalSolutionDraft,
} from "@/lib/accelerator/solutions/client-portal-service";
import {
  readArray,
  readRecord,
  readString,
  readStringArray,
  requireAdminSolutionsRouteContext,
  resolvePlatformAdminWriteUserId,
} from "@/lib/accelerator/solutions/admin-route-helpers";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ solutionSlug: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const { solutionSlug } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const routeContext = await requireAdminSolutionsRouteContext({
    request,
    tenantSlug: readString(body.tenantSlug) ?? readString(request.nextUrl.searchParams.get("tenantSlug")),
  });
  if (!routeContext.success) return routeContext.response;
  const actorUserId = resolvePlatformAdminWriteUserId(routeContext.context);

  const existing = await loadClientPortalSolutionDraft({
    db: routeContext.context.db,
    tenantId: routeContext.context.tenant.id,
    solutionSlug,
  });
  if (!existing) {
    return NextResponse.json({ error: "Solution not found." }, { status: 404 });
  }

  try {
    const candidate = updateClientPortalSolutionDraftFromEditor({
      draft: existing,
      actorUserId,
      update: {
        title: readString(body.title),
        selectedWidgetIds: readStringArray(body.selectedWidgetIds),
        sourceKinds: readStringArray(body.sourceKinds) as AcceleratorSourceKind[] | null,
        blockInstances: readArray(body.blockInstances) as PortalBlockInstance[] | null,
        sourceMappings: readArray(body.sourceMappings) as PortalSourceMapping[] | null,
        connectorBindings: readArray(body.connectorBindings) as AcceleratorConnectorBindingInput[] | null,
        layout: readRecord(body.layout) as PortalBlueprint["pages"][number]["layout"] | null,
        metricContracts: Array.isArray(body.metricContracts)
          ? readArray(body.metricContracts) as ClientPortalSolutionMetricContract[]
          : null,
        metadata: readRecord(body.metadata),
        updatedAt: readString(body.updatedAt),
      },
    });
    const validation = validateClientPortalSolutionDraft(candidate, {
      requirePortalBinding: Boolean(candidate.portalId),
    });

    return NextResponse.json({
      tenant: {
        id: routeContext.context.tenant.id,
        slug: routeContext.context.tenant.slug,
        name: routeContext.context.tenant.name,
      },
      preview: {
        createsPortal: false,
        persistsDraft: false,
        publishesRelease: false,
        runsPrimitive: false,
      },
      solution: serializeClientPortalSolutionDraftForEditor({
        ...candidate,
        validation,
      }),
      validation,
    });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Failed to validate client portal solution.",
    }, { status: 400 });
  }
}
