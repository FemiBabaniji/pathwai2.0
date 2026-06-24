"use client";

import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import type { DirectoryInferenceResponse } from "./directory-page-helpers";
import type { DirectoryScopeCounts } from "@/lib/accelerator/network-directory/results";

export type DirectoryInferenceCachePayload = {
  matches: AcceleratorNetworkDirectoryMatch[];
  mode: DirectoryInferenceResponse["mode"];
  scopeCounts: DirectoryScopeCounts;
  summary: string | null;
  totalMatches: number;
  totalPages: number;
};

const DIRECTORY_INFERENCE_RESULT_CACHE = new Map<string, DirectoryInferenceCachePayload>();
const DIRECTORY_INFERENCE_STORAGE_PREFIX = "accelerator-directory-results:";
const DIRECTORY_INFERENCE_STORAGE_INDEX_KEY = "accelerator-directory-results:index";
const MAX_PERSISTED_DIRECTORY_INFERENCE_ENTRIES = 18;

function buildDirectoryInferenceStorageKey(requestKey: string) {
  return `${DIRECTORY_INFERENCE_STORAGE_PREFIX}${encodeURIComponent(requestKey)}`;
}

function readPersistedDirectoryInferenceIndex() {
  if (typeof window === "undefined") {
    return [] as string[];
  }

  try {
    const raw = window.sessionStorage.getItem(DIRECTORY_INFERENCE_STORAGE_INDEX_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((entry) => typeof entry === "string") : [];
  } catch {
    return [];
  }
}

function writePersistedDirectoryInferenceIndex(requestKeys: readonly string[]) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.setItem(
      DIRECTORY_INFERENCE_STORAGE_INDEX_KEY,
      JSON.stringify(requestKeys),
    );
  } catch {
    // Best effort only.
  }
}

function touchPersistedDirectoryInferenceKey(requestKey: string) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const nextIndex = [requestKey, ...readPersistedDirectoryInferenceIndex().filter((entry) => entry !== requestKey)];
    const trimmedIndex = nextIndex.slice(0, MAX_PERSISTED_DIRECTORY_INFERENCE_ENTRIES);
    const evictedKeys = nextIndex.slice(MAX_PERSISTED_DIRECTORY_INFERENCE_ENTRIES);

    for (const key of evictedKeys) {
      DIRECTORY_INFERENCE_RESULT_CACHE.delete(key);
      window.sessionStorage.removeItem(buildDirectoryInferenceStorageKey(key));
    }

    writePersistedDirectoryInferenceIndex(trimmedIndex);
  } catch {
    // Best effort only.
  }
}

export function readDirectoryInferenceCache(requestKey: string) {
  const cached = DIRECTORY_INFERENCE_RESULT_CACHE.get(requestKey);
  if (cached) {
    return cached;
  }

  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.sessionStorage.getItem(buildDirectoryInferenceStorageKey(requestKey));
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as DirectoryInferenceCachePayload;
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.matches)) {
      return null;
    }

    DIRECTORY_INFERENCE_RESULT_CACHE.set(requestKey, parsed);
    touchPersistedDirectoryInferenceKey(requestKey);
    return parsed;
  } catch {
    return null;
  }
}

export function writeDirectoryInferenceCache(requestKey: string, payload: DirectoryInferenceCachePayload) {
  DIRECTORY_INFERENCE_RESULT_CACHE.set(requestKey, payload);
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.setItem(
      buildDirectoryInferenceStorageKey(requestKey),
      JSON.stringify(payload),
    );
    touchPersistedDirectoryInferenceKey(requestKey);
  } catch {
    // Best effort only.
  }
}
