import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorWriteRequestRole } from "@/lib/accelerator/access";
import { buildFounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import {
  type OperatorProposalReviewAction,
} from "@/lib/accelerator/operator-workspace/dispatch-operator-proposal-review";
import { dispatchOperatorProposalReview } from "@/lib/accelerator/operator-workspace/dispatch-operator-proposal-review";
import { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";
import { loadAcceleratorPortalContext } from "@/lib/accelerator/update-packet/service";
import { getDemoAdminClient } from "@/lib/supabase/admin";

type Params = {
  params: Promise<{ id: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readAction(value: unknown): OperatorProposalReviewAction | null {
  switch (value) {
    case "approve":
    case "reject":
    case "save_edit":
    case "defer":
      return value;
    default:
      return null;
  }
}

function normalizeChanges(value: unknown) {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return null;
      }

      const record = item as Record<string, unknown>;
      const draftKey = readString(record.draftKey);
      const canonicalPath = readString(record.canonicalPath);
      if (!draftKey || !canonicalPath) return null;

      return {
        draftKey,
        canonicalPath,
        proposedValue: readString(record.proposedValue),
      };
    })
    .filter((item): item is {
      draftKey: string;
      canonicalPath: string;
      proposedValue: string | null;
    } => Boolean(item));
}

export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;
  const auth = await requireAcceleratorWriteRequestRole(request);
  if (!auth.success) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const action = readAction(body.action);
  const proposalId = readString(body.proposalId);
  if (!action || !proposalId) {
    return NextResponse.json({ error: "action and proposalId are required" }, { status: 400 });
  }

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  try {
    const vertical = await loadTenantVertical(db, auth.context.tenant.id);
    if (vertical !== "accelerator") {
      return NextResponse.json({ error: "Tenant vertical does not expose accelerator proposal review" }, { status: 404 });
    }

    const context = await loadAcceleratorPortalContext({
      db,
      tenantId: auth.context.tenant.id,
      portalId: id,
    });

    if (!context) {
      return NextResponse.json({ error: "Accelerator portal not found" }, { status: 404 });
    }

    const result = await dispatchOperatorProposalReview({
      db,
      context,
      proposalId,
      action,
      actorId: auth.context.user.id,
      tenantRole: auth.context.tenantRole,
      currentDraft: buildFounderProfileDraft(context.snapshot.acceleratorDataPack),
      changes: normalizeChanges(body.changes),
    });

    return NextResponse.json({
      action: result.action,
      proposal: result.proposal,
      profile: result.profile,
      portal: {
        id: context.portal.id,
        portalState: result.portalState,
      },
      eventTypes: result.eventTypes,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to review operator proposal";
    const status = message === "Proposal not found" ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
