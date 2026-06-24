import type { AcceleratorDirectorySavedSearch } from "@/lib/accelerator/network-directory/saved-searches";
import type {
  CachedAcceleratorWorkspaceShellSnapshot,
  AcceleratorWorkspaceShellSnapshot,
  AcceleratorWorkspaceShellCountKey,
} from "@/lib/accelerator/workspace-shell";

const cachedTerminologyProfileKeys = new Map<string, string | null>();
const cachedDirectorySavedSearches = new Map<string, readonly AcceleratorDirectorySavedSearch[]>();
const cachedAcceleratorWorkspaceShells = new Map<string, CachedAcceleratorWorkspaceShellSnapshot>();
const prefetchedWorkspaceRoutes = new Set<string>();
const WORKSPACE_CLIENT_CACHE_STORAGE_KEY = "accelerator-workspace-client-cache:v1";
const WORKSPACE_SHELL_COUNT_KEYS = [
  "ask",
  "campaigns",
  "directory",
  "gated",
  "questionnaires",
  "requests",
] as const satisfies readonly AcceleratorWorkspaceShellCountKey[];

let workspaceClientCacheHydrated = false;

type PersistedWorkspaceClientCache = {
  terminologyProfileKeys?: Record<string, string | null>;
  workspaceShells?: Record<string, CachedAcceleratorWorkspaceShellSnapshot>;
};

function normalizeTenantSlug(tenantSlug: string) {
  return tenantSlug.trim().toLowerCase();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function isNullableString(value: unknown): value is string | null {
  return typeof value === "string" || value === null;
}

function isWorkspaceShellCounts(
  value: unknown,
): value is Record<AcceleratorWorkspaceShellCountKey, number> {
  if (!isRecord(value)) {
    return false;
  }

  return WORKSPACE_SHELL_COUNT_KEYS.every((key) => typeof value[key] === "number");
}

function isAcceleratorWorkspaceShellSnapshot(
  value: unknown,
): value is AcceleratorWorkspaceShellSnapshot {
  if (!isRecord(value)) {
    return false;
  }

  return typeof value.askHref === "string"
    && isNullableString(value.campaignsHref)
    && isWorkspaceShellCounts(value.counts)
    && typeof value.directoryHref === "string"
    && Array.isArray(value.enabledPages)
    && value.enabledPages.every((page) => typeof page === "string")
    && (!("solutionsHref" in value) || isNullableString(value.solutionsHref))
    && isNullableString(value.questionnairesHref)
    && typeof value.requestsHref === "string"
    && typeof value.resultsHref === "string"
    && isNullableString(value.sessionUserEmail)
    && isNullableString(value.sessionUserName)
    && isNullableString(value.settingsHref)
    && typeof value.tenantName === "string"
    && typeof value.tenantSlug === "string"
    && isNullableString(value.workspaceSubtitle);
}

function isCachedWorkspaceShellSnapshot(
  value: unknown,
): value is CachedAcceleratorWorkspaceShellSnapshot {
  return isRecord(value)
    && typeof value.fetchedAt === "number"
    && (value.shell === null || isAcceleratorWorkspaceShellSnapshot(value.shell));
}

function hydrateWorkspaceClientCache() {
  if (workspaceClientCacheHydrated || typeof window === "undefined") {
    return;
  }

  workspaceClientCacheHydrated = true;

  try {
    const raw = window.sessionStorage.getItem(WORKSPACE_CLIENT_CACHE_STORAGE_KEY);
    if (!raw) {
      return;
    }

    const parsed = JSON.parse(raw) as PersistedWorkspaceClientCache;
    if (!isRecord(parsed)) {
      return;
    }

    if (isRecord(parsed.terminologyProfileKeys)) {
      for (const [tenantSlug, terminologyProfileKey] of Object.entries(parsed.terminologyProfileKeys)) {
        if (isNullableString(terminologyProfileKey)) {
          cachedTerminologyProfileKeys.set(tenantSlug, terminologyProfileKey);
        }
      }
    }

    if (isRecord(parsed.workspaceShells)) {
      for (const [tenantSlug, snapshot] of Object.entries(parsed.workspaceShells)) {
        if (isCachedWorkspaceShellSnapshot(snapshot)) {
          cachedAcceleratorWorkspaceShells.set(tenantSlug, snapshot);
        }
      }
    }
  } catch {
    // Best effort only.
  }
}

function persistWorkspaceClientCache() {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const nextPayload = {
      terminologyProfileKeys: Object.fromEntries(cachedTerminologyProfileKeys),
      workspaceShells: Object.fromEntries(cachedAcceleratorWorkspaceShells),
    } satisfies PersistedWorkspaceClientCache;

    window.sessionStorage.setItem(
      WORKSPACE_CLIENT_CACHE_STORAGE_KEY,
      JSON.stringify(nextPayload),
    );
  } catch {
    // Best effort only.
  }
}

export function readCachedAcceleratorTerminologyProfileKey(tenantSlug: string) {
  hydrateWorkspaceClientCache();
  const normalizedTenantSlug = normalizeTenantSlug(tenantSlug);
  return cachedTerminologyProfileKeys.has(normalizedTenantSlug)
    ? cachedTerminologyProfileKeys.get(normalizedTenantSlug)
    : undefined;
}

export function writeCachedAcceleratorTerminologyProfileKey(
  tenantSlug: string,
  terminologyProfileKey: string | null,
) {
  hydrateWorkspaceClientCache();
  cachedTerminologyProfileKeys.set(normalizeTenantSlug(tenantSlug), terminologyProfileKey);
  persistWorkspaceClientCache();
}

export function readCachedDirectorySavedSearches(tenantSlug: string) {
  return cachedDirectorySavedSearches.get(normalizeTenantSlug(tenantSlug));
}

export function writeCachedDirectorySavedSearches(
  tenantSlug: string,
  searches: readonly AcceleratorDirectorySavedSearch[],
) {
  cachedDirectorySavedSearches.set(normalizeTenantSlug(tenantSlug), [...searches]);
}

export function readCachedAcceleratorWorkspaceShellSnapshot(tenantSlug: string) {
  hydrateWorkspaceClientCache();
  return cachedAcceleratorWorkspaceShells.get(normalizeTenantSlug(tenantSlug));
}

export function writeCachedAcceleratorWorkspaceShellSnapshot(
  tenantSlug: string,
  shell: AcceleratorWorkspaceShellSnapshot | null,
  fetchedAt = Date.now(),
) {
  hydrateWorkspaceClientCache();
  const normalizedTenantSlug = normalizeTenantSlug(tenantSlug);
  const snapshot = {
    fetchedAt,
    shell,
  } satisfies CachedAcceleratorWorkspaceShellSnapshot;
  cachedAcceleratorWorkspaceShells.set(normalizedTenantSlug, snapshot);
  persistWorkspaceClientCache();
  return snapshot;
}

export function markAcceleratorWorkspaceRoutePrefetched(href: string) {
  if (prefetchedWorkspaceRoutes.has(href)) {
    return false;
  }

  prefetchedWorkspaceRoutes.add(href);
  return true;
}
