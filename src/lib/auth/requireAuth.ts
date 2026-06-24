import { NextRequest, NextResponse } from "next/server";
import { SupabaseClient, User } from "@supabase/supabase-js";
import { loadServerUserContext } from "@/lib/auth/server-user";
import {
  canManageWorkspaceBilling,
  normalizeWorkspaceRole,
  resolveWorkspaceMembershipContext,
  type WorkspaceMembershipContext,
  type WorkspaceRole,
} from "@/lib/workspace-membership";
import { getDemoAdminClient } from "@/lib/supabase/admin";

export type AuthContext = {
  user: User;
  supabase: SupabaseClient;
};

export type AuthResult =
  | { success: true; context: AuthContext }
  | { success: false; response: NextResponse };

export type WorkspaceAuthResult =
  | { success: true; context: WorkspaceMembershipContext }
  | { success: false; response: NextResponse };

/**
 * Require authentication for a route handler.
 * Returns user and user-scoped Supabase client (respects RLS).
 *
 * Usage:
 * ```ts
 * export async function GET(request: NextRequest) {
 *   const auth = await requireAuth();
 *   if (!auth.success) return auth.response;
 *   const { user, supabase } = auth.context;
 *   // ... use supabase with RLS enforced
 * }
 * ```
 */
export async function requireAuth(): Promise<AuthResult> {
  const { supabase, user } = await loadServerUserContext();

  if (!user) {
    return {
      success: false,
      response: NextResponse.json(
        { error: "Unauthorized", message: "Authentication required" },
        { status: 401 }
      ),
    };
  }

  return {
    success: true,
    context: { user, supabase },
  };
}

/**
 * Optional auth - returns user if authenticated, null otherwise.
 * Useful for routes that work differently for authenticated vs anonymous users.
 */
export async function optionalAuth(): Promise<AuthContext | null> {
  const { supabase, user } = await loadServerUserContext();

  if (!user) {
    return null;
  }

  return { user, supabase };
}

/**
 * Get user ID from request, checking multiple sources:
 * 1. Session (authenticated user)
 * 2. X-Actor-Id header (for MCP/service calls with API key)
 * 3. Request body actorId field
 *
 * Returns null if no user can be identified.
 */
export async function getActorId(request: NextRequest): Promise<string | null> {
  // Try session first
  const { user } = await loadServerUserContext();

  if (user) {
    return user.id;
  }

  // Check header (for service-to-service calls)
  const headerActorId = request.headers.get("x-actor-id");
  if (headerActorId) {
    return headerActorId;
  }

  // Try to parse from body (for MCP tools)
  try {
    const body = await request.clone().json();
    if (body.actorId) {
      return body.actorId;
    }
  } catch {
    // Not JSON or no body
  }

  return null;
}

/**
 * Require ownership of an engagement.
 * Checks that the authenticated user owns the engagement.
 */
export async function requireEngagementOwner(
  engagementId: string
): Promise<AuthResult> {
  const auth = await requireAuth();
  if (!auth.success) return auth;

  const { user, supabase } = auth.context;

  const { data: engagement, error } = await supabase
    .from("engagements")
    .select("id, owner_id")
    .eq("id", engagementId)
    .single();

  if (error || !engagement) {
    return {
      success: false,
      response: NextResponse.json(
        { error: "Not found", message: "Engagement not found" },
        { status: 404 }
      ),
    };
  }

  if (engagement.owner_id !== user.id) {
    // Check if user is a participant
    const { data: participant } = await supabase
      .from("engagement_participants")
      .select("id")
      .eq("engagement_id", engagementId)
      .eq("user_id", user.id)
      .single();

    if (!participant) {
      return {
        success: false,
        response: NextResponse.json(
          { error: "Forbidden", message: "Access denied to this engagement" },
          { status: 403 }
        ),
      };
    }
  }

  return auth;
}

export async function requireWorkspaceRole(
  allowedRoles: WorkspaceRole[],
): Promise<WorkspaceAuthResult> {
  const auth = await requireAuth();
  if (!auth.success) return auth;

  const workspaceContext = await resolveWorkspaceMembershipContext(auth.context);
  if (!allowedRoles.includes(workspaceContext.workspaceRole)) {
    return {
      success: false,
      response: NextResponse.json(
        { error: "Forbidden", message: "You do not have permission for this workspace action" },
        { status: 403 }
      ),
    };
  }

  return {
    success: true,
    context: workspaceContext,
  };
}

export async function requireWorkspaceOwner(): Promise<WorkspaceAuthResult> {
  const auth = await requireWorkspaceRole(["owner"]);
  if (!auth.success) return auth;

  if (!canManageWorkspaceBilling(auth.context.workspaceRole)) {
    return {
      success: false,
      response: NextResponse.json(
        { error: "Forbidden", message: "Only the workspace owner can manage billing" },
        { status: 403 }
      ),
    };
  }

  return auth;
}

// Maps tenant_member_role_enum → WorkspaceRole for allowedRoles comparison.
// Tenant "admin" folds into "owner" since WorkspaceRole has no admin tier.
function tenantRoleToWorkspaceRole(tenantRole: string): WorkspaceRole | null {
  switch (tenantRole) {
    case "owner":
    case "admin":
      return "owner";
    case "editor":
      return "editor";
    case "viewer":
      return "viewer";
    default:
      return null;
  }
}

/**
 * Require access to an engagement with a role in the allowed set.
 *
 * Access is granted if ANY of the following hold:
 *   1. User is the tenant owner (tenants.owner_user_id) — effective role "owner"
 *   2. User has a tenant_members row — effective role comes from that row
 *   3. (Legacy fallback) engagement.owner_id matches the user's workspace owner
 *   4. (Legacy fallback) user is listed in engagement_participants
 *
 * The tenant path is the primary model. Owner/participant fallbacks preserve
 * access for engagements that predate tenant backfill.
 */
export async function requireEngagementWorkspaceRole(
  engagementId: string,
  allowedRoles: WorkspaceRole[],
): Promise<WorkspaceAuthResult> {
  const auth = await requireWorkspaceRole(["owner", "editor", "viewer"]);
  if (!auth.success) return auth;

  const admin = getDemoAdminClient();
  const db = admin ?? auth.context.supabase;

  const { data: engagement, error } = await db
    .from("engagements")
    .select("id, owner_id, tenant_id")
    .eq("id", engagementId)
    .single();

  if (error || !engagement) {
    return {
      success: false,
      response: NextResponse.json(
        { error: "Not found", message: "Engagement not found" },
        { status: 404 }
      ),
    };
  }

  const userId = auth.context.user.id;

  // Short-circuit: platform admins bypass role checks and get access to every
  // engagement in every tenant. is_platform_admin is defined in migration 043.
  const { data: isPlatformAdminResult } = await auth.context.supabase.rpc("is_platform_admin");
  if (isPlatformAdminResult === true) {
    return auth;
  }

  // Primary path: tenant access
  if (engagement.tenant_id) {
    const tenantId = engagement.tenant_id as string;

    const { data: tenantRow } = await db
      .from("tenants")
      .select("owner_user_id")
      .eq("id", tenantId)
      .maybeSingle();

    let effectiveRole: WorkspaceRole | null = null;

    if (tenantRow?.owner_user_id === userId) {
      effectiveRole = "owner";
    } else {
      const { data: memberRow } = await db
        .from("tenant_members")
        .select("role")
        .eq("tenant_id", tenantId)
        .eq("user_id", userId)
        .maybeSingle();

      if (memberRow?.role) {
        effectiveRole = tenantRoleToWorkspaceRole(memberRow.role as string);
      }
    }

    if (effectiveRole) {
      if (!allowedRoles.includes(effectiveRole)) {
        return {
          success: false,
          response: NextResponse.json(
            { error: "Forbidden", message: "Your tenant role is not permitted for this action" },
            { status: 403 }
          ),
        };
      }
      return auth;
    }
    // No tenant match — fall through to legacy checks
  }

  // Legacy fallback 1: engagement owner matches workspace owner
  if (engagement.owner_id === auth.context.workspaceOwnerId) {
    if (!allowedRoles.includes(normalizeWorkspaceRole(auth.context.workspaceRole))) {
      return {
        success: false,
        response: NextResponse.json(
          { error: "Forbidden", message: "You do not have permission for this engagement" },
          { status: 403 }
        ),
      };
    }
    return auth;
  }

  // Legacy fallback 2: engagement participant
  const { data: participant } = await auth.context.supabase
    .from("engagement_participants")
    .select("id")
    .eq("engagement_id", engagementId)
    .eq("user_id", userId)
    .maybeSingle();

  if (participant) {
    return auth;
  }

  return {
    success: false,
    response: NextResponse.json(
      { error: "Forbidden", message: "Access denied to this engagement" },
      { status: 403 }
    ),
  };
}
