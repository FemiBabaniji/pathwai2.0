import { NextRequest, NextResponse } from "next/server";
import { captureSuperAdminInboxWorkItem } from "@/lib/accelerator/platform/super-admin-inbox";
import {
  readString,
  requireAdminSolutionsRouteContext,
  resolvePlatformAdminWriteUserId,
} from "@/lib/accelerator/solutions/admin-route-helpers";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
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
    const workItem = await captureSuperAdminInboxWorkItem({
      actorEmail: routeContext.context.platformAdmin.employeeEmail,
      actorUserId: resolvePlatformAdminWriteUserId(routeContext.context),
      db: routeContext.context.db,
      input: {
        expectedArtifact: readString(body.expectedArtifact),
        humanJudgmentNotes: readString(body.humanJudgmentNotes),
        managedObjectId: readString(body.managedObjectId),
        memberId: readString(body.memberId),
        priority: readString(body.priority),
        requestedOutcome: readString(body.requestedOutcome),
        sourceKind: readString(body.sourceKind),
        sourceText: readString(body.sourceText),
        title: readString(body.title),
      },
      selectedTenant: {
        tenantId: routeContext.context.tenant.id,
        tenantSlug: routeContext.context.tenant.slug,
      },
    });
    return NextResponse.json({ workItem }, { status: 201 });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Failed to capture EA work item.",
    }, { status: 400 });
  }
}
