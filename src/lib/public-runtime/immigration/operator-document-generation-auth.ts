import type { NextRequest } from "next/server";
import { resolveImmigrationPortalAccessBySlug } from "@/lib/immigration/portal-access";
import {
  getPortalServiceRoleDb,
  type PortalServiceRoleDb,
} from "@/lib/portal/service-role-boundary";
import { createClient } from "@/lib/supabase/server";
import type { TenantRole } from "@/lib/tenant/auth";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export type PortalDocumentGenerationAuthState = {
  db: PortalServiceRoleDb;
  portalId: string;
  tenantId: string;
  tenantRole: TenantRole;
  userId: string;
  userEmail: string | null;
};

export async function loadAuthorizedPortalDocumentGenerationState(args: {
  request: NextRequest;
  slug: string;
  allowedRoles: readonly TenantRole[];
}) {
  const db = getPortalServiceRoleDb();
  if (!db) {
    return { ok: false as const, status: 500, error: "Database not configured" };
  }

  const supabase = await createClient(args.request.headers.get("host"));
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { ok: false as const, status: 401, error: "Authentication required" };
  }

  const shareToken = readString(args.request.nextUrl.searchParams.get("token"));
  const inviteToken = readString(args.request.nextUrl.searchParams.get("invite"));
  const signedInPortalView = !shareToken && !inviteToken;
  if (!signedInPortalView) {
    return {
      ok: false as const,
      status: 403,
      error: "Document generation is only available in the signed-in operator portal view.",
    };
  }

  const accessResult = await resolveImmigrationPortalAccessBySlug({
    slug: args.slug,
    token: shareToken,
    inviteToken,
    hostname: args.request.headers.get("x-forwarded-host") || args.request.headers.get("host"),
    expectedRuntimeFamily: "immigration",
  });
  if (!accessResult.ok) {
    return {
      ok: false as const,
      status: accessResult.status,
      error: accessResult.error,
    };
  }
  if (accessResult.accessMode !== "tenant_member") {
    return {
      ok: false as const,
      status: 403,
      error: "You do not have operator access for this portal.",
    };
  }

  const tenantRole = accessResult.tenantRole ?? "viewer";
  if (!args.allowedRoles.includes(tenantRole)) {
    return {
      ok: false as const,
      status: 403,
      error: "You do not have operator access for this portal.",
    };
  }

  const portalId = readString(accessResult.engagement.id);
  const tenantId = readString(accessResult.engagement.tenant_id);
  if (!portalId || !tenantId) {
    return {
      ok: false as const,
      status: 500,
      error: "Portal context is missing tenant linkage.",
    };
  }

  return {
    ok: true as const,
    state: {
      db,
      portalId,
      tenantId,
      tenantRole,
      userId: user.id,
      userEmail: user.email ?? null,
    },
  };
}
