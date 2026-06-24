"use client";

import { useEffect, useState } from "react";
import {
  buildDirectorySavedSearchStorageKey,
  DIRECTORY_SAVED_SEARCHES_EVENT,
  readDirectorySavedSearchesFromStorage,
  type AcceleratorDirectorySavedSearch,
  writeDirectorySavedSearchesToStorage,
} from "@/lib/accelerator/network-directory/saved-searches";
import {
  readCachedDirectorySavedSearches,
  writeCachedDirectorySavedSearches,
} from "@/lib/accelerator/workspace-client-cache";

let savedSearchCacheHydrated = false;

function areSavedSearchesEqual(
  left: readonly AcceleratorDirectorySavedSearch[],
  right: readonly AcceleratorDirectorySavedSearch[],
) {
  if (left.length !== right.length) return false;
  return left.every((entry, index) => {
    const candidate = right[index];
    return candidate
      && candidate.id === entry.id
      && candidate.href === entry.href
      && candidate.label === entry.label
      && candidate.query === entry.query
      && candidate.scope === entry.scope
      && candidate.searchMode === entry.searchMode
      && candidate.createdAt === entry.createdAt;
  });
}

export function useTenantDirectorySavedSearches(args: {
  enabled?: boolean;
  tenantSlug: string;
}) {
  const enabled = args.enabled ?? true;
  const normalizedTenantSlug = args.tenantSlug.trim().toLowerCase();
  const [savedSearchesState, setSavedSearchesState] = useState<AcceleratorDirectorySavedSearch[]>(() => {
    if (!enabled) {
      return [];
    }

    if (!savedSearchCacheHydrated) {
      return [];
    }

    return [...(
      readCachedDirectorySavedSearches(normalizedTenantSlug)
      ?? readDirectorySavedSearchesFromStorage(normalizedTenantSlug)
    )];
  });

  useEffect(() => {
    if (!enabled) return undefined;

    const loadSavedSearches = () => {
      const nextSearches = readDirectorySavedSearchesFromStorage(normalizedTenantSlug);
      savedSearchCacheHydrated = true;
      writeCachedDirectorySavedSearches(normalizedTenantSlug, nextSearches);
      setSavedSearchesState((current) => (
        areSavedSearchesEqual(current, nextSearches) ? current : nextSearches
      ));
    };

    queueMicrotask(loadSavedSearches);

    function onSavedSearchesUpdated(event: Event) {
      const detail = (event as CustomEvent<{ tenantSlug?: string }>).detail;
      if (detail?.tenantSlug && detail.tenantSlug !== normalizedTenantSlug) return;
      queueMicrotask(loadSavedSearches);
    }

    function onStorage(event: StorageEvent) {
      if (event.key !== buildDirectorySavedSearchStorageKey(normalizedTenantSlug)) return;
      queueMicrotask(loadSavedSearches);
    }

    window.addEventListener(DIRECTORY_SAVED_SEARCHES_EVENT, onSavedSearchesUpdated as EventListener);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(DIRECTORY_SAVED_SEARCHES_EVENT, onSavedSearchesUpdated as EventListener);
      window.removeEventListener("storage", onStorage);
    };
  }, [enabled, normalizedTenantSlug]);

  return {
    removeSavedSearch: (id: string) => {
      if (!enabled) return;
      setSavedSearchesState((current) => {
        const next = current.filter((search) => search.id !== id);
        writeDirectorySavedSearchesToStorage(args.tenantSlug, next);
        writeCachedDirectorySavedSearches(normalizedTenantSlug, next);
        return next;
      });
    },
    savedSearches: enabled ? savedSearchesState : [],
    setSavedSearches: (searches: readonly AcceleratorDirectorySavedSearch[]) => {
      if (!enabled) return;
      const nextSearches = [...searches];
      writeDirectorySavedSearchesToStorage(args.tenantSlug, nextSearches);
      writeCachedDirectorySavedSearches(normalizedTenantSlug, nextSearches);
      setSavedSearchesState(nextSearches);
    },
  };
}
