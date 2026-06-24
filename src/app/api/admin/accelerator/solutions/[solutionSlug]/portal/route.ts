import { NextRequest, NextResponse } from "next/server";
import type { AcceleratorConnectorBindingInput } from "@/lib/accelerator/state-engine";
import {
  createAndBindClientPortalSolutionPortal,
  isClientPortalSolutionPortalCreateAttemptError,
} from "@/lib/accelerator/solutions/client-portal/portal-create-and-bind";
import {
  loadClientPortalSolutionDraft,
  readPortalCreateIdempotencyKey,
  serializeClientPortalSolutionDraftForEditor,
} from "@/lib/accelerator/solutions/client-portal-service";
import {
  createNextClientPortalSolutionUpdatedAt,
  requireClientPortalSolutionExpectedUpdatedAt,
  statusForClientPortalSolutionRevisionError,
} from "@/lib/accelerator/solutions/client-portal/revision-guard";
import {
  assertProductionTenantForSignedPublish,
  readArray,
  readString,
  requireAdminSolutionsRouteContext,
  resolvePlatformAdminWriteUserId,
} from "@/lib/accelerator/solutions/admin-route-helpers";
import { recordClientPortalCreateAppAdminAuditEvent } from "@/lib/accelerator/solutions/client-portal/publish-admin-audit";
import { readClientPortalPublishAccessPolicy } from "@/lib/accelerator/solutions/client-portal/publish-access-policy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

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

  try {
    const actorUserId = resolvePlatformAdminWriteUserId(routeContext.context);
    if (!actorUserId) {
      throw new Error("Creating and binding a portal requires a real platform admin user.");
    }
    try {
      assertProductionTenantForSignedPublish(routeContext.context);
    } catch (error) {
      return NextResponse.json({
        error: error instanceof Error ? error.message : "Demo tenants cannot create a production client portal.",
      }, { status: 409 });
    }
    const draft = await loadClientPortalSolutionDraft({
      db: routeContext.context.db,
      tenantId: routeContext.context.tenant.id,
      solutionSlug,
    });
    if (!draft) return NextResponse.json({ error: "Solution not found." }, { status: 404 });
    const expectedUpdatedAt = requireClientPortalSolutionExpectedUpdatedAt({
      currentUpdatedAt: draft.updatedAt ?? null,
      operation: "Creating and binding a client portal solution portal",
      value: body.expectedUpdatedAt,
    });
    const boundAt = createNextClientPortalSolutionUpdatedAt(expectedUpdatedAt);

    const idempotencyKey = readPortalCreateIdempotencyKey(body.portalCreateIdempotencyKey);
    const connectorBindings = readConnectorBindings(body.connectorBindings);
    const portalDescription = readString(body.portalDescription);
    const portalName = readString(body.portalName);
    const portalSlug = readString(body.portalSlug);
    const accessPolicy = readString(body.accessMode) ? readClientPortalPublishAccessPolicy(body) : null;
    try {
      await recordClientPortalCreateAppAdminAuditEvent({
        accessPolicy,
        action: "accelerator.solution_portal_create.authorized",
        actorEmail: readString(routeContext.context.platformAdmin.user.email),
        actorUserId,
        connectorBindings: connectorBindings ?? [],
        db: routeContext.context.db,
        draft,
        idempotencyKey,
        portalDescription,
        portalName,
        portalSlug,
        tenant: routeContext.context.tenant,
      });
    } catch (error) {
      return NextResponse.json({
        error: error instanceof Error ? error.message : "Failed to record client portal creation audit event.",
      }, { status: 500 });
    }
    const created = await createAndBindClientPortalSolutionPortal({
      actorUserId,
      boundAt,
      connectorBindings,
      db: routeContext.context.db,
      draft,
      expectedUpdatedAt,
      idempotencyKey,
      portalDescription,
      portalName,
      portalSlug,
      tenantContext: routeContext.context.tenantContext,
    });

    return NextResponse.json({
      tenant: {
        id: routeContext.context.tenant.id,
        slug: routeContext.context.tenant.slug,
        name: routeContext.context.tenant.name,
      },
      tenantPortal: summarizeTenantPortal(created.portal),
      solution: serializeClientPortalSolutionDraftForEditor(created.solution),
    }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create and bind tenant portal.";
    const status = isClientPortalSolutionPortalCreateAttemptError(error)
      ? 409
      : statusForClientPortalSolutionRevisionError(error);
    return NextResponse.json({ error: message }, { status });
  }
}

function readConnectorBindings(value: unknown): AcceleratorConnectorBindingInput[] | null {
  const rows = readArray(value);
  if (!rows) return null;

  return rows.map((item) => {
    const record = item && typeof item === "object" && !Array.isArray(item)
      ? item as Record<string, unknown>
      : {};
    return {
      bindingId: readRequiredString(record.bindingId, "connector binding id"),
      sourceKind: readRequiredString(record.sourceKind, "connector source kind") as AcceleratorConnectorBindingInput["sourceKind"],
      displayName: readRequiredString(record.displayName, "connector display name"),
      connectionState: readConnectionState(record.connectionState),
      primitiveRoute: "accelerator.source.capture",
      metadata: record.metadata && typeof record.metadata === "object" && !Array.isArray(record.metadata)
        ? record.metadata as Record<string, unknown>
        : {},
    };
  });
}

function readConnectionState(value: unknown): AcceleratorConnectorBindingInput["connectionState"] {
  if (value === "connected" || value === "disabled") return value;
  return "needs_credentials";
}

function summarizeTenantPortal(value: unknown) {
  const record = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
  if (!record) return null;
  return {
    portalId: readString(record.id) ?? readString(record.portal_id),
    name: readString(record.name) ?? readString(record.title),
    slug: readString(record.slug),
    phase: readString(record.phase) ?? readString(record.status),
  };
}

function readRequiredString(value: unknown, label: string) {
  const stringValue = readString(value);
  if (!stringValue) throw new Error(`${label} is required.`);
  return stringValue;
}
