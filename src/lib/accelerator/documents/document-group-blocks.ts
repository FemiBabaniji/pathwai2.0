import type { DocumentsExplorerItem } from "@/lib/accelerator/portfolio/render-model";

export type DocumentGroupBlock = {
  id: string;
  itemIds: readonly string[];
};

export type DocumentCanvasItemEntry = {
  kind: "item";
  id: string;
  item: DocumentsExplorerItem;
};

export type DocumentCanvasGroupEntry = {
  kind: "group";
  id: string;
  block: DocumentGroupBlock;
  items: readonly DocumentsExplorerItem[];
  label: string;
  count: number;
};

export type DocumentCanvasEntry = DocumentCanvasItemEntry | DocumentCanvasGroupEntry;

function buildGroupBlockId() {
  return `group:${Math.random().toString(36).slice(2, 10)}`;
}

function buildItemLookup(items: ReadonlyArray<DocumentsExplorerItem>) {
  return new Map(items.map((item) => [item.id, item] as const));
}

function buildClaimedItemSet(blocks: ReadonlyArray<DocumentGroupBlock>) {
  const claimed = new Set<string>();
  for (const block of blocks) {
    for (const itemId of block.itemIds) {
      claimed.add(itemId);
    }
  }
  return claimed;
}

function resolveGroupLabel(items: readonly DocumentsExplorerItem[]) {
  const sharedTypeLabel = items.every((item) => item.typeLabel === items[0]?.typeLabel)
    ? items[0]?.typeLabel ?? "Document"
    : "Document";

  return items.length > 2 ? `${sharedTypeLabel} group` : "Document group";
}

export function normalizeDocumentGroupBlocks(args: {
  blocks: ReadonlyArray<DocumentGroupBlock>;
  items: ReadonlyArray<DocumentsExplorerItem>;
}) {
  const validItemIds = new Set(args.items.map((item) => item.id));
  const claimed = new Set<string>();
  const next: DocumentGroupBlock[] = [];

  for (const block of args.blocks) {
    const itemIds = block.itemIds.filter((itemId) => validItemIds.has(itemId) && !claimed.has(itemId));
    for (const itemId of itemIds) {
      claimed.add(itemId);
    }
    if (itemIds.length >= 2) {
      next.push({ id: block.id, itemIds });
    }
  }

  return next;
}

export function buildDocumentCanvasEntries(args: {
  items: ReadonlyArray<DocumentsExplorerItem>;
  blocks: ReadonlyArray<DocumentGroupBlock>;
}) {
  const blocks = normalizeDocumentGroupBlocks(args);
  const itemLookup = buildItemLookup(args.items);
  const blockById = new Map(blocks.map((block) => [block.id, block] as const));
  const blockIdByItemId = new Map<string, string>();

  for (const block of blocks) {
    for (const itemId of block.itemIds) {
      blockIdByItemId.set(itemId, block.id);
    }
  }

  const emittedBlockIds = new Set<string>();
  const entries: DocumentCanvasEntry[] = [];

  for (const item of args.items) {
    const blockId = blockIdByItemId.get(item.id);
    if (!blockId) {
      entries.push({ kind: "item", id: item.id, item });
      continue;
    }

    if (emittedBlockIds.has(blockId)) {
      continue;
    }

    const block = blockById.get(blockId);
    if (!block) {
      continue;
    }

    const blockItems = block.itemIds
      .map((itemId) => itemLookup.get(itemId))
      .filter((entry): entry is DocumentsExplorerItem => Boolean(entry));
    if (blockItems.length < 2) {
      continue;
    }

    emittedBlockIds.add(blockId);
    entries.push({
      kind: "group",
      id: block.id,
      block,
      items: blockItems,
      label: resolveGroupLabel(blockItems),
      count: blockItems.length,
    });
  }

  return entries;
}

export function groupDocumentItemsIntoBlock(args: {
  blocks: ReadonlyArray<DocumentGroupBlock>;
  items: ReadonlyArray<DocumentsExplorerItem>;
  draggedItemId: string;
  targetItemId: string;
}) {
  if (args.draggedItemId === args.targetItemId) {
    return normalizeDocumentGroupBlocks(args);
  }

  const blocks = normalizeDocumentGroupBlocks(args);
  const draggedBlock = blocks.find((block) => block.itemIds.includes(args.draggedItemId)) ?? null;
  const targetBlock = blocks.find((block) => block.itemIds.includes(args.targetItemId)) ?? null;

  if (draggedBlock?.id === targetBlock?.id) {
    return blocks;
  }

  if (draggedBlock && targetBlock) {
    return normalizeDocumentGroupBlocks({
      ...args,
      blocks: [
        ...blocks.filter((block) => block.id !== draggedBlock.id && block.id !== targetBlock.id),
        { id: targetBlock.id, itemIds: [...targetBlock.itemIds, ...draggedBlock.itemIds] },
      ],
    });
  }

  if (targetBlock) {
    return normalizeDocumentGroupBlocks({
      ...args,
      blocks: blocks.map((block) => (
        block.id === targetBlock.id
          ? { ...block, itemIds: [...block.itemIds, args.draggedItemId] }
          : block
      )),
    });
  }

  if (draggedBlock) {
    return normalizeDocumentGroupBlocks({
      ...args,
      blocks: blocks.map((block) => (
        block.id === draggedBlock.id
          ? { ...block, itemIds: [...block.itemIds, args.targetItemId] }
          : block
      )),
    });
  }

  return normalizeDocumentGroupBlocks({
    ...args,
    blocks: [...blocks, { id: buildGroupBlockId(), itemIds: [args.targetItemId, args.draggedItemId] }],
  });
}

export function addDocumentItemToGroupBlock(args: {
  blocks: ReadonlyArray<DocumentGroupBlock>;
  items: ReadonlyArray<DocumentsExplorerItem>;
  itemId: string;
  groupId: string;
}) {
  const blocks = normalizeDocumentGroupBlocks(args);
  const existingGroup = blocks.find((block) => block.id === args.groupId);
  if (!existingGroup) {
    return blocks;
  }

  const currentGroup = blocks.find((block) => block.itemIds.includes(args.itemId)) ?? null;
  if (currentGroup?.id === existingGroup.id) {
    return blocks;
  }

  const withoutCurrentGroup = currentGroup
    ? blocks.filter((block) => block.id !== currentGroup.id)
    : blocks;
  const nextBlocks = withoutCurrentGroup.map((block) => (
    block.id === existingGroup.id
      ? { ...block, itemIds: [...block.itemIds, ...(currentGroup?.itemIds ?? [args.itemId])] }
      : block
  ));

  return normalizeDocumentGroupBlocks({
    ...args,
    blocks: nextBlocks,
  });
}

export function dissolveDocumentGroupBlock(
  blocks: ReadonlyArray<DocumentGroupBlock>,
  groupId: string,
) {
  return blocks.filter((block) => block.id !== groupId);
}

export function buildDocumentGroupBlocksStorageKey(pathname: string) {
  return `coarray:documents:group-blocks:${pathname}`;
}

export function sanitizeDocumentGroupBlocksSnapshot(value: unknown) {
  if (!Array.isArray(value)) {
    return [] as DocumentGroupBlock[];
  }

  const blocks: DocumentGroupBlock[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") {
      continue;
    }

    const id = "id" in entry && typeof entry.id === "string" ? entry.id : null;
    const rawItemIds = "itemIds" in entry && Array.isArray(entry.itemIds)
      ? entry.itemIds as readonly unknown[]
      : [];
    const itemIds = rawItemIds.filter((itemId): itemId is string => typeof itemId === "string");
    if (id && itemIds.length > 0) {
      blocks.push({ id, itemIds });
    }
  }

  return blocks;
}

export function readDocumentGroupBlockItemIds(blocks: ReadonlyArray<DocumentGroupBlock>) {
  return buildClaimedItemSet(blocks);
}
