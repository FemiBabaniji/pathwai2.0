export type AcceleratorBlockPocketCacheStatus = "hit" | "miss" | "bypass";

export type AcceleratorBlockPocketCache<T> = {
  get(key: string, now?: number): T | null;
  set(key: string, value: T, now?: number): void;
  clear(): void;
  stats(): { size: number; maxEntries: number; ttlMs: number };
};

function stableNormalize(value: unknown, seen = new WeakSet<object>()): unknown {
  if (!value || typeof value !== "object") return value;
  if (seen.has(value)) return "[Circular]";
  seen.add(value);
  if (Array.isArray(value)) return value.map((entry) => stableNormalize(entry, seen));
  return Object.fromEntries(Object.entries(value as Record<string, unknown>)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, entry]) => [key, stableNormalize(entry, seen)]));
}

export function hashAcceleratorBlockPocketValue(value: unknown) {
  const text = JSON.stringify(stableNormalize(value));
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function createAcceleratorBlockPocketCache<T>(args: {
  maxEntries?: number;
  ttlMs?: number;
} = {}): AcceleratorBlockPocketCache<T> {
  const maxEntries = args.maxEntries ?? 32;
  const ttlMs = args.ttlMs ?? 60_000;
  const entries = new Map<string, { value: T; expiresAt: number }>();

  function prune(now: number) {
    for (const [key, entry] of entries) {
      if (entry.expiresAt <= now) entries.delete(key);
    }
    while (entries.size > maxEntries) {
      const oldest = entries.keys().next().value as string | undefined;
      if (!oldest) break;
      entries.delete(oldest);
    }
  }

  return {
    get(key, now = Date.now()) {
      const entry = entries.get(key);
      if (!entry || entry.expiresAt <= now) {
        entries.delete(key);
        return null;
      }
      entries.delete(key);
      entries.set(key, entry);
      return entry.value;
    },
    set(key, value, now = Date.now()) {
      entries.set(key, { value, expiresAt: now + ttlMs });
      prune(now);
    },
    clear() {
      entries.clear();
    },
    stats() {
      return { size: entries.size, maxEntries, ttlMs };
    },
  };
}
