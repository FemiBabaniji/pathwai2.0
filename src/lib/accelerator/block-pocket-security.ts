import type { PortalAssistantSourceContext } from "@/lib/portal-ai/core/source-context";
import type { AcceleratorBlockPocket, AcceleratorBlockPocketIndex } from "./block-pocket-index";

export const ACCELERATOR_BLOCK_POCKET_SECURITY_LIMITS = {
  maxPayloadChars: 2_000_000,
  maxSourceSummaryChars: 24_000,
  maxSourceCount: 80,
  maxSourceChunks: 200,
  maxChunkContentChars: 4_000,
  maxPocketSummaryChars: 1_200,
  maxPocketSearchChars: 6_000,
  maxTagChars: 180,
} as const;

const SECRET_PATTERNS: readonly RegExp[] = [
  /\b(bearer)\s+[a-z0-9._~+/-]+=*/gi,
  /\b(sk-[a-z0-9]{16,})\b/gi,
  /\b(api[_-]?key|access[_-]?token|refresh[_-]?token|secret|password)\s*[:=]\s*["']?[^"'\s,;]+/gi,
];

function redactUnknown(value: unknown, max: number) {
  return typeof value === "string" ? redactAcceleratorBlockPocketText(value, max) : value;
}

function truncate(value: string, max: number) {
  return value.length <= max ? value : `${value.slice(0, max).trimEnd()}...`;
}

export function redactAcceleratorBlockPocketText(value: string, max = Number.MAX_SAFE_INTEGER) {
  const redacted = SECRET_PATTERNS.reduce((text, pattern) => text.replace(pattern, (match, label) => (
    typeof label === "string" && label !== match ? `${label}=[redacted]` : "[redacted]"
  )), value);
  return truncate(redacted, max);
}

export function assertAcceleratorBlockPocketPayloadSize(label: string, value: unknown, max = ACCELERATOR_BLOCK_POCKET_SECURITY_LIMITS.maxPayloadChars) {
  const serialized = JSON.stringify(value);
  if (serialized.length > max) {
    throw new Error(`${label} exceeds block-pocket payload limit (${serialized.length}/${max} chars).`);
  }
}

export function sanitizeAcceleratorBlockPocketSourceContext(
  sourceContext: PortalAssistantSourceContext,
): PortalAssistantSourceContext {
  const limits = ACCELERATOR_BLOCK_POCKET_SECURITY_LIMITS;
  return {
    summaryText: redactAcceleratorBlockPocketText(sourceContext.summaryText, limits.maxSourceSummaryChars),
    sourcesUsed: sourceContext.sourcesUsed.slice(0, limits.maxSourceCount),
    chunks: (sourceContext.chunks ?? []).slice(0, limits.maxSourceChunks).map((chunk) => ({
      ...chunk,
      title: redactAcceleratorBlockPocketText(chunk.title, limits.maxTagChars),
      href: redactAcceleratorBlockPocketText(chunk.href, limits.maxTagChars),
      content: redactAcceleratorBlockPocketText(chunk.content, limits.maxChunkContentChars),
      metadata: Object.fromEntries(Object.entries(chunk.metadata).map(([key, value]) => [
        redactAcceleratorBlockPocketText(key, limits.maxTagChars),
        typeof value === "string" ? redactAcceleratorBlockPocketText(value, limits.maxTagChars) : value,
      ])),
    })),
  };
}

export function sanitizeAcceleratorBlockPocket(pocket: AcceleratorBlockPocket): AcceleratorBlockPocket {
  const limits = ACCELERATOR_BLOCK_POCKET_SECURITY_LIMITS;
  const label = redactAcceleratorBlockPocketText(pocket.label, limits.maxTagChars);
  return {
    ...pocket,
    label,
    path: pocket.path.slice(0, -1).map((part) => redactAcceleratorBlockPocketText(part, limits.maxTagChars)).concat(label),
    summary: redactAcceleratorBlockPocketText(pocket.summary, limits.maxPocketSummaryChars),
    searchText: redactAcceleratorBlockPocketText(pocket.searchText, limits.maxPocketSearchChars),
    tags: pocket.tags.map((tag) => redactAcceleratorBlockPocketText(tag, limits.maxTagChars)),
    refs: Object.fromEntries(Object.entries(pocket.refs).map(([key, value]) => [
      key,
      redactUnknown(value, limits.maxTagChars),
    ])),
  };
}

export function sanitizeAcceleratorBlockPocketIndex(index: AcceleratorBlockPocketIndex): AcceleratorBlockPocketIndex {
  return {
    ...index,
    pockets: index.pockets.map(sanitizeAcceleratorBlockPocket),
  };
}
