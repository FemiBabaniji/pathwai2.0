import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import { createEmptyPortalAssistantSourceContext, type PortalAssistantSourceContext } from "@/lib/portal-ai/core/source-context";
import { createAcceleratorBlockPocketCache, hashAcceleratorBlockPocketValue, type AcceleratorBlockPocketCacheStatus } from "./block-pocket-cache";
import { buildAcceleratorBlockPocketIndex, type AcceleratorBlockPocketIndex } from "./block-pocket-index";
import { auditAcceleratorBlockPocketHierarchy, composeAcceleratorBlockPocketIndex, sealAcceleratorBlockPocketIndex } from "./block-pocket-hierarchy";
import {
  assertAcceleratorBlockPocketPayloadSize,
  sanitizeAcceleratorBlockPocketIndex,
  sanitizeAcceleratorBlockPocketSourceContext,
} from "./block-pocket-security";
import { buildAcceleratorDocumentChunkPockets } from "./block-pocket-source-context";
import { rankAcceleratorBlockPocketsForQuery, renderAcceleratorBlockPocketIndexLines } from "./block-pocket-routing";
import { subscribeAcceleratorPrimitiveProcessCacheInvalidation } from "./primitives";
import {
  buildAcceleratorRetrievalPlan,
  type AcceleratorRetrievalPlan,
} from "./primitives/retrieval-plan";

export type AcceleratorBlockPocketRuntimeInput = {
  dataPack: AcceleratorDataPack;
  sourceContext?: PortalAssistantSourceContext | null;
  generatedAt?: string | null;
  useCache?: boolean;
};

export type AcceleratorBlockPocketRouteInput = AcceleratorBlockPocketRuntimeInput & {
  query?: string | null;
  maxPockets?: number | null;
  tenantId?: string | null;
  portalId?: string | null;
  actorId?: string | null;
  actorClass?: string | null;
  surface?: string | null;
  redactionMode?: "redacted" | "raw" | null;
  retrievalPlan?: AcceleratorRetrievalPlan | null;
};

const defaultIndexCache = createAcceleratorBlockPocketCache<AcceleratorBlockPocketIndex>();
let primitiveInvalidationSubscribed = false;

function shouldClearBlockPocketCache(tags: readonly string[]) {
  return tags.some((tag) => (
    tag.startsWith("accelerator-block-pocket-index:")
    || tag.startsWith("accelerator-vector-source-context:")
  ));
}

export function ensureAcceleratorBlockPocketPrimitiveCacheSubscription() {
  if (primitiveInvalidationSubscribed) return;
  primitiveInvalidationSubscribed = true;
  subscribeAcceleratorPrimitiveProcessCacheInvalidation((tags) => {
    if (shouldClearBlockPocketCache(tags)) {
      defaultIndexCache.clear();
    }
  });
}

ensureAcceleratorBlockPocketPrimitiveCacheSubscription();

function clampMaxPockets(value: number | null | undefined) {
  return typeof value === "number" && Number.isInteger(value) && value > 0
    ? Math.min(value, 50)
    : 12;
}

function cacheKeyForInput(args: AcceleratorBlockPocketRuntimeInput) {
  return [
    "accelerator.block_pocket_index",
    hashAcceleratorBlockPocketValue(args.dataPack),
    hashAcceleratorBlockPocketValue(args.sourceContext ?? null),
    args.generatedAt ?? "runtime",
  ].join(":");
}

export function buildAcceleratorBlockPocketRuntimeIndex(args: AcceleratorBlockPocketRuntimeInput): {
  index: AcceleratorBlockPocketIndex;
  cacheKey: string;
  cacheStatus: AcceleratorBlockPocketCacheStatus;
} {
  assertAcceleratorBlockPocketPayloadSize("AcceleratorDataPack", args.dataPack);
  assertAcceleratorBlockPocketPayloadSize("PortalAssistantSourceContext", args.sourceContext ?? null);

  const cacheKey = cacheKeyForInput(args);
  if (args.useCache !== false) {
    const cached = defaultIndexCache.get(cacheKey);
    if (cached) return { index: cached, cacheKey, cacheStatus: "hit" };
  }

  const sourceContext = sanitizeAcceleratorBlockPocketSourceContext(args.sourceContext ?? createEmptyPortalAssistantSourceContext());
  const baseIndex = buildAcceleratorBlockPocketIndex({ dataPack: args.dataPack, generatedAt: args.generatedAt });
  const index = sealAcceleratorBlockPocketIndex(sanitizeAcceleratorBlockPocketIndex(
    composeAcceleratorBlockPocketIndex(baseIndex, buildAcceleratorDocumentChunkPockets({ dataPack: args.dataPack, sourceContext })),
  ));

  if (args.useCache === false) return { index, cacheKey, cacheStatus: "bypass" };
  defaultIndexCache.set(cacheKey, index);
  return { index, cacheKey, cacheStatus: "miss" };
}

export function routeAcceleratorBlockPockets(args: AcceleratorBlockPocketRouteInput) {
  const runtime = buildAcceleratorBlockPocketRuntimeIndex(args);
  const maxPockets = clampMaxPockets(args.maxPockets);
  const retrievalPlan = args.retrievalPlan ?? buildAcceleratorRetrievalPlan({
    query: args.query,
    intent: "mcp_context",
    tenantId: args.tenantId,
    portalId: args.portalId,
    actorId: args.actorId,
    actorClass: args.actorClass,
    surface: args.surface,
    redactionMode: args.redactionMode,
    maxEvidenceItems: maxPockets,
  });
  const pockets = rankAcceleratorBlockPocketsForQuery(runtime.index, args.query).slice(0, maxPockets);
  return {
    schema: runtime.index.schema,
    version: runtime.index.version,
    query: args.query ?? null,
    retrievalPlan,
    count: pockets.length,
    cache: { key: runtime.cacheKey, status: runtime.cacheStatus },
    pockets,
    lines: renderAcceleratorBlockPocketIndexLines({ index: runtime.index, query: args.query, maxPockets }),
  };
}

export function auditAcceleratorBlockPocketRuntime(args: AcceleratorBlockPocketRuntimeInput) {
  const runtime = buildAcceleratorBlockPocketRuntimeIndex(args);
  const audit = auditAcceleratorBlockPocketHierarchy(runtime.index);
  const missingParent = audit.issues.filter((issue) => issue.kind === "missing_parent");
  return {
    schema: runtime.index.schema,
    version: runtime.index.version,
    validHierarchy: audit.valid,
    pocketCount: runtime.index.pockets.length,
    cache: { key: runtime.cacheKey, status: runtime.cacheStatus },
    byLevel: audit.byLevel,
    issueCount: audit.issues.length,
    issues: audit.issues.slice(0, 10),
    missingTimeCount: audit.missingTime.length,
    missingParentCount: missingParent.length,
    missingTime: audit.missingTime.slice(0, 10),
    missingParent: missingParent.slice(0, 10).map((issue) => issue.pocketId),
  };
}

export function clearAcceleratorBlockPocketRuntimeCache() {
  defaultIndexCache.clear();
}
