"use client";

import {
  startTransition,
  use,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from "react";
import { usePathname } from "next/navigation";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import {
  buildWorkspaceTableState,
} from "@/lib/accelerator/workspace-table-primitives";
import type { AcceleratorResultsWorkspace as AcceleratorResultsWorkspaceData } from "@/lib/accelerator/results-workspace";
import type { ResultsExportRuntimeConfig } from "@/lib/documents/provider-runtime-types";
import { ResultsExportDrawer } from "./ResultsExportDrawer";
import { ResultsExportDropdown } from "./ResultsExportDropdown";
import { ResultsRequestUpdateDrawer } from "./ResultsRequestUpdateDrawer";
import { ResultsRequestUpdateDropdown } from "./ResultsRequestUpdateDropdown";
import {
  buildResultsExportPayload,
  readResultsExportProviderLabel,
} from "./results-export-ui";
import { ResultsWorkspaceActivityRail } from "./ResultsWorkspaceActivityRail";
import { ResultsWorkspaceAskWidget } from "./ResultsWorkspaceAskWidget";
import { ResultsWorkspaceBrowsePane } from "./ResultsWorkspaceBrowsePane";
import {
  buildResultsExportCandidates,
  buildResultsExportSeedSelection,
  readResultsExportSourceViewLabel,
} from "./results-export-selection";
import { ResultsWorkspaceHeader } from "./ResultsWorkspaceHeader";
import type { ResultsWorkspaceUiConfig } from "./results-ui";
import {
  buildOperatorSurfaceData,
  parseTimeMs,
  type TableView,
} from "./results-workspace-model";
import {
  readDirectoryMatchSearchParts,
  readResultRowSearchParts,
} from "./results-workspace-search";
import { ResultsWorkspaceSummaryCards } from "./ResultsWorkspaceSummaryCards";
import { useResultsRequestUpdate } from "./useResultsRequestUpdate";

function useResultsWorkspace(args: {
  workspace?: AcceleratorResultsWorkspaceData;
  workspacePromise?: Promise<AcceleratorResultsWorkspaceData>;
}) {
  if (args.workspacePromise) return use(args.workspacePromise);
  if (args.workspace) return args.workspace;
  throw new Error("AcceleratorResultsWorkspace requires either workspace or workspacePromise.");
}

export function AcceleratorResultsWorkspace({
  exportRuntimeConfig,
  uiConfig,
  workspace,
  workspacePromise,
}: {
  exportRuntimeConfig: ResultsExportRuntimeConfig;
  uiConfig: ResultsWorkspaceUiConfig;
  workspace?: AcceleratorResultsWorkspaceData;
  workspacePromise?: Promise<AcceleratorResultsWorkspaceData>;
}) {
  const resolvedWorkspace = useResultsWorkspace({ workspace, workspacePromise });
  const pathname = usePathname();
  const [activeView, setActiveView] = useState<TableView>("results");
  const [railCollapsed, setRailCollapsed] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDirectoryId, setSelectedDirectoryId] = useState<string | null>(null);
  const [selectedResultId, setSelectedResultId] = useState<string | null>(null);
  const [showAllRows, setShowAllRows] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [exportDrawerOpen, setExportDrawerOpen] = useState(false);
  const [exportGenerating, setExportGenerating] = useState(false);
  const [exportProvider, setExportProvider] = useState<"claude" | "manus" | null>(null);
  const [exportSelectedIds, setExportSelectedIds] = useState<Set<string>>(new Set());
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const tenantSlug = useMemo(() => pathname.split("/").filter(Boolean)[0] ?? "", [pathname]);
  const workspacePaths = useMemo(() => (tenantSlug ? buildAcceleratorWorkspacePaths(tenantSlug) : null), [tenantSlug]);
  const referenceNowMs = useMemo(() => parseTimeMs(resolvedWorkspace.generatedAt) ?? 0, [resolvedWorkspace.generatedAt]);
  const derived = useMemo(() => buildOperatorSurfaceData(resolvedWorkspace, referenceNowMs), [referenceNowMs, resolvedWorkspace]);

  const resultTableState = useMemo(() => buildWorkspaceTableState({
    limit: 7,
    readId: (row) => row.id,
    readSearchParts: readResultRowSearchParts,
    rows: derived.resultRows,
    searchQuery: deferredSearchQuery,
    selectedId: selectedResultId,
    showAll: showAllRows,
  }), [deferredSearchQuery, derived.resultRows, selectedResultId, showAllRows]);
  const directoryTableState = useMemo(() => buildWorkspaceTableState({
    limit: 7,
    readId: (match) => match.profile.id,
    readSearchParts: readDirectoryMatchSearchParts,
    rows: derived.directoryMatches,
    searchQuery: deferredSearchQuery,
    selectedId: selectedDirectoryId,
    showAll: showAllRows,
  }), [deferredSearchQuery, derived.directoryMatches, selectedDirectoryId, showAllRows]);
  const filteredResultRows = resultTableState.filteredRows;
  const filteredDirectoryMatches = directoryTableState.filteredRows;
  const visibleResultRows = resultTableState.visibleRows;
  const visibleDirectoryMatches = directoryTableState.visibleRows;
  const activeSelectedResultId = resultTableState.selectedId;
  const activeSelectedDirectoryId = directoryTableState.selectedId;
  const exportCandidates = useMemo(() => buildResultsExportCandidates({
    activeView,
    directoryMatches: filteredDirectoryMatches,
    resultRows: filteredResultRows,
  }), [activeView, filteredDirectoryMatches, filteredResultRows]);
  const showToast = (message: string) => setToastMessage(message);
  const {
    activeRequest,
    candidates: requestCandidates,
    draft: requestDraft,
    drawerOpen: requestDrawerOpen,
    handleRequestSelect,
    handleSendRequest,
    options: requestOptions,
    selectedIds: requestSelectedIds,
    sending: requestSending,
    setDraft: setRequestDraft,
    setDrawerOpen: setRequestDrawerOpen,
    setSelectedIds: setRequestSelectedIds,
  } = useResultsRequestUpdate({
    activeSelectedDirectoryId,
    activeSelectedResultId,
    activeView,
    directoryMatches: filteredDirectoryMatches,
    onShowToast: showToast,
    resultRows: filteredResultRows,
    tenantSlug,
  });
  const highlightedDirectoryIds = exportDrawerOpen
    ? exportSelectedIds
    : requestDrawerOpen
      ? requestSelectedIds
      : null;

  useEffect(() => {
    if (!toastMessage) return;
    const timeout = window.setTimeout(() => setToastMessage(null), 2200);
    return () => window.clearTimeout(timeout);
  }, [toastMessage]);

  const handleExportSelection = ({
    provider,
  }: {
    documentLabel: string;
    provider: "claude" | "manus";
    providerLabel: string;
  }) => {
    setExportProvider(provider);
    setExportSelectedIds(buildResultsExportSeedSelection({
      activeSelectedDirectoryId,
      activeSelectedResultId,
      activeView,
      directoryMatches: filteredDirectoryMatches,
      resultRows: filteredResultRows,
    }));
    setExportDrawerOpen(true);
  };

  const handleGenerateDocuments = async (selectedIds: string[]) => {
    if (!tenantSlug || !exportProvider || selectedIds.length === 0) return;
    setExportGenerating(true);

    try {
      const response = await fetch("/api/accelerator/results/export", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(buildResultsExportPayload({
          portalIds: selectedIds,
          provider: exportProvider,
          sourceView: activeView,
          tenantSlug,
        })),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(typeof payload?.error === "string" ? payload.error : "Export failed.");
      }

      const blob = await response.blob();
      triggerDocumentDownload(blob, readAttachmentFilename(response.headers.get("content-disposition")));
      setExportDrawerOpen(false);
      showToast("BFN founder flyer downloaded");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Export failed.");
    } finally {
      setExportGenerating(false);
    }
  };

  return (
    <div className="min-h-full bg-[#FBFBFA]" style={T.page as CSSProperties}>
      <ResultsWorkspaceHeader
        operatorSurfaceLabel={uiConfig.operatorSurfaceLabel}
        operatorSurfaceTitle={uiConfig.operatorSurfaceTitle}
        railCollapsed={railCollapsed}
        requestUpdateControl={(
          <ResultsRequestUpdateDropdown
            onSelectRequest={handleRequestSelect}
            options={requestOptions}
          />
        )}
        onRailToggle={() => setRailCollapsed((current) => !current)}
      />

      <div className="relative">
        <div className="px-7 py-6 pb-24">
          <div className="mx-auto flex w-full min-w-0 max-w-[1080px] flex-col gap-6">
            <ResultsWorkspaceSummaryCards derived={derived} />
            <ResultsWorkspaceBrowsePane
              activeSelectedDirectoryId={activeSelectedDirectoryId}
              activeSelectedResultId={activeSelectedResultId}
              activeView={activeView}
              derived={derived}
              filteredDirectoryMatches={filteredDirectoryMatches}
              filteredResultRows={filteredResultRows}
              highlightedDirectoryIds={highlightedDirectoryIds}
              referenceNowMs={referenceNowMs}
              searchQuery={searchQuery}
              showAllRows={showAllRows}
              uiConfig={uiConfig}
              visibleDirectoryMatches={visibleDirectoryMatches}
              visibleResultRows={visibleResultRows}
              onSearchQueryChange={(value) => {
                setSearchQuery(value);
                setShowAllRows(false);
              }}
              onSelectDirectoryId={setSelectedDirectoryId}
              onSelectResultId={setSelectedResultId}
              onSetActiveView={(view) => startTransition(() => {
                setActiveView(view);
                setShowAllRows(false);
              })}
              onShowAllRowsToggle={() => setShowAllRows((current) => !current)}
              onShowToast={showToast}
            />
          </div>
        </div>

        <ResultsWorkspaceActivityRail
          derived={derived}
          railCollapsed={railCollapsed}
          referenceNowMs={referenceNowMs}
          onShowToast={showToast}
        />
      </div>

      <ResultsExportDrawer
        activeDocumentLabel="BFN one-page flyer PDF"
        activeProviderLabel={exportProvider ? readResultsExportProviderLabel(exportProvider) : "Provider"}
        candidates={exportCandidates}
        generating={exportGenerating}
        open={exportDrawerOpen}
        selectedIds={exportSelectedIds}
        sourceViewLabel={readResultsExportSourceViewLabel(activeView)}
        onClose={() => setExportDrawerOpen(false)}
        onGenerate={handleGenerateDocuments}
        onSelectedIdsChange={setExportSelectedIds}
      />
      <ResultsRequestUpdateDrawer
        activeRequest={activeRequest}
        candidates={requestCandidates}
        draft={requestDraft}
        open={requestDrawerOpen}
        selectedIds={requestSelectedIds}
        sending={requestSending}
        onClose={() => setRequestDrawerOpen(false)}
        onDraftChange={setRequestDraft}
        onSelectedIdsChange={setRequestSelectedIds}
        onSend={handleSendRequest}
      />

      <ResultsWorkspaceAskWidget
        askHref={workspacePaths?.ask ?? null}
        exportControl={(
          <ResultsExportDropdown
            onSelectDocument={handleExportSelection}
            runtimeConfig={exportRuntimeConfig}
            side="top"
            sideOffset={10}
          />
        )}
        founderCount={derived.founderCount}
        railCollapsed={railCollapsed}
        submissionCount={derived.submissionCount}
        suggestedPrompts={derived.suggestedPrompts}
        tenantSlug={tenantSlug}
        toastMessage={toastMessage}
      />
    </div>
  );
}

function readAttachmentFilename(value: string | null) {
  const match = value?.match(/filename=\"?([^";]+)\"?/i);
  return match?.[1] ?? "bfn-founder-flyer.pdf";
}

function triggerDocumentDownload(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.URL.revokeObjectURL(url);
}
