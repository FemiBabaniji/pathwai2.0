import {
  ACCELERATOR_PORTAL_BLOCK_STREAM_SCHEMA,
  ACCELERATOR_PORTAL_BLOCK_STREAM_VERSION,
  type AcceleratorPortalBlockStreamPacket,
  type AcceleratorPortalBlockToken,
  type AcceleratorPortalBlockTokenInput,
} from "./types";

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function stableStringify(value: unknown): string {
  if (value == null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`).join(",")}}`;
}

function hashValue(value: unknown) {
  const input = stableStringify(value);
  let hash = 2166136261;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36).padStart(7, "0");
}

function normalizeTokenPart(value: string) {
  return value
    .trim()
    .replace(/[^a-zA-Z0-9:_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 96) || "block";
}

function renderValue(value: AcceleratorPortalBlockTokenInput["value"]) {
  if (value == null || value === "") return "value=null";
  return `value=${JSON.stringify(String(value))}`;
}

export function renderAcceleratorPortalBlockToken(token: AcceleratorPortalBlockToken) {
  return [
    token.token,
    `kind=${token.kind}`,
    `id=${JSON.stringify(token.blockId)}`,
    token.ref ? `ref=${JSON.stringify(token.ref)}` : null,
    token.parentRef ? `parent=${JSON.stringify(token.parentRef)}` : null,
    `label=${JSON.stringify(token.label)}`,
    renderValue(token.value),
    `prev=${token.previousHash ?? "root"}`,
    `hash=${token.stateHash}`,
  ].filter(Boolean).join(" ");
}

export function buildAcceleratorPortalBlockStreamPacket(args: {
  streamId: string;
  streamKind: AcceleratorPortalBlockStreamPacket["streamKind"];
  portalId?: string | null;
  tenantId?: string | null;
  source: AcceleratorPortalBlockStreamPacket["source"];
  sourceEventId?: string | null;
  workflowRunId?: string | null;
  actorId?: string | null;
  occurredAt?: string | null;
  primitiveReleaseId?: string | null;
  generatedAt?: string | null;
  tokens: readonly AcceleratorPortalBlockTokenInput[];
}) {
  let previousHash: string | null = null;
  const tokens = args.tokens.map((input, index) => {
    const stateHash = hashValue({
      ...input,
      index: index + 1,
      previousHash,
      streamId: args.streamId,
      sourceEventId: args.sourceEventId ?? null,
      workflowRunId: args.workflowRunId ?? null,
      actorId: args.actorId ?? null,
      occurredAt: args.occurredAt ?? args.generatedAt ?? null,
      primitiveReleaseId: args.primitiveReleaseId ?? null,
      version: ACCELERATOR_PORTAL_BLOCK_STREAM_VERSION,
    });
    const token = {
      ...input,
      token: `pblk:v1:${String(index + 1).padStart(4, "0")}:${input.kind}:${normalizeTokenPart(input.blockId)}:${stateHash}`,
      index: index + 1,
      previousHash,
      stateHash,
    } satisfies AcceleratorPortalBlockToken;
    previousHash = stateHash;
    return token;
  });

  return {
    schema: ACCELERATOR_PORTAL_BLOCK_STREAM_SCHEMA,
    version: ACCELERATOR_PORTAL_BLOCK_STREAM_VERSION,
    streamId: args.streamId,
    streamKind: args.streamKind,
    portalId: args.portalId ?? null,
    tenantId: args.tenantId ?? null,
    source: args.source,
    sourceEventId: args.sourceEventId ?? null,
    workflowRunId: args.workflowRunId ?? null,
    actorId: args.actorId ?? null,
    occurredAt: args.occurredAt ?? args.generatedAt ?? null,
    primitiveReleaseId: args.primitiveReleaseId ?? null,
    generatedAt: args.generatedAt ?? null,
    tokens,
    blockString: tokens.map(renderAcceleratorPortalBlockToken).join("\n"),
    headHash: tokens.at(-1)?.stateHash ?? null,
  } satisfies AcceleratorPortalBlockStreamPacket;
}

export function mergeAcceleratorPortalBlockStreamMetadata(
  metadata: Record<string, unknown> | undefined,
  packet: AcceleratorPortalBlockStreamPacket,
): Record<string, unknown> {
  return {
    ...(metadata ?? {}),
    acceleratorPortalBlockStreamSchema: packet.schema,
    acceleratorPortalBlockStreamVersion: packet.version,
    acceleratorPortalBlockStream: packet,
    acceleratorPortalBlockString: packet.blockString,
  };
}

export function readAcceleratorPortalBlockStreamPacketFromMetadata(metadata: unknown) {
  const packet = asRecord(asRecord(metadata).acceleratorPortalBlockStream);
  if (packet.schema !== ACCELERATOR_PORTAL_BLOCK_STREAM_SCHEMA) return null;
  if (packet.version !== ACCELERATOR_PORTAL_BLOCK_STREAM_VERSION) return null;
  if (!Array.isArray(packet.tokens)) return null;
  return packet as AcceleratorPortalBlockStreamPacket;
}

export function readAcceleratorPortalBlockStreamKnowledgeLines(metadata: unknown, maxLines = 8) {
  const packet = readAcceleratorPortalBlockStreamPacketFromMetadata(metadata);
  if (!packet) return [];
  return packet.tokens
    .filter((token) => token.value != null && token.value !== "")
    .slice(0, maxLines)
    .map((token) => `- ${token.label}: ${String(token.value)} (${token.token})`);
}
