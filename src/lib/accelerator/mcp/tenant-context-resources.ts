import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";

export const COARRAY_TENANT_CONTEXT_MCP_TOOLS = [
  "coarray.search_members",
  "coarray.get_member_context",
  "coarray.compare_members",
  "coarray.get_cohort_context",
  "coarray.get_community_snapshot",
] as const;

export type CoarrayTenantContextMcpTool = typeof COARRAY_TENANT_CONTEXT_MCP_TOOLS[number];

type TenantContextMcpDb = {
  from: (table: string) => any;
};

type QueryResult = {
  data?: unknown;
  error?: { message?: string } | null;
};

export type TenantContextMcpAuth = {
  actorId: string;
  grantId: string;
  tenantId: string;
  toolId: string;
};

type CapabilityGrant = {
  grant_id: string;
  tenant_id: string;
  tenant_uuid: string;
  actor_id: string;
  tool_id: string;
  capability_scopes_json: readonly string[];
  expires_at: string | null;
  resource_filters_json: Record<string, unknown>;
  revoked_at: string | null;
};

type ManagedObjectRow = {
  managed_object_id: string;
  tenant_id: string;
  member_id: string;
  cohort_id: string;
  current_state: string;
  canonical_fields_json: Record<string, unknown>;
  source_refs_json: readonly string[];
  missing_fields_json: readonly string[];
  allowed_actions_json: readonly string[];
};

type ContextPacketRow = {
  packet_id: string;
  tenant_id: string;
  scope_kind: "member" | "cohort" | "community";
  scope_id: string;
  packet_json: Record<string, unknown>;
  source_refs_json: readonly string[];
  freshness_state: string;
  allowed_actions_json: readonly string[];
};

export async function searchCoarrayMembers(args: {
  auth: TenantContextMcpAuth;
  db: TenantContextMcpDb;
  query?: string | null;
}) {
  const grant = await requireCapabilityGrant(args.db, args.auth, "member.search", `coarray://tenant/${args.auth.tenantId}/members`, { query: args.query ?? null });
  const rows = await listManagedObjects(args.db, args.auth.tenantId);
  const query = args.query?.trim().toLowerCase() ?? "";
  const members = rows
    .filter((row) => !query || String(row.canonical_fields_json.founder_name ?? "").toLowerCase().includes(query)
      || String(row.canonical_fields_json.company_name ?? "").toLowerCase().includes(query))
    .map(memberSearchResult);
  return withMcpReceipt(args.db, {
    auth: args.auth,
    capabilityScope: "member.search",
    grant,
    input: { query: args.query ?? null },
    output: { members, count: members.length },
    resourceAccessed: `coarray://tenant/${args.auth.tenantId}/members`,
    sourceRefs: rows.flatMap((row) => row.source_refs_json),
  });
}

export async function getCoarrayMemberContext(args: {
  auth: TenantContextMcpAuth;
  db: TenantContextMcpDb;
  memberId: string;
}) {
  const grant = await requireCapabilityGrant(args.db, args.auth, "member.read", `coarray://tenant/${args.auth.tenantId}/members/${args.memberId}`, { memberId: args.memberId });
  const packet = await requireContextPacket(args.db, args.auth.tenantId, "member", args.memberId);
  return withMcpReceipt(args.db, {
    auth: args.auth,
    capabilityScope: "member.read",
    grant,
    input: { memberId: args.memberId },
    output: packet.packet_json,
    resourceAccessed: `coarray://tenant/${args.auth.tenantId}/members/${args.memberId}`,
    sourceRefs: packet.source_refs_json,
  });
}

export async function compareCoarrayMembers(args: {
  auth: TenantContextMcpAuth;
  db: TenantContextMcpDb;
  memberIds: readonly string[];
}) {
  const grant = await requireCapabilityGrant(args.db, args.auth, "member.compare", `coarray://tenant/${args.auth.tenantId}/members:compare`, { memberIds: args.memberIds });
  const rows = await listManagedObjects(args.db, args.auth.tenantId);
  const selected = rows.filter((row) => args.memberIds.includes(row.member_id));
  const comparison = selected.map((row) => ({
    memberId: row.member_id,
    cohortId: row.cohort_id,
    state: row.current_state,
    sector: row.canonical_fields_json.sector ?? null,
    stage: row.canonical_fields_json.stage ?? null,
    missingFields: row.missing_fields_json,
  }));
  return withMcpReceipt(args.db, {
    auth: args.auth,
    capabilityScope: "member.compare",
    grant,
    input: { memberIds: args.memberIds },
    output: { comparison },
    resourceAccessed: `coarray://tenant/${args.auth.tenantId}/members:compare`,
    sourceRefs: selected.flatMap((row) => row.source_refs_json),
  });
}

export async function getCoarrayCohortContext(args: {
  auth: TenantContextMcpAuth;
  cohortId: string;
  db: TenantContextMcpDb;
}) {
  const grant = await requireCapabilityGrant(args.db, args.auth, "cohort.read", `coarray://tenant/${args.auth.tenantId}/cohorts/${args.cohortId}`, { cohortId: args.cohortId });
  const packet = await requireContextPacket(args.db, args.auth.tenantId, "cohort", args.cohortId);
  return withMcpReceipt(args.db, {
    auth: args.auth,
    capabilityScope: "cohort.read",
    grant,
    input: { cohortId: args.cohortId },
    output: packet.packet_json,
    resourceAccessed: `coarray://tenant/${args.auth.tenantId}/cohorts/${args.cohortId}`,
    sourceRefs: packet.source_refs_json,
  });
}

export async function getCoarrayCommunitySnapshot(args: {
  auth: TenantContextMcpAuth;
  db: TenantContextMcpDb;
}) {
  const grant = await requireCapabilityGrant(args.db, args.auth, "community.read", `coarray://tenant/${args.auth.tenantId}/community`, { tenantId: args.auth.tenantId });
  const packet = await requireContextPacket(args.db, args.auth.tenantId, "community", args.auth.tenantId);
  return withMcpReceipt(args.db, {
    auth: args.auth,
    capabilityScope: "community.read",
    grant,
    input: { tenantId: args.auth.tenantId },
    output: packet.packet_json,
    resourceAccessed: `coarray://tenant/${args.auth.tenantId}/community`,
    sourceRefs: packet.source_refs_json,
  });
}

async function requireCapabilityGrant(
  db: TenantContextMcpDb,
  auth: TenantContextMcpAuth,
  requiredScope: string,
  resourceAccessed: string,
  input: unknown,
) {
  const { data, error } = await db
    .from("accelerator_tool_capability_grants")
    .select("*")
    .eq("tenant_id", auth.tenantId)
    .eq("grant_id", auth.grantId)
    .maybeSingle();
  if (error) throw new Error(error.message || "Failed to load MCP capability grant.");
  const grant = parseGrant(data);
  if (!grant || grant.tool_id !== auth.toolId || grant.actor_id !== auth.actorId || grant.revoked_at) {
    await recordDeniedMcpReceipt(db, { auth, capabilityScope: requiredScope, grant, input, reason: "capability_grant_missing_or_inactive", resourceAccessed });
    throw new Error("MCP call requires an active capability grant for this actor and tool.");
  }
  if (grant.expires_at && Date.parse(grant.expires_at) <= Date.now()) {
    await recordDeniedMcpReceipt(db, { auth, capabilityScope: requiredScope, grant, input, reason: "capability_grant_expired", resourceAccessed });
    throw new Error("MCP capability grant has expired.");
  }
  if (grant.resource_filters_json.tenantId !== auth.tenantId) {
    await recordDeniedMcpReceipt(db, { auth, capabilityScope: requiredScope, grant, input, reason: "resource_filter_denied", resourceAccessed });
    throw new Error("MCP capability grant resource filter does not include this tenant.");
  }
  if (!grant.capability_scopes_json.includes(requiredScope)) {
    await recordDeniedMcpReceipt(db, { auth, capabilityScope: requiredScope, grant, input, reason: `missing_scope:${requiredScope}`, resourceAccessed });
    throw new Error(`MCP capability grant does not include ${requiredScope}.`);
  }
  return grant;
}

async function recordDeniedMcpReceipt(db: TenantContextMcpDb, args: {
  auth: TenantContextMcpAuth;
  capabilityScope: string;
  grant: CapabilityGrant | null;
  input: unknown;
  reason: string;
  resourceAccessed: string;
}) {
  const inputHash = hashAcceleratorPrimitiveValue(args.input);
  const outputHash = hashAcceleratorPrimitiveValue({ deniedReason: args.reason });
  const receiptId = `mcp_receipt_${hashAcceleratorPrimitiveValue({
    grantId: args.auth.grantId,
    inputHash,
    outputHash,
    resourceAccessed: args.resourceAccessed,
    runtimeDecision: "denied",
  }).slice(0, 32)}`;
  const response = await db.from("accelerator_mcp_audit_receipts").upsert({
    receipt_id: receiptId,
    tenant_id: args.auth.tenantId,
    tenant_uuid: args.grant?.tenant_uuid ?? await resolveTenantUuid(db, args.auth.tenantId),
    actor_id: args.auth.actorId,
    tool_id: args.auth.toolId,
    grant_id: args.auth.grantId,
    capability_scope: args.capabilityScope,
    resource_accessed: args.resourceAccessed,
    input_hash: inputHash,
    output_hash: outputHash,
    source_refs_used_json: [],
    action_requested: null,
    runtime_decision: "denied",
    created_at: new Date().toISOString(),
  });
  if (response.error) throw new Error(response.error.message || "Failed to record denied MCP audit receipt.");
}

async function resolveTenantUuid(db: TenantContextMcpDb, tenantId: string) {
  const { data, error } = await db
    .from("tenants")
    .select("id")
    .eq("slug", tenantId)
    .maybeSingle();
  if (error) throw new Error(error.message || "Failed to resolve MCP tenant UUID.");
  const tenantUuid = readString(readRecord(data).id);
  if (!tenantUuid) throw new Error(`MCP tenant ${tenantId} is not registered in the backend tenant table.`);
  return tenantUuid;
}

async function listManagedObjects(db: TenantContextMcpDb, tenantId: string) {
  const { data, error } = await db
    .from("accelerator_managed_objects")
    .select("*")
    .eq("tenant_id", tenantId);
  if (error) throw new Error(error.message || "Failed to load managed objects.");
  return Array.isArray(data) ? data.map(parseManagedObjectRow).filter(Boolean) as ManagedObjectRow[] : [];
}

async function requireContextPacket(
  db: TenantContextMcpDb,
  tenantId: string,
  scopeKind: ContextPacketRow["scope_kind"],
  scopeId: string,
) {
  const { data, error } = await db
    .from("accelerator_tenant_context_packets")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("scope_kind", scopeKind)
    .eq("scope_id", scopeId)
    .maybeSingle();
  if (error) throw new Error(error.message || "Failed to load tenant context packet.");
  const packet = parseContextPacket(data);
  if (!packet) throw new Error(`No ${scopeKind} context packet found for ${scopeId}.`);
  return packet;
}

async function withMcpReceipt<T>(db: TenantContextMcpDb, args: {
  auth: TenantContextMcpAuth;
  capabilityScope: string;
  grant: CapabilityGrant;
  input: unknown;
  output: T;
  resourceAccessed: string;
  sourceRefs: readonly string[];
}) {
  const inputHash = hashAcceleratorPrimitiveValue(args.input);
  const outputHash = hashAcceleratorPrimitiveValue(args.output);
  const receiptId = `mcp_receipt_${hashAcceleratorPrimitiveValue({
    grantId: args.grant.grant_id,
    inputHash,
    outputHash,
    resourceAccessed: args.resourceAccessed,
  }).slice(0, 32)}`;
  const receipt = {
    receipt_id: receiptId,
    tenant_id: args.auth.tenantId,
    tenant_uuid: args.grant.tenant_uuid,
    actor_id: args.auth.actorId,
    tool_id: args.auth.toolId,
    grant_id: args.grant.grant_id,
    capability_scope: args.capabilityScope,
    resource_accessed: args.resourceAccessed,
    input_hash: inputHash,
    output_hash: outputHash,
    source_refs_used_json: [...new Set(args.sourceRefs)],
    action_requested: null,
    runtime_decision: "allowed",
    created_at: new Date().toISOString(),
  };
  const response = await db.from("accelerator_mcp_audit_receipts").upsert(receipt);
  if (response.error) throw new Error(response.error.message || "Failed to record MCP audit receipt.");
  return {
    schema: "coarray.tenant_context_mcp_response" as const,
    version: 1 as const,
    resourceAccessed: args.resourceAccessed,
    capabilityScope: args.capabilityScope,
    receiptId,
    data: args.output,
  };
}

function memberSearchResult(row: ManagedObjectRow) {
  return {
    memberId: row.member_id,
    managedObjectId: row.managed_object_id,
    founderName: row.canonical_fields_json.founder_name ?? null,
    ventureName: row.canonical_fields_json.company_name ?? null,
    cohortId: row.cohort_id,
    state: row.current_state,
    missingFields: row.missing_fields_json,
    allowedActions: row.allowed_actions_json,
  };
}

function parseGrant(value: unknown): CapabilityGrant | null {
  const record = readRecord(value);
  const grantId = readString(record.grant_id);
  const tenantId = readString(record.tenant_id);
  const tenantUuid = readString(record.tenant_uuid);
  const actorId = readString(record.actor_id);
  const toolId = readString(record.tool_id);
  if (!grantId || !tenantId || !tenantUuid || !actorId || !toolId) return null;
  return {
    grant_id: grantId,
    tenant_id: tenantId,
    tenant_uuid: tenantUuid,
    actor_id: actorId,
    tool_id: toolId,
    capability_scopes_json: readStringArray(record.capability_scopes_json),
    expires_at: readString(record.expires_at),
    resource_filters_json: readRecord(record.resource_filters_json),
    revoked_at: readString(record.revoked_at),
  };
}

function parseManagedObjectRow(value: unknown): ManagedObjectRow | null {
  const record = readRecord(value);
  const id = readString(record.managed_object_id);
  const tenantId = readString(record.tenant_id);
  const memberId = readString(record.member_id);
  const cohortId = readString(record.cohort_id);
  const currentState = readString(record.current_state);
  if (!id || !tenantId || !memberId || !cohortId || !currentState) return null;
  return {
    managed_object_id: id,
    tenant_id: tenantId,
    member_id: memberId,
    cohort_id: cohortId,
    current_state: currentState,
    canonical_fields_json: readRecord(record.canonical_fields_json),
    source_refs_json: readStringArray(record.source_refs_json),
    missing_fields_json: readStringArray(record.missing_fields_json),
    allowed_actions_json: readStringArray(record.allowed_actions_json),
  };
}

function parseContextPacket(value: unknown): ContextPacketRow | null {
  const record = readRecord(value);
  const packetId = readString(record.packet_id);
  const tenantId = readString(record.tenant_id);
  const scopeKind = readString(record.scope_kind) as ContextPacketRow["scope_kind"] | null;
  const scopeId = readString(record.scope_id);
  if (!packetId || !tenantId || !scopeKind || !scopeId) return null;
  return {
    packet_id: packetId,
    tenant_id: tenantId,
    scope_kind: scopeKind,
    scope_id: scopeId,
    packet_json: readRecord(record.packet_json),
    source_refs_json: readStringArray(record.source_refs_json),
    freshness_state: readString(record.freshness_state) ?? "fresh",
    allowed_actions_json: readStringArray(record.allowed_actions_json),
  };
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : [];
}
