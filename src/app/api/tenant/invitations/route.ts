import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireTenantRequestRole } from "@/lib/tenant/auth";
import {
  getInvitationsAdminDb,
  listTenantInvitations,
} from "@/lib/tenant/invitations";

const QuerySchema = z.object({
  historical: z.union([z.literal("1"), z.literal("true")]).optional(),
});

export async function GET(request: NextRequest) {
  const auth = await requireTenantRequestRole(request, ["owner", "admin"]);
  if (!auth.success) return auth.response;

  const db = getInvitationsAdminDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 500 });

  const parsedQuery = QuerySchema.safeParse({
    historical: request.nextUrl.searchParams.get("historical") ?? undefined,
  });

  try {
    const invitations = await listTenantInvitations(db, {
      tenantId: auth.context.tenant.id,
      includeHistorical: parsedQuery.success ? Boolean(parsedQuery.data.historical) : false,
    });
    return NextResponse.json({ invitations });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load invitations" },
      { status: 500 },
    );
  }
}
