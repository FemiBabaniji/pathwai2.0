import { NextRequest, NextResponse } from "next/server";
import {
  readString,
  requireAdminSolutionsRouteContext,
} from "@/lib/accelerator/solutions/admin-route-helpers";
import {
  reviewManagedObjectRuntimeProposal,
  type ManagedObjectRuntimeProposalReviewAction,
} from "@/lib/accelerator/operator-workspace/review-managed-object-runtime-proposal";

export const dynamic = "force-dynamic";

type Params = {
  params: Promise<{ proposalId: string }>;
};

function readAction(value: unknown): ManagedObjectRuntimeProposalReviewAction | null {
  switch (value) {
    case "approve":
    case "reject":
    case "request_replay":
    case "escalate":
      return value;
    default:
      return null;
  }
}

export async function POST(request: NextRequest, { params }: Params) {
  const { proposalId } = await params;
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const routeContext = await requireAdminSolutionsRouteContext({
    request,
    tenantSlug: readString(body.tenantSlug),
  });
  if (!routeContext.success) return routeContext.response;

  const action = readAction(body.action);
  if (!action) {
    return NextResponse.json({ error: "action must be approve, reject, request_replay, or escalate." }, { status: 400 });
  }

  try {
    const review = await reviewManagedObjectRuntimeProposal({
      action,
      db: routeContext.context.db,
      note: readString(body.note),
      proposalId,
      reviewerActorId: routeContext.context.platformAdmin.user.id,
      tenantId: routeContext.context.tenant.slug,
    });

    return NextResponse.json({
      tenant: {
        id: routeContext.context.tenant.id,
        slug: routeContext.context.tenant.slug,
        name: routeContext.context.tenant.name,
      },
      review,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to review runtime proposal.";
    const status = message.includes("was not found") ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
