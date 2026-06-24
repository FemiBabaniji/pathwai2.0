import { NextRequest, NextResponse } from "next/server";
import type { AcceleratorConnectorBindingInput } from "@/lib/accelerator/state-engine";
import {
  assertClientPortalDraftReadyForPublish,
  buildOperatorSolutionStateEngineContext,
  claimClientPortalSolutionDraftPublishIfUnchanged,
  loadClientPortalSolutionDraft,
  publishClientPortalSolutionDraftWithTemporalProvisioning,
  releaseClientPortalSolutionDraftPublishClaimIfUnchanged,
  serializeClientPortalSolutionDraftForEditor,
  summarizeClientPortalProvisioningResult,
  type ClientPortalSolutionDraft,
} from "@/lib/accelerator/solutions/client-portal-service";
import { getAcceleratorTemporalClient } from "@/lib/accelerator/orchestration/temporal/client";
import {
  assertProductionTenantForSignedPublish,
  buildAdminRequestSessionFingerprint,
  readArray,
  readString,
  requireAdminSolutionsRouteContext,
  resolvePlatformAdminWriteUserId,
} from "@/lib/accelerator/solutions/admin-route-helpers";
import { loadTenantPortal } from "@/lib/tenant/crud";
import { readClientPortalPublishAccessPolicy } from "@/lib/accelerator/solutions/client-portal/publish-access-policy";
import { resolveClientPortalPublishConnectorBindings } from "@/lib/accelerator/solutions/client-portal/connectors";
import {
  buildClientPortalPublishIntentEvidence,
  readSignedClientPortalPublishIntent,
  requireClientPortalPublishIntentSecret,
  verifyClientPortalPublishIntent,
} from "@/lib/accelerator/solutions/client-portal/publish-intent";
import { recordClientPortalPublishAdminAuditEvent } from "@/lib/accelerator/solutions/client-portal/publish-admin-audit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ solutionSlug: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const { solutionSlug } = await context.params;
  let body: Record<string, unknown>;
  let claimedDraft: ClientPortalSolutionDraft | null = null;
  let publishCompleted = false;
  let temporalProvisioningAttempted = false;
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
  if (!actorUserId) {
    return NextResponse.json({
      error: "Publishing a signed production release requires a real platform admin user.",
    }, { status: 400 });
  }
  try {
    assertProductionTenantForSignedPublish(routeContext.context);
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Demo tenants cannot execute signed production publish.",
    }, { status: 409 });
  }

  if (body.confirmPublish === true) {
    return NextResponse.json({
      error: "confirmPublish booleans are no longer accepted. Prepare and submit a signed production publishIntent.",
    }, { status: 409 });
  }

  const draft = await loadClientPortalSolutionDraft({
    db: routeContext.context.db,
    tenantId: routeContext.context.tenant.id,
    solutionSlug,
  });
  if (!draft) {
    return NextResponse.json({ error: "Solution not found." }, { status: 404 });
  }
  const statusGate = validateAdminPublishStatus({ draft });
  if (!statusGate.ok) {
    return NextResponse.json({ error: statusGate.error }, { status: 409 });
  }

  try {
    const requestedConnectorBindings = readConnectorBindings(body.connectorBindings);
    const effectiveConnectorBindings = body.createPortal === true ? null : requestedConnectorBindings;
    const accessPolicy = readClientPortalPublishAccessPolicy(body);
    assertClientPortalDraftReadyForPublish({
      draft,
      connectorBindings: effectiveConnectorBindings,
    });
    const signedIntent = readSignedClientPortalPublishIntent(body.publishIntent);
    if (!signedIntent) {
      return NextResponse.json({ error: "A signed publishIntent is required before Super Admin publish can create portal/runtime state." }, { status: 400 });
    }
    if (body.createPortal === true && draft.portalId !== signedIntent.evidence.portal.portalId) {
      throw new Error("Signed createPortal publish requires the draft to already be bound by the publish-intent review. Prepare a new signed publishIntent with createPortal before publishing.");
    }
    const publishTenantContext = routeContext.context.tenantContext;
    const portal = await resolveExistingPortalForSignedPublish({
      db: routeContext.context.db,
      tenantContext: publishTenantContext,
      body,
      existingDraftPortalId: draft.portalId,
    });
    const portalId = readRequiredString((portal as Record<string, unknown>).id, "portal id");
    const connectorBindings = await resolveClientPortalPublishConnectorBindings({
      db: routeContext.context.db,
      draft,
      portalId,
      requestConnectorBindings: effectiveConnectorBindings,
    });
    assertClientPortalDraftReadyForPublish({ draft, connectorBindings });
    const platformAdminUser = routeContext.context.platformAdmin.user;
    const expectedEvidence = buildClientPortalPublishIntentEvidence({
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
      publishedAt: signedIntent.evidence.release.publishedAt,
      tenant: routeContext.context.tenant,
    });
    const verifiedIntent = verifyClientPortalPublishIntent({
      expectedEvidence,
      intent: signedIntent,
      secret: requireClientPortalPublishIntentSecret(),
      confirmationPhrase: readString(body.confirmationPhrase),
    });
    try {
      await recordClientPortalPublishAdminAuditEvent({
        action: "accelerator.solution_publish_intent.executed",
        actorEmail: readString(platformAdminUser.email),
        actorUserId,
        db: routeContext.context.db,
        draft,
        intent: verifiedIntent,
      });
    } catch (error) {
      return NextResponse.json({
        error: error instanceof Error ? error.message : "Failed to record signed production publish execution audit event.",
      }, { status: 500 });
    }
    claimedDraft = await claimClientPortalSolutionDraftPublishIfUnchanged({
      actorUserId,
      claimedAt: verifiedIntent.evidence.release.publishedAt,
      db: routeContext.context.db,
      draft,
      expectedUpdatedAt: verifiedIntent.evidence.solution.expectedUpdatedAt,
      publishIntentEvidenceHash: verifiedIntent.evidenceHash,
      publishIntentId: verifiedIntent.intentId,
    });
    const temporalClient = await getAcceleratorTemporalClient();
    const published = await publishClientPortalSolutionDraftWithTemporalProvisioning({
      db: routeContext.context.db,
      draft: claimedDraft,
      portalId,
      accessPolicy,
      context: buildOperatorSolutionStateEngineContext({
        authContext: publishTenantContext,
        portalId,
        host: request.nextUrl.host,
        now: verifiedIntent.evidence.release.publishedAt,
      }),
      temporalClient,
      connectorBindings,
      actorUserId,
      expectedDraftUpdatedAt: claimedDraft.updatedAt,
      onTemporalProvisioningAttempted: () => {
        temporalProvisioningAttempted = true;
      },
      publishedAt: verifiedIntent.evidence.release.publishedAt,
      publishIntentEvidenceHash: verifiedIntent.evidenceHash,
      publishIntentId: verifiedIntent.intentId,
      releaseProvenanceHash: verifiedIntent.evidence.release.releaseProvenanceHash,
    });
    const summary = summarizeClientPortalProvisioningResult(published, request.nextUrl.origin, { tenantPortal: portal });
    if (
      summary.release.releaseId !== verifiedIntent.evidence.release.releaseId
      || summary.portalInstance.portalId !== verifiedIntent.evidence.portal.portalId
      || summary.generatedAppUrl !== verifiedIntent.evidence.release.generatedAppUrl
    ) {
      throw new Error("Temporal publish result does not match the signed release-scoped publish intent.");
    }
    publishCompleted = true;

    return NextResponse.json({
      tenant: {
        id: routeContext.context.tenant.id,
        slug: routeContext.context.tenant.slug,
        name: routeContext.context.tenant.name,
      },
      solution: serializeClientPortalSolutionDraftForEditor(published.draft),
      ...summary,
    });
  } catch (error) {
    if (claimedDraft && !publishCompleted && !temporalProvisioningAttempted && (draft.status === "draft" || draft.status === "validated")) {
      try {
        await releaseClientPortalSolutionDraftPublishClaimIfUnchanged({
          actorUserId,
          claimedDraft,
          db: routeContext.context.db,
          errorMessage: error instanceof Error ? error.message : "Failed to publish client portal solution.",
          failedAt: new Date().toISOString(),
          previousStatus: draft.status,
        });
      } catch {
        // Preserve the original publish failure; claim release can be repaired from the signed claim metadata.
      }
    }
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Failed to publish client portal solution.",
    }, { status: 400 });
  }
}

async function resolveExistingPortalForSignedPublish(args: {
  db: Parameters<typeof loadTenantPortal>[0];
  tenantContext: Parameters<typeof buildOperatorSolutionStateEngineContext>[0]["authContext"];
  body: Record<string, unknown>;
  existingDraftPortalId: string | null;
}) {
  const portalId = readString(args.body.portalId) ?? args.existingDraftPortalId;
  if (portalId) {
    const portal = await loadTenantPortal(args.db, args.tenantContext.tenant.id, portalId);
    if (!portal) {
      throw new Error("Selected portal does not belong to this tenant.");
    }
    return portal;
  }

  throw new Error("portalId is required before signed production publish review.");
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

function validateAdminPublishStatus(args: {
  draft: { status: string; updatedAt?: string | null };
}) {
  if (args.draft.status === "draft" || args.draft.status === "validated") return { ok: true as const };
  if (args.draft.status === "instantiated" || args.draft.status === "published") {
    return {
      ok: false as const,
      error: "Repair publish is not supported by the signed production publish flow. Create a new draft revision before publishing again.",
    };
  }

  return { ok: false as const, error: "Only draft or validated solutions can be published." };
}
