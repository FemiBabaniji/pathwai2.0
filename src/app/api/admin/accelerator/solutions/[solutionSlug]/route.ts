import { NextRequest, NextResponse } from "next/server";
import type { AcceleratorSourceKind } from "@/lib/accelerator/object-system";
import type { AcceleratorQuestionnaireSection } from "@/lib/accelerator/questionnaire-templates-shared";
import type { AcceleratorConnectorBindingInput } from "@/lib/accelerator/state-engine";
import type { PortalBlockInstance, PortalBlueprint, PortalSourceMapping } from "@/lib/accelerator/portal-builder";
import type { ClientPortalSolutionMetricContract } from "@/lib/accelerator/solutions/metric-contracts";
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

export async function GET(request: NextRequest, context: RouteContext) {
  const { solutionSlug } = await context.params;
  const routeContext = await requireAdminSolutionsRouteContext({
    request,
    tenantSlug: readString(request.nextUrl.searchParams.get("tenantSlug")),
  });
  if (!routeContext.success) return routeContext.response;

  const draft = await loadClientPortalSolutionDraft({
    db: routeContext.context.db,
    tenantId: routeContext.context.tenant.id,
    solutionSlug,
  });
  if (!draft) {
    return NextResponse.json({ error: "Solution not found." }, { status: 404 });
  }

  return NextResponse.json({
    tenant: {
      id: routeContext.context.tenant.id,
      slug: routeContext.context.tenant.slug,
      name: routeContext.context.tenant.name,
    },
    solution: serializeClientPortalSolutionDraftForEditor(draft),
  });
}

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
      operation: "Updating a client portal solution draft",
      value: body.expectedUpdatedAt,
    });
    const nextUpdatedAt = createNextClientPortalSolutionUpdatedAt(expectedUpdatedAt);
    const updated = updateClientPortalSolutionDraftFromEditor({
      draft: existing,
      actorUserId,
      update: {
        title: readString(body.title),
        selectedWidgetIds: readStringArray(body.selectedWidgetIds),
        sourceKinds: readStringArray(body.sourceKinds) as AcceleratorSourceKind[] | null,
        blockInstances: readArray(body.blockInstances) as PortalBlockInstance[] | null,
        sourceMappings: readArray(body.sourceMappings) as PortalSourceMapping[] | null,
        sourceIntakeSections: readArray(body.sourceIntakeSections) as AcceleratorQuestionnaireSection[] | null,
        connectorBindings: readArray(body.connectorBindings) as AcceleratorConnectorBindingInput[] | null,
        layout: readRecord(body.layout) as PortalBlueprint["pages"][number]["layout"] | null,
        metricContracts: Array.isArray(body.metricContracts)
          ? readArray(body.metricContracts) as ClientPortalSolutionMetricContract[]
          : null,
        metadata: readRecord(body.metadata),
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
      error: error instanceof Error ? error.message : "Failed to update client portal solution.",
    }, { status: statusForClientPortalSolutionRevisionError(error) });
  }
}

function isMutableDraftStatus(status: string) {
  return status === "draft" || status === "validated";
}
