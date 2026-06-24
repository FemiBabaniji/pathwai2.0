import { buildBfnDirectoryHref } from "@/lib/accelerator/bfn/directory-links";
import type { DirectoryScope, DirectorySearchMode } from "./search-state";
import {
  DIRECTORY_SAVED_SEARCHES_EVENT,
  type AcceleratorDirectorySavedSearch,
} from "./saved-search-types";
import { buildDirectorySavedSearchLabel } from "./saved-search-label";

export {
  DIRECTORY_SAVED_SEARCHES_EVENT,
  type AcceleratorDirectorySavedSearch,
} from "./saved-search-types";
export { buildDirectorySavedSearchLabel } from "./saved-search-label";

const MAX_DIRECTORY_SAVED_SEARCHES = 8;

function buildSavedSearchId() {
  return `saved-search-${Math.random().toString(36).slice(2, 10)}`;
}

function readSavedSearchRecord(value: unknown): AcceleratorDirectorySavedSearch | null {
  if (!value || typeof value !== "object") return null;

  const candidate = value as Partial<AcceleratorDirectorySavedSearch>;
  if (
    typeof candidate.id !== "string"
    || typeof candidate.href !== "string"
    || typeof candidate.label !== "string"
    || typeof candidate.query !== "string"
    || typeof candidate.createdAt !== "string"
  ) {
    return null;
  }

  if (
    candidate.scope !== "all"
    && candidate.scope !== "smart"
    && candidate.scope !== "pilot"
    && candidate.scope !== "recent"
  ) {
    return null;
  }

  if (candidate.searchMode !== "ai" && candidate.searchMode !== "keyword") {
    return null;
  }

  return {
    createdAt: candidate.createdAt,
    href: candidate.href,
    id: candidate.id,
    label: candidate.label,
    query: candidate.query,
    scope: candidate.scope,
    searchMode: candidate.searchMode,
  };
}

function sortSavedSearches(searches: readonly AcceleratorDirectorySavedSearch[]) {
  return [...searches].sort((left, right) => (
    new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
  ));
}

export function buildDirectorySavedSearchStorageKey(tenantSlug: string) {
  return `accelerator-directory-saved-searches:${tenantSlug.trim().toLowerCase()}`;
}

export function buildDirectorySavedSearchHref(args: {
  basePath: string;
  accessPortalSlug?: string | null;
  token?: string | null;
  invite?: string | null;
  fromSlug?: string | null;
  query?: string | null;
  scope: DirectoryScope;
  searchMode: DirectorySearchMode;
}) {
  return buildBfnDirectoryHref({
    basePath: args.basePath,
    accessPortalSlug: args.accessPortalSlug ?? null,
    token: args.token ?? null,
    invite: args.invite ?? null,
    fromSlug: args.fromSlug ?? null,
    query: args.query?.trim() ? args.query.trim() : null,
    scope: args.scope,
    searchMode: args.searchMode,
  });
}

export function canSaveDirectorySearch(args: {
  query?: string | null;
  scope: DirectoryScope;
  searchMode: DirectorySearchMode;
}) {
  return (args.query?.trim().length ?? 0) > 0
    || args.scope !== "all"
    || args.searchMode !== "ai";
}

export function readDirectorySavedSearchesFromStorage(tenantSlug: string) {
  if (typeof window === "undefined") return [] as AcceleratorDirectorySavedSearch[];

  try {
    const raw = window.localStorage.getItem(buildDirectorySavedSearchStorageKey(tenantSlug));
    if (!raw) return [] as AcceleratorDirectorySavedSearch[];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [] as AcceleratorDirectorySavedSearch[];
    return sortSavedSearches(
      parsed
        .map((entry) => readSavedSearchRecord(entry))
        .filter((entry): entry is AcceleratorDirectorySavedSearch => entry !== null),
    );
  } catch {
    return [] as AcceleratorDirectorySavedSearch[];
  }
}

export function writeDirectorySavedSearchesToStorage(
  tenantSlug: string,
  searches: readonly AcceleratorDirectorySavedSearch[],
) {
  if (typeof window === "undefined") return;

  const nextSearches = sortSavedSearches(searches).slice(0, MAX_DIRECTORY_SAVED_SEARCHES);
  window.localStorage.setItem(
    buildDirectorySavedSearchStorageKey(tenantSlug),
    JSON.stringify(nextSearches),
  );
  window.dispatchEvent(new CustomEvent(DIRECTORY_SAVED_SEARCHES_EVENT, {
    detail: { tenantSlug: tenantSlug.trim().toLowerCase() },
  }));
}

export function upsertDirectorySavedSearch(args: {
  basePath: string;
  accessPortalSlug?: string | null;
  token?: string | null;
  invite?: string | null;
  currentSearches: readonly AcceleratorDirectorySavedSearch[];
  fromSlug?: string | null;
  fromStartupName?: string | null;
  query?: string | null;
  scope: DirectoryScope;
  searchMode: DirectorySearchMode;
}) {
  const href = buildDirectorySavedSearchHref({
    basePath: args.basePath,
    accessPortalSlug: args.accessPortalSlug ?? null,
    token: args.token ?? null,
    invite: args.invite ?? null,
    fromSlug: args.fromSlug ?? null,
    query: args.query ?? null,
    scope: args.scope,
    searchMode: args.searchMode,
  });
  const existing = args.currentSearches.find((search) => search.href === href) ?? null;
  const nextRecord: AcceleratorDirectorySavedSearch = {
    createdAt: new Date().toISOString(),
    href,
    id: existing?.id ?? buildSavedSearchId(),
    label: buildDirectorySavedSearchLabel({
      fromStartupName: args.fromStartupName ?? null,
      query: args.query ?? null,
      scope: args.scope,
      searchMode: args.searchMode,
    }),
    query: args.query?.trim() ?? "",
    scope: args.scope,
    searchMode: args.searchMode,
  };

  return sortSavedSearches([
    nextRecord,
    ...args.currentSearches.filter((search) => search.href !== href),
  ]).slice(0, MAX_DIRECTORY_SAVED_SEARCHES);
}
