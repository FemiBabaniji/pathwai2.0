"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import type { DocumentCanvasGroupEntry, DocumentCanvasItemEntry } from "@/lib/accelerator/documents/document-group-blocks";
import type { DocumentsExplorerFilterId, DocumentsExplorerItem, DocumentsExplorerModel, DocumentsRenderEntry } from "@/lib/accelerator/portfolio/render-model";
import { buildDocumentsExplorerModelFromItems } from "@/lib/accelerator/portfolio/render-model";
import type { PortalControllerContext } from "@/lib/controller/types";
import { useWidgetLibraryDemoEditing } from "@/components/accelerator/shell/WidgetLibraryDemoEditingContext";
import { usePortalControllerDispatch } from "@/components/accelerator/shell/usePortalControllerDispatch";
import { buildDocumentsItemSignature, filterExplorerGroups } from "./explorer-helpers";
import { DocumentsExplorerGrid } from "./DocumentsExplorerGrid";
import { DocumentsWorkspaceCanvas } from "./DocumentsWorkspaceCanvas";
import { DocumentsCommandBar } from "./primitives/DocumentsCommandBar";
import { DocumentGroupDetails } from "./primitives/DocumentGroupDetails";
import { DocumentSelectionDetails } from "./primitives/DocumentSelectionDetails";
import { DocumentsToolbar } from "./primitives/DocumentsToolbar";
import { DocumentsUploadSurface } from "./primitives/DocumentsUploadSurface";
import { useDocumentBlockActions } from "./useDocumentBlockActions";
import { useDocumentGroupBlocks } from "./useDocumentGroupBlocks";
import { DOCUMENT_SURFACE, type ExplorerLayout } from "./surface";

export function DocumentsExplorerController({
  items,
  explorer: initialExplorer,
  controllerContext,
  enableUploads,
  headerLead,
  layout,
  itemSignature,
  headerActions,
  onItemOpen,
  linkTarget,
  downloadLinks,
}: {
  items: ReadonlyArray<DocumentsRenderEntry["defaultState"]["items"][number]>;
  explorer: DocumentsExplorerModel;
  controllerContext?: PortalControllerContext | null;
  enableUploads: boolean;
  headerLead: ReactNode;
  layout: ExplorerLayout;
  itemSignature: string;
  headerActions: ReactNode;
  onItemOpen: ((item: DocumentsExplorerItem) => void) | null;
  linkTarget: "_blank" | "_self";
  downloadLinks: boolean;
}) {
  const demoEditing = useWidgetLibraryDemoEditing();
  const { dispatchInteraction } = usePortalControllerDispatch(controllerContext);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<DocumentsExplorerFilterId>(initialExplorer.filterOptions[0]?.id ?? "all");
  const [isDragActive, setIsDragActive] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const {
    acceptedFileTypes,
    canFounderDeletes,
    canLocalTestUploads,
    canUpload,
    deletingFileRef,
    handleAddLink,
    handleDelete,
    handleFiles,
    localItems,
    uploadSaving,
    uploadStatusMessage,
  } = useDocumentBlockActions({
    items,
    controllerContext,
    enableUploads,
    layout,
  });

  const localItemSignature = buildDocumentsItemSignature(localItems);
  const explorer = useMemo(() => (
    localItems.length === items.length && itemSignature === localItemSignature
      ? initialExplorer
      : buildDocumentsExplorerModelFromItems(localItems, {
        filterSystem: {
          filters: initialExplorer.filterOptions.map((option) => ({
            id: option.id,
            label: option.label,
            ...(option.description ? { description: option.description } : {}),
            ...(option.indexTerms ? { indexTerms: option.indexTerms } : {}),
            ...(option.matchAll ? { matchAll: option.matchAll } : {}),
            ...(option.matchAnyOfCapabilityIds ? { matchAnyOfCapabilityIds: option.matchAnyOfCapabilityIds } : {}),
            ...(option.portalGroups ? { portalGroups: option.portalGroups } : {}),
            ...(option.previewKinds ? { previewKinds: option.previewKinds } : {}),
            ...(option.contentOrigins ? { contentOrigins: option.contentOrigins } : {}),
            ...(option.documentClassifications ? { documentClassifications: option.documentClassifications } : {}),
            ...(option.extensions ? { extensions: option.extensions } : {}),
            ...(option.kinds ? { kinds: option.kinds } : {}),
          })),
        },
      })
  ), [initialExplorer, itemSignature, items.length, localItemSignature, localItems]);

  const normalizedQuery = query.trim().toLowerCase();
  const resolvedActiveFilter = explorer.filterOptions.some((option) => option.id === activeFilter)
    ? activeFilter
    : explorer.filterOptions[0]?.id ?? "all";
  const visibleGroups = useMemo(() => filterExplorerGroups({
    explorer,
    filterId: resolvedActiveFilter,
    query: normalizedQuery,
  }), [explorer, normalizedQuery, resolvedActiveFilter]);
  const visibleItems = useMemo(() => visibleGroups.flatMap((group) => group.items), [visibleGroups]);
  const allExplorerItems = useMemo(() => explorer.groups.flatMap((group) => group.items), [explorer.groups]);
  const { addItemToGroup, canvasEntries, dissolveGroup, groupItems } = useDocumentGroupBlocks({
    items: allExplorerItems,
    visibleItems,
  });
  const topLevelItemIds = useMemo(() => new Set(canvasEntries
    .filter((entry): entry is DocumentCanvasItemEntry => entry.kind === "item")
    .map((entry) => entry.item.id)), [canvasEntries]);
  const visibleGroupEntries = useMemo(() => new Map(canvasEntries
    .filter((entry): entry is DocumentCanvasGroupEntry => entry.kind === "group")
    .map((entry) => [entry.id, entry] as const)), [canvasEntries]);
  const resolvedSelectedItemId = selectedItemId && topLevelItemIds.has(selectedItemId) ? selectedItemId : null;
  const resolvedSelectedGroupId = selectedGroupId && visibleGroupEntries.has(selectedGroupId) ? selectedGroupId : null;

  const defaultFilterId = explorer.filterOptions[0]?.id ?? "all";
  const showSearch = explorer.totalCount > 0 || normalizedQuery.length > 0;
  const showFilters = explorer.totalCount >= 6 || resolvedActiveFilter !== defaultFilterId;
  const shouldShowEmptyUpload = canUpload && explorer.totalCount === 0 && normalizedQuery.length === 0 && resolvedActiveFilter === defaultFilterId;
  const selectionMode = layout === "workspace" && !onItemOpen;

  const openFilePicker = () => {
    const input = fileInputRef.current;
    if (!input || uploadSaving) return;
    if (typeof input.showPicker === "function") {
      input.showPicker();
      return;
    }
    input.click();
  };
  const commandBar = canUpload ? (
    <DocumentsCommandBar
      allowLinkPaste={demoEditing.enabled}
      placement={layout === "workspace" ? "floating" : "inline"}
      saving={uploadSaving}
      onUpload={openFilePicker}
      onAddLink={demoEditing.enabled ? handleAddLink : null}
    />
  ) : null;

  const handleTileOpen = (item: DocumentsExplorerItem) => {
    setSelectedGroupId(null);
    if (selectionMode) {
      setSelectedItemId(item.id);
      return;
    }

    if (onItemOpen) {
      onItemOpen(item);
      return;
    }

    if (item.href) {
      void dispatchInteraction({ interaction: "document_opened", payload: { href: item.href, kind: item.kind, label: item.label } });
    }
  };

  const handleGroupOpen = (entry: DocumentCanvasGroupEntry) => {
    setSelectedItemId(null);
    setSelectedGroupId(entry.id);
  };

  return (
    <div className="grid gap-5">
      <input
        ref={fileInputRef}
        type="file"
        accept={acceptedFileTypes}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        multiple
        onChange={(event) => {
          void handleFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />

      <div
        className="relative grid gap-5"
        onDragEnter={(event) => {
          if (!canUpload) return;
          event.preventDefault();
          dragDepthRef.current += 1;
          setIsDragActive(true);
        }}
        onDragOver={(event) => {
          if (!canUpload) return;
          event.preventDefault();
          setIsDragActive(true);
        }}
        onDragLeave={(event) => {
          if (!canUpload) return;
          event.preventDefault();
          dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
          if (dragDepthRef.current === 0) setIsDragActive(false);
        }}
        onDrop={(event) => {
          if (!canUpload) return;
          event.preventDefault();
          dragDepthRef.current = 0;
          setIsDragActive(false);
          void handleFiles(Array.from(event.dataTransfer.files ?? []));
        }}
      >
        <DocumentsToolbar
          activeFilter={resolvedActiveFilter}
          filterOptions={explorer.filterOptions}
          leadingContent={headerLead}
          onFilterChange={setActiveFilter}
          query={query}
          onQueryChange={setQuery}
          showFilters={showFilters}
          showSearch={showSearch}
          primaryAction={layout === "workspace" ? null : commandBar}
          secondaryContent={headerActions}
        />

        {shouldShowEmptyUpload ? (
          <DocumentsUploadSurface variant="empty" canLocalTestUploads={canLocalTestUploads} saving={uploadSaving} statusMessage={uploadStatusMessage} onClick={openFilePicker} />
        ) : layout === "workspace" ? (
          <DocumentsWorkspaceCanvas
            entries={canvasEntries}
            onOpenItem={handleTileOpen}
            onOpenGroup={handleGroupOpen}
            onDropOnItem={groupItems}
            onDropOnGroup={addItemToGroup}
            onDelete={canFounderDeletes ? handleDelete : null}
            deletingFileRef={deletingFileRef}
            linkTarget={linkTarget}
            downloadLinks={downloadLinks}
            selectedItemId={selectionMode ? resolvedSelectedItemId : null}
            selectedGroupId={selectionMode ? resolvedSelectedGroupId : null}
            renderSelectedItem={selectionMode ? (item) => (
              <DocumentSelectionDetails
                item={item}
                linkTarget={linkTarget}
                downloadLinks={downloadLinks}
                onDismiss={() => setSelectedItemId(null)}
                onDelete={canFounderDeletes ? () => {
                  void handleDelete(item);
                } : null}
                deleting={deletingFileRef === item.href}
              />
            ) : null}
            renderSelectedGroup={selectionMode ? (entry) => (
              <DocumentGroupDetails
                entry={entry}
                linkTarget={linkTarget}
                onDissolve={() => {
                  dissolveGroup(entry.id);
                  setSelectedGroupId(null);
                }}
              />
            ) : null}
          />
        ) : visibleGroups.length > 0 ? (
          <DocumentsExplorerGrid
            groups={visibleGroups}
            layout={layout}
            onOpen={handleTileOpen}
            preventNavigationOnOpen={selectionMode || Boolean(onItemOpen)}
            onDelete={canFounderDeletes ? handleDelete : null}
            deletingFileRef={deletingFileRef}
            linkTarget={linkTarget}
            downloadLinks={downloadLinks}
            sectionMode="stacked"
            selectedItemId={null}
          />
        ) : (
          <div className="rounded-[18px] px-5 py-8 text-center text-[14px]" style={{ background: DOCUMENT_SURFACE.surfaceAlt, color: DOCUMENT_SURFACE.ink3 }}>
            No files match the current search or filter.
          </div>
        )}

        {canUpload && isDragActive && !shouldShowEmptyUpload ? (
          <DocumentsUploadSurface variant="overlay" canLocalTestUploads={canLocalTestUploads} saving={uploadSaving} statusMessage={uploadStatusMessage} />
        ) : null}
      </div>

      {layout === "workspace" ? commandBar : null}
    </div>
  );
}
