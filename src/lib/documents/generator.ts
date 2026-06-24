import type { SupabaseClient } from "@supabase/supabase-js";
import { isNonArrayRecord } from "@/lib/shared/type-guards";
import type {
  DocumentEngine,
  DocumentStorage,
  DocumentTemplateContext,
  DocumentGenerationProvider,
  GenerateDocumentArgs,
  GeneratedDocumentRecord,
  GenerationRunRecord,
} from "./types";
import { buildDocumentBundleMetadata } from "./binary";

export type GeneratorContext = {
  db: SupabaseClient;
  engines: Partial<Record<DocumentGenerationProvider, DocumentEngine>>;
  storage: DocumentStorage;
};

export type GenerateOutcome = {
  document: GeneratedDocumentRecord;
  run: GenerationRunRecord;
  signedUrl: string;
};

export async function generateDocument<P>(
  ctx: GeneratorContext,
  args: GenerateDocumentArgs<P>,
): Promise<GenerateOutcome> {
  const startedAt = new Date();
  const startedAtIso = startedAt.toISOString();
  const provider = resolveDocumentProvider(ctx.engines, args);
  const templateContext: DocumentTemplateContext = {
    tenantId: args.tenantId,
    subject: args.subject,
    templateId: args.template.id,
    templateVersion: args.template.version,
    provider,
  };
  const run = await startRun(ctx.db, {
    tenantId: args.tenantId,
    templateId: args.template.id,
    templateVersion: args.template.version,
    subjectKind: args.subject.kind,
    subjectId: args.subject.id,
    triggeredBy: args.triggeredBy ?? null,
    payloadSnapshot: args.payload as never,
    provider,
    startedAt: startedAtIso,
  });

  try {
    const { binary, metadata } = await renderDocumentBinary(ctx.engines, args, templateContext);
    const upload = await ctx.storage.upload({
      tenantId: args.tenantId,
      templateId: args.template.id,
      binary,
    });

    const completedAt = new Date();
    const finalized = await completeRun(ctx.db, {
      runId: run.id,
      storageBucket: upload.bucket,
      storagePath: upload.path,
      contentHash: binary.contentHash,
      byteSize: binary.byteSize,
      payloadSnapshot: args.payload as never,
      metadata,
      completedAt: completedAt.toISOString(),
      durationMs: completedAt.getTime() - startedAt.getTime(),
    });

    const signedUrl = await ctx.storage.signedUrl({
      bucket: upload.bucket,
      path: upload.path,
    });

    return {
      document: finalized.document,
      run: finalized.run,
      signedUrl,
    };
  } catch (err) {
    const completedAt = new Date();
    const message = err instanceof Error ? err.message : String(err);
    await failRun(ctx.db, {
      runId: run.id,
      completedAt: completedAt.toISOString(),
      durationMs: completedAt.getTime() - startedAt.getTime(),
      errorMessage: message,
    });
    throw err;
  }
}

function readRpcRecord(value: unknown, fallbackMessage: string) {
  const row = Array.isArray(value) ? value[0] : value;
  if (!isNonArrayRecord(row)) {
    throw new Error(fallbackMessage);
  }
  return row;
}

async function startRun(
  db: SupabaseClient,
  args: {
    tenantId: string;
    templateId: string;
    templateVersion: string;
    subjectKind: string;
    subjectId: string;
    triggeredBy: string | null;
    payloadSnapshot: unknown;
    provider: DocumentGenerationProvider;
    startedAt: string;
  },
): Promise<GenerationRunRecord> {
  const { data, error } = await db.rpc("document_generation_start_run", {
    p_tenant_id: args.tenantId,
    p_template_id: args.templateId,
    p_template_version: args.templateVersion,
    p_subject_kind: args.subjectKind,
    p_subject_id: args.subjectId,
    p_triggered_by: args.triggeredBy,
    p_payload_snapshot: args.payloadSnapshot ?? {},
    p_provider: args.provider,
    p_started_at: args.startedAt,
  });

  if (error) {
    throw new Error(error.message || "document run insert failed");
  }

  return mapRun(readRpcRecord(data, "document run insert failed"));
}

async function completeRun(
  db: SupabaseClient,
  args: {
    runId: string;
    storageBucket: string;
    storagePath: string;
    contentHash: string;
    byteSize: number;
    payloadSnapshot: unknown;
    metadata: Record<string, unknown>;
    completedAt: string;
    durationMs: number;
  },
): Promise<{ run: GenerationRunRecord; document: GeneratedDocumentRecord }> {
  const { data, error } = await db.rpc("document_generation_complete_run", {
    p_run_id: args.runId,
    p_storage_bucket: args.storageBucket,
    p_storage_path: args.storagePath,
    p_content_hash: args.contentHash,
    p_byte_size: args.byteSize,
    p_payload_snapshot: args.payloadSnapshot ?? {},
    p_metadata: args.metadata ?? {},
    p_completed_at: args.completedAt,
    p_duration_ms: args.durationMs,
    p_format: "pdf",
  });

  if (error) {
    throw new Error(error.message || "document completion failed");
  }

  const payload = readRpcRecord(data, "document completion failed");
  return {
    run: mapRun(readRpcRecord(payload.run, "document completion failed: missing run")),
    document: mapDocument(readRpcRecord(payload.document, "document completion failed: missing document")),
  };
}

async function renderDocumentBinary<P>(
  engines: Partial<Record<DocumentGenerationProvider, DocumentEngine>>,
  args: GenerateDocumentArgs<P>,
  context: DocumentTemplateContext,
): Promise<{
  binary: { bytes: Uint8Array; contentHash: string; byteSize: number };
  metadata: Record<string, unknown>;
}> {
  const engine = engines[context.provider];
  if (!engine) {
    throw new Error(`No document engine is registered for provider ${context.provider}.`);
  }

  if (args.template.bundle && engine.bundle) {
    const bundle = await args.template.bundle(args.payload, context);
    const binary = await engine.bundle(bundle, context);
    return {
      binary,
      metadata: mergeMetadata(args.metadata, {
        bundle: buildDocumentBundleMetadata(bundle),
      }),
    };
  }

  if (args.template.render && engine.render) {
    const html = args.template.render(args.payload);
    const binary = await engine.render(html, context);
    return {
      binary,
      metadata: mergeMetadata(args.metadata, {}),
    };
  }

  if (engine.bundle && !args.template.bundle) {
    throw new Error(
      `Document template ${args.template.id} does not implement bundle() for provider ${context.provider}.`,
    );
  }

  if (engine.render && !args.template.render) {
    throw new Error(
      `Document template ${args.template.id} does not implement render() for provider ${context.provider}.`,
    );
  }

  throw new Error(`Document provider ${context.provider} cannot generate template ${args.template.id}.`);
}

function resolveDocumentProvider<P>(
  engines: Partial<Record<DocumentGenerationProvider, DocumentEngine>>,
  args: GenerateDocumentArgs<P>,
): DocumentGenerationProvider {
  const candidates = [
    args.provider,
    args.template.defaultProvider,
    readConfiguredProviderFromEnv(),
    firstRegisteredProvider(engines),
  ];

  for (const candidate of candidates) {
    if (candidate && engines[candidate]) {
      return candidate;
    }
  }

  throw new Error(`No document engine is registered for template ${args.template.id}.`);
}

function firstRegisteredProvider(
  engines: Partial<Record<DocumentGenerationProvider, DocumentEngine>>,
) {
  const entry = Object.entries(engines).find(([, engine]) => Boolean(engine));
  return (entry?.[0] ?? null) as DocumentGenerationProvider | null;
}

function readConfiguredProviderFromEnv(): DocumentGenerationProvider | null {
  const value = process.env.DOCUMENT_GENERATION_PROVIDER?.trim().toLowerCase();
  if (value === "puppeteer" || value === "claude" || value === "manus") {
    return value;
  }
  return null;
}

function mergeMetadata(
  metadata: Record<string, unknown> | undefined,
  extra: Record<string, unknown>,
) {
  return {
    ...(isNonArrayRecord(metadata) ? metadata : {}),
    ...extra,
  };
}

async function failRun(
  db: SupabaseClient,
  args: {
    runId: string;
    completedAt: string;
    durationMs: number;
    errorMessage: string;
  },
) {
  const { error } = await db.rpc("document_generation_fail_run", {
    p_run_id: args.runId,
    p_completed_at: args.completedAt,
    p_duration_ms: args.durationMs,
    p_error_message: args.errorMessage,
  });

  if (error) {
    throw new Error(error.message || "mark run failed");
  }
}

function mapRun(row: Record<string, unknown>): GenerationRunRecord {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    templateId: String(row.template_id),
    templateVersion: String(row.template_version),
    subjectKind: String(row.subject_kind),
    subjectId: String(row.subject_id),
    status: row.status as GenerationRunRecord["status"],
    documentId: row.document_id == null ? null : String(row.document_id),
    triggeredAt: String(row.triggered_at),
    startedAt: row.started_at == null ? null : String(row.started_at),
    completedAt: row.completed_at == null ? null : String(row.completed_at),
    durationMs: typeof row.duration_ms === "number" ? row.duration_ms : null,
    errorMessage: row.error_message == null ? null : String(row.error_message),
    provider: String(row.provider ?? "puppeteer"),
  };
}

function mapDocument(row: Record<string, unknown>): GeneratedDocumentRecord {
  return {
    id: String(row.id),
    tenantId: String(row.tenant_id),
    templateId: String(row.template_id),
    templateVersion: String(row.template_version),
    subjectKind: String(row.subject_kind),
    subjectId: String(row.subject_id),
    storagePath: String(row.storage_path),
    storageBucket: String(row.storage_bucket),
    contentHash: String(row.content_hash),
    byteSize: Number(row.byte_size),
    format: row.format as "pdf",
    generatedAt: String(row.generated_at),
    payloadSnapshot: isNonArrayRecord(row.payload_snapshot)
      ? row.payload_snapshot
      : {},
    metadata: isNonArrayRecord(row.metadata)
      ? row.metadata
      : {},
  };
}
