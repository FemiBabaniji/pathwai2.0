export type MipadTenantRole = "owner" | "admin" | "editor" | "viewer";
export type MipadSuperTenantRole = "super_admin" | "support_admin" | "auditor";

export type MipadAccessActor =
  | {
      actorKind: "member_entry";
      tenantId: string;
      portalId: string;
      honoreeId: string;
      authLevel: "portal_link" | "authenticated_member";
    }
  | {
      actorKind: "tenant_operator";
      tenantId: string;
      userId: string;
      tenantRole: MipadTenantRole;
    }
  | {
      actorKind: "super_tenant";
      userId: string;
      platformRole: MipadSuperTenantRole;
      breakGlassReason?: string | null;
    };

export type MipadAccessSurface =
  | "member_portal_app"
  | "operator_workspace"
  | "super_tenant_console"
  | "mcp"
  | "database_provisioning";

export type MipadAccessAction =
  | "enter_portal"
  | "read_own_profile"
  | "submit_profile_update"
  | "upload_document"
  | "read_own_mcp_context"
  | "inspect_mcp_context"
  | "inspect_operator_notes"
  | "configure_external_sources"
  | "publish_release"
  | "rollback_release"
  | "replay_source_event"
  | "rerun_primitive"
  | "refresh_projection"
  | "request_missing_context"
  | "provision_tenant"
  | "read_cross_tenant_audit";

export type MipadAccessResource = {
  tenantId: string;
  portalId?: string | null;
  honoreeId?: string | null;
};

export type MipadAccessDecision = {
  allowed: boolean;
  reason: string | null;
  actorKind: MipadAccessActor["actorKind"];
  surface: MipadAccessSurface;
  action: MipadAccessAction;
  permissionClass: string;
  redactionMode: "member_safe" | "operator_full" | "super_tenant_audit" | "none";
  auditLabels: readonly string[];
};

const MEMBER_ACTIONS = new Set<MipadAccessAction>([
  "enter_portal",
  "read_own_profile",
  "submit_profile_update",
  "upload_document",
  "read_own_mcp_context",
]);

const OPERATOR_WRITE_ACTIONS = new Set<MipadAccessAction>([
  "configure_external_sources",
  "publish_release",
  "rollback_release",
  "replay_source_event",
  "rerun_primitive",
  "refresh_projection",
  "request_missing_context",
]);

const OPERATOR_READ_ACTIONS = new Set<MipadAccessAction>([
  "inspect_mcp_context",
  "inspect_operator_notes",
  "read_cross_tenant_audit",
]);

const SUPER_BREAK_GLASS_ACTIONS = new Set<MipadAccessAction>([
  ...OPERATOR_WRITE_ACTIONS,
  "inspect_operator_notes",
]);

export function evaluateMipadAccess(args: {
  actor: MipadAccessActor;
  surface: MipadAccessSurface;
  action: MipadAccessAction;
  resource: MipadAccessResource;
}) {
  const actor = args.actor;
  if (actor.actorKind === "member_entry") return evaluateMemberEntry({ ...args, actor });
  if (actor.actorKind === "tenant_operator") return evaluateTenantOperator({ ...args, actor });
  return evaluateSuperTenant({ ...args, actor });
}

export function buildMipadAccessMatrix(args: { tenantId: string; portalId: string; honoreeId: string }) {
  const resource = { tenantId: args.tenantId, portalId: args.portalId, honoreeId: args.honoreeId };
  return {
    memberEntry: [
      "enter_portal",
      "read_own_profile",
      "submit_profile_update",
      "upload_document",
      "read_own_mcp_context",
    ].map((action) => evaluateMipadAccess({
      actor: { actorKind: "member_entry", tenantId: args.tenantId, portalId: args.portalId, honoreeId: args.honoreeId, authLevel: "authenticated_member" },
      surface: action === "read_own_mcp_context" ? "mcp" : "member_portal_app",
      action: action as MipadAccessAction,
      resource,
    })),
    tenantOperator: ["inspect_mcp_context", "configure_external_sources", "publish_release", "rerun_primitive"]
      .map((action) => evaluateMipadAccess({
        actor: { actorKind: "tenant_operator", tenantId: args.tenantId, userId: "operator", tenantRole: "admin" },
        surface: "operator_workspace",
        action: action as MipadAccessAction,
        resource,
      })),
    superTenant: ["provision_tenant", "read_cross_tenant_audit"].map((action) => evaluateMipadAccess({
      actor: { actorKind: "super_tenant", userId: "platform", platformRole: "super_admin" },
      surface: action === "provision_tenant" ? "database_provisioning" : "super_tenant_console",
      action: action as MipadAccessAction,
      resource,
    })),
  };
}

function evaluateMemberEntry(args: {
  actor: Extract<MipadAccessActor, { actorKind: "member_entry" }>;
  surface: MipadAccessSurface;
  action: MipadAccessAction;
  resource: MipadAccessResource;
}): MipadAccessDecision {
  const denied = args.surface !== "member_portal_app" && args.surface !== "mcp"
    ? "Member entry cannot use operator or super-tenant surfaces."
    : args.actor.tenantId !== args.resource.tenantId || args.actor.portalId !== args.resource.portalId
      ? "Member entry is scoped to its own tenant portal."
      : args.actor.honoreeId !== args.resource.honoreeId
        ? "Member entry cannot access another honoree object."
        : !MEMBER_ACTIONS.has(args.action)
          ? "Member entry cannot manage portal infrastructure or operator data."
          : null;
  return decision(args, !denied, denied, "accelerator.member_portal.access", "member_safe");
}

function evaluateTenantOperator(args: {
  actor: Extract<MipadAccessActor, { actorKind: "tenant_operator" }>;
  surface: MipadAccessSurface;
  action: MipadAccessAction;
  resource: MipadAccessResource;
}): MipadAccessDecision {
  const writeRole = args.actor.tenantRole === "owner" || args.actor.tenantRole === "admin" || args.actor.tenantRole === "editor";
  const denied = args.surface !== "operator_workspace" && args.surface !== "mcp"
    ? "Tenant operators must use the operator workspace or MCP operator surface."
    : args.actor.tenantId !== args.resource.tenantId
      ? "Tenant operator cannot cross tenant boundaries."
      : OPERATOR_WRITE_ACTIONS.has(args.action) && !writeRole
        ? "Tenant viewer role cannot perform operator write actions."
        : !OPERATOR_WRITE_ACTIONS.has(args.action) && !OPERATOR_READ_ACTIONS.has(args.action)
          ? "Tenant operator action is not part of the operator surface."
          : null;
  return decision(args, !denied, denied, "accelerator.operator.manage", "operator_full");
}

function evaluateSuperTenant(args: {
  actor: Extract<MipadAccessActor, { actorKind: "super_tenant" }>;
  surface: MipadAccessSurface;
  action: MipadAccessAction;
  resource: MipadAccessResource;
}): MipadAccessDecision {
  const canAdmin = args.actor.platformRole === "super_admin" || args.actor.platformRole === "support_admin";
  const needsBreakGlass = SUPER_BREAK_GLASS_ACTIONS.has(args.action);
  const denied = args.surface !== "super_tenant_console" && args.surface !== "database_provisioning"
    ? "Super-tenant actor cannot enter member or tenant-operator surfaces."
    : args.action === "provision_tenant" && args.surface !== "database_provisioning"
      ? "Tenant provisioning must run through the database provisioning surface."
      : args.action === "read_cross_tenant_audit" && args.actor.platformRole === "auditor"
        ? null
        : !canAdmin
          ? "Super-tenant action requires support_admin or super_admin."
          : needsBreakGlass && !args.actor.breakGlassReason
            ? "Super-tenant tenant-data-plane actions require a break-glass reason."
            : args.action !== "provision_tenant" && args.action !== "read_cross_tenant_audit" && !needsBreakGlass
              ? "Super-tenant action is not approved for this surface."
              : null;
  return decision(args, !denied, denied, "accelerator.super_tenant.admin", "super_tenant_audit");
}

function decision(
  args: { actor: MipadAccessActor; surface: MipadAccessSurface; action: MipadAccessAction; resource: MipadAccessResource },
  allowed: boolean,
  reason: string | null,
  permissionClass: string,
  redactionMode: MipadAccessDecision["redactionMode"],
): MipadAccessDecision {
  return {
    allowed,
    reason,
    actorKind: args.actor.actorKind,
    surface: args.surface,
    action: args.action,
    permissionClass,
    redactionMode: allowed ? redactionMode : "none",
    auditLabels: [
      `actor:${args.actor.actorKind}`,
      `surface:${args.surface}`,
      `action:${args.action}`,
      `tenant:${args.resource.tenantId}`,
      args.resource.portalId ? `portal:${args.resource.portalId}` : null,
      args.resource.honoreeId ? `honoree:${args.resource.honoreeId}` : null,
      allowed ? "decision:allow" : "decision:deny",
    ].filter((label): label is string => Boolean(label)),
  };
}
