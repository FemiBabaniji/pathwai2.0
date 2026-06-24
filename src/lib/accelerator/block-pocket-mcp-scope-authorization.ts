import { createHmac, timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ACCELERATOR_BLOCK_POCKET_MCP_SERVER,
  type AcceleratorBlockPocketMcpScopeAuthorization,
} from "./block-pocket-mcp-contracts";
import type {
  BlockPocketMcpAuthorizedCaller,
  BlockPocketMcpPortalScope,
} from "./block-pocket-mcp-primitives";
import { hashAcceleratorPrimitiveValue, stableAcceleratorStringify } from "./primitives/stable-hash";

export const ACCELERATOR_BLOCK_POCKET_MCP_SCOPE_AUTH_SECRET_ENV = "ACCELERATOR_MCP_SCOPE_AUTH_SECRET";
export const ACCELERATOR_BLOCK_POCKET_MCP_SCOPE_AUTH_TTL_MS = 5 * 60 * 1000;
const ACCELERATOR_BLOCK_POCKET_MCP_SCOPE_AUTH_CLOCK_SKEW_MS = 60 * 1000;

type ScopeAuthorizationEnvelope = {
  actorId: string;
  audience: typeof ACCELERATOR_BLOCK_POCKET_MCP_SERVER.name;
  subjectUserId: string;
  issuedAt: string;
  expiresAt: string;
  scope: BlockPocketMcpPortalScope;
};

type PortalInstanceAccessPolicyRow = {
  access_policy_json?: unknown;
  runtime_state?: unknown;
};

type TenantMemberRow = {
  role?: unknown;
};

type RelationshipTupleRow = {
  relation?: unknown;
  expires_at?: unknown;
};

export type BlockPocketMcpScopeAuditAction =
  | "accelerator.mcp_scope_authorization.issued"
  | "accelerator.mcp_scope_authorization.used";

export function requireBlockPocketMcpScopeAuthSecret(env: NodeJS.ProcessEnv = process.env) {
  const secret = env[ACCELERATOR_BLOCK_POCKET_MCP_SCOPE_AUTH_SECRET_ENV];
  if (!secret || secret.trim().length < 32) {
    throw new Error(`${ACCELERATOR_BLOCK_POCKET_MCP_SCOPE_AUTH_SECRET_ENV} must be configured with at least 32 characters before durable MCP scope loading can be enabled.`);
  }
  return secret.trim();
}

export function signBlockPocketMcpScopeAuthorization(args: {
  actorId: string;
  expiresAt: string;
  issuedAt?: string;
  scope: BlockPocketMcpPortalScope;
  secret: string;
  subjectUserId: string;
}): AcceleratorBlockPocketMcpScopeAuthorization {
  const unsigned = {
    actorId: args.actorId,
    audience: ACCELERATOR_BLOCK_POCKET_MCP_SERVER.name,
    subjectUserId: args.subjectUserId,
    issuedAt: args.issuedAt ?? new Date().toISOString(),
    expiresAt: args.expiresAt,
  };
  return {
    ...unsigned,
    signature: signScopeAuthorizationEnvelope({
      ...unsigned,
      scope: args.scope,
    }, args.secret),
  };
}

export function createDurableBlockPocketMcpScopeAuthorizer(
  db: SupabaseClient,
  secret: string,
) {
  return async (args: {
    authorization: AcceleratorBlockPocketMcpScopeAuthorization;
    scope: BlockPocketMcpPortalScope;
  }): Promise<BlockPocketMcpAuthorizedCaller> => {
    verifySignedScopeAuthorization(args.authorization, args.scope, secret);
    await assertDurableBlockPocketMcpScopeSubjectCanRead({
      db,
      scope: args.scope,
      subjectUserId: args.authorization.subjectUserId,
    });
    await recordBlockPocketMcpScopeAuditEvent({
      action: "accelerator.mcp_scope_authorization.used",
      actorUserId: args.authorization.actorId,
      authorization: args.authorization,
      db,
      scope: args.scope,
      subjectUserId: args.authorization.subjectUserId,
    });
    return {
      actorId: args.authorization.actorId,
      subjectUserId: args.authorization.subjectUserId,
    };
  };
}

export async function assertDurableBlockPocketMcpScopeSubjectCanRead(args: {
  db: SupabaseClient;
  scope: BlockPocketMcpPortalScope;
  subjectUserId: string;
}) {
  const accessPolicy = await readPublishedPortalAccessPolicy(args.db, args.scope);
  await assertSubjectCanReadPortalScope({
    accessPolicy,
    db: args.db,
    scope: args.scope,
    subjectUserId: args.subjectUserId,
  });
}

export async function recordBlockPocketMcpScopeAuditEvent(args: {
  action: BlockPocketMcpScopeAuditAction;
  actorUserId: string;
  authorization?: AcceleratorBlockPocketMcpScopeAuthorization;
  db: SupabaseClient;
  scope: BlockPocketMcpPortalScope;
  subjectUserId: string;
}) {
  const { error } = await args.db.from("admin_audit_events").insert({
    actor_user_id: args.actorUserId,
    action: args.action,
    target_tenant_id: args.scope.tenantId,
    target_user_id: args.subjectUserId,
    reason: "Accelerator MCP portal context scope access",
    metadata_json: {
      schema: "accelerator.block_pocket_mcp.scope_audit_event",
      version: 1,
      mcpServer: ACCELERATOR_BLOCK_POCKET_MCP_SERVER.name,
      portalId: args.scope.portalId,
      releaseId: args.scope.releaseId,
      scope: args.scope,
      subjectUserId: args.subjectUserId,
      ...(args.authorization
        ? {
            audience: args.authorization.audience,
            authorizationSignatureHash: hashAcceleratorPrimitiveValue(args.authorization.signature),
            expiresAt: args.authorization.expiresAt,
            issuedAt: args.authorization.issuedAt,
          }
        : {}),
    },
  });
  if (error) {
    throw new Error(readErrorMessage(error));
  }
}

function verifySignedScopeAuthorization(
  authorization: AcceleratorBlockPocketMcpScopeAuthorization,
  scope: BlockPocketMcpPortalScope,
  secret: string,
) {
  if (authorization.audience !== ACCELERATOR_BLOCK_POCKET_MCP_SERVER.name) {
    throw new Error("Block-pocket MCP scope authorization audience is invalid.");
  }
  const issuedAt = Date.parse(authorization.issuedAt);
  const expiresAt = Date.parse(authorization.expiresAt);
  const now = Date.now();
  if (!Number.isFinite(issuedAt) || issuedAt > now + ACCELERATOR_BLOCK_POCKET_MCP_SCOPE_AUTH_CLOCK_SKEW_MS) {
    throw new Error("Block-pocket MCP scope authorization issue time is invalid.");
  }
  if (!Number.isFinite(expiresAt) || expiresAt <= now) {
    throw new Error("Block-pocket MCP scope authorization has expired.");
  }
  if (expiresAt - issuedAt > ACCELERATOR_BLOCK_POCKET_MCP_SCOPE_AUTH_TTL_MS) {
    throw new Error("Block-pocket MCP scope authorization exceeds the maximum allowed TTL.");
  }
  if (issuedAt < now - ACCELERATOR_BLOCK_POCKET_MCP_SCOPE_AUTH_TTL_MS - ACCELERATOR_BLOCK_POCKET_MCP_SCOPE_AUTH_CLOCK_SKEW_MS) {
    throw new Error("Block-pocket MCP scope authorization issue time is outside the allowed window.");
  }
  const expected = signScopeAuthorizationEnvelope({
    actorId: authorization.actorId,
    audience: authorization.audience,
    subjectUserId: authorization.subjectUserId,
    issuedAt: authorization.issuedAt,
    expiresAt: authorization.expiresAt,
    scope,
  }, secret);
  if (!safeEqualHex(authorization.signature, expected)) {
    throw new Error("Block-pocket MCP scope authorization signature is invalid.");
  }
}

function signScopeAuthorizationEnvelope(envelope: ScopeAuthorizationEnvelope, secret: string) {
  return createHmac("sha256", secret).update(stableAcceleratorStringify({
    schema: "accelerator.block_pocket_mcp.scope_authorization",
    version: 1,
    ...envelope,
  })).digest("hex");
}

async function readPublishedPortalAccessPolicy(
  db: SupabaseClient,
  scope: BlockPocketMcpPortalScope,
) {
  const { data, error } = await db.from("accelerator_portal_instances")
    .select("access_policy_json,runtime_state")
    .eq("tenant_id", scope.tenantId)
    .eq("portal_id", scope.portalId)
    .eq("blueprint_release_id", scope.releaseId)
    .eq("runtime_state", "published")
    .maybeSingle();

  if (error) throw new Error(readErrorMessage(error));
  const row = asRecord(data) as PortalInstanceAccessPolicyRow;
  if (!row || row.runtime_state !== "published") {
    throw new Error("Block-pocket MCP scope authorization requires a published portal instance for the exact tenant, portal, and release.");
  }
  return asRecord(row.access_policy_json);
}

async function assertSubjectCanReadPortalScope(args: {
  accessPolicy: Record<string, unknown>;
  db: SupabaseClient;
  scope: BlockPocketMcpPortalScope;
  subjectUserId: string;
}) {
  const requiredRelationship = asRecord(args.accessPolicy.requiredRelationship);
  const requiredRelation = readString(requiredRelationship.relation) ?? "can_read";
  const requiredObjectType = readString(requiredRelationship.objectType) ?? "portal_object";
  if (readBoolean(args.accessPolicy.allowTenantAdmins)) {
    const role = await readTenantMemberRole(args.db, args.scope.tenantId, args.subjectUserId);
    if (role === "owner" || role === "admin" || role === "editor") return;
  }

  if (!selectedUserPolicyAllows(args.accessPolicy, args.subjectUserId)) {
    throw new Error("Block-pocket MCP scope authorization denied by release selected-user policy.");
  }

  const relationship = await readMatchingRelationshipTuple({
    db: args.db,
    objectId: args.scope.portalId,
    objectType: requiredObjectType,
    portalId: args.scope.portalId,
    requiredRelation,
    subjectUserId: args.subjectUserId,
    tenantId: args.scope.tenantId,
  });
  if (!relationship) {
    throw new Error("Block-pocket MCP scope authorization denied by portal access policy.");
  }
}

async function readTenantMemberRole(
  db: SupabaseClient,
  tenantId: string,
  subjectUserId: string,
) {
  const { data, error } = await db.from("tenant_members")
    .select("role")
    .eq("tenant_id", tenantId)
    .eq("user_id", subjectUserId)
    .maybeSingle();
  if (error) throw new Error(readErrorMessage(error));
  const row = asRecord(data) as TenantMemberRow;
  return readString(row.role);
}

async function readMatchingRelationshipTuple(args: {
  db: SupabaseClient;
  objectId: string;
  objectType: string;
  portalId: string;
  requiredRelation: string;
  subjectUserId: string;
  tenantId: string;
}) {
  const { data, error } = await args.db.from("tenant_relationship_tuples")
    .select("relation,expires_at")
    .eq("tenant_id", args.tenantId)
    .eq("user_id", args.subjectUserId)
    .eq("portal_id", args.portalId)
    .eq("object_type", args.objectType)
    .eq("object_id", args.objectId);
  if (error) throw new Error(readErrorMessage(error));
  const rows = Array.isArray(data) ? data : data ? [data] : [];
  return rows.some((row) => {
    const tuple = asRecord(row) as RelationshipTupleRow;
    const relation = readString(tuple.relation);
    if (!relationshipAllows(args.requiredRelation, relation)) return false;
    const expiresAt = readString(tuple.expires_at);
    return !expiresAt || Date.parse(expiresAt) > Date.now();
  });
}

function relationshipAllows(requiredRelation: string, candidateRelation: string | null) {
  if (requiredRelation === "can_write") return candidateRelation === "can_write";
  return candidateRelation === "can_read" || candidateRelation === "can_write";
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readBoolean(value: unknown) {
  return value === true || value === "true";
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function selectedUserPolicyAllows(accessPolicy: Record<string, unknown>, subjectUserId: string) {
  if (readString(accessPolicy.mode) !== "selected_users") return true;
  const selectedUserIds = Array.isArray(accessPolicy.selectedUserIds)
    ? accessPolicy.selectedUserIds.filter((value): value is string => typeof value === "string")
    : [];
  return selectedUserIds.includes(subjectUserId);
}

function safeEqualHex(left: string, right: string) {
  if (!/^[a-f0-9]+$/i.test(left) || !/^[a-f0-9]+$/i.test(right)) return false;
  const leftBuffer = Buffer.from(left, "hex");
  const rightBuffer = Buffer.from(right, "hex");
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function readErrorMessage(error: unknown) {
  return error && typeof error === "object" && "message" in error && typeof error.message === "string"
    ? error.message
    : "Failed to authorize block-pocket MCP scope.";
}
