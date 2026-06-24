import type { SupabaseClient } from "@supabase/supabase-js";
import {
  createDefaultBlockDocument,
  deriveBlockPreviewText,
  blockDocumentToText,
} from "@/lib/engagement/block-doc";
import { checkpointBlockRevision } from "@/lib/render/runtime";

type CreateCanonicalBlockParams = {
  engagementId: string;
  roomKey: string;
  blockType: string;
  title?: string | null;
  content: string;
  metadata?: Record<string, unknown>;
  createdBy?: string | null;
  sourceMode?: "manual" | "ingestion" | "mixed";
};

export async function createCanonicalBlock(
  supabase: SupabaseClient,
  params: CreateCanonicalBlockParams,
) {
  const {
    engagementId,
    roomKey,
    blockType,
    title,
    content,
    metadata,
    createdBy,
    sourceMode = "manual",
  } = params;

  const { data: room, error: roomError } = await supabase
    .from("engagement_rooms")
    .select("id")
    .eq("engagement_id", engagementId)
    .eq("key", roomKey)
    .single();

  if (roomError || !room) {
    throw new Error(`Room not found: ${roomKey}`);
  }

  const { data: orderData } = await supabase.rpc("get_next_block_order", {
    p_room_id: room.id,
  });

  let nextOrderIndex = orderData;
  if (nextOrderIndex === null || nextOrderIndex === undefined) {
    const { data: lastBlock } = await supabase
      .from("engagement_blocks")
      .select("order_index")
      .eq("room_id", room.id)
      .is("archived_at", null)
      .order("order_index", { ascending: false })
      .limit(1)
      .single();
    nextOrderIndex = (lastBlock?.order_index ?? -1) + 1;
  }

  const document = createDefaultBlockDocument(content);
  const plainText = blockDocumentToText(document);
  const previewText = deriveBlockPreviewText(title ?? null, plainText);

  const { data: block, error: blockError } = await supabase
    .from("engagement_blocks")
    .insert({
      room_id: room.id,
      block_type: blockType,
      title: title?.trim() || null,
      content: plainText || null,
      preview_text: previewText || null,
      semantic_summary: previewText || null,
      plain_text: plainText || null,
      metadata: metadata ?? null,
      source_mode: sourceMode,
      order_index: nextOrderIndex,
      created_by: createdBy ?? null,
      updated_by: createdBy ?? null,
      updated_by_type: createdBy ? "user" : "system",
    })
    .select("*")
    .single();

  if (blockError || !block) {
    throw blockError ?? new Error("Failed to create block");
  }

  const checkpoint = await checkpointBlockRevision(supabase, {
    engagementId,
    block: {
      id: block.id,
      room_id: block.room_id,
      block_type: block.block_type,
      title: block.title,
      content: block.content,
      preview_text: block.preview_text,
      source_mode: block.source_mode,
      caption: block.caption,
      metadata: block.metadata,
      featured: block.featured,
      mask_annotations: block.mask_annotations,
      order_index: block.order_index,
      current_revision_id: block.current_revision_id,
      render_state_version: block.render_state_version,
    },
    userId: createdBy ?? null,
    reason: sourceMode === "ingestion" ? "ingestion_approved" : "created",
    document,
    assets: [],
  });

  return {
    block,
    roomId: room.id,
    revisionId: checkpoint.revisionId,
    revisionNumber: checkpoint.revisionNumber,
  };
}
