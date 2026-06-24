import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorWriteRequestRole, requireAcceleratorWriteSlugRequestRole } from "@/lib/accelerator/access";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ solutionSlug: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  await context.params;
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const tenantSlug = readString(body.tenantSlug) ?? readString(request.nextUrl.searchParams.get("tenantSlug"));
  const auth = tenantSlug
    ? await requireAcceleratorWriteSlugRequestRole(request, tenantSlug)
    : await requireAcceleratorWriteRequestRole(request);
  if (!auth.success) return auth.response;

  return NextResponse.json({
    error: "Client portal production publish must use the Super Admin signed publish-intent flow.",
  }, { status: 409 });
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}
