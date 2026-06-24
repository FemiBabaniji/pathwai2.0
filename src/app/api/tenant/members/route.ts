import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  buildTenantPortalAppEntrypoint,
  loadPublishedTenantOperatorLoginPortalApp,
} from "@/lib/accelerator/app-runtime";
import { requireTenantRequestRole } from "@/lib/tenant/auth";
import { buildTenantInvitationPortalAppRedirectMetadata } from "@/lib/tenant/invitation-claim";
import { getCanonicalAppOrigin } from "@/lib/tenant/url";
import {
  assertCanMutateMember,
  createTenantInvitation,
  getInvitationsAdminDb,
  listTenantMembers,
  removeTenantMember,
} from "@/lib/tenant/invitations";

const CreateMemberSchema = z.object({
  email: z.string().trim().email("A valid email address is required"),
  portalId: z.string().trim().min(1).optional(),
  releaseId: z.string().trim().min(1).optional(),
  role: z.enum(["admin", "editor", "viewer"]),
}).refine((value) => !value.releaseId || Boolean(value.portalId), {
  message: "portalId is required when releaseId is provided",
  path: ["portalId"],
}).refine((value) => !value.portalId || value.role !== "viewer", {
  message: "Community app operator logins require admin or editor role.",
  path: ["role"],
});
const DeleteMemberSchema = z.object({
  userId: z.string().uuid("A valid user id is required"),
});

export async function GET(request: NextRequest) {
  const auth = await requireTenantRequestRole(request, ["owner", "admin"]);
  if (!auth.success) return auth.response;

  const db = getInvitationsAdminDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 500 });

  try {
    const members = await listTenantMembers(db, { tenantId: auth.context.tenant.id });
    return NextResponse.json({ members });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load members" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireTenantRequestRole(request, ["owner", "admin"]);
  if (!auth.success) return auth.response;

  const db = getInvitationsAdminDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 500 });

  try {
    const body = await request.json().catch(() => null);
    const parsedBody = CreateMemberSchema.safeParse(body);
    if (!parsedBody.success) {
      return NextResponse.json(
        { error: parsedBody.error.issues[0]?.message ?? "Invalid invitation payload" },
        { status: 400 },
      );
    }
    assertCanMutateMember({
      actorRole: auth.context.tenantRole,
      targetRole: "viewer",
      grantedRole: parsedBody.data.role,
    });

    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    const acceptUrlBase = getCanonicalAppOrigin(host)
      || process.env.NEXT_PUBLIC_APP_URL
      || `${request.nextUrl.protocol}//${request.nextUrl.host}`;

    const metadata = await buildOperatorAppInvitationMetadata({
      db,
      portalId: parsedBody.data.portalId,
      releaseId: parsedBody.data.releaseId,
      tenantId: auth.context.tenant.id,
    });

    const result = await createTenantInvitation(db, {
      tenantId: auth.context.tenant.id,
      tenantName: auth.context.tenant.name,
      email: parsedBody.data.email,
      role: parsedBody.data.role,
      invitedByUserId: auth.context.user.id,
      inviterEmail: auth.context.user.email ?? null,
      acceptUrlBase,
      metadata,
    });

    return NextResponse.json(
      {
        invitation: result.invitation,
        emailDelivery: result.emailDelivery,
      },
      { status: 201 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create member invitation";
    const status = statusForCreateMemberInvitationError(message);
    return NextResponse.json({ error: message }, { status });
  }
}

function statusForCreateMemberInvitationError(message: string) {
  if (/cannot grant|cannot modify|owner role|admins cannot/i.test(message)) return 403;
  if (/already|duplicate/i.test(message)) return 409;
  if (/valid email|role|community app|portalId|releaseId/i.test(message)) return 400;
  return 500;
}

async function buildOperatorAppInvitationMetadata(args: {
  db: NonNullable<ReturnType<typeof getInvitationsAdminDb>>;
  portalId?: string;
  releaseId?: string;
  tenantId: string;
}) {
  if (!args.portalId) return undefined;
  if (!args.releaseId) {
    throw new Error("releaseId is required before sending a generated app login.");
  }
  const portalApp = await loadPublishedTenantOperatorLoginPortalApp({
    db: args.db,
    portalId: args.portalId,
    releaseId: args.releaseId,
    tenantId: args.tenantId,
  });
  if (!portalApp) {
    throw new Error("Choose a published community app with operator login enabled for this tenant before sending an app login.");
  }

  return buildTenantInvitationPortalAppRedirectMetadata({
    redirectHref: buildTenantPortalAppEntrypoint({
      portalId: portalApp.hierarchy.portalId,
      releaseId: portalApp.blueprintReleaseId,
    }),
  });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireTenantRequestRole(request, ["owner", "admin"]);
  if (!auth.success) return auth.response;

  const db = getInvitationsAdminDb();
  if (!db) return NextResponse.json({ error: "Database not configured" }, { status: 500 });

  try {
    const body = await request.json().catch(() => null);
    const parsedBody = DeleteMemberSchema.safeParse(body);
    if (!parsedBody.success) {
      return NextResponse.json(
        { error: parsedBody.error.issues[0]?.message ?? "Invalid delete payload" },
        { status: 400 },
      );
    }

    await removeTenantMember(db, {
      tenantId: auth.context.tenant.id,
      userId: parsedBody.data.userId,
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
