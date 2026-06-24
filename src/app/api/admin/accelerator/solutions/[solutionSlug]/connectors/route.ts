import { NextRequest, NextResponse } from "next/server";
import type { AcceleratorConnectorBindingInput } from "@/lib/accelerator/state-engine";
import {
  loadClientPortalSolutionDraft,
  saveClientPortalSolutionDraftIfUnchanged,
  serializeClientPortalSolutionDraftForEditor,
  updateClientPortalSolutionDraftFromEditor,
} from "@/lib/accelerator/solutions/client-portal-service";
import {
  createNextClientPortalSolutionUpdatedAt,
  requireClientPortalSolutionExpectedUpdatedAt,
  statusForClientPortalSolutionRevisionError,
} from "@/lib/accelerator/solutions/client-portal/revision-guard";
import {
  readArray,
  readString,
  requireAdminSolutionsRouteContext,
  resolvePlatformAdminWriteUserId,
} from "@/lib/accelerator/solutions/admin-route-helpers";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ solutionSlug: string }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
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
  if (!isMutableDraftStatus(existing.status)) {
    return NextResponse.json({
      error: "Only draft or validated solutions can be edited. Create a new draft revision instead.",
    }, { status: 409 });
  }

  try {
    const expectedUpdatedAt = requireClientPortalSolutionExpectedUpdatedAt({
      currentUpdatedAt: existing.updatedAt ?? null,
      operation: "Updating client portal solution connector bindings",
      value: body.expectedUpdatedAt,
    });
    const nextUpdatedAt = createNextClientPortalSolutionUpdatedAt(expectedUpdatedAt);
    const connectorBindings = readArray(body.connectorBindings) as AcceleratorConnectorBindingInput[] | null;
    if (!connectorBindings) {
      return NextResponse.json({ error: "connectorBindings must be an array." }, { status: 400 });
    }

    const updated = updateClientPortalSolutionDraftFromEditor({
      draft: existing,
      actorUserId,
      update: {
        connectorBindings,
        metadata: {
          connectorConfigurationUpdatedFrom: "super_admin_solutions",
        },
        updatedAt: nextUpdatedAt,
      },
    });
    const saved = await saveClientPortalSolutionDraftIfUnchanged({
      db: routeContext.context.db,
      draft: updated,
      expectedStatus: existing.status,
      expectedUpdatedAt,
      actorUserId,
    });

    return NextResponse.json({
      tenant: {
        id: routeContext.context.tenant.id,
        slug: routeContext.context.tenant.slug,
        name: routeContext.context.tenant.name,
      },
      solution: serializeClientPortalSolutionDraftForEditor(saved),
    });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Failed to update connector bindings.",
    }, { status: statusForClientPortalSolutionRevisionError(error) });
  }
}

function isMutableDraftStatus(status: string) {
  return status === "draft" || status === "validated";
}
