"use client";

import { useEffect, useMemo } from "react";
import { buildAcceleratorDirectoryHandoutHref } from "@/lib/accelerator/network-directory/handout-export";
import {
  buildDirectorySavedSearchHref,
  canSaveDirectorySearch,
  upsertDirectorySavedSearch,
} from "@/lib/accelerator/network-directory/saved-searches";
import { buildAcceleratorAiHighlightCssVariables } from "@/lib/accelerator/ai-highlight";
import { getPathwaiCssVariables } from "@/lib/design-system/pathwai";
import { resolveNetworkDirectoryBranding } from "./directory-branding";
import {
  DEFAULT_ACCELERATOR_DIRECTORY_TRANSPORT,
} from "./directory-client";
import type { AcceleratorNetworkDirectoryProps } from "./BfnNetworkDirectory.props";
import { DirectoryPageContent } from "./DirectoryPageViews";
import { useTenantDirectorySavedSearches } from "./useTenantDirectorySavedSearches";
import { useBfnNetworkDirectoryState } from "./useBfnNetworkDirectoryState";

export function AcceleratorNetworkDirectory({
  accessPortalSlug = null,
  accessToken = null,
  accessiblePortalSlugs = null,
  allowCrossPortalNavigation = false,
  backToPortalHref = null,
  baseHref,
  campaignsHref = null,
  data,
  deferInitialSmartResults = false,
  initialMatches,
  initialQuery = "",
  initialScope = null,
  initialScopeCounts,
  initialSearchMode = null,
  initialTotalMatches,
  initialTotalPages,
  inviteToken = null,
  lockViewport = false,
  directoryDrilldownVariant = "profile_drawer",
  directoryAccessMode = "public",
  operatorHref = null,
  settingsHref = null,
  showExportAction = true,
  showSurfaceNav = true,
  transport = DEFAULT_ACCELERATOR_DIRECTORY_TRANSPORT,
}: AcceleratorNetworkDirectoryProps) {
  const branding = resolveNetworkDirectoryBranding(data.tenant);
  const showOperatorActions = Boolean(campaignsHref || settingsHref || !showSurfaceNav);
  const savedSearchesEnabled = !showSurfaceNav;
  const addMemberHref = showOperatorActions
    ? (data.tenant.publicRouteStyle === "default_host"
      ? "/founder-intake"
      : `/${data.tenant.slug}/founder-intake`)
    : null;
  const resolvedBaseHref = baseHref ?? (
    data.tenant.publicRouteStyle === "default_host"
      ? "/directory"
      : `/${data.tenant.slug}/directory`
  );
  const fallbackTotalProfiles = data.stats?.totalProfiles ?? data.profiles.length;
  const resolvedInitialTotalMatches = initialTotalMatches ?? initialMatches?.length ?? fallbackTotalProfiles;
  const resolvedInitialScopeCounts = initialScopeCounts ?? data.stats?.scopeCounts ?? {
    all: resolvedInitialTotalMatches,
    pilot: 0,
    recent: 0,
    smart: resolvedInitialTotalMatches,
  };
  const state = useBfnNetworkDirectoryState({
    accessPortalSlug,
    accessToken,
    data,
    deferInitialSmartResults,
    initialMatches,
    initialQuery,
    initialScope,
    initialScopeCounts: resolvedInitialScopeCounts,
    initialSearchMode,
    initialTotalMatches: resolvedInitialTotalMatches,
    initialTotalPages: initialTotalPages ?? 1,
    inviteToken,
    transport,
  });
  const {
    removeSavedSearch,
    savedSearches,
    setSavedSearches,
  } = useTenantDirectorySavedSearches({
    enabled: savedSearchesEnabled,
    tenantSlug: data.tenant.slug,
  });
  const currentSavedSearchHref = buildDirectorySavedSearchHref({
    basePath: resolvedBaseHref,
    accessPortalSlug,
    token: accessToken,
    invite: inviteToken,
    fromSlug: data.sourceProfile?.slug ?? null,
    query: state.query,
    scope: state.activeScope,
    searchMode: state.searchMode,
  });
  const canSaveCurrentSearch = canSaveDirectorySearch({
    query: state.query,
    scope: state.activeScope,
    searchMode: state.searchMode,
  });
  const handoutHref = useMemo(
    () => buildAcceleratorDirectoryHandoutHref({
      accessPortalSlug,
      accessToken,
      fromSlug: data.sourceProfile?.slug ?? null,
      inviteToken,
      query: state.query,
      scope: state.activeScope,
      searchMode: state.searchMode,
      tenantSlug: data.tenant.slug,
    }),
    [
      accessPortalSlug,
      accessToken,
      data.sourceProfile?.slug,
      data.tenant.slug,
      inviteToken,
      state.activeScope,
      state.query,
      state.searchMode,
    ],
  );
  const isCurrentSearchSaved = savedSearches.some((search) => search.href === currentSavedSearchHref);

  useEffect(() => {
    const currentPath = `${window.location.pathname}${window.location.search}`;
    if (currentPath !== currentSavedSearchHref) {
      window.history.replaceState(window.history.state, "", currentSavedSearchHref);
    }
  }, [currentSavedSearchHref]);

  return (
    <div
      className={lockViewport ? "flex h-full min-h-0 flex-col" : undefined}
      style={{
        ...getPathwaiCssVariables(branding.theme),
        ...buildAcceleratorAiHighlightCssVariables(branding.aiHighlight),
        background: "#ffffff",
      }}
      data-surface-nav={showSurfaceNav ? "visible" : "hidden"}
      data-base-href={resolvedBaseHref}
      data-directory-access-mode={directoryAccessMode}
    >
      <DirectoryPageContent
        accessPortalSlug={accessPortalSlug}
        accessToken={accessToken}
        accessiblePortalSlugs={accessiblePortalSlugs}
        allowCrossPortalNavigation={allowCrossPortalNavigation}
        activeScope={state.activeScope}
        addMemberHref={addMemberHref}
        backToPortalHref={backToPortalHref}
        branding={branding}
        currentPage={state.currentPage}
        data={data}
        emptyStateBody={branding.emptyStateBody}
        emptyStateTitle={branding.emptyStateTitle}
        csvHref={state.exportHref}
        handoutHref={handoutHref}
        inferenceState={state.inferenceState}
        inviteToken={inviteToken}
        lockViewport={lockViewport}
        directoryDrilldownVariant={directoryDrilldownVariant}
        pageSize={state.pageSize}
        pagedMatches={state.pagedMatches}
        query={state.query}
        currentSavedSearchHref={currentSavedSearchHref}
        canSaveCurrentSearch={canSaveCurrentSearch}
        isCurrentSearchSaved={isCurrentSearchSaved}
        onRemoveSavedSearch={removeSavedSearch}
        onSaveCurrentSearch={() => {
          if (!savedSearchesEnabled || !canSaveCurrentSearch) return;
          setSavedSearches(upsertDirectorySavedSearch({
            basePath: resolvedBaseHref,
            accessPortalSlug,
            token: accessToken,
            invite: inviteToken,
            currentSearches: savedSearches,
            fromSlug: data.sourceProfile?.slug ?? null,
            fromStartupName: data.sourceProfile?.startupName ?? null,
            query: state.query,
            scope: state.activeScope,
            searchMode: state.searchMode,
          }));
        }}
        scopeCounts={state.scopeCounts}
        savedSearches={savedSearches}
        savedSearchesEnabled={savedSearchesEnabled}
        searchMode={state.searchMode}
        selectedMatch={state.selectedMatch}
        operatorHref={operatorHref}
        showExportAction={showExportAction}
        setActiveScope={state.setActiveScope}
        setCurrentPage={state.setCurrentPage}
        setPageSize={state.setPageSize}
        setQuery={state.setQuery}
        setSearchMode={state.setSearchMode}
        setSelectedMatchId={state.setSelectedMatchId}
        totalMatches={state.totalMatches}
        totalPages={state.totalPages}
      />
    </div>
    );
}

export const BfnNetworkDirectory = AcceleratorNetworkDirectory;
export type { AcceleratorNetworkDirectoryProps };
