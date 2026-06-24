import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import type { PortalAssistantSourceContext } from "@/lib/portal-ai/core/source-context";
import type { AcceleratorBlockPocket } from "./block-pocket-index";

type PortalAssistantSourceChunk = NonNullable<PortalAssistantSourceContext["chunks"]>[number];

type DocumentChunkPocketScope = {
  tenantId: string;
  portalId: string;
  portalPocketId: string;
  widgetPocketId: string;
  streamPocketId: string;
  widgetPath: string[];
  streamPath: string[];
  latestOccurredAt: string | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9:_-]+/g, "_").replace(/^_+|_+$/g, "") || "unknown";
}

function formatTime(value: string | null | undefined) {
  if (!value) return "time unknown";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toISOString().slice(0, 16).replace("T", " ");
}

function truncate(value: string, max = 220) {
  const normalized = value.trim().replace(/\s+/g, " ");
  return normalized.length <= max ? normalized : `${normalized.slice(0, max).trimEnd()}...`;
}

function makeSearchText(parts: ReadonlyArray<string | null | undefined>) {
  return [...new Set(parts.filter((part): part is string => Boolean(readString(part))))]
    .join(" ")
    .toLowerCase();
}

function chunkTags(metadata: Record<string, string | number | null>) {
  return Object.values(metadata)
    .map((value) => (typeof value === "number" ? String(value) : readString(value)))
    .filter((value): value is string => Boolean(value));
}

function buildDocumentChunkScope(dataPack: AcceleratorDataPack, chunks: readonly PortalAssistantSourceChunk[]): DocumentChunkPocketScope {
  const tenantId = dataPack.fleet.id ?? dataPack.branding.tenantName ?? "unknown";
  const portalId = dataPack.fleet.slug ?? dataPack.startup.name;
  const communityLabel = dataPack.branding.tenantName ?? dataPack.fleet.name ?? "Community";
  const portalLabel = dataPack.startup.name;
  const communityPocketId = `community:${slug(tenantId)}`;
  const portalPocketId = `${communityPocketId}/portal:${slug(portalId)}`;
  const widgetPocketId = `${portalPocketId}/widget:documents`;
  const streamPocketId = `${widgetPocketId}/stream:indexed_document_chunks`;
  const widgetPath = [communityLabel, portalLabel, "Documents"];
  const streamPath = [...widgetPath, "Indexed Document Chunks"];
  const latestOccurredAt = chunks
    .map((chunk) => chunk.uploadedAt)
    .filter((value): value is string => Boolean(readString(value)))
    .sort((left, right) => right.localeCompare(left))[0] ?? null;

  return { tenantId, portalId, portalPocketId, widgetPocketId, streamPocketId, widgetPath, streamPath, latestOccurredAt };
}

function buildDocumentChunkParentPockets(scope: DocumentChunkPocketScope, chunkCount: number): AcceleratorBlockPocket[] {
  return [{
    pocketId: scope.widgetPocketId,
    level: "widget",
    parentPocketId: scope.portalPocketId,
    label: "Documents",
    path: scope.widgetPath,
    summary: "Widget pocket for indexed document knowledge.",
    occurredAt: scope.latestOccurredAt,
    timeLabel: formatTime(scope.latestOccurredAt),
    searchText: makeSearchText(["Documents", "Indexed Document Chunks", scope.latestOccurredAt]),
    tags: ["documents", "document_chunk"],
    refs: { tenantId: scope.tenantId, portalId: scope.portalId, widgetId: "documents" },
  }, {
    pocketId: scope.streamPocketId,
    level: "stream",
    parentPocketId: scope.widgetPocketId,
    label: "Indexed Document Chunks",
    path: scope.streamPath,
    summary: `${chunkCount} indexed document chunks available for retrieval.`,
    occurredAt: scope.latestOccurredAt,
    timeLabel: formatTime(scope.latestOccurredAt),
    searchText: makeSearchText(["Documents", "Indexed Document Chunks", scope.latestOccurredAt]),
    tags: ["documents", "document_chunk", "indexed_document_chunks"],
    refs: { tenantId: scope.tenantId, portalId: scope.portalId, widgetId: "documents", streamId: "indexed_document_chunks", streamKind: "document_chunk" },
  }];
}

function buildDocumentChunkBlockPocket(scope: DocumentChunkPocketScope, chunk: PortalAssistantSourceChunk): AcceleratorBlockPocket {
  const occurredAt = chunk.uploadedAt ?? null;
  const tags = ["documents", "document_chunk", chunk.kind, chunk.title, chunk.href, ...chunkTags(chunk.metadata)]
    .filter((tag): tag is string => Boolean(tag));
  const blockId = chunk.chunkId ?? `${chunk.href}:${chunk.chunkIndex ?? 0}`;
  const summary = `${chunk.title} chunk ${chunk.chunkIndex ?? "unknown"}: ${truncate(chunk.content)}`;

  return {
    pocketId: `${scope.streamPocketId}/block:${slug(blockId)}`,
    level: "block",
    parentPocketId: scope.streamPocketId,
    label: `${chunk.title} chunk ${chunk.chunkIndex ?? "unknown"}`,
    path: [...scope.streamPath, `${chunk.title} chunk ${chunk.chunkIndex ?? "unknown"}`],
    summary,
    occurredAt,
    timeLabel: formatTime(occurredAt),
    searchText: makeSearchText([summary, chunk.content, chunk.href, ...tags]),
    tags,
    refs: {
      tenantId: scope.tenantId,
      portalId: scope.portalId,
      widgetId: "documents",
      streamId: "indexed_document_chunks",
      streamKind: "document_chunk",
      blockId,
      token: chunk.chunkId ?? null,
      fileRef: chunk.href,
      contextId: chunk.contextId ?? null,
    },
  };
}

export function buildAcceleratorDocumentChunkPockets(args: {
  dataPack: AcceleratorDataPack;
  sourceContext: PortalAssistantSourceContext;
}) {
  const chunks = args.sourceContext.chunks ?? [];
  if (chunks.length === 0) return [] as AcceleratorBlockPocket[];
  const scope = buildDocumentChunkScope(args.dataPack, chunks);
  return buildDocumentChunkParentPockets(scope, chunks.length)
    .concat(chunks.map((chunk) => buildDocumentChunkBlockPocket(scope, chunk)));
}
