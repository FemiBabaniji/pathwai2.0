import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import {
  readAcceleratorPortalBlockStreamPacketFromMetadata,
  type AcceleratorPortalBlockStreamPacket,
  type AcceleratorPortalBlockToken,
} from "@/lib/accelerator/portal-block-stream";
import { sealAcceleratorBlockPocketIndex } from "./block-pocket-hierarchy";

export const ACCELERATOR_BLOCK_POCKET_INDEX_SCHEMA = "accelerator.block_pocket_index";
export const ACCELERATOR_BLOCK_POCKET_INDEX_VERSION = 1;

export type AcceleratorBlockPocketLevel = "community" | "portal" | "widget" | "stream" | "block";

export type AcceleratorBlockPocket = {
  pocketId: string;
  level: AcceleratorBlockPocketLevel;
  parentPocketId: string | null;
  label: string;
  path: string[];
  summary: string;
  occurredAt: string | null;
  timeLabel: string;
  searchText: string;
  tags: string[];
  refs: {
    tenantId?: string | null;
    portalId?: string | null;
    widgetId?: string | null;
    streamId?: string | null;
    streamKind?: string | null;
    blockId?: string | null;
    token?: string | null;
    fileRef?: string | null;
    contextId?: string | null;
    questionnaireId?: string | null;
    requestId?: string | null;
    canonicalPath?: string | null;
  };
};

export type AcceleratorBlockPocketIndex = {
  schema: typeof ACCELERATOR_BLOCK_POCKET_INDEX_SCHEMA;
  version: typeof ACCELERATOR_BLOCK_POCKET_INDEX_VERSION;
  generatedAt: string | null;
  pockets: AcceleratorBlockPocket[];
};

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9:_-]+/g, "_").replace(/^_+|_+$/g, "") || "unknown";
}

function unique(values: ReadonlyArray<string | null | undefined>) {
  return [...new Set(values.filter((value): value is string => Boolean(readString(value))))];
}

function humanize(value: string | null | undefined) {
  const text = readString(value) ?? "Unknown";
  return text.replace(/[_:.]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function tokenText(value: unknown) {
  if (value == null || value === "") return null;
  return typeof value === "string" ? value : JSON.stringify(value);
}

function formatTime(value: string | null | undefined) {
  if (!value) return "time unknown";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toISOString().slice(0, 16).replace("T", " ");
}

function upsertPocket(map: Map<string, AcceleratorBlockPocket>, pocket: AcceleratorBlockPocket) {
  const current = map.get(pocket.pocketId);
  if (!current) {
    map.set(pocket.pocketId, pocket);
    return;
  }

  map.set(pocket.pocketId, {
    ...current,
    summary: current.summary || pocket.summary,
    searchText: unique([current.searchText, pocket.searchText]).join(" "),
    tags: unique([...current.tags, ...pocket.tags]),
  });
}

function makePocket(args: Omit<AcceleratorBlockPocket, "searchText" | "tags" | "occurredAt" | "timeLabel"> & {
  occurredAt?: string | null;
  searchParts?: ReadonlyArray<string | null | undefined>;
  tags?: ReadonlyArray<string | null | undefined>;
}): AcceleratorBlockPocket {
  const tags = unique(args.tags ?? []);
  return {
    ...args,
    occurredAt: args.occurredAt ?? null,
    timeLabel: formatTime(args.occurredAt),
    searchText: unique([
      args.label,
      args.summary,
      formatTime(args.occurredAt),
      ...args.path,
      ...tags,
      ...(args.searchParts ?? []),
    ]).join(" ").toLowerCase(),
    tags,
  };
}

function streamWidgetId(stream: AcceleratorPortalBlockStreamPacket, token?: AcceleratorPortalBlockToken) {
  const metadata = asRecord(token?.metadata);
  return readString(metadata.widgetId)
    ?? (stream.streamKind.startsWith("document") ? "documents" : null)
    ?? (stream.streamKind.startsWith("questionnaire") ? "questionnaires" : null)
    ?? readString(token?.parentRef)
    ?? stream.streamKind;
}

function collectStreams(dataPack: AcceleratorDataPack) {
  const streams: AcceleratorPortalBlockStreamPacket[] = [];
  const seen = new Set<string>();
  const add = (stream: AcceleratorPortalBlockStreamPacket | null | undefined) => {
    if (!stream || seen.has(stream.streamId)) return;
    seen.add(stream.streamId);
    streams.push(stream);
  };

  for (const response of dataPack.questionnaires?.responses ?? []) {
    add(readAcceleratorPortalBlockStreamPacketFromMetadata(response.metadata));
  }
  for (const draft of dataPack.questionnaires?.drafts ?? []) {
    add(readAcceleratorPortalBlockStreamPacketFromMetadata(draft.metadata));
  }
  add(dataPack.documents.deck?.portalBlockStream ?? null);
  for (const resource of dataPack.documents.resources) {
    add(resource.portalBlockStream ?? null);
  }

  return streams;
}

export function buildAcceleratorBlockPocketIndex(args: {
  dataPack: AcceleratorDataPack;
  generatedAt?: string | null;
}) {
  const map = new Map<string, AcceleratorBlockPocket>();
  const streams = collectStreams(args.dataPack);
  const tenantId = streams.find((stream) => readString(stream.tenantId))?.tenantId
    ?? args.dataPack.fleet.id
    ?? args.dataPack.branding.tenantName
    ?? "unknown";
  const portalId = streams.find((stream) => readString(stream.portalId))?.portalId
    ?? args.dataPack.fleet.slug
    ?? args.dataPack.startup.name;
  const communityPocketId = `community:${slug(tenantId)}`;
  const portalPocketId = `${communityPocketId}/portal:${slug(portalId ?? args.dataPack.startup.name)}`;

  upsertPocket(map, makePocket({
    pocketId: communityPocketId,
    level: "community",
    parentPocketId: null,
    label: args.dataPack.branding.tenantName ?? args.dataPack.fleet.name ?? "Community",
    path: [args.dataPack.branding.tenantName ?? args.dataPack.fleet.name ?? "Community"],
    summary: "Community-level accelerator knowledge boundary.",
    refs: { tenantId },
  }));
  upsertPocket(map, makePocket({
    pocketId: portalPocketId,
    level: "portal",
    parentPocketId: communityPocketId,
    label: args.dataPack.startup.name,
    path: [map.get(communityPocketId)?.label ?? "Community", args.dataPack.startup.name],
    summary: "Founder portal knowledge boundary.",
    refs: { tenantId, portalId },
  }));

  for (const stream of streams) {
    addStreamPockets({ map, stream, portalPocketId, tenantId: stream.tenantId ?? tenantId, portalId: stream.portalId ?? portalId });
  }
  addLedgerSummaryPockets({ map, dataPack: args.dataPack, portalPocketId, tenantId, portalId });

  return sealAcceleratorBlockPocketIndex({
    schema: ACCELERATOR_BLOCK_POCKET_INDEX_SCHEMA,
    version: ACCELERATOR_BLOCK_POCKET_INDEX_VERSION,
    generatedAt: args.generatedAt ?? null,
    pockets: [...map.values()],
  } satisfies AcceleratorBlockPocketIndex);
}

function addStreamPockets(args: {
  map: Map<string, AcceleratorBlockPocket>;
  stream: AcceleratorPortalBlockStreamPacket;
  portalPocketId: string;
  tenantId: string | null;
  portalId: string | null;
}) {
  const firstToken = args.stream.tokens[0];
  const widgetId = streamWidgetId(args.stream, firstToken);
  const widgetPocketId = `${args.portalPocketId}/widget:${slug(widgetId)}`;
  const widgetLabel = humanize(widgetId);
  upsertPocket(args.map, makePocket({
    pocketId: widgetPocketId,
    level: "widget",
    parentPocketId: args.portalPocketId,
    label: widgetLabel,
    path: [widgetLabel],
    summary: `Widget pocket for ${widgetLabel}.`,
    occurredAt: args.stream.generatedAt,
    refs: { tenantId: args.tenantId, portalId: args.portalId, widgetId },
    tags: [widgetId, args.stream.streamKind],
  }));

  const streamPocketId = `${widgetPocketId}/stream:${slug(args.stream.streamId)}`;
  upsertPocket(args.map, makePocket({
    pocketId: streamPocketId,
    level: "stream",
    parentPocketId: widgetPocketId,
    label: humanize(args.stream.streamKind),
    path: [widgetLabel, humanize(args.stream.streamKind)],
    summary: `${args.stream.streamKind} stream with ${args.stream.tokens.length} block tokens.`,
    occurredAt: args.stream.generatedAt,
    refs: { tenantId: args.tenantId, portalId: args.portalId, widgetId, streamId: args.stream.streamId, streamKind: args.stream.streamKind },
    tags: [args.stream.streamKind, args.stream.source, args.stream.headHash ?? null],
  }));

  for (const token of args.stream.tokens) {
    addTokenPocket({ map: args.map, stream: args.stream, token, parentPocketId: streamPocketId, widgetId, widgetLabel });
  }
}

function addTokenPocket(args: {
  map: Map<string, AcceleratorBlockPocket>;
  stream: AcceleratorPortalBlockStreamPacket;
  token: AcceleratorPortalBlockToken;
  parentPocketId: string;
  widgetId: string;
  widgetLabel: string;
}) {
  const metadata = asRecord(args.token.metadata);
  const value = tokenText(args.token.value);
  const fileRef = readString(metadata.fileRef);
  const contextId = readString(metadata.contextId);
  const questionnaireId = readString(metadata.questionnaireId);
  const requestId = readString(metadata.requestId);
  const canonicalPath = readString(metadata.canonicalPath) ?? readString(args.token.ref);
  const summary = value
    ? `${args.token.label}: ${value}`
    : `${args.token.kind}: ${args.token.label}`;

  upsertPocket(args.map, makePocket({
    pocketId: `${args.parentPocketId}/block:${slug(args.token.token)}`,
    level: "block",
    parentPocketId: args.parentPocketId,
    label: args.token.label,
    path: [args.widgetLabel, humanize(args.stream.streamKind), args.token.label],
    summary,
    occurredAt: args.stream.generatedAt,
    searchParts: [
      value,
      args.token.ref ?? null,
      args.token.parentRef ?? null,
      ...Object.values(metadata).map((entry) => tokenText(entry)),
    ],
    tags: [
      args.stream.streamKind,
      args.token.kind,
      args.token.blockId,
      fileRef,
      contextId,
      questionnaireId,
      requestId,
      canonicalPath,
      readString(metadata.documentClassification),
      readString(metadata.portalGroup),
      readString(metadata.blockKind),
    ],
    refs: {
      tenantId: args.stream.tenantId,
      portalId: args.stream.portalId,
      widgetId: args.widgetId,
      streamId: args.stream.streamId,
      streamKind: args.stream.streamKind,
      blockId: args.token.blockId,
      token: args.token.token,
      fileRef,
      contextId,
      questionnaireId,
      requestId,
      canonicalPath,
    },
  }));
}

function addLedgerSummaryPockets(args: {
  map: Map<string, AcceleratorBlockPocket>;
  dataPack: AcceleratorDataPack;
  portalPocketId: string;
  tenantId: string | null;
  portalId: string | null;
}) {
  for (const entry of args.dataPack.contextLedger ?? []) {
    if (!entry.blockStream) continue;
    const widgetId = entry.widgetLabel ?? "context_ledger";
    const widgetLabel = entry.widgetLabel ?? "Context ledger";
    const widgetPocketId = `${args.portalPocketId}/widget:${slug(widgetId)}`;
    upsertPocket(args.map, makePocket({
      pocketId: widgetPocketId,
      level: "widget",
      parentPocketId: args.portalPocketId,
      label: widgetLabel,
      path: [widgetLabel],
      summary: `Widget pocket for ${widgetLabel}.`,
      occurredAt: entry.createdAt,
      tags: ["context_ledger", entry.kind, entry.visibilityScope],
      refs: { tenantId: args.tenantId, portalId: args.portalId, widgetId },
    }));
    const pocketId = `${widgetPocketId}/stream:${entry.submissionId}`;
    upsertPocket(args.map, makePocket({
      pocketId,
      level: "stream",
      parentPocketId: widgetPocketId,
      label: widgetLabel,
      path: [widgetLabel, entry.blockStream.streamKind],
      summary: entry.note ?? entry.proposalSummary ?? `${entry.blockStream.streamKind} ledger entry.`,
      occurredAt: entry.createdAt,
      searchParts: [entry.note, entry.proposalSummary, entry.fileRef, ...entry.blockStream.lines],
      tags: [entry.kind, entry.proposalStatus, entry.visibilityScope, entry.blockStream.streamKind],
      refs: {
        tenantId: args.tenantId,
        portalId: args.portalId,
        widgetId,
        streamId: entry.submissionId,
        streamKind: entry.blockStream.streamKind,
      },
    }));
  }
}
