import { randomUUID, createHash, createHmac } from "node:crypto";
import { stableStringify } from "@/lib/stable-json";
import {
  AUDIT_CHAIN_SCOPES,
  loadAuditChainRows,
  type AuditChainClient,
  type AuditChainRow,
  type AuditChainScope,
} from "@/lib/audit/chain";

type QueryError = { message?: string } | null;
type QueryResultRow = Record<string, unknown>;
type MultiQueryResult = {
  data?: QueryResultRow[] | null;
  error?: QueryError;
};
type SingleQueryResult = {
  data?: QueryResultRow | null;
  error?: QueryError;
};
type QueryChain = PromiseLike<MultiQueryResult> & {
  eq: (column: string, value: unknown) => QueryChain;
  order: (column: string, options?: { ascending?: boolean }) => QueryChain;
  limit: (limit: number) => QueryChain;
  maybeSingle: () => PromiseLike<SingleQueryResult>;
};
type InsertOptions = {
  onConflict?: string;
};
type TableClient = {
  select: (..._args: unknown[]) => QueryChain;
  insert: {
    <Row>(values: Row, options?: InsertOptions): PromiseLike<{ error?: QueryError }>;
    <Row>(values: Row[], options?: InsertOptions): PromiseLike<{ error?: QueryError }>;
  };
  upsert: {
    <Row>(values: Row, options?: InsertOptions): PromiseLike<{ error?: QueryError }>;
    <Row>(values: Row[], options?: InsertOptions): PromiseLike<{ error?: QueryError }>;
  };
};

export type AuditArchiveDbClient = AuditChainClient & {
  from: (table: string) => TableClient;
};

export type AuditArchiveDocument = {
  version: 1;
  scope: AuditChainScope;
  exportedAt: string;
  chainPositionStart: number;
  chainPositionEnd: number;
  rowCount: number;
  rows: Array<{
    rowId: string;
    occurredAt: string;
    chainPosition: number;
    previousHash: string;
    rowHash: string;
    row: Record<string, unknown>;
  }>;
};

export type AuditArchiveStorage = {
  bucketName: string;
  putObject: (args: {
    objectKey: string;
    body: string;
    contentType: string;
    retainUntil: string;
    contentSha256: string;
    metadata?: Record<string, string>;
  }) => Promise<{
    objectKey: string;
    versionId?: string | null;
    etag?: string | null;
    retainUntil: string;
  }>;
  getObject: (args: {
    objectKey: string;
  }) => Promise<{
    body: string;
    versionId?: string | null;
  }>;
};

export type AuditArchiveScopeResult = {
  scope: AuditChainScope;
  status: "archived" | "skipped" | "failed";
  rowCount: number;
  chainPositionStart: number | null;
  chainPositionEnd: number | null;
  objectKey: string | null;
  error?: string;
};

export type AuditArchiveRunResult = {
  processedScopes: number;
  archivedScopes: number;
  rowsArchived: number;
  batchesCreated: number;
  errors: string[];
  scopes: AuditArchiveScopeResult[];
};

const EMPTY_SHA256 = createHash("sha256").update("").digest("hex");

function sha256Hex(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function hmacSha256(key: Buffer | string, value: string) {
  return createHmac("sha256", key).update(value).digest();
}

function encodeUriSegment(value: string) {
  return encodeURIComponent(value).replace(/[!'()*]/g, (token) => `%${token.charCodeAt(0).toString(16).toUpperCase()}`);
}

function buildCanonicalUriFromPath(pathname: string) {
  const segments = pathname.split("/").map((segment) => encodeUriSegment(segment));
  const normalized = segments.join("/");
  return normalized.startsWith("/") ? normalized : `/${normalized}`;
}

function normalizeHeaderValue(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

function buildSignedHeaders(headers: Record<string, string>) {
  const entries = Object.entries(headers)
    .map(([key, value]) => [key.toLowerCase(), normalizeHeaderValue(value)] as const)
    .sort(([left], [right]) => left.localeCompare(right));

  return {
    canonicalHeaders: entries.map(([key, value]) => `${key}:${value}\n`).join(""),
    headers: Object.fromEntries(entries),
    signedHeaders: entries.map(([key]) => key).join(";"),
  };
}

function formatAmzDate(date: Date) {
  return date.toISOString().replace(/[:-]|\.\d{3}/g, "");
}

function buildAwsSigningKey(args: {
  secretAccessKey: string;
  dateStamp: string;
  region: string;
  service: string;
}) {
  const kDate = hmacSha256(`AWS4${args.secretAccessKey}`, args.dateStamp);
  const kRegion = hmacSha256(kDate, args.region);
  const kService = hmacSha256(kRegion, args.service);
  return hmacSha256(kService, "aws4_request");
}

function buildS3Url(args: {
  bucket: string;
  region: string;
  objectKey: string;
  endpoint?: string;
  forcePathStyle?: boolean;
}) {
  const endpoint = args.endpoint
    ? new URL(args.endpoint)
    : new URL(`https://s3.${args.region}.amazonaws.com`);
  const encodedObjectKey = args.objectKey.split("/").map((segment) => encodeUriSegment(segment)).join("/");

  if (args.forcePathStyle) {
    const basePath = endpoint.pathname.replace(/\/$/, "");
    endpoint.pathname = `${basePath}/${encodeUriSegment(args.bucket)}/${encodedObjectKey}`;
    return endpoint;
  }

  if (!endpoint.hostname.startsWith(`${args.bucket}.`)) {
    endpoint.hostname = `${args.bucket}.${endpoint.hostname}`;
  }

  endpoint.pathname = `${endpoint.pathname.replace(/\/$/, "")}/${encodedObjectKey}`;
  return endpoint;
}

async function signedS3Request(args: {
  method: "PUT" | "GET";
  bucket: string;
  region: string;
  objectKey: string;
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string;
  endpoint?: string;
  forcePathStyle?: boolean;
  contentType?: string;
  objectLockMode?: string;
  retainUntil?: string;
  metadata?: Record<string, string>;
  body?: string;
  fetchImpl: typeof fetch;
}) {
  const url = buildS3Url({
    bucket: args.bucket,
    region: args.region,
    objectKey: args.objectKey,
    endpoint: args.endpoint,
    forcePathStyle: args.forcePathStyle,
  });
  const now = new Date();
  const amzDate = formatAmzDate(now);
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = args.body ? sha256Hex(args.body) : EMPTY_SHA256;
  const headers: Record<string, string> = {
    host: url.host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  };

  if (args.contentType) {
    headers["content-type"] = args.contentType;
  }

  if (args.objectLockMode) {
    headers["x-amz-object-lock-mode"] = args.objectLockMode;
  }

  if (args.retainUntil) {
    headers["x-amz-object-lock-retain-until-date"] = args.retainUntil;
  }

  if (args.sessionToken) {
    headers["x-amz-security-token"] = args.sessionToken;
  }

  for (const [key, value] of Object.entries(args.metadata ?? {})) {
    headers[`x-amz-meta-${key.toLowerCase()}`] = value;
  }

  const { canonicalHeaders, headers: normalizedHeaders, signedHeaders } = buildSignedHeaders(headers);
  const canonicalRequest = [
    args.method,
    buildCanonicalUriFromPath(url.pathname),
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");
  const credentialScope = `${dateStamp}/${args.region}/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");
  const signingKey = buildAwsSigningKey({
    secretAccessKey: args.secretAccessKey,
    dateStamp,
    region: args.region,
    service: "s3",
  });
  const signature = createHmac("sha256", signingKey).update(stringToSign).digest("hex");

  normalizedHeaders.authorization = [
    `AWS4-HMAC-SHA256 Credential=${args.accessKeyId}/${credentialScope}`,
    `SignedHeaders=${signedHeaders}`,
    `Signature=${signature}`,
  ].join(", ");

  const response = await args.fetchImpl(url.toString(), {
    method: args.method,
    headers: normalizedHeaders,
    body: args.body,
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`S3 ${args.method} ${args.objectKey} failed (${response.status}): ${body || response.statusText}`);
  }

  return response;
}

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

function parseCursorRow(row: unknown) {
  const record = asObject(row);
  const archivedThroughPosition = asNumber(record?.archived_through_position) ?? 0;
  const archivedThroughHash = asString(record?.archived_through_hash);

  return {
    archivedThroughPosition,
    archivedThroughHash,
  };
}

function createRetainUntil(now: Date, retentionYears: number) {
  const retainUntil = new Date(now);
  retainUntil.setUTCFullYear(retainUntil.getUTCFullYear() + retentionYears);
  return retainUntil.toISOString();
}

export function buildAuditArchiveDocument(args: {
  scope: AuditChainScope;
  rows: AuditChainRow[];
  exportedAt?: string;
}) {
  if (args.rows.length === 0) {
    throw new Error(`Cannot build audit archive for ${args.scope} without rows`);
  }

  return {
    version: 1 as const,
    scope: args.scope,
    exportedAt: args.exportedAt ?? new Date().toISOString(),
    chainPositionStart: args.rows[0].chainPosition,
    chainPositionEnd: args.rows[args.rows.length - 1].chainPosition,
    rowCount: args.rows.length,
    rows: args.rows.map((row) => ({
      rowId: row.rowId,
      occurredAt: row.occurredAt,
      chainPosition: row.chainPosition,
      previousHash: row.previousHash,
      rowHash: row.rowHash,
      row: row.rowJson,
    })),
  };
}

export function serializeAuditArchiveDocument(document: AuditArchiveDocument) {
  return stableStringify(document);
}

export function buildAuditArchiveObjectKey(args: {
  document: AuditArchiveDocument;
  payloadSha256: string;
}) {
  const exportedAt = new Date(args.document.exportedAt).toISOString().slice(0, 10);
  const [year, month, day] = exportedAt.split("-");
  const scopePath = args.document.scope.replace(/\./g, "/");
  return `audit/${scopePath}/${year}/${month}/${day}/${args.document.chainPositionStart}-${args.document.chainPositionEnd}-${args.payloadSha256.slice(0, 12)}.json`;
}

export function parseAuditArchiveDocument(value: string) {
  const parsed = JSON.parse(value) as unknown;
  const record = asObject(parsed);
  const scope = asString(record?.scope);

  if (!scope || !AUDIT_CHAIN_SCOPES.includes(scope as AuditChainScope)) {
    throw new Error("Invalid audit archive scope");
  }

  const rows = Array.isArray(record?.rows) ? record.rows : null;
  if (!rows || rows.length === 0) {
    throw new Error("Invalid audit archive rows");
  }

  return record as unknown as AuditArchiveDocument;
}

async function loadArchiveCursor(
  db: AuditArchiveDbClient,
  scope: AuditChainScope,
) {
  const result = await db
    .from("audit_archive_cursors")
    .select("chain_scope, archived_through_position, archived_through_hash")
    .eq("chain_scope", scope)
    .maybeSingle();

  if (result.error) {
    throw new Error(result.error.message || `Failed to load archive cursor for ${scope}`);
  }

  return parseCursorRow(result.data ?? null);
}

export function createS3ObjectLockStorageFromEnv(args?: {
  env?: NodeJS.ProcessEnv;
  fetchImpl?: typeof fetch;
}) {
  const env = args?.env ?? process.env;
  const bucketName = env.AUDIT_ARCHIVE_S3_BUCKET;
  const region = env.AUDIT_ARCHIVE_S3_REGION;
  const accessKeyId = env.AUDIT_ARCHIVE_S3_ACCESS_KEY_ID;
  const secretAccessKey = env.AUDIT_ARCHIVE_S3_SECRET_ACCESS_KEY;

  if (!bucketName || !region || !accessKeyId || !secretAccessKey) {
    throw new Error(
      "Missing S3 audit archive configuration. Set AUDIT_ARCHIVE_S3_BUCKET, AUDIT_ARCHIVE_S3_REGION, AUDIT_ARCHIVE_S3_ACCESS_KEY_ID, and AUDIT_ARCHIVE_S3_SECRET_ACCESS_KEY.",
    );
  }

  const sessionToken = env.AUDIT_ARCHIVE_S3_SESSION_TOKEN;
  const endpoint = env.AUDIT_ARCHIVE_S3_ENDPOINT;
  const forcePathStyle = env.AUDIT_ARCHIVE_S3_FORCE_PATH_STYLE === "true";
  const objectLockMode = env.AUDIT_ARCHIVE_S3_OBJECT_LOCK_MODE || "COMPLIANCE";
  const fetchImpl = args?.fetchImpl ?? fetch;

  return {
    bucketName,
    async putObject(upload) {
      const response = await signedS3Request({
        method: "PUT",
        bucket: bucketName,
        region,
        objectKey: upload.objectKey,
        accessKeyId,
        secretAccessKey,
        sessionToken,
        endpoint,
        forcePathStyle,
        contentType: upload.contentType,
        objectLockMode,
        retainUntil: upload.retainUntil,
        metadata: upload.metadata,
        body: upload.body,
        fetchImpl,
      });

      return {
        objectKey: upload.objectKey,
        versionId: response.headers.get("x-amz-version-id"),
        etag: response.headers.get("etag"),
        retainUntil: upload.retainUntil,
      };
    },
    async getObject(download) {
      const response = await signedS3Request({
        method: "GET",
        bucket: bucketName,
        region,
        objectKey: download.objectKey,
        accessKeyId,
        secretAccessKey,
        sessionToken,
        endpoint,
        forcePathStyle,
        fetchImpl,
      });

      return {
        body: await response.text(),
        versionId: response.headers.get("x-amz-version-id"),
      };
    },
  } satisfies AuditArchiveStorage;
}

export async function runAuditArchive(
  db: AuditArchiveDbClient,
  args?: {
    scopes?: readonly AuditChainScope[];
    batchSize?: number;
    retentionYears?: number;
    now?: Date;
    storage?: AuditArchiveStorage;
  },
): Promise<AuditArchiveRunResult> {
  const scopes = args?.scopes ?? AUDIT_CHAIN_SCOPES;
  const batchSize = args?.batchSize ?? 500;
  const retentionYears = args?.retentionYears ?? 7;
  const now = args?.now ?? new Date();
  const storage = args?.storage ?? createS3ObjectLockStorageFromEnv();

  const results: AuditArchiveScopeResult[] = [];
  const errors: string[] = [];
  let archivedScopes = 0;
  let rowsArchived = 0;
  let batchesCreated = 0;

  for (const scope of scopes) {
    try {
      const cursor = await loadArchiveCursor(db, scope);
      const rows = await loadAuditChainRows(db, {
        scope,
        afterPosition: cursor.archivedThroughPosition,
        limit: batchSize,
      });

      if (rows.length === 0) {
        results.push({
          scope,
          status: "skipped",
          rowCount: 0,
          chainPositionStart: null,
          chainPositionEnd: null,
          objectKey: null,
        });
        continue;
      }

      const document = buildAuditArchiveDocument({
        scope,
        rows,
        exportedAt: now.toISOString(),
      });
      const serialized = serializeAuditArchiveDocument(document);
      const payloadSha256 = sha256Hex(serialized);
      const objectKey = buildAuditArchiveObjectKey({
        document,
        payloadSha256,
      });
      const retainUntil = createRetainUntil(now, retentionYears);
      const upload = await storage.putObject({
        objectKey,
        body: serialized,
        contentType: "application/json",
        retainUntil,
        contentSha256: payloadSha256,
        metadata: {
          chain_scope: scope,
          chain_start: String(document.chainPositionStart),
          chain_end: String(document.chainPositionEnd),
          payload_sha256: payloadSha256,
        },
      });
      const batchId = randomUUID();
      const { error: batchError } = await db
        .from("audit_archive_batches")
        .insert({
          id: batchId,
          chain_scope: scope,
          bucket_name: storage.bucketName,
          object_key: upload.objectKey,
          object_version_id: upload.versionId ?? null,
          row_count: document.rowCount,
          chain_position_start: document.chainPositionStart,
          chain_position_end: document.chainPositionEnd,
          payload_sha256: payloadSha256,
          first_created_at: document.rows[0]?.occurredAt ?? null,
          last_created_at: document.rows[document.rows.length - 1]?.occurredAt ?? null,
          retain_until: retainUntil,
          metadata_json: {
            etag: upload.etag ?? null,
            exportedAt: document.exportedAt,
          },
        });

      if (batchError) {
        throw new Error(batchError.message || `Failed to record archive batch for ${scope}`);
      }

      const lastRow = rows[rows.length - 1];
      const { error: cursorError } = await db
        .from("audit_archive_cursors")
        .upsert({
          chain_scope: scope,
          archived_through_position: lastRow.chainPosition,
          archived_through_hash: lastRow.rowHash,
          last_batch_id: batchId,
          archived_at: document.exportedAt,
          updated_at: document.exportedAt,
        }, { onConflict: "chain_scope" });

      if (cursorError) {
        throw new Error(cursorError.message || `Failed to advance archive cursor for ${scope}`);
      }

      archivedScopes += 1;
      rowsArchived += rows.length;
      batchesCreated += 1;
      results.push({
        scope,
        status: "archived",
        rowCount: rows.length,
        chainPositionStart: document.chainPositionStart,
        chainPositionEnd: document.chainPositionEnd,
        objectKey: upload.objectKey,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : `Failed to archive ${scope}`;
      errors.push(message);
      results.push({
        scope,
        status: "failed",
        rowCount: 0,
        chainPositionStart: null,
        chainPositionEnd: null,
        objectKey: null,
        error: message,
      });
    }
  }

  return {
    processedScopes: scopes.length,
    archivedScopes,
    rowsArchived,
    batchesCreated,
    errors,
    scopes: results,
  };
}
