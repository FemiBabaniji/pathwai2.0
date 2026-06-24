import { NextRequest, NextResponse } from "next/server";
import { recordSuperAdminInboxWorkItemOutcome } from "@/lib/accelerator/platform/super-admin-inbox";
import {
  readString,
  requireAdminSolutionsRouteContext,
} from "@/lib/accelerator/solutions/admin-route-helpers";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ workItemId: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const { workItemId } = await context.params;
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

  try {
    const workItem = await recordSuperAdminInboxWorkItemOutcome({
      actorEmail: routeContext.context.platformAdmin.employeeEmail,
      artifactLabel: readString(body.artifactLabel),
      artifactUrl: readString(body.artifactUrl),
      db: routeContext.context.db,
      outcomeNotes: readString(body.outcomeNotes),
      tenantId: routeContext.context.tenant.id,
      workItemId,
    });
    return NextResponse.json({ workItem });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Failed to record EA work item outcome.",
    }, { status: 400 });
  }
}
