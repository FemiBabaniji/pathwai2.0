"use client";

import type { DirectoryInferenceResponse, DirectoryInferenceState } from "./directory-page-helpers";
import type { DirectoryInferenceCachePayload } from "./directory-inference-cache";
import type { DirectoryScopeCounts } from "@/lib/accelerator/network-directory/results";

export function readInferenceState(args: {
  mode: DirectoryInferenceResponse["mode"];
  query: string;
  sourceProfileExists: boolean;
}): DirectoryInferenceState {
  if (args.mode === "ai") return "ai";
  if (args.query.trim().length > 0 || args.sourceProfileExists) return "rules";
  return "idle";
}

export function normalizeDirectoryInferencePayload(args: {
  fallbackScopeCounts: DirectoryScopeCounts;
  payload: DirectoryInferenceResponse;
}): DirectoryInferenceCachePayload {
  return {
    matches: Array.isArray(args.payload.matches) ? args.payload.matches : [],
    mode: args.payload.mode,
    scopeCounts: args.payload.scopeCounts ?? args.fallbackScopeCounts,
    summary: typeof args.payload.summary === "string" ? args.payload.summary : null,
    totalMatches: typeof args.payload.totalMatches === "number" ? args.payload.totalMatches : 0,
    totalPages: typeof args.payload.totalPages === "number" ? args.payload.totalPages : 1,
  };
}
