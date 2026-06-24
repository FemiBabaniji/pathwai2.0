import type { AcceleratorPrimitiveActor, AcceleratorPrimitiveScope } from "@/lib/accelerator/primitives/policy";
import type { TenantSecurityContext } from "./tenant-security-types";
import {
  ACCELERATOR_OPENFGA_AUTHORIZATION_MODEL_VERSION,
  ACCELERATOR_OPENFGA_AUTHORIZATION_SCHEMA,
  ACCELERATOR_OPENFGA_AUTHORIZATION_VERSION,
} from "./constants";

export type AcceleratorOpenFgaObjectType =
  | "community"
  | "portal"
  | "member"
  | "document"
  | "block_pocket"
  | "mcp_resource";

export type AcceleratorOpenFgaRelation =
  | "owner"
  | "operator"
  | "viewer"
  | "member"
  | "parent"
  | "can_read"
  | "can_write";

export type AcceleratorOpenFgaCheck = {
  schema: typeof ACCELERATOR_OPENFGA_AUTHORIZATION_SCHEMA;
  version: typeof ACCELERATOR_OPENFGA_AUTHORIZATION_VERSION;
  modelVersion: typeof ACCELERATOR_OPENFGA_AUTHORIZATION_MODEL_VERSION;
  user: string;
  relation: AcceleratorOpenFgaRelation;
  object: string;
  contextualTuples: readonly {
    user: string;
    relation: AcceleratorOpenFgaRelation;
    object: string;
  }[];
  scope: {
    tenantId: string;
    portalId: string | null;
    requestedSurface: string;
    releaseId: string;
    policyVersion: string;
    accessPolicyVersion?: number | null;
    relationshipModelVersion?: string | null;
    admissionDecisionId?: string | null;
    redactionMode: string;
  };
};

export type AcceleratorOpenFgaClientLike = {
  check: (request: {
    user: string;
    relation: string;
    object: string;
    contextualTuples?: readonly {
      user: string;
      relation: string;
      object: string;
    }[];
  }) => Promise<{ allowed?: boolean }> | { allowed?: boolean };
};

export function buildAcceleratorOpenFgaObject(args: {
  objectType: AcceleratorOpenFgaObjectType;
  objectId: string;
}) {
  return `${args.objectType}:${args.objectId}`;
}

export function buildAcceleratorOpenFgaUser(actor: AcceleratorPrimitiveActor) {
  return `${actor.actorClass}:${actor.actorId ?? actor.actorClass}`;
}

export function buildAcceleratorRelationshipCheck(args: {
  actor: AcceleratorPrimitiveActor;
  scope: AcceleratorPrimitiveScope;
  objectType: AcceleratorOpenFgaObjectType;
  objectId: string;
  relation: AcceleratorOpenFgaRelation;
  releaseId: string;
  policyVersion: string;
  redactionMode: string;
  contextualTuples?: AcceleratorOpenFgaCheck["contextualTuples"];
}): AcceleratorOpenFgaCheck {
  const securityContext = args.scope.tenantSecurityContext ?? args.actor.tenantSecurityContext ?? null;
  return {
    schema: ACCELERATOR_OPENFGA_AUTHORIZATION_SCHEMA,
    version: ACCELERATOR_OPENFGA_AUTHORIZATION_VERSION,
    modelVersion: ACCELERATOR_OPENFGA_AUTHORIZATION_MODEL_VERSION,
    user: buildAcceleratorOpenFgaUser(args.actor),
    relation: args.relation,
    object: buildAcceleratorOpenFgaObject({
      objectType: args.objectType,
      objectId: args.objectId,
    }),
    contextualTuples: args.contextualTuples ?? [],
    scope: {
      tenantId: args.scope.tenantId,
      portalId: args.scope.portalId ?? null,
      requestedSurface: args.scope.requestedSurface,
      releaseId: args.releaseId,
      policyVersion: args.policyVersion,
      accessPolicyVersion: securityContext?.accessPolicyVersion ?? null,
      relationshipModelVersion: securityContext?.relationshipModelVersion ?? null,
      admissionDecisionId: securityContext?.admissionDecisionId ?? null,
      redactionMode: args.redactionMode,
    },
  };
}

export function buildAcceleratorRelationshipCheckFromTenantSecurityContext(args: {
  context: TenantSecurityContext;
  objectType: AcceleratorOpenFgaObjectType;
  objectId: string;
  relation: AcceleratorOpenFgaRelation;
  requestedSurface: AcceleratorPrimitiveScope["requestedSurface"];
  releaseId: string;
  redactionMode: string;
  contextualTuples?: AcceleratorOpenFgaCheck["contextualTuples"];
}): AcceleratorOpenFgaCheck {
  return buildAcceleratorRelationshipCheck({
    actor: {
      actorId: args.context.userId,
      actorClass: args.context.routeFamily === "mcp" ? "mcp" : args.context.tenantRole === "member" ? "member" : "operator",
      tenantId: args.context.tenantId,
      tenantSecurityContext: args.context,
    },
    scope: {
      tenantId: args.context.tenantId,
      requestedSurface: args.requestedSurface,
      tenantSecurityContext: args.context,
    },
    objectType: args.objectType,
    objectId: args.objectId,
    relation: args.relation,
    releaseId: args.releaseId,
    policyVersion: `tenant-policy-${args.context.accessPolicyVersion}`,
    redactionMode: args.redactionMode,
    contextualTuples: args.contextualTuples,
  });
}

export async function checkAcceleratorRelationshipAccess(args: {
  client: AcceleratorOpenFgaClientLike;
  check: AcceleratorOpenFgaCheck;
}) {
  const result = await args.client.check({
    user: args.check.user,
    relation: args.check.relation,
    object: args.check.object,
    contextualTuples: args.check.contextualTuples,
  });

  return {
    allowed: result.allowed === true,
    modelVersion: args.check.modelVersion,
    check: args.check,
  };
}

export function buildAcceleratorRelationshipCacheScope(check: AcceleratorOpenFgaCheck) {
  return [
    check.scope.tenantId,
    check.scope.portalId ?? "global",
    check.user,
    check.scope.requestedSurface,
    check.scope.redactionMode,
    check.scope.policyVersion,
    check.scope.releaseId,
    check.scope.accessPolicyVersion ?? "tenant-policy-current",
    check.scope.relationshipModelVersion ?? "relationship-current",
    check.modelVersion,
    check.object,
    check.relation,
  ].join(":");
}
