import { NextRequest, NextResponse } from "next/server";
import {
  requireAcceleratorReadRequestRole,
  requireAcceleratorReadSlugRequestRole,
  requireAcceleratorWriteRequestRole,
  requireAcceleratorWriteSlugRequestRole,
} from "@/lib/accelerator/access";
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
import { getDemoAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ solutionSlug: string }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  const { solutionSlug } = await context.params;
  const tenantSlug = readString(request.nextUrl.searchParams.get("tenantSlug"));
  const auth = tenantSlug
    ? await requireAcceleratorReadSlugRequestRole(request, tenantSlug)
    : await requireAcceleratorReadRequestRole(request);
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const draft = await loadClientPortalSolutionDraft({
    db,
    tenantId: auth.context.tenant.id,
    solutionSlug,
  });
  if (!draft) {
    return NextResponse.json({ error: "Solution not found" }, { status: 404 });
  }

  return NextResponse.json({
    solution: serializeClientPortalSolutionDraftForEditor(draft),
  });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const { solutionSlug } = await context.params;
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const tenantSlug = readString(body.tenantSlug) ?? readString(request.nextUrl.searchParams.get("tenantSlug"));
  const auth = tenantSlug
    ? await requireAcceleratorWriteSlugRequestRole(request, tenantSlug)
    : await requireAcceleratorWriteRequestRole(request);
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const existing = await loadClientPortalSolutionDraft({
    db,
    tenantId: auth.context.tenant.id,
    solutionSlug,
  });
  if (!existing) {
    return NextResponse.json({ error: "Solution not found" }, { status: 404 });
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
    const nextDraft = updateClientPortalSolutionDraftFromEditor({
      draft: existing,
      actorUserId: auth.context.user.id,
      update: {
        title: readString(body.title),
        selectedWidgetIds: readStringArray(body.selectedWidgetIds),
        sourceKinds: readStringArray(body.sourceKinds) as AcceleratorSourceKind[] | null,
        blockInstances: readArray(body.blockInstances) as PortalBlockInstance[] | null,
        sourceMappings: readArray(body.sourceMappings) as PortalSourceMapping[] | null,
        sourceIntakeSections: readArray(body.sourceIntakeSections) as AcceleratorQuestionnaireSection[] | null,
        connectorBindings: readArray(body.connectorBindings) as AcceleratorConnectorBindingInput[] | null,
        layout: readRecordOrNull(body.layout) as PortalBlueprint["pages"][number]["layout"] | null,
        metricContracts: Array.isArray(body.metricContracts)
          ? readArray(body.metricContracts) as ClientPortalSolutionMetricContract[]
          : null,
        metadata: readRecordOrNull(body.metadata),
        updatedAt: nextUpdatedAt,
      },
    });
    const saved = await saveClientPortalSolutionDraftIfUnchanged({
      db,
      draft: nextDraft,
      expectedStatus: existing.status,
      expectedUpdatedAt,
      actorUserId: auth.context.user.id,
    });

    return NextResponse.json({
      solution: serializeClientPortalSolutionDraftForEditor(saved),
    });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Failed to update client portal solution.",
    }, { status: statusForClientPortalSolutionRevisionError(error) });
  }
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : null;
}

function readRecordOrNull(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readArray(value: unknown) {
  return Array.isArray(value) ? value : null;
}

function isMutableDraftStatus(status: string) {
  return status === "draft" || status === "validated";
}
