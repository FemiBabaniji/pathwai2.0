import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createDefaultBlockDocument,
  normalizeBlockDocument,
  type BlockDocumentNode,
  type BlockDocument,
} from "@/lib/engagement/block-doc";

type DraftRow = {
  id: string;
  block_id: string;
};

type DraftNodeRow = {
  id: string;
  draft_id: string;
  parent_node_id: string | null;
  node_type: string;
  rank: string;
  text_content: string | null;
};

function nodeRank(path: number[]) {
  return path.map((value) => `${value + 1}`.padStart(6, "0")).join(".");
}

function flattenDocumentNode(
  node: BlockDocumentNode,
  path: number[],
  parentId: string | null,
): Array<{
  id: string;
  parent_node_id: string | null;
  node_type: string;
  rank: string;
  text_content: string;
  props: Record<string, never>;
  asset_id: null;
  is_deleted: false;
  version: 1;
}> {
  return [
    {
      id: node.id,
      parent_node_id: parentId,
      node_type: node.type,
      rank: nodeRank(path),
      text_content: node.text,
      props: {},
      asset_id: null,
      is_deleted: false,
      version: 1,
    },
    ...(node.children ?? []).flatMap((child, childIndex) =>
      flattenDocumentNode(child, [...path, childIndex], node.id),
    ),
  ];
}

export function documentToDraftNodes(document: BlockDocument) {
  const normalized = normalizeBlockDocument(document, "");
  return normalized.nodes.flatMap((node, index) => flattenDocumentNode(node, [index], null));
}

export function draftNodesToDocument(nodes: DraftNodeRow[], fallbackText = ""): BlockDocument {
  if (!nodes.length) return createDefaultBlockDocument(fallbackText);

  const byParent = new Map<string | null, DraftNodeRow[]>();
  nodes
    .slice()
    .sort((a, b) => a.rank.localeCompare(b.rank))
    .forEach((node) => {
      const key = node.parent_node_id ?? null;
      const group = byParent.get(key) ?? [];
      group.push(node);
      byParent.set(key, group);
    });

  const buildTree = (parentId: string | null): BlockDocumentNode[] =>
    (byParent.get(parentId) ?? []).map((node) => ({
      id: node.id,
      type: node.node_type === "heading"
        || node.node_type === "quote"
        || node.node_type === "bullet"
        || node.node_type === "callout"
        || node.node_type === "image"
        ? node.node_type
        : "paragraph",
      text: node.text_content ?? "",
      children: buildTree(node.id),
    }));

  return {
    type: "doc",
    nodes: buildTree(null),
  };
}

export async function upsertBlockDraft(
  supabase: SupabaseClient,
  params: {
    blockId: string;
    document: BlockDocument;
    plainText: string;
    previewText: string;
    userId?: string | null;
    baseRevisionId?: string | null;
  },
) {
  const { blockId, document, plainText, previewText, userId, baseRevisionId } = params;
  const normalizedDocument = normalizeBlockDocument(document, plainText);

  const { data: existingDraft, error: draftLookupError } = await supabase
    .from("engagement_block_drafts")
    .select("id")
    .eq("block_id", blockId)
    .maybeSingle();

  if (draftLookupError) throw draftLookupError;

  let draftId = existingDraft?.id;
  if (draftId) {
    const { error: draftUpdateError } = await supabase
      .from("engagement_block_drafts")
      .update({
        base_revision_id: baseRevisionId ?? null,
        plain_text: plainText,
        preview_text: previewText,
        node_count: normalizedDocument.nodes.length,
        updated_by: userId ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", draftId);

    if (draftUpdateError) throw draftUpdateError;

    const { error: deleteNodesError } = await supabase
      .from("engagement_block_nodes")
      .delete()
      .eq("draft_id", draftId);

    if (deleteNodesError) throw deleteNodesError;
  } else {
    const { data: insertedDraft, error: draftInsertError } = await supabase
      .from("engagement_block_drafts")
      .insert({
        block_id: blockId,
        base_revision_id: baseRevisionId ?? null,
        plain_text: plainText,
        preview_text: previewText,
        node_count: normalizedDocument.nodes.length,
        updated_by: userId ?? null,
      })
      .select("id")
      .single();

    if (draftInsertError || !insertedDraft) throw draftInsertError;
    draftId = insertedDraft.id;
  }

  const nodes = documentToDraftNodes(normalizedDocument);
  if (nodes.length > 0) {
    const { error: insertNodesError } = await supabase
      .from("engagement_block_nodes")
      .insert(nodes.map((node) => ({ ...node, draft_id: draftId })));

    if (insertNodesError) throw insertNodesError;
  }

  return {
    draftId,
    document: normalizedDocument,
  };
}

export async function loadDraftDocumentsForBlocks(
  supabase: SupabaseClient,
  blockIds: string[],
  fallbackTexts: Record<string, string>,
) {
  const documents = new Map<string, BlockDocument>();
  if (blockIds.length === 0) return documents;

  const { data: drafts, error: draftsError } = await supabase
    .from("engagement_block_drafts")
    .select("id, block_id")
    .in("block_id", blockIds);

  if (draftsError) throw draftsError;

  const typedDrafts = (drafts ?? []) as DraftRow[];
  if (typedDrafts.length === 0) {
    blockIds.forEach((blockId) => {
      documents.set(blockId, createDefaultBlockDocument(fallbackTexts[blockId] ?? ""));
    });
    return documents;
  }

  const draftIds = typedDrafts.map((draft) => draft.id);
  const { data: nodes, error: nodesError } = await supabase
    .from("engagement_block_nodes")
    .select("id, draft_id, parent_node_id, node_type, rank, text_content")
    .in("draft_id", draftIds)
    .eq("is_deleted", false)
    .order("rank", { ascending: true });

  if (nodesError) throw nodesError;

  const nodesByDraft = new Map<string, DraftNodeRow[]>();
  ((nodes ?? []) as DraftNodeRow[]).forEach((node) => {
    const group = nodesByDraft.get(node.draft_id) ?? [];
    group.push(node);
    nodesByDraft.set(node.draft_id, group);
  });

  typedDrafts.forEach((draft) => {
    const draftNodes = nodesByDraft.get(draft.id) ?? [];
    documents.set(
      draft.block_id,
      draftNodesToDocument(draftNodes, fallbackTexts[draft.block_id] ?? ""),
    );
  });

  blockIds.forEach((blockId) => {
    if (!documents.has(blockId)) {
      documents.set(blockId, createDefaultBlockDocument(fallbackTexts[blockId] ?? ""));
    }
  });

  return documents;
}
