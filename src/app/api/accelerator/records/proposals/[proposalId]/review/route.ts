import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorWriteSlugRequestRole } from "@/lib/accelerator/access";
import { reviewAcceleratorRecordProposal } from "@/lib/accelerator/records/service";
import { getTenantCrudDb } from "@/lib/tenant/crud";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function hasOwnEntries(value: Record<string, unknown> | null) {
  return Boolean(value && Object.keys(value).length > 0);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ proposalId: string }> },
) {
  const { proposalId } = await params;
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const tenantSlug = readString(body.tenantSlug);
  const action = readString(body.action);
  if (!tenantSlug || !action) {
    return NextResponse.json({ error: "tenantSlug and action are required." }, { status: 400 });
  }

  if (!["save_edit", "confirm", "reject", "revert"].includes(action)) {
    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  }

  const auth = await requireAcceleratorWriteSlugRequestRole(request, tenantSlug);
  if (!auth.success) {
    return auth.response;
  }

  const db = getTenantCrudDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured." }, { status: 500 });
  }

  const proposal = await reviewAcceleratorRecordProposal({
    db,
    tenantId: auth.context.tenant.id,
    proposalId,
    decision: {
      action: action as "save_edit" | "confirm" | "reject" | "revert",
      actorUserId: auth.context.user.id,
      decisionNote: readString(body.decisionNote),
      approvedPatchJson: hasOwnEntries(readRecord(body.approvedPatchJson))
        ? readRecord(body.approvedPatchJson)
        : null,
    },
  });

  return NextResponse.json(proposal);
}
