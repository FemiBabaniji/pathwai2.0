import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantRequestRole } from "@/lib/tenant/auth";
import {
  changeTenantMemberRole,
  getInvitationsAdminDb,
  removeTenantMember,
} from "@/lib/tenant/invitations";

const ParamsSchema = z.object({ userId: z.string().uuid("Invalid user id") });
const PatchSchema = z.object({ role: z.enum(["admin", "editor", "viewer"]) });

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  const auth = await requireTenantRequestRole(request, ["owner", "admin"]);
  if (!auth.success) return auth.response;

  const resolvedParams = await params;
  const parsedParams = ParamsSchema.safeParse(resolvedParams);
  if (!parsedParams.success) {
    return NextResponse.json(
      { error: parsedParams.error.issues[0]?.message ?? "Invalid user id" },
      { status: 400 },
    );
  }

  const db = getInvitationsAdminDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 500 });

  try {
    const body = await request.json().catch(() => null);
    const parsedBody = PatchSchema.safeParse(body);
    if (!parsedBody.success) {
      return NextResponse.json(
        { error: parsedBody.error.issues[0]?.message ?? "Invalid role payload" },
        { status: 400 },
      );
    }

    const member = await changeTenantMemberRole(db, {
      tenantId: auth.context.tenant.id,
      userId: parsedParams.data.userId,
      nextRole: parsedBody.data.role,
      actorUserId: auth.context.user.id,
      actorRole: auth.context.tenantRole,
    });
    return NextResponse.json({ member });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update member role";
    const status = /not found/i.test(message)
      ? 404
      : /owner|admin|grant/i.test(message)
        ? 403
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  const auth = await requireTenantRequestRole(request, ["owner", "admin"]);
  if (!auth.success) return auth.response;

  const resolvedParams = await params;
  const parsedParams = ParamsSchema.safeParse(resolvedParams);
  if (!parsedParams.success) {
    return NextResponse.json(
      { error: parsedParams.error.issues[0]?.message ?? "Invalid user id" },
      { status: 400 },
    );
  }

  const db = getInvitationsAdminDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 500 });

  try {
    await removeTenantMember(db, {
      tenantId: auth.context.tenant.id,
      userId: parsedParams.data.userId,
      actorUserId: auth.context.user.id,
      actorRole: auth.context.tenantRole,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to remove member";
    const status = /not found/i.test(message)
      ? 404
      : /owner|admin/i.test(message)
        ? 403
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
