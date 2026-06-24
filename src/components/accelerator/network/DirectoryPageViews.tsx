"use client";

import { useState } from "react";
import type { DirectoryPageContentProps } from "./DirectoryPageViews.props";
import { DirectoryActiveQuery, DirectoryEmptyState, DirectoryMobileFilterSheet, DirectoryScopeTabs, DirectorySearchCard, DirectoryTopBar } from "./DirectoryPageChrome";
import { DirectoryDrawer } from "./DirectoryPageDrawer";
import { DirectoryDesktopTable, DirectoryMobileCards } from "./DirectoryPageResults";
import { DirectoryDesktopPagination, DirectoryMobilePagination } from "./DirectoryPaginationControls";
import { buildResultRangeLabel } from "./directory-page-helpers";
import { focusDirectoryMobileSearchInput } from "./focus-directory-mobile-search-input";

export function DirectoryPageContent({
  accessPortalSlug = null,
  accessToken = null,
  accessiblePortalSlugs = null,
  allowCrossPortalNavigation = false,
  activeScope,
  addMemberHref = null,
  backToPortalHref = null,
  branding,
  canSaveCurrentSearch,
  currentPage,
  currentSavedSearchHref,
  csvHref,
  data,
  emptyStateBody,
  emptyStateTitle,
  handoutHref,
  inferenceState,
  isCurrentSearchSaved,
  inviteToken = null,
  lockViewport = false,
  directoryDrilldownVariant = "profile_drawer",
  operatorHref = null,
  onRemoveSavedSearch,
  onSaveCurrentSearch,
  pageSize,
  pagedMatches,
  query,
  savedSearches,
  savedSearchesEnabled = false,
  scopeCounts,
  searchMode,
  selectedMatch,
  showExportAction = true,
  setActiveScope,
  setCurrentPage,
  setPageSize,
  setQuery,
  setSearchMode,
  setSelectedMatchId,
  totalMatches,
  totalPages,
  onOpenNavigation,
  showNavigationTrigger,
}: DirectoryPageContentProps) {
  const showMatchRank = activeScope === "smart" || query.trim().length > 0 || Boolean(data.sourceProfile);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const pageClassName = lockViewport ? "flex h-full min-h-0 flex-col" : "min-h-screen";
  const pageBodyClassName = lockViewport
    ? "mx-auto w-full max-w-[1080px] px-4 pb-6 pt-[14px] sm:px-6 sm:pb-10 sm:pt-6 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-hidden lg:px-7"
    : "mx-auto w-full max-w-[1080px] px-4 pb-8 pt-[14px] sm:px-6 sm:pb-20 sm:pt-6 lg:px-7";
  const currentRangeLabel = buildResultRangeLabel({
    currentPage,
    pageSize,
    total: totalMatches,
  });

  const selectedId = selectedMatch?.profile.id ?? null;

  return (
    <main className={pageClassName} style={{ background: "#FBFBFA", color: "#1B1B18" }}>
      <DirectoryTopBar
        addMemberHref={addMemberHref}
        backToPortalHref={backToPortalHref}
        branding={branding}
        csvHref={csvHref}
        handoutHref={handoutHref}
        onFocusSearch={focusDirectoryMobileSearchInput}
        onOpenNavigation={onOpenNavigation}
        operatorHref={operatorHref}
        showExportAction={showExportAction}
        showNavigationTrigger={showNavigationTrigger}
        tenantName={data.tenant.name}
      />

      <section className={pageBodyClassName}>
        <h1 className="sr-only m-0 text-[22px] font-medium tracking-[-0.018em] text-[#1B1B18] sm:not-sr-only lg:shrink-0">
          {branding.title}
        </h1>
        <p className="mb-[16px] mt-0 text-[13px] leading-[1.55] text-[#87857C] sm:mb-[22px] sm:mt-1 lg:shrink-0">
          {branding.directoryIntro}
        </p>

        <div className="lg:shrink-0">
          <DirectorySearchCard
            branding={branding}
            canSaveCurrentSearch={canSaveCurrentSearch}
            currentSavedSearchHref={currentSavedSearchHref}
            isCurrentSearchSaved={isCurrentSearchSaved}
            onSubmit={() => {
              if (query.trim()) {
                setActiveScope("smart");
              }
            }}
            onRemoveSavedSearch={onRemoveSavedSearch}
            onSaveCurrentSearch={onSaveCurrentSearch}
            query={query}
            savedSearches={savedSearches}
            savedSearchesEnabled={savedSearchesEnabled}
            searchMode={searchMode}
            setActiveScope={setActiveScope}
            setQuery={setQuery}
            setSearchMode={setSearchMode}
          />
        </div>

        <div className="lg:shrink-0">
          <DirectoryActiveQuery
            clear={() => {
              setQuery("");
              if (!data.sourceProfile) {
                setActiveScope("all");
              }
            }}
            inferenceState={inferenceState}
            query={query}
            searchMode={searchMode}
            sourceProfile={data.sourceProfile}
          />
        </div>

        <div className="lg:shrink-0">
          <DirectoryScopeTabs
            activeScope={activeScope}
            onOpenFilterSheet={() => setMobileFilterOpen(true)}
            onSelect={setActiveScope}
            scopeCounts={scopeCounts}
          />
        </div>

        {totalMatches === 0 ? (
          <DirectoryEmptyState body={emptyStateBody} title={emptyStateTitle} />
        ) : (
          <div className={lockViewport ? "lg:flex lg:min-h-0 lg:flex-1 lg:flex-col" : undefined}>
            <DirectoryDesktopTable
              accessPortalSlug={accessPortalSlug}
              accessToken={accessToken}
              accessiblePortalSlugs={accessiblePortalSlugs}
              allowCrossPortalNavigation={allowCrossPortalNavigation}
              inviteToken={inviteToken}
              matches={pagedMatches}
              onSelect={(match) => setSelectedMatchId(match.profile.id)}
              scrollBody={lockViewport}
              selectedId={selectedId}
              showMatchRank={showMatchRank}
            />

            <DirectoryMobileCards
              matches={pagedMatches}
              onSelect={(match) => setSelectedMatchId(match.profile.id)}
              showMatchRank={showMatchRank}
            />

            <DirectoryMobilePagination currentPage={currentPage} setCurrentPage={setCurrentPage} totalPages={totalPages} />
            <DirectoryDesktopPagination
              currentPage={currentPage}
              currentRangeLabel={currentRangeLabel}
              pageSize={pageSize}
              setCurrentPage={setCurrentPage}
              setPageSize={setPageSize}
              showMatchRank={showMatchRank}
              totalPages={totalPages}
            />
          </div>
        )}
      </section>

      <DirectoryDrawer
        accessPortalSlug={accessPortalSlug}
        accessToken={accessToken}
        accessiblePortalSlugs={accessiblePortalSlugs}
        allowCrossPortalNavigation={allowCrossPortalNavigation}
        branding={branding}
        close={() => setSelectedMatchId(null)}
        drilldownVariant={directoryDrilldownVariant}
        inviteToken={inviteToken}
        match={selectedMatch}
        open={selectedMatch !== null}
      />
      <DirectoryMobileFilterSheet
        close={() => setMobileFilterOpen(false)}
        open={mobileFilterOpen}
      />
    </main>
  );
}
