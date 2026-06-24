import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  requireAcceleratorWriteRequestRole,
  requireAcceleratorWriteSlugRequestRole,
} from "@/lib/accelerator/access";
import { graduateAcceleratorPortalToAlumni } from "@/lib/accelerator/fleet-workspace/graduate";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";

type Params = {
  params: Promise<{ id: string }>;
};

const graduateBodySchema = z.object({
  tenantSlug: z.string().trim().min(1).optional(),
});

async function authorizeGraduationRequest(request: NextRequest, tenantSlug?: string | null) {
  if (tenantSlug && tenantSlug.trim().length > 0) {
    return requireAcceleratorWriteSlugRequestRole(request, tenantSlug.trim());
  }

  return requireAcceleratorWriteRequestRole(request);
}

export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params;

  let body: z.infer<typeof graduateBodySchema>;
  try {
    body = graduateBodySchema.parse(await request.json().catch(() => ({})));
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid graduation payload." },
      { status: 400 },
    );
  }

  const auth = await authorizeGraduationRequest(request, body.tenantSlug);
  if (!auth.success) return auth.response;

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  try {
    const vertical = await loadTenantVertical(db, auth.context.tenant.id);
    if (vertical !== "accelerator") {
      return NextResponse.json(
        { error: "Tenant vertical does not expose accelerator fleet graduation" },
        { status: 404 },
      );
    }

    const result = await graduateAcceleratorPortalToAlumni({
      actorUserId: auth.context.user.id,
      db,
      portalId: id,
      tenantId: auth.context.tenant.id,
    });

    return NextResponse.json({ portal: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to graduate accelerator portal.";
    const status = message === "Accelerator portal not found"
      ? 404
      : message === "Alumni fleet is not configured for this tenant."
        ? 409
        : message === "Archived portals cannot be graduated to alumni."
          ? 400
          : 500;

    return NextResponse.json({ error: message }, { status });
  }
}
