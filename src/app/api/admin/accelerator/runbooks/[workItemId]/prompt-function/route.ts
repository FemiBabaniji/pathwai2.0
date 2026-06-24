import { NextRequest, NextResponse } from "next/server";
import { updateSuperAdminRunbookPromptFunction } from "@/lib/accelerator/platform/super-admin-runbooks";
import {
  readString,
  requireAdminSolutionsRouteContext,
} from "@/lib/accelerator/solutions/admin-route-helpers";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ workItemId: string }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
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
    const workItem = await updateSuperAdminRunbookPromptFunction({
      actorEmail: routeContext.context.platformAdmin.employeeEmail,
      db: routeContext.context.db,
      input: {
        aiConnectionLabel: readString(body.aiConnectionLabel),
        inputInstructions: readString(body.inputInstructions),
        outputLabel: readString(body.outputLabel),
        prompt: readString(body.prompt),
      },
      tenantId: routeContext.context.tenant.id,
      workItemId,
    });
    return NextResponse.json({ workItem });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Failed to update runbook prompt function.",
    }, { status: 400 });
  }
}
