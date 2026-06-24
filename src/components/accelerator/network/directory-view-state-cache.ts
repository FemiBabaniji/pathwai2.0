"use client";

import {
  DEFAULT_DIRECTORY_PAGE_SIZE,
} from "@/lib/accelerator/network-directory/results";
import type {
  DirectoryScope,
  DirectorySearchMode,
} from "@/lib/accelerator/network-directory/search-state";
import type { DirectoryViewState } from "./directory-view-state";

const DIRECTORY_VIEW_STATE_CACHE = new Map<string, DirectoryViewState>();
let directoryViewCacheHydrated = false;

export function buildDirectoryViewStateCacheKey(args: {
  accessPortalSlug?: string | null;
  accessToken?: string | null;
  initialQuery?: string;
  initialScope?: DirectoryScope | null;
  initialSearchMode?: DirectorySearchMode | null;
  inviteToken?: string | null;
  tenantSlug: string;
  fromSlug?: string | null;
}) {
  return [
    "accelerator-directory-view",
    args.tenantSlug,
    args.fromSlug ?? "root",
    args.accessPortalSlug ?? "member",
    args.accessToken ?? "none",
    args.inviteToken ?? "none",
    args.initialQuery?.trim() ?? "",
    args.initialScope ?? "all",
    args.initialSearchMode ?? "ai",
  ].join(":");
}

export function buildDirectoryRequestKey(args: {
  accessPortalSlug?: string | null;
  accessToken?: string | null;
  activeScope: DirectoryScope;
  currentPage: number;
  inviteToken?: string | null;
  pageSize: number;
  query: string;
  searchMode: DirectorySearchMode;
  tenantSlug: string;
  fromSlug?: string | null;
}) {
  return JSON.stringify({
    accessPortalSlug: args.accessPortalSlug ?? null,
    accessToken: args.accessToken ?? null,
    activeScope: args.activeScope,
    currentPage: args.currentPage,
    fromSlug: args.fromSlug ?? null,
    inviteToken: args.inviteToken ?? null,
    pageSize: args.pageSize,
    query: args.query.trim(),
    searchMode: args.searchMode,
    tenantSlug: args.tenantSlug,
  });
}

export function readCachedDirectoryViewState(cacheKey: string) {
  const cached = DIRECTORY_VIEW_STATE_CACHE.get(cacheKey);
  if (cached) return cached;
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(cacheKey);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<DirectoryViewState>;
    if (!parsed || typeof parsed !== "object") return null;

    const next = {
      activeScope:
        parsed.activeScope === "pilot"
        || parsed.activeScope === "recent"
        || parsed.activeScope === "smart"
          ? parsed.activeScope
          : "all",
      currentPage:
        typeof parsed.currentPage === "number" && parsed.currentPage > 0
          ? Math.round(parsed.currentPage)
          : 1,
      pageSize:
        typeof parsed.pageSize === "number" && parsed.pageSize > 0
          ? Math.round(parsed.pageSize)
          : DEFAULT_DIRECTORY_PAGE_SIZE,
      query: typeof parsed.query === "string" ? parsed.query : "",
      searchMode: parsed.searchMode === "keyword" ? "keyword" : "ai",
      selectedMatchId:
        typeof parsed.selectedMatchId === "string" ? parsed.selectedMatchId : null,
    } satisfies DirectoryViewState;

    DIRECTORY_VIEW_STATE_CACHE.set(cacheKey, next);
    return next;
  } catch {
    return null;
  }
}

export function writeCachedDirectoryViewState(
  cacheKey: string,
  state: DirectoryViewState,
) {
  DIRECTORY_VIEW_STATE_CACHE.set(cacheKey, state);
  if (typeof window === "undefined") return;

  try {
    window.sessionStorage.setItem(cacheKey, JSON.stringify(state));
  } catch {
    // Best effort only.
  }
}

export function isDirectoryViewCacheHydrated() {
  return directoryViewCacheHydrated;
}

export function markDirectoryViewCacheHydrated() {
  directoryViewCacheHydrated = true;
}
