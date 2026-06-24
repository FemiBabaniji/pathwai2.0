import { randomUUID, createHash } from "node:crypto";
import {
  AUDIT_CHAIN_SCOPES,
  loadAuditChainRows,
  verifyAllAuditChains,
  type AuditChainScope,
  type AuditChainVerificationIssue,
} from "@/lib/audit/chain";
import {
  buildAuditArchiveDocument,
  createS3ObjectLockStorageFromEnv,
  parseAuditArchiveDocument,
  serializeAuditArchiveDocument,
  type AuditArchiveDbClient,
  type AuditArchiveStorage,
} from "@/lib/audit/archival";

type QueryError = { message?: string } | null;
type QueryResultRow = Record<string, unknown>;
type MultiQueryResult = {
  data?: QueryResultRow[] | null;
  error?: QueryError;
};
type QueryChain = PromiseLike<MultiQueryResult> & {
  order: (column: string, options?: { ascending?: boolean }) => QueryChain;
  limit: (limit: number) => QueryChain;
};

type AuditVerificationAlertInsert = {
  id: string;
  chain_scope: AuditChainScope;
  alert_type: string;
  row_id?: string | null;
  chain_position?: number | null;
  archive_batch_id?: string | null;
  details_json: Record<string, unknown>;
};

type AuditArchiveBatch = {
  id: string;
  chainScope: AuditChainScope;
  objectKey: string;
  objectVersionId: string | null;
  rowCount: number;
  chainPositionStart: number;
  chainPositionEnd: number;
  payloadSha256: string;
};

export type AuditVerificationRunResult = {
  checkedScopes: number;
  checkedBatches: number;
  chainIssues: number;
  archiveIssues: number;
  alertsRecorded: number;
  errors: string[];
  passed: boolean;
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

function mapArchiveBatch(row: unknown): AuditArchiveBatch {
  const record = asObject(row);
  const id = asString(record?.id);
  const chainScope = asString(record?.chain_scope);
  const objectKey = asString(record?.object_key);
  const rowCount = asNumber(record?.row_count);
  const chainPositionStart = asNumber(record?.chain_position_start);
  const chainPositionEnd = asNumber(record?.chain_position_end);
  const payloadSha256 = asString(record?.payload_sha256);

  if (
    !id
    || !chainScope
    || !AUDIT_CHAIN_SCOPES.includes(chainScope as AuditChainScope)
    || !objectKey
    || rowCount == null
    || chainPositionStart == null
    || chainPositionEnd == null
    || !payloadSha256
  ) {
    throw new Error("Invalid archive batch payload returned by database");
  }

  return {
    id,
    chainScope: chainScope as AuditChainScope,
    objectKey,
    objectVersionId: asString(record?.object_version_id),
    rowCount,
    chainPositionStart,
    chainPositionEnd,
    payloadSha256,
  };
}

async function listArchiveBatches(
  db: AuditArchiveDbClient,
  args: {
    scopes: readonly AuditChainScope[];
    maxBatches: number;
  },
) {
  const query = db
    .from("audit_archive_batches")
    .select("id, chain_scope, object_key, object_version_id, row_count, chain_position_start, chain_position_end, payload_sha256")
    .order("uploaded_at", { ascending: false })
    .limit(args.maxBatches) as QueryChain;
  const result = await query;

  if (result.error) {
    throw new Error(result.error.message || "Failed to load audit archive batches");
  }

  const rows = (result.data ?? []).map((row) => mapArchiveBatch(row));
  const allowedScopes = new Set(args.scopes);
  return rows.filter((row) => allowedScopes.has(row.chainScope));
}

function buildChainIssueAlert(issue: AuditChainVerificationIssue): AuditVerificationAlertInsert {
  return {
    id: randomUUID(),
    chain_scope: issue.scope,
    alert_type: issue.mismatchReason,
    row_id: issue.rowId,
    chain_position: issue.chainPosition,
    details_json: {
      storedHash: issue.storedHash,
      expectedHash: issue.expectedHash,
      storedPreviousHash: issue.storedPreviousHash,
      expectedPreviousHash: issue.expectedPreviousHash,
    },
  };
}

function buildArchiveAlert(args: {
  batch: AuditArchiveBatch;
  alertType: "archive_payload_mismatch" | "archive_object_missing";
  chainPosition?: number | null;
  details: Record<string, unknown>;
}) {
  return {
    id: randomUUID(),
    chain_scope: args.batch.chainScope,
    alert_type: args.alertType,
    archive_batch_id: args.batch.id,
    chain_position: args.chainPosition ?? null,
    details_json: {
      objectKey: args.batch.objectKey,
      objectVersionId: args.batch.objectVersionId,
      ...args.details,
    },
  } satisfies AuditVerificationAlertInsert;
}

function sha256Hex(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

async function recordAlerts(
  db: AuditArchiveDbClient,
  alerts: AuditVerificationAlertInsert[],
) {
  if (alerts.length === 0) {
    return 0;
  }

  const { error } = await db
    .from("audit_verification_alerts")
    .insert(alerts);

  if (error) {
    throw new Error(error.message || "Failed to record audit verification alerts");
  }

  return alerts.length;
}

function sameArchivePayload(args: {
  scope: AuditChainScope;
  body: string;
  rowCount: number;
  chainPositionStart: number;
  chainPositionEnd: number;
  liveRows: Awaited<ReturnType<typeof loadAuditChainRows>>;
}) {
  const document = parseAuditArchiveDocument(args.body);
  if (document.scope !== args.scope) {
    return {
      ok: false,
      reason: `Archive scope ${document.scope} does not match ${args.scope}`,
    };
  }

  if (
    document.rowCount !== args.rowCount
    || document.chainPositionStart !== args.chainPositionStart
    || document.chainPositionEnd !== args.chainPositionEnd
  ) {
    return {
      ok: false,
      reason: "Archive metadata does not match batch metadata",
    };
  }

  if (args.liveRows.length === 0) {
    return {
      ok: false,
      reason: "No live rows matched the archived range",
    };
  }

  const expected = buildAuditArchiveDocument({
    scope: args.scope,
    rows: args.liveRows,
    exportedAt: document.exportedAt,
  });

  if (serializeAuditArchiveDocument(document) !== serializeAuditArchiveDocument(expected)) {
    return {
      ok: false,
      reason: "Archived rows differ from current database rows",
    };
  }

  return { ok: true } as const;
}

export async function runAuditVerification(
  db: AuditArchiveDbClient,
  args?: {
    scopes?: readonly AuditChainScope[];
    maxBatches?: number;
    storage?: AuditArchiveStorage;
  },
): Promise<AuditVerificationRunResult> {
  const scopes = args?.scopes ?? AUDIT_CHAIN_SCOPES;
  const maxBatches = args?.maxBatches ?? 100;
  const storage = args?.storage ?? createS3ObjectLockStorageFromEnv();
  const errors: string[] = [];
  const alerts: AuditVerificationAlertInsert[] = [];

  let chainIssues = 0;
  let archiveIssues = 0;
  let checkedBatches = 0;

  try {
    const issues = await verifyAllAuditChains(db, scopes);
    chainIssues = issues.length;
    alerts.push(...issues.map((issue) => buildChainIssueAlert(issue)));
  } catch (error) {
    errors.push(error instanceof Error ? error.message : "Failed to verify audit chains");
  }

  try {
    const batches = await listArchiveBatches(db, {
      scopes,
      maxBatches,
    });

    for (const batch of batches) {
      checkedBatches += 1;

      try {
        const download = await storage.getObject({
          objectKey: batch.objectKey,
        });
        const downloadedSha256 = sha256Hex(download.body);

        if (downloadedSha256 !== batch.payloadSha256) {
          archiveIssues += 1;
          alerts.push(buildArchiveAlert({
            batch,
            alertType: "archive_payload_mismatch",
            chainPosition: batch.chainPositionStart,
            details: {
              reason: "Downloaded object hash does not match stored batch hash",
              expectedPayloadSha256: batch.payloadSha256,
              downloadedPayloadSha256: downloadedSha256,
            },
          }));
          continue;
        }

        const liveRows = await loadAuditChainRows(db, {
          scope: batch.chainScope,
          afterPosition: batch.chainPositionStart - 1,
          limit: batch.rowCount,
        });
        const match = sameArchivePayload({
          scope: batch.chainScope,
          body: download.body,
          rowCount: batch.rowCount,
          chainPositionStart: batch.chainPositionStart,
          chainPositionEnd: batch.chainPositionEnd,
          liveRows,
        });

        if (!match.ok) {
          archiveIssues += 1;
          alerts.push(buildArchiveAlert({
            batch,
            alertType: "archive_payload_mismatch",
            chainPosition: batch.chainPositionStart,
            details: {
              reason: match.reason,
              rowCount: batch.rowCount,
              chainPositionStart: batch.chainPositionStart,
              chainPositionEnd: batch.chainPositionEnd,
            },
          }));
        }
      } catch (error) {
        archiveIssues += 1;
        alerts.push(buildArchiveAlert({
          batch,
          alertType: "archive_object_missing",
          chainPosition: batch.chainPositionStart,
          details: {
            error: error instanceof Error ? error.message : "Failed to load archive object",
          },
        }));
      }
    }
  } catch (error) {
    errors.push(error instanceof Error ? error.message : "Failed to verify audit archive batches");
  }

  const alertsRecorded = await recordAlerts(db, alerts);

  return {
    checkedScopes: scopes.length,
    checkedBatches,
    chainIssues,
    archiveIssues,
    alertsRecorded,
    errors,
    passed: errors.length === 0 && chainIssues === 0 && archiveIssues === 0,
  };
}
