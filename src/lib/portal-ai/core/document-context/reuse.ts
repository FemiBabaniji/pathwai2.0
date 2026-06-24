import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createProductionSupabasePrimitiveRunStore,
  resolveProductionAcceleratorPrimitiveRecordingMode,
  runAcceleratorPrimitive,
  type AcceleratorPrimitiveActor,
  type AcceleratorPrimitiveRunStore,
} from "@/lib/accelerator/primitives";
import { isPortalDocumentContextChunkVersionCurrent, readPortalDocumentContextEmbeddingConfig } from "./config";
import {
  loadDocumentChunkVersionRows,
  loadDocumentContextRowsByContentHash,
} from "./repository";
import type { DocumentContextRow } from "./types";
import { readString } from "./types";

function getReusableDocumentContextPriority(row: DocumentContextRow) {
  if (row.processing_status === "ready" && (row.chunk_count ?? 0) > 0) {
    return 2;
  }

  if (row.processing_status === "unsupported") {
    return 1;
  }

  return 0;
}

function getProcessedAtSortValue(value: string | null) {
  const parsed = value ? Date.parse(value) : Number.NaN;
  return Number.isFinite(parsed) ? parsed : 0;
}

export async function findReusablePortalDocumentContextByHash(args: {
  db: SupabaseClient;
  tenantId?: string | null;
  portalId: string;
  contentHash: string;
  managedObjectId?: string | null;
  memberId?: string | null;
  actorId?: string | null;
  actorClass?: AcceleratorPrimitiveActor["actorClass"];
  requestedSurface?: "portal" | "operator" | "mcp" | "ai" | "vector" | "worker";
  sourceEventId?: string | null;
  store?: AcceleratorPrimitiveRunStore | null;
}) : Promise<DocumentContextRow | null> {
  if (args.tenantId) {
    return runAcceleratorPrimitive({
      primitiveId: "accelerator.query.document_context_reuse",
      actor: {
        actorId: args.actorId ?? null,
        actorClass: args.actorClass ?? "worker",
        tenantId: args.tenantId,
        portalId: args.portalId,
      },
      scope: {
        tenantId: args.tenantId,
        portalId: args.portalId,
        requestedSurface: args.requestedSurface ?? "worker",
        sourceEventId: args.sourceEventId ?? `document-context-reuse:${args.contentHash}`,
      },
      input: {
        portalId: args.portalId,
        contentHash: args.contentHash,
        managedObjectId: args.managedObjectId ?? null,
        memberId: args.memberId ?? null,
      },
      store: args.store ?? createProductionSupabasePrimitiveRunStore(args.db),
      recordingMode: resolveProductionAcceleratorPrimitiveRecordingMode(),
      handler: () => findReusablePortalDocumentContextByHashImpl(args),
    });
  }

  return findReusablePortalDocumentContextByHashImpl(args);
}

async function findReusablePortalDocumentContextByHashImpl(args: {
  db: SupabaseClient;
  portalId: string;
  contentHash: string;
  managedObjectId?: string | null;
  memberId?: string | null;
}) : Promise<DocumentContextRow | null> {
  const contentHash = readString(args.contentHash);
  if (!contentHash) {
    return null;
  }

  const rows = await loadDocumentContextRowsByContentHash({
    db: args.db,
    portalId: args.portalId,
    contentHash,
    managedObjectId: args.managedObjectId,
    memberId: args.memberId,
  });
  const reusableRows = [...rows]
    .filter((row) => getReusableDocumentContextPriority(row) > 0)
    .sort((left, right) => (
      getReusableDocumentContextPriority(right) - getReusableDocumentContextPriority(left)
      || getProcessedAtSortValue(right.processed_at) - getProcessedAtSortValue(left.processed_at)
    ));

  if (reusableRows.length === 0) {
    return null;
  }

  const embeddingConfig = readPortalDocumentContextEmbeddingConfig();
  for (const row of reusableRows) {
    if (row.processing_status !== "ready") {
      return row;
    }

    const versionRows = await loadDocumentChunkVersionRows({
      db: args.db,
      contextId: row.id,
    }).catch(() => []);

    if (isPortalDocumentContextChunkVersionCurrent({
      rows: versionRows,
      chunkCount: row.chunk_count,
      current: embeddingConfig,
    })) {
      return row;
    }
  }

  return null;
}
