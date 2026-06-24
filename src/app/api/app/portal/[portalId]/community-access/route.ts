import { NextRequest, NextResponse } from "next/server";
import {
  activateGeneratedPortalCommunityAccess,
  buildTenantPortalAppEntrypoint,
} from "@/lib/accelerator/app-runtime";
import { loadServerUserContext } from "@/lib/auth/server-user";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ portalId: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  const [{ portalId }, { user }] = await Promise.all([
    context.params,
    loadServerUserContext(),
  ]);
  const releaseId = request.nextUrl.searchParams.get("releaseId");
  if (!releaseId) {
    return NextResponse.json({ error: "releaseId is required for generated portal activation." }, { status: 400 });
  }
  const entrypoint = buildTenantPortalAppEntrypoint({ portalId, releaseId });
  if (!user) {
    return NextResponse.redirect(new URL(`/auth/login?next=${encodeURIComponent(entrypoint)}`, request.nextUrl.origin));
  }

  await activateGeneratedPortalCommunityAccess({
    portalId,
    releaseId,
    userId: user.id,
  });

  return NextResponse.redirect(new URL(entrypoint, request.nextUrl.origin));
}
