import { NextRequest, NextResponse } from "next/server";
import {
  readString,
  requireAdminSolutionsRouteContext,
  resolvePlatformAdminWriteUserId,
} from "@/lib/accelerator/solutions/admin-route-helpers";
import { executeAcceleratorPrimitiveFunctionViaTemporal } from "@/lib/accelerator/platform/primitive-function-temporal-execution";

export const dynamic = "force-dynamic";

type Params = {
  params: Promise<{ functionId: string }>;
};

export async function POST(request: NextRequest, { params }: Params) {
  const { functionId: rawFunctionId } = await params;
  const functionId = decodeURIComponent(rawFunctionId ?? "").trim();
  if (!functionId) {
    return NextResponse.json({ error: "functionId is required." }, { status: 400 });
  }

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
    const result = await executeAcceleratorPrimitiveFunctionViaTemporal({
      actorId: resolvePlatformAdminWriteUserId(routeContext.context),
      appSlug: readString(body.appSlug),
      functionId,
      generatedAt: readString(body.generatedAt),
      idempotencyKey: readString(body.idempotencyKey),
      managedObjectId: readString(body.managedObjectId),
      memberId: readString(body.memberId),
      primitiveRunId: readString(body.primitiveRunId),
      tenant: {
        tenantId: routeContext.context.tenant.id,
        tenantName: routeContext.context.tenant.name,
        tenantSlug: routeContext.context.tenant.slug,
      },
      toolName: readString(body.toolName),
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to execute primitive function.";
    const status = message.includes("not found") || message.includes("was not found") ? 404 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
