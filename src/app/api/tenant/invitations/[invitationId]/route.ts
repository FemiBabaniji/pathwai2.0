import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantRequestRole } from "@/lib/tenant/auth";
import {
  getInvitationsAdminDb,
  revokeTenantInvitation,
} from "@/lib/tenant/invitations";

const ParamsSchema = z.object({
  invitationId: z.string().uuid("Invalid invitation id"),
});

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ invitationId: string }> },
) {
  const auth = await requireTenantRequestRole(request, ["owner", "admin"]);
  if (!auth.success) return auth.response;

  const resolvedParams = await params;
  const parsedParams = ParamsSchema.safeParse(resolvedParams);
  if (!parsedParams.success) {
    return NextResponse.json(
      { error: parsedParams.error.issues[0]?.message ?? "Invalid invitation id" },
      { status: 400 },
    );
  }

  const db = getInvitationsAdminDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 500 });

  try {
    const invitation = await revokeTenantInvitation(db, {
      tenantId: auth.context.tenant.id,
      invitationId: parsedParams.data.invitationId,
      actorUserId: auth.context.user.id,
    });
    return NextResponse.json({ invitation });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to revoke invitation";
    const status = /not found/i.test(message)
      ? 404
      : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
