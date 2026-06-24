"use client";

import { useDeferredValue, useEffect, useMemo, useReducer } from "react";
import { buildExportHref } from "./directory-page-helpers";
import {
  buildDirectoryRequestKey,
  buildDirectoryViewStateCacheKey,
  isDirectoryViewCacheHydrated,
  markDirectoryViewCacheHydrated,
  readCachedDirectoryViewState,
  writeCachedDirectoryViewState,
} from "./directory-view-state-cache";
import {
  buildInitialDirectoryViewState,
  directoryViewStateReducer,
} from "./directory-view-state";
import { useDirectoryRemoteMatches } from "./useDirectoryRemoteMatches";
import type { UseBfnNetworkDirectoryStateArgs } from "./useBfnNetworkDirectoryState.types";

export type { DirectoryScope, DirectorySearchMode } from "@/lib/accelerator/network-directory/search-state";

export function useBfnNetworkDirectoryState(args: UseBfnNetworkDirectoryStateArgs) {
  const hasInitialContext = (args.initialQuery ?? "").trim().length > 0 || Boolean(args.data.sourceProfile);
  const shouldUpgradeInitialSmartResults = Boolean(args.deferInitialSmartResults && hasInitialContext);
  const cacheKey = useMemo(() => buildDirectoryViewStateCacheKey({
    tenantSlug: args.data.tenant.slug,
    fromSlug: args.data.sourceProfile?.slug ?? null,
    accessPortalSlug: args.accessPortalSlug,
    accessToken: args.accessToken,
    inviteToken: args.inviteToken,
    initialQuery: args.initialQuery,
    initialScope: args.initialScope,
    initialSearchMode: args.initialSearchMode,
  }), [
    args.accessPortalSlug,
    args.accessToken,
    args.data.sourceProfile?.slug,
    args.data.tenant.slug,
    args.initialQuery,
    args.initialScope,
    args.initialSearchMode,
    args.inviteToken,
  ]);
  const cachedState = useMemo(
    () => (isDirectoryViewCacheHydrated() ? readCachedDirectoryViewState(cacheKey) : null),
    [cacheKey],
  );
  const [viewState, dispatchViewState] = useReducer(
    directoryViewStateReducer,
    {
      cachedState,
      hasInitialContext,
      initialQuery: args.initialQuery,
      initialScope: args.initialScope,
      initialSearchMode: args.initialSearchMode,
    },
    buildInitialDirectoryViewState,
  );
  const {
    activeScope,
    currentPage,
    pageSize,
    query,
    searchMode,
    selectedMatchId,
  } = viewState;
  const deferredQuery = useDeferredValue(query);
  const initialRequestKey = useMemo(
    () => (shouldUpgradeInitialSmartResults
      ? ""
      : buildDirectoryRequestKey({
          tenantSlug: args.data.tenant.slug,
          fromSlug: args.data.sourceProfile?.slug ?? null,
          accessPortalSlug: args.accessPortalSlug,
          accessToken: args.accessToken,
          inviteToken: args.inviteToken,
          query: args.initialQuery ?? "",
          searchMode: args.initialSearchMode ?? "ai",
          activeScope: args.initialScope ?? (hasInitialContext ? "smart" : "all"),
          currentPage: 1,
          pageSize: 12,
        })),
    [
      args.accessPortalSlug,
      args.accessToken,
      args.data.sourceProfile?.slug,
      args.data.tenant.slug,
      args.initialQuery,
      args.initialScope,
      args.initialSearchMode,
      args.inviteToken,
      hasInitialContext,
      shouldUpgradeInitialSmartResults,
    ],
  );
  const remoteState = useDirectoryRemoteMatches({
    activeScope,
    args,
    currentPage,
    deferredQuery,
    hasInitialContext,
    initialRequestKey,
    pageSize,
    searchMode,
    shouldUpgradeInitialSmartResults,
  });

  useEffect(() => {
    if (currentPage > remoteState.totalPages) {
      dispatchViewState({ type: "clamp_current_page", totalPages: remoteState.totalPages });
    }
  }, [currentPage, remoteState.totalPages]);

  useEffect(() => {
    if (remoteState.visibleMatches.length === 0) {
      dispatchViewState({ type: "clear_selected_match" });
      return;
    }

    if (selectedMatchId !== null) {
      const hasSelectedMatch = remoteState.visibleMatches.some(
        (match) => match.profile.id === selectedMatchId,
      );
      if (!hasSelectedMatch) {
        dispatchViewState({ type: "clear_selected_match" });
      }
    }
  }, [selectedMatchId, remoteState.visibleMatches]);

  const selectedMatch = useMemo(
    () =>
      remoteState.visibleMatches.find((match) => match.profile.id === selectedMatchId) ?? null,
    [selectedMatchId, remoteState.visibleMatches],
  );
  const exportHref = useMemo(
    () => buildExportHref(remoteState.visibleMatches),
    [remoteState.visibleMatches],
  );

  useEffect(() => {
    markDirectoryViewCacheHydrated();
    const persistedState = readCachedDirectoryViewState(cacheKey);
    if (!persistedState) return;
    dispatchViewState({ type: "hydrate", state: persistedState });
  }, [cacheKey]);

  useEffect(() => {
    writeCachedDirectoryViewState(cacheKey, {
      activeScope,
      currentPage,
      pageSize,
      query,
      searchMode,
      selectedMatchId,
    });
  }, [activeScope, cacheKey, currentPage, pageSize, query, searchMode, selectedMatchId]);

  return {
    activeScope,
    currentPage,
    displayedMatches: remoteState.visibleMatches,
    exportHref,
    inferenceState: remoteState.inferenceState,
    inferenceSummary: remoteState.inferenceSummary,
    pageSize,
    pagedMatches: remoteState.visibleMatches,
    query,
    scopeCounts: remoteState.scopeCounts,
    searchMode,
    selectedMatch,
    setActiveScope: (value: NonNullable<UseBfnNetworkDirectoryStateArgs["initialScope"]>) => {
      dispatchViewState({ type: "set_active_scope", activeScope: value });
    },
    setCurrentPage: (value: number | ((value: number) => number)) => {
      dispatchViewState({
        type: "set_current_page",
        currentPage: typeof value === "function" ? value(currentPage) : value,
      });
    },
    setPageSize: (value: number) => {
      dispatchViewState({ type: "set_page_size", pageSize: value });
    },
    setQuery: (value: string) => {
      dispatchViewState({ type: "set_query", query: value });
    },
    setSearchMode: (value: NonNullable<UseBfnNetworkDirectoryStateArgs["initialSearchMode"]>) => {
      dispatchViewState({ type: "set_search_mode", searchMode: value });
    },
    setSelectedMatchId: (value: string | null) => {
      dispatchViewState({ type: "set_selected_match_id", selectedMatchId: value });
    },
    totalMatches: remoteState.totalMatches,
    totalPages: remoteState.totalPages,
    visibleMatches: remoteState.visibleMatches,
  };
}

export const useAcceleratorNetworkDirectoryState = useBfnNetworkDirectoryState;
