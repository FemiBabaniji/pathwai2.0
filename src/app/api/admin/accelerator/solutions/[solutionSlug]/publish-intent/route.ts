import { NextRequest, NextResponse } from "next/server";
import {
  assertClientPortalDraftReadyForPublish,
  loadClientPortalSolutionDraft,
  readPortalCreateIdempotencyKey,
  serializeClientPortalSolutionDraftForEditor,
} from "@/lib/accelerator/solutions/client-portal-service";
import {
  createAndBindClientPortalSolutionPortal,
} from "@/lib/accelerator/solutions/client-portal/portal-create-and-bind";
import {
  buildClientPortalPublishIntentEvidence,
  requireClientPortalPublishIntentSecret,
  signClientPortalPublishIntent,
} from "@/lib/accelerator/solutions/client-portal/publish-intent";
import {
  recordClientPortalCreateAppAdminAuditEvent,
  recordClientPortalPublishAdminAuditEvent,
} from "@/lib/accelerator/solutions/client-portal/publish-admin-audit";
import {
  createNextClientPortalSolutionUpdatedAt,
  requireClientPortalSolutionExpectedUpdatedAt,
  statusForClientPortalSolutionRevisionError,
} from "@/lib/accelerator/solutions/client-portal/revision-guard";
import {
  assertProductionTenantForSignedPublish,
  buildAdminRequestSessionFingerprint,
  readArray,
  readString,
  requireAdminSolutionsRouteContext,
  resolvePlatformAdminWriteUserId,
} from "@/lib/accelerator/solutions/admin-route-helpers";
import { readClientPortalPublishAccessPolicy } from "@/lib/accelerator/solutions/client-portal/publish-access-policy";
import { resolveClientPortalPublishConnectorBindings } from "@/lib/accelerator/solutions/client-portal/connectors";
import { loadTenantPortal } from "@/lib/tenant/crud";
import type { AcceleratorConnectorBindingInput } from "@/lib/accelerator/state-engine";
import { summarizeTenantPortal } from "@/lib/accelerator/solutions/client-portal/publish-response";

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
      throw new Error("Preparing a signed production publish intent requires a real platform admin user.");
    }
    try {
      assertProductionTenantForSignedPublish(routeContext.context);
    } catch (error) {
      return NextResponse.json({
        error: error instanceof Error ? error.message : "Demo tenants cannot prepare signed production publish.",
      }, { status: 409 });
    }
    let draft = await loadClientPortalSolutionDraft({
      db: routeContext.context.db,
      tenantId: routeContext.context.tenant.id,
      solutionSlug,
    });
    if (!draft) {
      return NextResponse.json({ error: "Solution not found." }, { status: 404 });
    }
    if (draft.status !== "draft" && draft.status !== "validated") {
      return NextResponse.json({ error: "Only draft or validated solutions can prepare a signed production publish intent." }, { status: 409 });
    }
    const expectedUpdatedAt = requireClientPortalSolutionExpectedUpdatedAt({
      currentUpdatedAt: draft.updatedAt ?? null,
      operation: "Preparing a signed production publish intent",
      value: body.expectedUpdatedAt,
    });

    const requestConnectorBindings = readConnectorBindings(body.connectorBindings);
    let publishConnectorBindings: readonly AcceleratorConnectorBindingInput[] | null = requestConnectorBindings;
    let portalId = readString(body.portalId) ?? draft.portalId;
    let portal: unknown = null;
    const accessPolicy = readClientPortalPublishAccessPolicy(body);
    if (body.createPortal === true) {
      if (!requestConnectorBindings?.length) {
        throw new Error("Client portal solution cannot publish with fake or unconfigured data sources: createPortal requires explicit live connectorBindings.");
      }
      assertClientPortalDraftReadyForPublish({
        draft,
        connectorBindings: requestConnectorBindings,
      });
      const boundAt = createNextClientPortalSolutionUpdatedAt(expectedUpdatedAt);
      const portalCreateIdempotencyKey = readPortalCreateIdempotencyKey(body.portalCreateIdempotencyKey ?? draft.solutionDesignSessionId);
      const portalDescription = readString(body.portalDescription);
      const portalName = readString(body.portalName);
      const portalSlug = readString(body.portalSlug);
      try {
        await recordClientPortalCreateAppAdminAuditEvent({
          accessPolicy,
          action: "accelerator.solution_portal_create.authorized",
          actorEmail: readString(routeContext.context.platformAdmin.user.email),
          actorUserId,
          connectorBindings: requestConnectorBindings,
          db: routeContext.context.db,
          draft,
          idempotencyKey: portalCreateIdempotencyKey,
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
        connectorBindings: requestConnectorBindings,
        db: routeContext.context.db,
        draft,
        expectedUpdatedAt,
        idempotencyKey: portalCreateIdempotencyKey,
        portalDescription,
        portalName,
        portalSlug,
        tenantContext: routeContext.context.tenantContext,
      });
      draft = created.solution;
      portal = created.portal;
      portalId = created.portalId;
      publishConnectorBindings = created.solution.connectorBindings;
    }
    if (!portalId) {
      return NextResponse.json({
        error: "A signed production publish intent requires an existing selected portal or createPortal with a stable portalCreateIdempotencyKey.",
      }, { status: 409 });
    }
    portal = portal ?? await loadTenantPortal(routeContext.context.db, routeContext.context.tenant.id, portalId);
    if (!portal) {
      return NextResponse.json({ error: "Selected portal does not belong to this tenant." }, { status: 404 });
    }

    assertClientPortalDraftReadyForPublish({
      draft,
      connectorBindings: publishConnectorBindings,
    });
    const connectorBindings = await resolveClientPortalPublishConnectorBindings({
      db: routeContext.context.db,
      draft,
      portalId,
      requestConnectorBindings: publishConnectorBindings,
    });
    assertClientPortalDraftReadyForPublish({ draft, connectorBindings });

    const publishedAt = new Date().toISOString();
    const platformAdminUser = routeContext.context.platformAdmin.user;
    const evidence = buildClientPortalPublishIntentEvidence({
      accessPolicy,
      connectorBindings,
      draft,
      operator: {
        platformAdminUserId: platformAdminUser.id,
        email: readString(platformAdminUser.email),
        provider: readString(platformAdminUser.app_metadata?.provider),
        sessionFingerprint: buildAdminRequestSessionFingerprint(request),
        writeUserId: actorUserId,
      },
      origin: request.nextUrl.origin,
      portal: portal as Record<string, unknown>,
      publishedAt,
      tenant: routeContext.context.tenant,
    });
    const publishIntent = signClientPortalPublishIntent({
      evidence,
      secret: requireClientPortalPublishIntentSecret(),
    });
    try {
      await recordClientPortalPublishAdminAuditEvent({
        action: "accelerator.solution_publish_intent.issued",
        actorEmail: readString(platformAdminUser.email),
        actorUserId,
        db: routeContext.context.db,
        draft,
        intent: publishIntent,
      });
    } catch (error) {
      return NextResponse.json({
        error: error instanceof Error ? error.message : "Failed to record signed production publish intent audit event.",
      }, { status: 500 });
    }

    return NextResponse.json({
      publishIntent,
      evidence,
      solution: serializeClientPortalSolutionDraftForEditor(draft),
      tenantPortal: summarizeTenantPortal(portal, request.nextUrl.origin),
    });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Failed to prepare production publish intent.",
    }, { status: statusForClientPortalSolutionRevisionError(error) });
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

function readRequiredString(value: unknown, label: string) {
  const stringValue = readString(value);
  if (!stringValue) throw new Error(`${label} is required.`);
  return stringValue;
}
