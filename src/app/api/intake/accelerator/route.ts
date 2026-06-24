import { NextRequest, NextResponse } from "next/server";
import { ACCELERATOR_WRITE_ROLES } from "@/lib/accelerator/access";
import type { AcceleratorIntakePayload } from "@/lib/accelerator/intake/mapping";
import {
  buildFounderPortalReadyState,
  recordFounderPortalReadyEvents,
} from "@/lib/accelerator/intake/founder-portal-ready";
import { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";
import {
  mapAcceleratorIntakePayloadToPatchForProfile,
  resolveAcceleratorTenantProductConfig,
  resolveAcceleratorIntakeMappingProfileFromConfig,
} from "@/lib/accelerator/productization";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import {
  loadPublishedAcceleratorTemplateRowForTenant,
} from "@/lib/accelerator/template-assistant/service";
import {
  buildUpdatedAcceleratorPortalState,
  loadAcceleratorPortalContext,
} from "@/lib/accelerator/update-packet/service";
import { requestTenantIndexRefresh } from "@/lib/accelerator/background-jobs/request-tenant-index-refresh";
import { buildFounderPortalStateUpdateColumns } from "@/lib/founder/published-runtime-repository";
import { requireTenantRequestRole } from "@/lib/tenant/auth";
import { buildPortalUrl, createTenantPortal, getTenantCrudDb } from "@/lib/tenant/crud";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function getRequestHostWithPort(request: NextRequest) {
  return request.headers.get("x-forwarded-host") ?? request.headers.get("host");
}

export async function POST(request: NextRequest) {
  const auth = await requireTenantRequestRole(request, ACCELERATOR_WRITE_ROLES);
  if (!auth.success) return auth.response;

  const db = getTenantCrudDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  try {
    const vertical = await loadTenantVertical(db, auth.context.tenant.id);
    if (vertical !== "accelerator") {
      return NextResponse.json({ error: "Tenant vertical does not expose accelerator intake" }, { status: 404 });
    }

    let body: AcceleratorIntakePayload & { fleetId?: unknown; startupName?: unknown };
    try {
      body = (await request.json()) as AcceleratorIntakePayload & { fleetId?: unknown; startupName?: unknown };
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const startupName = readString(body.startupName);
    if (!startupName) {
      return NextResponse.json({ error: "startupName is required" }, { status: 400 });
    }

    const loadedProductConfig = await loadAcceleratorTenantProductConfig({
      db,
      tenantId: auth.context.tenant.id,
    });
    const productConfig = loadedProductConfig ?? resolveAcceleratorTenantProductConfig({
      id: auth.context.tenant.id,
      slug: auth.context.tenant.slug,
      name: auth.context.tenant.name,
      metadata: {
        vertical: "accelerator",
      },
      settings: null,
    });
    const intakeProfile = resolveAcceleratorIntakeMappingProfileFromConfig(productConfig);

    const templateRow = await loadPublishedAcceleratorTemplateRowForTenant(db, auth.context.tenant.id);
    if (!templateRow) {
      return NextResponse.json(
        { error: "No published startup portfolio template is available for this tenant" },
        { status: 409 },
      );
    }

    const portal = await createTenantPortal({
      db,
      context: auth.context,
      name: startupName,
      clientName: startupName,
      clientWebsite: readString(body.website),
      fleetId: readString(body.fleetId),
      initialPhase: "intake",
      source: "accelerator_intake",
      portalTemplateId: templateRow.id,
      portalTemplateVersionId: templateRow.active_published_version_id ?? null,
      ownerName: readString(body.founderName),
      ownerEmail: readString(body.founderEmail),
    });

    const context = await loadAcceleratorPortalContext({
      db,
      tenantId: auth.context.tenant.id,
      portalId: portal.id,
    });

    if (!context) {
      return NextResponse.json({ error: "Portal was created but accelerator context could not be loaded" }, { status: 500 });
    }

    const portalState = buildUpdatedAcceleratorPortalState({
      context,
      patch: mapAcceleratorIntakePayloadToPatchForProfile(body, intakeProfile),
      portalName: startupName,
      updateSource: "accelerator_intake",
      tenantBranding: {
        tenantName: auth.context.tenant.name ?? null,
      },
    });

    const { error: updateError } = await db
      .from("engagements")
      .update(buildFounderPortalStateUpdateColumns({
        portalState,
        portalName: startupName,
      }))
      .eq("tenant_id", auth.context.tenant.id)
      .eq("id", portal.id);

    if (updateError) {
      console.error("[accelerator-intake-api] portal update error:", updateError);
      return NextResponse.json({ error: "Failed to persist accelerator intake" }, { status: 500 });
    }

    const { data: intakeEventId } = await db.rpc("insert_engagement_event", {
      p_engagement_id: portal.id,
      p_event_type: "accelerator_intake_received",
      p_payload: {
        startupName,
        founderName: readString(body.founderName),
        founderEmail: readString(body.founderEmail),
        fleetId: readString(body.fleetId),
        templateVersionId: templateRow.active_published_version_id ?? null,
      },
      p_actor_id: auth.context.user.id,
      p_actor_type: "user",
      p_automation_account_id: null,
    });

    await requestTenantIndexRefresh({
      db,
      tenantId: auth.context.tenant.id,
      portalId: portal.id,
      reason: "accelerator_intake_received",
      triggerEventType: "accelerator_intake_received",
      idempotencyKey: `accelerator.tenant-index.refresh:${portal.id}:${typeof intakeEventId === "string" ? intakeEventId : "accelerator-intake"}`,
    });

    const founderEmail = readString(body.founderEmail);
    const portalRecord = portal as Record<string, unknown>;
    const shareToken = readString(portalRecord.share_token) ?? readString(portalRecord.shareToken);
    const portalSlug = readString(portalRecord.slug) ?? startupName;
    const portalUrl = buildPortalUrl(
      auth.context.tenant.hostname,
      portalSlug,
      shareToken,
      getRequestHostWithPort(request),
    );
    const portalReady = buildFounderPortalReadyState({
      founderName: readString(body.founderName),
      founderEmail,
      startupName,
      portalUrl,
      portalSlug,
      portalToken: shareToken,
      source: "accelerator_intake",
      status: founderEmail ? "notification_requested" : "not_requested",
      terminologyProfileKey: productConfig.terminologyProfileKey,
    });

    await recordFounderPortalReadyEvents({
      db,
      portalId: portal.id,
      actorId: auth.context.user.id,
      actorType: "user",
      founderName: readString(body.founderName),
      founderEmail,
      startupName,
      templateVersionId: templateRow.active_published_version_id ?? null,
      mode: "created",
      portalReady,
    });

    return NextResponse.json({
      portal: {
        ...portal,
        name: startupName,
        portalState,
      },
      portalSlug,
      portalToken: shareToken,
      portalUrl,
      portalReady,
    }, { status: 201 });
  } catch (error) {
    console.error("[accelerator-intake-api] error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    );
  }
}
