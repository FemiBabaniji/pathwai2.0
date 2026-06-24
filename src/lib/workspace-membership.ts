import type { AuthContext } from "@/lib/auth/requireAuth";
import { getDemoAdminClient } from "@/lib/supabase/admin";

export type WorkspaceRole = "owner" | "editor" | "viewer";

export type WorkspaceMembershipContext = AuthContext & {
  workspaceOwnerId: string;
  workspaceRole: WorkspaceRole;
};

type MembershipRow = {
  workspace_owner_id?: string | null;
  role?: string | null;
};

export function normalizeWorkspaceRole(value: unknown): WorkspaceRole {
  switch (value) {
    case "editor":
    case "viewer":
      return value;
    default:
      return "owner";
  }
}

export function canManageWorkspaceBilling(role: WorkspaceRole) {
  return role === "owner";
}

export function canEditWorkspace(role: WorkspaceRole) {
  return role === "owner" || role === "editor";
}

export async function resolveWorkspaceMembershipContext(
  context: AuthContext,
): Promise<WorkspaceMembershipContext> {
  const { user, supabase } = context;

  const { data, error } = await supabase
    .from("workspace_members")
    .select("workspace_owner_id, role")
    .eq("user_id", user.id);

  if (error) {
    console.error("Workspace membership fetch error:", error);
  }

  const memberships = Array.isArray(data) ? data as MembershipRow[] : [];
  const externalMembership = memberships.find((membership) => (
    typeof membership.workspace_owner_id === "string"
    && membership.workspace_owner_id !== user.id
  ));

  if (externalMembership?.workspace_owner_id) {
    return {
      ...context,
      workspaceOwnerId: externalMembership.workspace_owner_id,
      workspaceRole: normalizeWorkspaceRole(externalMembership.role),
    };
  }

  const ownerMembership = memberships.find((membership) => (
    membership.workspace_owner_id === user.id
  ));

  if (!ownerMembership) {
    const { error: upsertError } = await supabase
      .from("workspace_members")
      .upsert({
        workspace_owner_id: user.id,
        user_id: user.id,
        role: "owner",
      }, { onConflict: "workspace_owner_id,user_id" });

    if (upsertError) {
      console.error("Workspace owner membership upsert error:", upsertError);
    }
  }

  return {
    ...context,
    workspaceOwnerId: user.id,
    workspaceRole: "owner",
  };
}

export async function getWorkspaceAdminClient() {
  return getDemoAdminClient();
}
