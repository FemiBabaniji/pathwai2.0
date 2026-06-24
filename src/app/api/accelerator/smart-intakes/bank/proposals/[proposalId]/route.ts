import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorWriteSlugRequestRole } from "@/lib/accelerator/access";
import { reviewImmigrationProfileUpdateProposal } from "@/lib/immigration/smart-intakes/bank-service";
import { getTenantCrudDb } from "@/lib/tenant/crud";

const WRITE_ROLES = ["owner", "admin", "editor"] as const;

type Params = {
  params: Promise<{ proposalId: string }>;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const { proposalId } = await params;

  let body: Record<string, unknown>;
  try {
    body = readRecord(await request.json()) ?? {};
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const tenantSlug = readString(body.tenantSlug);
  if (!tenantSlug) {
    return NextResponse.json({ error: "tenantSlug is required." }, { status: 400 });
  }

  const auth = await requireAcceleratorWriteSlugRequestRole(request, tenantSlug);
  if (!auth.success) {
    return auth.response;
  }

  const db = getTenantCrudDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured." }, { status: 500 });
  }

  const decision = readString(body.decision);
  if (decision !== "approve" && decision !== "reject") {
    return NextResponse.json({ error: "decision must be approve or reject." }, { status: 400 });
  }

  try {
    const proposal = await reviewImmigrationProfileUpdateProposal({
      db,
      tenantId: auth.context.tenant.id,
      actorUserId: auth.context.user.id,
      proposalId,
      decision,
    });

    return NextResponse.json(proposal);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to review profile update proposal." },
      { status: 400 },
    );
  }
}
