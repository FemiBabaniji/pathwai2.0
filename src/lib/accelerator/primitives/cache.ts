import type { AcceleratorPrimitiveContract } from "@/lib/accelerator/packet/primitive-contracts";
import { hashAcceleratorPrimitiveValue } from "./stable-hash";

export type AcceleratorPrimitiveCacheScope = {
  tenantId: string;
  portalId?: string | null;
  founderId?: string | null;
  runtimeFamily?: string | null;
  actorClass?: string | null;
  releaseId?: string | null;
  policyVersion?: string | null;
  relationshipModelVersion?: string | null;
  resourceVersion?: string | null;
};

export type AcceleratorUnifiedCacheInvalidation = {
  nextTags: readonly string[];
  workerCacheKeys: readonly string[];
  mcpCacheTags: readonly string[];
  uiRefreshHints: readonly string[];
  redactionMode: "none" | "redacted" | "raw";
};

type CacheInvalidationListener = (tags: readonly string[]) => void;

const listeners = new Set<CacheInvalidationListener>();

function readScopeValue(scope: AcceleratorPrimitiveCacheScope, key: string) {
  switch (key) {
    case "tenantId":
      return scope.tenantId;
    case "portalId":
      return scope.portalId ?? "global";
    case "founderId":
      return scope.founderId ?? "all";
    case "actorClass":
      return scope.actorClass ?? "system";
    case "runtimeFamily":
      return scope.runtimeFamily ?? "accelerator";
    case "releaseId":
      return scope.releaseId ?? "current";
    case "policyVersion":
      return scope.policyVersion ?? "current";
    case "relationshipModelVersion":
      return scope.relationshipModelVersion ?? "current";
    case "resourceVersion":
      return scope.resourceVersion ?? "current";
    default:
      return "unknown";
  }
}

export function buildAcceleratorUnifiedCacheInvalidation(args: {
  tags: readonly string[];
  scope: AcceleratorPrimitiveCacheScope;
  redactionMode?: "none" | "redacted" | "raw" | null;
}): AcceleratorUnifiedCacheInvalidation {
  const redactionMode = args.redactionMode ?? "none";
  const scopeKey = [
    args.scope.runtimeFamily ?? "accelerator",
    args.scope.tenantId,
    args.scope.portalId ?? "global",
    args.scope.releaseId ?? "current",
    redactionMode,
  ].join(":");

  return {
    nextTags: args.tags,
    workerCacheKeys: args.tags.map((tag) => `worker:${scopeKey}:${tag}`),
    mcpCacheTags: args.tags.filter((tag) => (
      tag.startsWith("accelerator-block-pocket-index:")
      || tag.startsWith("accelerator-vector-source-context:")
    )),
    uiRefreshHints: args.tags.map((tag) => `ui-refresh:${tag}`),
    redactionMode,
  };
}

export function resolveAcceleratorPrimitiveCacheTags(
  contract: Pick<AcceleratorPrimitiveContract, "cacheTags">,
  scope: AcceleratorPrimitiveCacheScope,
) {
  return contract.cacheTags.map((tag) => tag.replace(/\{([a-zA-Z0-9_]+)\}/g, (_match, key: string) => (
    readScopeValue(scope, key)
  )));
}

export function buildAcceleratorPrimitiveProcessCacheKey(args: {
  primitiveId: string;
  scope: AcceleratorPrimitiveCacheScope;
  query?: unknown;
  redactionMode?: string | null;
}) {
  return hashAcceleratorPrimitiveValue({
    primitiveId: args.primitiveId,
    runtimeFamily: args.scope.runtimeFamily ?? "accelerator",
    tenantId: args.scope.tenantId,
    portalId: args.scope.portalId ?? null,
    founderId: args.scope.founderId ?? null,
    actorClass: args.scope.actorClass ?? null,
    releaseId: args.scope.releaseId ?? null,
    policyVersion: args.scope.policyVersion ?? null,
    relationshipModelVersion: args.scope.relationshipModelVersion ?? null,
    resourceVersion: args.scope.resourceVersion ?? null,
    redactionMode: args.redactionMode ?? null,
    query: args.query ?? null,
  });
}

export function notifyAcceleratorPrimitiveProcessCacheInvalidation(tags: readonly string[]) {
  if (tags.length === 0) return;
  for (const listener of listeners) {
    listener(tags);
  }
}

export function subscribeAcceleratorPrimitiveProcessCacheInvalidation(listener: CacheInvalidationListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
