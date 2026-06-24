import { NextRequest, NextResponse } from "next/server";
import { createDemoAcceleratorTenant } from "@/lib/accelerator/platform/super-admin-tenant-options";
import { requirePlatformAdminRequest } from "@/lib/platform-admin";
import { getDemoAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const auth = await requirePlatformAdminRequest({ request });
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured." }, { status: 500 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  try {
    const tenant = await createDemoAcceleratorTenant({
      actorUserId: auth.context.user.app_metadata?.provider === "coarray_dev_super_admin"
        ? null
        : auth.context.user.id,
      db,
      additionalHostnames: readStringArray(body.additionalHostnames),
      generatedAt: readString(body.generatedAt),
      name: readString(body.name),
      primaryHostname: readString(body.primaryHostname),
      slug: readString(body.slug),
    });

    return NextResponse.json({
      tenant,
      tenantEnvironment: "demo",
      productionReady: false,
    }, { status: 201 });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Failed to create demo accelerator tenant.",
    }, { status: 400 });
  }
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];
}
