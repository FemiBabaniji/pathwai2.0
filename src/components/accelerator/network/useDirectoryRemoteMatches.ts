"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import type { DirectoryScopeCounts } from "@/lib/accelerator/network-directory/results";
import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import {
  DEFAULT_ACCELERATOR_DIRECTORY_TRANSPORT,
  inferAcceleratorDirectoryMatches,
} from "./directory-client";
import { readDirectoryInferenceCache, writeDirectoryInferenceCache } from "./directory-inference-cache";
import { readInferenceState, normalizeDirectoryInferencePayload } from "./directory-inference-state";
import { buildDirectoryRequestKey } from "./directory-view-state-cache";
import type { UseDirectoryRemoteMatchesArgs } from "./useDirectoryRemoteMatches.types";
import type { DirectoryInferenceState } from "./directory-page-helpers";

export function useDirectoryRemoteMatches(args: UseDirectoryRemoteMatchesArgs) {
  const transport = args.args.transport ?? DEFAULT_ACCELERATOR_DIRECTORY_TRANSPORT;
  const [visibleMatches, setVisibleMatches] = useState<AcceleratorNetworkDirectoryMatch[]>(
    args.args.initialMatches ?? [],
  );
  const [inferenceState, setInferenceState] = useState<DirectoryInferenceState>(
    args.shouldUpgradeInitialSmartResults
      ? "loading"
      : (args.hasInitialContext ? "rules" : "idle"),
  );
  const [inferenceSummary, setInferenceSummary] = useState<string | null>(null);
  const [scopeCounts, setScopeCounts] = useState<DirectoryScopeCounts>(args.args.initialScopeCounts);
  const [totalMatches, setTotalMatches] = useState(args.args.initialTotalMatches);
  const [totalPages, setTotalPages] = useState(args.args.initialTotalPages);
  const lastRequestedQueryRef = useRef((args.args.initialQuery ?? "").trim());
  const initialRequestKeyRef = useRef(args.initialRequestKey);

  useEffect(() => {
    initialRequestKeyRef.current = args.initialRequestKey;
  }, [args.initialRequestKey]);

  useEffect(() => {
    if (!args.initialRequestKey) return;
    writeDirectoryInferenceCache(args.initialRequestKey, {
      matches: args.args.initialMatches ?? [],
      mode: "rules",
      scopeCounts: args.args.initialScopeCounts,
      summary: null,
      totalMatches: args.args.initialTotalMatches,
      totalPages: args.args.initialTotalPages,
    });
  }, [
    args.args.initialMatches,
    args.args.initialScopeCounts,
    args.args.initialTotalMatches,
    args.args.initialTotalPages,
    args.initialRequestKey,
  ]);

  useEffect(() => {
    const requestKey = buildDirectoryRequestKey({
      tenantSlug: args.args.data.tenant.slug,
      fromSlug: args.args.data.sourceProfile?.slug ?? null,
      accessPortalSlug: args.args.accessPortalSlug,
      accessToken: args.args.accessToken,
      inviteToken: args.args.inviteToken,
      query: args.deferredQuery,
      searchMode: args.searchMode,
      activeScope: args.activeScope,
      currentPage: args.currentPage,
      pageSize: args.pageSize,
    });
    if (requestKey === initialRequestKeyRef.current) {
      initialRequestKeyRef.current = "";
      return;
    }

    const sourceProfileExists = Boolean(args.args.data.sourceProfile);
    const cachedPayload = readDirectoryInferenceCache(requestKey);
    if (cachedPayload) {
      startTransition(() => {
        setVisibleMatches(cachedPayload.matches);
        setScopeCounts(cachedPayload.scopeCounts);
        setTotalMatches(cachedPayload.totalMatches);
        setTotalPages(cachedPayload.totalPages);
        setInferenceState(readInferenceState({
          mode: cachedPayload.mode,
          query: args.deferredQuery.trim(),
          sourceProfileExists,
        }));
        setInferenceSummary(cachedPayload.mode === "ai" ? cachedPayload.summary : null);
      });
      return;
    }

    const trimmedQuery = args.deferredQuery.trim();
    const requestDelayMs = lastRequestedQueryRef.current !== trimmedQuery ? 280 : 0;
    lastRequestedQueryRef.current = trimmedQuery;
    const pendingInferenceState: DirectoryInferenceState = trimmedQuery.length > 0
      ? "loading"
      : readInferenceState({ mode: "rules", query: trimmedQuery, sourceProfileExists });

    setInferenceState(pendingInferenceState);
    setInferenceSummary(null);

    let isCancelled = false;
    const abortController = new AbortController();
    const timeout = window.setTimeout(() => {
      void (async () => {
        try {
          const { payload, response } = await inferAcceleratorDirectoryMatches({
            accessPortalSlug: args.args.accessPortalSlug,
            accessToken: args.args.accessToken,
            activeScope: args.activeScope,
            currentPage: args.currentPage,
            fromSlug: args.args.data.sourceProfile?.slug ?? null,
            inviteToken: args.args.inviteToken,
            pageSize: args.pageSize,
            query: trimmedQuery,
            searchMode: args.searchMode,
            signal: abortController.signal,
            tenantSlug: args.args.data.tenant.slug,
            transport,
          });
          if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
              if (isCancelled) return;
              setInferenceState(readInferenceState({
                mode: "rules",
                query: trimmedQuery,
                sourceProfileExists,
              }));
              setInferenceSummary(null);
              return;
            }
            throw new Error("Failed to load directory matches.");
          }
          if (!payload || isCancelled) return;

          const normalizedPayload = normalizeDirectoryInferencePayload({
            fallbackScopeCounts: args.args.initialScopeCounts,
            payload,
          });
          writeDirectoryInferenceCache(requestKey, normalizedPayload);
          startTransition(() => {
            setVisibleMatches(normalizedPayload.matches);
            setScopeCounts(normalizedPayload.scopeCounts);
            setTotalMatches(normalizedPayload.totalMatches);
            setTotalPages(normalizedPayload.totalPages);
            setInferenceState(readInferenceState({
              mode: normalizedPayload.mode,
              query: trimmedQuery,
              sourceProfileExists,
            }));
            setInferenceSummary(normalizedPayload.mode === "ai" ? normalizedPayload.summary : null);
          });
        } catch (error) {
          if (isCancelled) return;
          if (error instanceof DOMException && error.name === "AbortError") return;
          if (process.env.NODE_ENV !== "production") {
            console.warn("[bfn-network-directory] match refresh unavailable", error);
          }
          setInferenceState(readInferenceState({
            mode: "rules",
            query: trimmedQuery,
            sourceProfileExists,
          }));
          setInferenceSummary(null);
        }
      })();
    }, requestDelayMs);

    return () => {
      isCancelled = true;
      window.clearTimeout(timeout);
      abortController.abort();
    };
  }, [
    args.activeScope,
    args.args.accessPortalSlug,
    args.args.accessToken,
    args.args.data.sourceProfile,
    args.args.data.tenant.slug,
    args.args.initialScopeCounts,
    args.args.inviteToken,
    args.currentPage,
    args.deferredQuery,
    args.pageSize,
    args.searchMode,
    transport,
  ]);

  return {
    inferenceState,
    inferenceSummary,
    scopeCounts,
    totalMatches,
    totalPages,
    visibleMatches,
  };
}
