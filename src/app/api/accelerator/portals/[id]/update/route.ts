import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorWriteRequestRole } from "@/lib/accelerator/access";
import { getTenantCrudDb } from "@/lib/tenant/crud";
import { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";
import {
  buildUpdatedAcceleratorPortalState,
  loadAcceleratorPortalContext,
} from "@/lib/accelerator/update-packet/service";
import { buildFounderProfileDraft, type FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import { mergeAcceleratorDataPack } from "@/lib/accelerator/packet/build-packet";
import {
  applyPortfolioDraftMutation,
  applyPortfolioStoredStateMutation,
  resolveOperatorOverrideCanonicalPaths,
} from "@/lib/accelerator/portfolio";
import { buildFounderPortalStateUpdateColumns } from "@/lib/founder/published-runtime-repository";

type Params = { params: Promise<{ id: string }> };

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function buildDraftUpdates(currentDraft: FounderProfileDraft, nextDraft: FounderProfileDraft) {
  return (Object.keys(currentDraft) as Array<keyof FounderProfileDraft>).reduce<Partial<FounderProfileDraft>>((updates, key) => {
    if (currentDraft[key] !== nextDraft[key]) {
      Object.assign(updates, { [key]: nextDraft[key] });
    }
    return updates;
  }, {});
}

export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const auth = await requireAcceleratorWriteRequestRole(request);
  if (!auth.success) return auth.response;

  const db = getTenantCrudDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  try {
    const vertical = await loadTenantVertical(db, auth.context.tenant.id);
    if (vertical !== "accelerator") {
      return NextResponse.json({ error: "Tenant vertical does not expose accelerator portal updates" }, { status: 404 });
    }

    let body: { patch?: unknown; startupName?: unknown };
    try {
      body = (await request.json()) as { patch?: unknown; startupName?: unknown };
    } catch {
      return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const context = await loadAcceleratorPortalContext({
      db,
      tenantId: auth.context.tenant.id,
      portalId: id,
    });

    if (!context) {
      return NextResponse.json({ error: "Accelerator portal not found" }, { status: 404 });
    }

    const startupName = readString(body.startupName)
      ?? readString((body.patch as Record<string, unknown> | null)?.startup && typeof (body.patch as Record<string, unknown>).startup === "object"
        ? ((body.patch as Record<string, unknown>).startup as Record<string, unknown>).name
        : null)
      ?? context.portal.name;
    const updatedAt = new Date().toISOString();
    const currentDraft = buildFounderProfileDraft(context.snapshot.acceleratorDataPack);
    const nextDraft = buildFounderProfileDraft(mergeAcceleratorDataPack(
      context.snapshot.acceleratorDataPack,
      body.patch,
      startupName,
      {
        ownership: {
          source: "operator_update",
          founderClaimed: context.claimState?.founderClaimed ?? false,
        },
      },
    ));
    const draftMutation = applyPortfolioDraftMutation({
      currentDraft,
      event: {
        kind: "draft_updated",
        source: "operator_update",
        updates: buildDraftUpdates(currentDraft, nextDraft),
      },
    });
    const nextPortfolioState = draftMutation.changedCanonicalPaths.length > 0
      ? applyPortfolioStoredStateMutation({
          storedState: context.snapshot.portfolioState ?? null,
          source: "operator_update",
          changedCanonicalPaths: draftMutation.changedCanonicalPaths,
          operatorOverrideCanonicalPaths: resolveOperatorOverrideCanonicalPaths({
            currentDraft,
            changedDraftKeys: draftMutation.changedDraftKeys,
            storedState: context.snapshot.portfolioState ?? null,
          }),
          at: updatedAt,
          summary: "Accelerator team updated founder-visible profile details.",
          widgetId: null,
        })
      : context.snapshot.portfolioState ?? null;

    const portalState = buildUpdatedAcceleratorPortalState({
      context,
      patch: body.patch,
      portalName: startupName,
      updateSource: "operator_update",
      portfolioState: nextPortfolioState,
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
      .eq("id", id);

    if (updateError) {
      console.error("[accelerator-portal-update-api] update error:", updateError);
      return NextResponse.json({ error: "Failed to update accelerator portal" }, { status: 500 });
    }

    await db.rpc("insert_engagement_event", {
      p_engagement_id: id,
      p_event_type: "accelerator_portal_updated",
      p_payload: {
        startupName,
        patch: body.patch ?? null,
      },
      p_actor_id: auth.context.user.id,
      p_actor_type: "user",
    });

    return NextResponse.json({
      portal: {
        id,
        name: startupName,
        portalState,
      },
    });
  } catch (error) {
    console.error("[accelerator-portal-update-api] error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    );
  }
}
