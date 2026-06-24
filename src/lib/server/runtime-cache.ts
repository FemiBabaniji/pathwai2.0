type RuntimeCacheResolvedEntry<T> = {
  expiresAt: number;
  status: "resolved";
  value: T;
};

type RuntimeCachePendingEntry<T> = {
  expiresAt: number;
  promise: Promise<T>;
  status: "pending";
};

type RuntimeCacheEntry<T> = RuntimeCacheResolvedEntry<T> | RuntimeCachePendingEntry<T>;

declare global {
  var __coarrayRuntimeCache: Map<string, RuntimeCacheEntry<unknown>> | undefined;
}

function getRuntimeCacheStore() {
  if (!globalThis.__coarrayRuntimeCache) {
    globalThis.__coarrayRuntimeCache = new Map<string, RuntimeCacheEntry<unknown>>();
  }

  return globalThis.__coarrayRuntimeCache;
}

function isRuntimeCacheDisabled() {
  return process.env.NODE_ENV === "test" || Boolean(process.env.VITEST);
}

export function buildRuntimeCacheKey(parts: ReadonlyArray<string | number | boolean | null | undefined>) {
  return parts
    .map((part) => {
      if (part === null) return "null";
      if (part === undefined) return "undefined";
      return String(part);
    })
    .join("::");
}

export async function readThroughRuntimeCache<T>(
  key: string,
  ttlMs: number,
  load: () => Promise<T>,
): Promise<T> {
  if (isRuntimeCacheDisabled()) {
    return load();
  }

  const store = getRuntimeCacheStore();
  const now = Date.now();
  const existing = store.get(key) as RuntimeCacheEntry<T> | undefined;

  if (existing && existing.expiresAt > now) {
    if (existing.status === "resolved") {
      return existing.value;
    }

    return existing.promise;
  }

  const promise = load()
    .then((value) => {
      store.set(key, {
        expiresAt: Date.now() + ttlMs,
        status: "resolved",
        value,
      } satisfies RuntimeCacheResolvedEntry<T>);
      return value;
    })
    .catch((error) => {
      const current = store.get(key);
      if (current && current.status === "pending" && current.promise === promise) {
        store.delete(key);
      }
      throw error;
    });

  store.set(key, {
    expiresAt: now + ttlMs,
    promise,
    status: "pending",
  } satisfies RuntimeCachePendingEntry<T>);

  return promise;
}
