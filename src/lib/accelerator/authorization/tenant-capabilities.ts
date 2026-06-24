import type {
  AcceleratorTenantSecurityRole,
  TenantRelationshipTuple,
  TenantSecurityContext,
} from "./tenant-security-types";

export type AcceleratorTenantCapability =
  | "security.policy.manage"
  | "security.members.manage"
  | "workspace.read"
  | "workspace.write"
  | "portal.own.read"
  | "portal.own.write"
  | "portal.all.read"
  | "primitive.run"
  | "mcp.read"
  | "mcp.raw_document.read"
  | "super_tenant.provision"
  | "super_tenant.audit";

export type TenantCapabilityResource = {
  tenantId: string;
  portalId?: string | null;
  objectType?: TenantRelationshipTuple["objectType"] | null;
  objectId?: string | null;
};

const ROLE_CAPABILITIES: Record<AcceleratorTenantSecurityRole, readonly AcceleratorTenantCapability[]> = {
  owner: [
    "security.policy.manage",
    "security.members.manage",
    "workspace.read",
    "workspace.write",
    "portal.all.read",
    "primitive.run",
    "mcp.read",
    "mcp.raw_document.read",
  ],
  admin: ["security.members.manage", "workspace.read", "workspace.write", "portal.all.read", "primitive.run", "mcp.read", "mcp.raw_document.read"],
  editor: ["workspace.read", "workspace.write", "portal.all.read", "primitive.run", "mcp.read"],
  viewer: ["workspace.read", "portal.all.read", "mcp.read"],
  member: ["portal.own.read", "portal.own.write", "mcp.read"],
  external: ["portal.own.read", "mcp.read"],
};

export function requireTenantCapability(args: {
  context: TenantSecurityContext;
  capability: AcceleratorTenantCapability;
  resource?: TenantCapabilityResource | null;
}) {
  const reason = evaluateTenantCapability(args);
  return {
    allowed: reason === null,
    reason,
    capability: args.capability,
    auditLabels: [
      `tenant:${args.context.tenantId}`,
      `role:${args.context.tenantRole}`,
      `capability:${args.capability}`,
      args.resource?.portalId ? `portal:${args.resource.portalId}` : null,
      args.resource?.objectId ? `object:${args.resource.objectId}` : null,
      reason ? "decision:deny" : "decision:allow",
    ].filter((label): label is string => Boolean(label)),
  };
}

export function resolveTenantSecurityMcpRedactionMode(args: {
  context: TenantSecurityContext;
  resource?: TenantCapabilityResource | null;
  exposesRawDocuments?: boolean | null;
}) {
  const read = requireTenantCapability({ context: args.context, capability: "mcp.read", resource: args.resource });
  if (!read.allowed) return "denied";
  if (!args.exposesRawDocuments) return "none";
  const raw = requireTenantCapability({ context: args.context, capability: "mcp.raw_document.read", resource: args.resource });
  return raw.allowed && args.context.mfaSatisfied ? "raw" : "redacted";
}

export function hasTenantRelationship(args: {
  context: TenantSecurityContext;
  relation: TenantRelationshipTuple["relation"];
  objectType: TenantRelationshipTuple["objectType"];
  objectId: string;
}) {
  return args.context.relationshipTuples.some((tuple) => (
    tuple.tenantId === args.context.tenantId
    && tuple.userId === args.context.userId
    && tuple.relation === args.relation
    && tuple.objectType === args.objectType
    && tuple.objectId === args.objectId
  ));
}

function evaluateTenantCapability(args: {
  context: TenantSecurityContext;
  capability: AcceleratorTenantCapability;
  resource?: TenantCapabilityResource | null;
}) {
  const { context, capability, resource } = args;
  if (context.developerBypass.active) return null;
  if (resource?.tenantId && resource.tenantId !== context.tenantId) return "tenant_mismatch";
  if (!ROLE_CAPABILITIES[context.tenantRole].includes(capability)) return "capability_not_granted";
  if (capability !== "portal.own.read" && capability !== "portal.own.write") return null;
  if (!resource?.objectId || !resource.objectType) return "object_relationship_required";
  const relation = capability === "portal.own.write" ? "can_write" : "can_read";
  return hasTenantRelationship({ context, relation, objectType: resource.objectType, objectId: resource.objectId })
    ? null
    : "relationship_denied";
}
