import { NextRequest, NextResponse } from "next/server";
import { loadCachedAcceleratorWorkspaceFramePropsFromContext } from "@/lib/accelerator/workspace-frame-props";
import { ACCELERATOR_WORKSPACE_SHELL_CACHE_CONTROL } from "@/lib/accelerator/workspace-shell";
import {
  requireTenantSlugRequestRole,
  type TenantRole,
} from "@/lib/tenant/auth";

const READ_ROLES: TenantRole[] = ["owner", "admin", "editor", "viewer"];

export async function GET(request: NextRequest) {
  const tenantSlug = request.nextUrl.searchParams.get("tenantSlug")?.trim();
  if (!tenantSlug) {
    return NextResponse.json(
      { error: "Missing tenant slug", message: "tenantSlug is required." },
      { status: 400 },
    );
  }

  const auth = await requireTenantSlugRequestRole(tenantSlug, READ_ROLES);
  if (!auth.success) {
    return auth.response;
  }

  const shell = await loadCachedAcceleratorWorkspaceFramePropsFromContext(auth.context);
  return NextResponse.json(
    { shell },
    {
      headers: {
        "Cache-Control": ACCELERATOR_WORKSPACE_SHELL_CACHE_CONTROL,
      },
    },
  );
}
