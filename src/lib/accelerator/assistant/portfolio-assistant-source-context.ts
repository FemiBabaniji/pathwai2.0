import type { AcceleratorResourceCard } from "@/components/accelerator/sections/types";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildAcceleratorRecordCanonicalAiContext,
  buildAcceleratorRecordEvidenceSummary,
  loadAcceleratorRecordSnapshotForPortal,
} from "@/lib/accelerator/records/service";
import { searchAcceleratorDocumentContextChunks } from "@/lib/accelerator/document-context";
import { resolvePortfolioContextSource } from "@/lib/accelerator/portfolio/resolve-context-source";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import { buildAskRuntimeFreshness } from "@/lib/accelerator/ask/runtime-freshness";
import { buildPortalAssistantChunkSourceContext } from "@/lib/portal-ai/core/source-context";
import type { AcceleratorPortfolioAssistantSourceContext } from "./portfolio-assistant-types";

export const SOURCE_CONTEXT_TIMEOUT_MS = 2_500;
const MAX_LIVE_SOURCE_CONTEXT_CANDIDATES = 2;

function isDocumentLikeResource(resource: AcceleratorResourceCard) {
  const href = (resource.href ?? "").toLowerCase();
  const label = `${(resource.label ?? "").toLowerCase()} ${(resource.description ?? "").toLowerCase()}`;

  return Boolean(resource.documentClassification)
    || resource.kind === "deck"
    || resource.kind === "document"
    || href.endsWith(".pdf")
    || href.endsWith(".doc")
    || href.endsWith(".docx")
    || href.endsWith(".ppt")
    || href.endsWith(".pptx")
    || label.includes("deck")
    || label.includes("one pager")
    || label.includes("one-pager")
    || label.includes("brief")
    || label.includes("pdf");
}

function isVideoLikeHref(href: string) {
  const normalized = href.toLowerCase();
  return normalized.includes("youtube.com")
    || normalized.includes("youtu.be")
    || normalized.includes("vimeo.com")
    || normalized.includes("loom.com")
    || normalized.endsWith(".mp4")
    || normalized.endsWith(".mov")
    || normalized.endsWith(".webm");
}

function isReadableContextResource(resource: AcceleratorResourceCard) {
  const href = (resource.href ?? "").trim();
  if (!href || isVideoLikeHref(href)) return false;

  return isDocumentLikeResource(resource)
    || resource.kind === "link"
    || resource.kind === "resource";
}

export function shouldLoadSourceContext(message: string | null) {
  if (!message) return false;

  return /\b(proof|evidence|deck|one[ -]?pager|document|documents|resource|resources|asset|assets|file|files|attachment|attachments|upload|uploaded|website|site|traction|metric|metrics|revenue|summary|summarize|pitch|report|spec|pdf|application)\b/i.test(message);
}

export function buildAcceleratorPortfolioRecordContext(args: {
  recordSnapshot: Awaited<ReturnType<typeof loadAcceleratorRecordSnapshotForPortal>> | null;
  portalStateUpdatedAt?: string | null;
  now?: Date;
}) {
  const canonicalContext = buildAcceleratorRecordCanonicalAiContext(args.recordSnapshot);
  const freshness = buildAskRuntimeFreshness({
    canonSyncedAt: canonicalContext.canonSyncedAt,
    portalStateUpdatedAt: args.portalStateUpdatedAt ?? null,
    now: args.now,
  });
  return [
    freshness.contextLine,
    canonicalContext.summaryText,
    buildAcceleratorRecordEvidenceSummary({
      snapshot: args.recordSnapshot,
      includeProvisional: true,
      maxEvidence: 3,
      maxProposals: 2,
    }),
  ].filter(Boolean).join("\n\n");
}

export async function buildSourceContext(
  dataPack: AcceleratorDataPack,
): Promise<AcceleratorPortfolioAssistantSourceContext> {
  const candidates = [
    dataPack.documents.deck?.href ?? null,
    ...dataPack.documents.resources
      .filter((resource) => isReadableContextResource(resource))
      .map((resource) => resource.href ?? null),
    dataPack.startup.website,
  ]
    .filter((href): href is string => typeof href === "string" && href.trim().length > 0)
    .filter((href, index, values) => values.indexOf(href) === index)
    .slice(0, MAX_LIVE_SOURCE_CONTEXT_CANDIDATES);

  const resolved = await Promise.allSettled(candidates.map((href) => resolvePortfolioContextSource(href)));
  const usableSources = resolved
    .flatMap((result) => (result.status === "fulfilled" && result.value ? [result.value] : []));

  return {
    summaryText: usableSources
      .map((item) => [
        `Source: ${item.title ?? item.fileRef}`,
        `Kind: ${item.kind}`,
        item.extractedText,
      ].join("\n"))
      .join("\n\n---\n\n")
      .slice(0, 16000),
    sourcesUsed: usableSources.map((item) => ({
      title: item.title ?? item.fileRef,
      kind: item.kind,
      href: item.fileRef,
    })),
  };
}

export async function buildIndexedSourceContext(args: {
  db: SupabaseClient;
  managedObjectId?: string | null;
  memberId?: string | null;
  portalId: string;
  query: string;
  queryEmbedding?: readonly number[] | null;
}): Promise<AcceleratorPortfolioAssistantSourceContext> {
  if (!args.managedObjectId && !args.memberId) {
    return emptySourceContext();
  }

  const matches = await searchAcceleratorDocumentContextChunks({
    db: args.db,
    managedObjectId: args.managedObjectId ?? null,
    memberId: args.memberId ?? null,
    portalId: args.portalId,
    query: args.query,
    queryEmbedding: args.queryEmbedding,
    matchCount: 5,
  });

  return buildPortalAssistantChunkSourceContext({
    matches,
    sourceLabelPrefix: "Source",
    contentLabel: null,
    maxLength: 16000,
  });
}

export function emptySourceContext(): AcceleratorPortfolioAssistantSourceContext {
  return {
    summaryText: "",
    sourcesUsed: [],
  };
}

export async function withFallback<T>(operation: Promise<T>, timeoutMs: number, fallback: T): Promise<T> {
  return await new Promise<T>((resolve) => {
    const timeoutHandle = setTimeout(() => {
      resolve(fallback);
    }, timeoutMs);

    operation.then(
      (value) => {
        clearTimeout(timeoutHandle);
        resolve(value);
      },
      () => {
        clearTimeout(timeoutHandle);
        resolve(fallback);
      },
    );
  });
}
