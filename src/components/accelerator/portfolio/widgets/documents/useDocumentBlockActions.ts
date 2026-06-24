"use client";

import { useEffect, useRef, useState } from "react";
import type { DocumentsExplorerItem, DocumentsRenderEntry } from "@/lib/accelerator/portfolio/render-model";
import type { PortalControllerContext } from "@/lib/controller/types";
import {
  appendUploadedAssetInputs,
  buildEditableDocumentInputs,
  buildLocalPreviewItems,
  buildReferenceLinkInput,
  mapEditableDocumentInputsToItems,
  readAcceptedDocumentFileTypes,
} from "@/lib/accelerator/documents/document-ingestion-service";
import { useWidgetLibraryDemoEditing } from "@/components/accelerator/shell/WidgetLibraryDemoEditingContext";
import { useFounderPortalEditing } from "@/components/accelerator/shell/FounderPortalEditingContext";
import { usePortalControllerDispatch } from "@/components/accelerator/shell/usePortalControllerDispatch";
import {
  buildUploadedDocumentItem,
  mergeUploadedDocumentItem,
  removeDocumentItem,
} from "./document-utils";
import type { ExplorerLayout } from "./surface";

export function useDocumentBlockActions({
  items,
  controllerContext,
  enableUploads,
  layout,
}: {
  items: ReadonlyArray<DocumentsRenderEntry["defaultState"]["items"][number]>;
  controllerContext?: PortalControllerContext | null;
  enableUploads: boolean;
  layout: ExplorerLayout;
}) {
  const demoEditing = useWidgetLibraryDemoEditing();
  const founderEditing = useFounderPortalEditing();
  const { dispatchInteraction } = usePortalControllerDispatch(controllerContext);
  const localObjectUrlsRef = useRef<string[]>([]);
  const [deletingFileRef, setDeletingFileRef] = useState<string | null>(null);
  const [localItems, setLocalItems] = useState(() => Array.from(items));

  useEffect(() => () => {
    for (const url of localObjectUrlsRef.current) {
      URL.revokeObjectURL(url);
    }
    localObjectUrlsRef.current = [];
  }, []);

  const canFounderUploads = layout === "workspace" && !demoEditing.enabled && founderEditing.available && founderEditing.canEdit;
  const canFounderDeletes = layout === "workspace" && !demoEditing.enabled && founderEditing.available && founderEditing.canEdit;
  const canLocalTestUploads = layout === "workspace" && !demoEditing.enabled && !founderEditing.available && !controllerContext;
  const canUpload = enableUploads && (demoEditing.enabled || canFounderUploads || canLocalTestUploads);
  const uploadSaving = demoEditing.savingWidgetId === "documents" || founderEditing.uploadProgress !== null;
  const uploadStatusMessage = canLocalTestUploads ? null : demoEditing.enabled ? demoEditing.statusMessage : founderEditing.statusMessage;
  const acceptedFileTypes = readAcceptedDocumentFileTypes({
    demoEnabled: demoEditing.enabled,
    canFounderUploads,
  });

  async function handleAddLink(href: string) {
    if (!demoEditing.enabled) return;
    const currentInputs = buildEditableDocumentInputs(localItems);
    const nextInputs = [...currentInputs, buildReferenceLinkInput({ href, existingCount: currentInputs.length })];
    setLocalItems(mapEditableDocumentInputsToItems(nextInputs));
    await demoEditing.saveDocuments({ items: nextInputs });
  }

  async function handleFiles(files: File[]) {
    if (files.length === 0) return;

    if (!demoEditing.enabled) {
      if (canFounderUploads) {
        const uploadedItems: DocumentsRenderEntry["defaultState"]["items"][number][] = [];
        for (const file of files) {
          const uploaded = await founderEditing.uploadContextDocument({
            file,
            saveToDocuments: true,
          });
          if (uploaded?.savedToDocuments) {
            uploadedItems.push(buildUploadedDocumentItem({
              fileRef: uploaded.fileRef,
              fileName: uploaded.fileName,
              thumbnailUrl: uploaded.thumbnailUrl,
              contentType: uploaded.contentType,
              savedBucket: uploaded.savedBucket,
              documentClassification: uploaded.documentClassification,
              documentClassificationLabel: uploaded.documentClassificationLabel,
            }));
          }
        }
        if (uploadedItems.length > 0) {
          setLocalItems((current) => uploadedItems.reduce(
            (next, uploadedItem) => mergeUploadedDocumentItem(next, uploadedItem),
            current,
          ));
        }
        return;
      }

      if (!canLocalTestUploads) return;
      const uploadedItems = buildLocalPreviewItems({
        files,
        existingCount: localItems.length,
        registerObjectUrl: (url) => {
          localObjectUrlsRef.current.push(url);
        },
      });
      if (uploadedItems.length > 0) {
        setLocalItems((current) => [...current, ...uploadedItems]);
      }
      return;
    }

    const uploads = await Promise.all(files.map((file) => demoEditing.uploadAsset(file)));
    const currentInputs = buildEditableDocumentInputs(localItems);
    const nextInputs = [
      ...currentInputs,
      ...appendUploadedAssetInputs({ currentInputs, uploads }),
    ];
    setLocalItems(mapEditableDocumentInputsToItems(nextInputs));
    await demoEditing.saveDocuments({ items: nextInputs });
  }

  async function handleDelete(item: DocumentsExplorerItem) {
    if (!item.href || !canFounderDeletes) return;
    setDeletingFileRef(item.href);
    void dispatchInteraction({
      interaction: "document_delete_requested",
      payload: { href: item.href, kind: item.kind, label: item.label },
    });
    try {
      const deleted = await founderEditing.deleteSavedDocument({
        fileRef: item.href,
        label: item.label,
        refreshPortal: false,
      });
      if (deleted?.deleted) {
        setLocalItems((current) => removeDocumentItem(current, item.href!));
      }
    } finally {
      setDeletingFileRef((current) => current === item.href ? null : current);
    }
  }

  return {
    acceptedFileTypes,
    canFounderDeletes,
    canLocalTestUploads,
    canUpload,
    deletingFileRef,
    handleAddLink,
    handleDelete,
    handleFiles,
    localItems,
    setLocalItems,
    uploadSaving,
    uploadStatusMessage,
  };
}
