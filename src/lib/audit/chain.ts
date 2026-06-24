type QueryError = { message?: string } | null;
type RpcResult = { data?: unknown; error?: QueryError };

export const AUDIT_CHAIN_SCOPES = [
  "public.lifecycle_events",
  "public.fleet_override_history",
  "public.fleet_override_audit_events",
  "public.engagement_phase_transitions",
  "public.stage_transitions",
  "public.engagement_block_versions",
] as const;

export type AuditChainScope = typeof AUDIT_CHAIN_SCOPES[number];

export type AuditChainRow = {
  rowId: string;
  occurredAt: string;
  chainPosition: number;
  previousHash: string;
  rowHash: string;
  rowJson: Record<string, unknown>;
};

export type AuditChainVerificationIssue = {
  scope: AuditChainScope;
  rowId: string;
  chainPosition: number;
  mismatchReason: string;
  storedHash: string | null;
  expectedHash: string | null;
  storedPreviousHash: string | null;
  expectedPreviousHash: string | null;
};

export type AuditChainClient = {
  rpc: (fn: string, args?: Record<string, unknown>) => PromiseLike<RpcResult>;
};

function asObject(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? { ...(value as Record<string, unknown>) }
    : null;
}

function asString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function asNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

export function isAuditChainScope(value: string): value is AuditChainScope {
  return AUDIT_CHAIN_SCOPES.includes(value as AuditChainScope);
}

export function assertAuditChainScope(value: string): AuditChainScope {
  if (!isAuditChainScope(value)) {
    throw new Error(`Unknown audit chain scope: ${value}`);
  }

  return value;
}

export function mapAuditChainRow(row: unknown): AuditChainRow {
  const record = asObject(row);
  const rowId = asString(record?.row_id);
  const occurredAt = asString(record?.occurred_at);
  const chainPosition = asNumber(record?.chain_position);
  const previousHash = asString(record?.previous_hash);
  const rowHash = asString(record?.row_hash);
  const rowJson = asObject(record?.row_json);

  if (!rowId || !occurredAt || chainPosition == null || !previousHash || !rowHash || !rowJson) {
    throw new Error("Invalid audit chain row payload returned by database");
  }

  return {
    rowId,
    occurredAt,
    chainPosition,
    previousHash,
    rowHash,
    rowJson,
  };
}

export function mapAuditChainVerificationIssue(
  scope: AuditChainScope,
  row: unknown,
): AuditChainVerificationIssue {
  const record = asObject(row);
  const rowId = asString(record?.row_id);
  const chainPosition = asNumber(record?.chain_position);
  const mismatchReason = asString(record?.mismatch_reason);

  if (!rowId || chainPosition == null || !mismatchReason) {
    throw new Error("Invalid audit verification payload returned by database");
  }

  return {
    scope,
    rowId,
    chainPosition,
    mismatchReason,
    storedHash: asString(record?.stored_hash),
    expectedHash: asString(record?.expected_hash),
    storedPreviousHash: asString(record?.stored_previous_hash),
    expectedPreviousHash: asString(record?.expected_previous_hash),
  };
}

export async function loadAuditChainRows(
  db: AuditChainClient,
  args: {
    scope: AuditChainScope;
    afterPosition?: number;
    limit?: number;
  },
) {
  const result = await db.rpc("audit_load_chain_rows", {
    p_chain_scope: args.scope,
    p_after_position: args.afterPosition ?? 0,
    p_limit: args.limit ?? 1000,
  });

  if (result.error) {
    throw new Error(result.error.message || `Failed to load audit rows for ${args.scope}`);
  }

  const rows = Array.isArray(result.data) ? result.data : [];
  return rows.map((row) => mapAuditChainRow(row));
}

export async function verifyAuditChainScope(
  db: AuditChainClient,
  scope: AuditChainScope,
) {
  const result = await db.rpc("audit_verify_chain_scope", {
    p_chain_scope: scope,
  });

  if (result.error) {
    throw new Error(result.error.message || `Failed to verify audit chain for ${scope}`);
  }

  const rows = Array.isArray(result.data) ? result.data : [];
  return rows.map((row) => mapAuditChainVerificationIssue(scope, row));
}

export async function verifyAllAuditChains(
  db: AuditChainClient,
  scopes: readonly AuditChainScope[] = AUDIT_CHAIN_SCOPES,
) {
  const issues: AuditChainVerificationIssue[] = [];

  for (const scope of scopes) {
    issues.push(...await verifyAuditChainScope(db, scope));
  }

  return issues;
}
