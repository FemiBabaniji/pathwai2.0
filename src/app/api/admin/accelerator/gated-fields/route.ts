import { NextRequest, NextResponse } from "next/server";
import { loadTenantAcceleratorGatedFields } from "@/lib/accelerator/gated-fields";
import { requireAuth } from "@/lib/auth/requireAuth";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { resolveTenantMembership } from "@/lib/tenant/auth";
import { resolveTenantBySlug } from "@/lib/tenant/resolve";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function isTenantAdminRole(role: string | null | undefined) {
  return role === "owner" || role === "admin";
}

export async function GET(request: NextRequest) {
  const auth = await requireAuth();
  if (!auth.success) {
    return auth.response;
  }

  const tenantSlug = readString(request.nextUrl.searchParams.get("tenant"));
  if (!tenantSlug) {
    return NextResponse.json({ error: "tenant is required." }, { status: 400 });
  }

  const tenant = await resolveTenantBySlug(tenantSlug);
  if (!tenant) {
    return NextResponse.json({ error: "Tenant not found." }, { status: 404 });
  }

  const membership = await resolveTenantMembership(auth.context.user.id, tenant);
  if (!membership || !isTenantAdminRole(membership.tenantRole)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured." }, { status: 500 });
  }

  try {
    const rows = await loadTenantAcceleratorGatedFields({
      db,
      tenantId: tenant.id,
    });

    return NextResponse.json({
      tenant: {
        id: tenant.id,
        slug: tenant.slug,
        name: tenant.name,
      },
      rows,
    });
  } catch (error) {
    console.error("[admin-gated-fields] failed to load gated fields:", error);
    return NextResponse.json({ error: "Failed to load gated fields." }, { status: 500 });
  }
}
