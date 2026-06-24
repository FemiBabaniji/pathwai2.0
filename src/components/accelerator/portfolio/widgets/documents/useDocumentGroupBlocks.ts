"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addDocumentItemToGroupBlock,
  buildDocumentCanvasEntries,
  buildDocumentGroupBlocksStorageKey,
  dissolveDocumentGroupBlock,
  groupDocumentItemsIntoBlock,
  normalizeDocumentGroupBlocks,
  sanitizeDocumentGroupBlocksSnapshot,
  type DocumentCanvasEntry,
  type DocumentGroupBlock,
} from "@/lib/accelerator/documents/document-group-blocks";
import type { DocumentsExplorerItem } from "@/lib/accelerator/portfolio/render-model";

export function useDocumentGroupBlocks({
  items,
  visibleItems,
}: {
  items: ReadonlyArray<DocumentsExplorerItem>;
  visibleItems: ReadonlyArray<DocumentsExplorerItem>;
}) {
  const [blocks, setBlocks] = useState<readonly DocumentGroupBlock[]>([]);
  const [hasHydratedStorage, setHasHydratedStorage] = useState(false);

  useEffect(() => {
    if (hasHydratedStorage || typeof window === "undefined") {
      return;
    }

    try {
      const storageKey = buildDocumentGroupBlocksStorageKey(window.location.pathname);
      const snapshot = JSON.parse(window.localStorage.getItem(storageKey) ?? "[]");
      setBlocks(sanitizeDocumentGroupBlocksSnapshot(snapshot));
    } catch {
      setBlocks([]);
    } finally {
      setHasHydratedStorage(true);
    }
  }, [hasHydratedStorage]);

  useEffect(() => {
    setBlocks((current) => normalizeDocumentGroupBlocks({ blocks: current, items }));
  }, [items]);

  useEffect(() => {
    if (!hasHydratedStorage || typeof window === "undefined") {
      return;
    }

    const storageKey = buildDocumentGroupBlocksStorageKey(window.location.pathname);
    window.localStorage.setItem(storageKey, JSON.stringify(blocks));
  }, [blocks, hasHydratedStorage]);

  const canvasEntries = useMemo<readonly DocumentCanvasEntry[]>(
    () => buildDocumentCanvasEntries({ items: visibleItems, blocks }),
    [blocks, visibleItems],
  );

  function groupItems(draggedItemId: string, targetItemId: string) {
    setBlocks((current) => groupDocumentItemsIntoBlock({
      blocks: current,
      items,
      draggedItemId,
      targetItemId,
    }));
  }

  function addItemToGroup(itemId: string, groupId: string) {
    setBlocks((current) => addDocumentItemToGroupBlock({
      blocks: current,
      items,
      itemId,
      groupId,
    }));
  }

  function dissolveGroup(groupId: string) {
    setBlocks((current) => dissolveDocumentGroupBlock(current, groupId));
  }

  return {
    addItemToGroup,
    blocks,
    canvasEntries,
    dissolveGroup,
    groupItems,
  };
}
