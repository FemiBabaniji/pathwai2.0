import type { SupabaseClient } from "@supabase/supabase-js";
import { createCanonicalBlock } from "@/lib/engagement/blocks";
import { appendCandidateEvent, ensureCandidate } from "@/lib/engagement/candidates";
import { checkpointBlockRevision } from "@/lib/render/runtime";
import { createDefaultBlockDocument, deriveBlockPreviewText } from "@/lib/engagement/block-doc";
import { assertCandidateTransition, type CandidateLifecycleState } from "@/lib/workflow/state-machines";

type ActorContext = {
  type: "user" | "ai";
  id?: string | null;
  model?: string;
};

type QueueItemRow = {
  id: string;
  engagement_id: string;
  source_type: string;
  source_id: string;
  source_data?: Record<string, unknown> | null;
  suggested_room?: string | null;
  suggested_block?: {
    type?: string;
    title?: string;
    content?: string;
    metadata?: Record<string, unknown>;
  } | null;
  summary?: string | null;
};

function buildEmailBlockMetadata(sourceData?: Record<string, unknown> | null) {
  if (!sourceData) return {};
  const from = typeof sourceData.from === "string" ? sourceData.from : null;
  const subject = typeof sourceData.subject === "string" ? sourceData.subject : null;
  const sentAt = typeof sourceData.date === "string" ? sourceData.date : null;
  const to = Array.isArray(sourceData.to)
    ? sourceData.to.filter((value): value is string => typeof value === "string")
    : [];

  return {
    emailSubject: subject,
    emailFrom: from,
    emailTo: to,
    emailDate: sentAt,
  };
}

function buildActorMetadata(actor: ActorContext) {
  return {
    actorType: actor.type,
    ...(actor.type === "ai" && actor.model ? { actorModel: actor.model } : {}),
  };
}

export async function approveQueueItem(
  supabase: SupabaseClient,
  {
    engagementId,
    itemId,
    actor,
    suggestedRoom,
  }: {
    engagementId: string;
    itemId: string;
    actor: ActorContext;
    suggestedRoom?: string;
  },
) {
  const { data: item, error: fetchError } = await supabase
    .from("ingestion_queue")
    .select("*")
    .eq("id", itemId)
    .eq("engagement_id", engagementId)
    .single();

  if (fetchError || !item) {
    return { success: false as const, error: "Item not found" };
  }

  const typedItem = item as QueueItemRow;
  const roomKey = suggestedRoom || typedItem.suggested_room || "meetings";
  const blockPayload = typedItem.suggested_block;
  const candidate = await ensureCandidate(supabase, {
    engagementId,
    integrationId: null,
    sourceItemRevisionId: `${typedItem.source_type}:${typedItem.source_id}`,
    suggestedRoomKey: roomKey,
    suggestedBlockType: blockPayload?.type || "text",
    proposedTitle: null,
    proposedSummary: typedItem.summary ?? null,
    proposedPayload: {
      sourceData: typedItem.source_data || {},
      suggestedBlock: blockPayload || null,
    },
  });

  const { data: updated, error: updateError } = await supabase
    .from("ingestion_queue")
    .update({
      status: "approved",
      suggested_room: roomKey,
      processed_at: new Date().toISOString(),
      processed_by: actor.id ?? null,
    })
    .eq("id", itemId)
    .eq("engagement_id", engagementId)
    .select()
    .single();

  if (updateError || !updated) {
    return { success: false as const, error: "Failed to update item" };
  }

  if (!typedItem.suggested_block) {
    assertCandidateTransition(candidate.status as CandidateLifecycleState | undefined, "approved_new");
    await supabase
      .from("extraction_candidates")
      .update({
        status: "approved_new",
        updated_at: new Date().toISOString(),
      })
      .eq("id", candidate.id);
    await appendCandidateEvent(supabase, {
      candidateId: candidate.id,
      eventType: "approved_without_block",
      actorId: actor.id ?? null,
      payload: { roomKey },
    });
    return {
      success: true as const,
      item: updated,
      block: null,
      roomKey,
    };
  }
  const approvedBlockPayload = typedItem.suggested_block;
  let block;
  let revisionId: string | null = null;
  try {
    const created = await createCanonicalBlock(supabase, {
      engagementId,
      roomKey,
      blockType: approvedBlockPayload.type || "text",
      title: approvedBlockPayload.title || null,
      content: approvedBlockPayload.content || typedItem.summary || "",
      metadata: {
        ...(approvedBlockPayload.metadata || {}),
        source: typedItem.source_type,
        sourceId: typedItem.source_id,
        ingestedAt: new Date().toISOString(),
        ...(typedItem.source_type === "email" ? buildEmailBlockMetadata(typedItem.source_data) : {}),
        ...buildActorMetadata(actor),
      },
      createdBy: actor.type === "user" ? actor.id ?? null : null,
      sourceMode: "ingestion",
    });
    block = created.block;
    revisionId = created.revisionId;
  } catch {
    return { success: false as const, error: "Failed to create block" };
  }

  assertCandidateTransition(candidate.status as CandidateLifecycleState | undefined, "approved_new");
  await supabase
    .from("extraction_candidates")
    .update({
      status: "approved_new",
      resolved_block_id: block.id,
      resolved_revision_id: revisionId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", candidate.id);
  await appendCandidateEvent(supabase, {
    candidateId: candidate.id,
    eventType: "approved_new",
    actorId: actor.id ?? null,
    payload: {
      roomKey,
      blockId: block.id,
      revisionId,
    },
  });

  await supabase.rpc("insert_engagement_event", {
    p_engagement_id: engagementId,
    p_event_type: "block_ingested",
    p_payload: {
      roomKey,
      queueItemId: typedItem.id,
      blockId: block.id,
      sourceType: typedItem.source_type,
      sourceId: typedItem.source_id,
      ...buildActorMetadata(actor),
    },
    p_actor_id: actor.type === "user" ? actor.id ?? null : null,
    p_actor_type: actor.type,
  });

  return {
    success: true as const,
    item: updated,
    block,
    roomKey,
  };
}

export async function rejectQueueItem(
  supabase: SupabaseClient,
  {
    engagementId,
    itemId,
    actor,
  }: {
    engagementId: string;
    itemId: string;
    actor: ActorContext;
  },
) {
  const { data, error } = await supabase
    .from("ingestion_queue")
    .update({
      status: "rejected",
      processed_at: new Date().toISOString(),
      processed_by: actor.id ?? null,
    })
    .eq("engagement_id", engagementId)
    .eq("id", itemId)
    .select()
    .single();

  if (error || !data) {
    return { success: false as const, error: "Failed to reject item" };
  }

  const candidate = await ensureCandidate(supabase, {
    engagementId,
    sourceItemRevisionId: `${data.source_type}:${data.source_id}`,
    suggestedRoomKey: data.suggested_room,
    suggestedBlockType: data.suggested_block?.type || "text",
    proposedSummary: data.summary ?? null,
    proposedPayload: {
      sourceData: data.source_data || {},
      suggestedBlock: data.suggested_block || null,
    },
  });
  assertCandidateTransition(candidate.status as CandidateLifecycleState | undefined, "rejected");
  await supabase
    .from("extraction_candidates")
    .update({
      status: "rejected",
      updated_at: new Date().toISOString(),
    })
    .eq("id", candidate.id);
  await appendCandidateEvent(supabase, {
    candidateId: candidate.id,
    eventType: "rejected",
    actorId: actor.id ?? null,
    payload: {
      queueItemId: itemId,
    },
  });

  await supabase.rpc("insert_engagement_event", {
    p_engagement_id: engagementId,
    p_event_type: "queue_item_rejected",
    p_payload: {
      queueItemId: itemId,
      ...buildActorMetadata(actor),
    },
    p_actor_id: actor.type === "user" ? actor.id ?? null : null,
    p_actor_type: actor.type,
  });

  return { success: true as const, item: data };
}

export async function mergeQueueItem(
  supabase: SupabaseClient,
  {
    engagementId,
    itemId,
    actor,
    targetBlockId,
  }: {
    engagementId: string;
    itemId: string;
    actor: ActorContext;
    targetBlockId: string;
  },
) {
  const { data: item, error: itemError } = await supabase
    .from("ingestion_queue")
    .select("*")
    .eq("id", itemId)
    .eq("engagement_id", engagementId)
    .single();

  if (itemError || !item) {
    return { success: false as const, error: "Item not found" };
  }

  const typedItem = item as QueueItemRow;
  const blockPayload = typedItem.suggested_block;
  const candidate = await ensureCandidate(supabase, {
    engagementId,
    sourceItemRevisionId: `${typedItem.source_type}:${typedItem.source_id}`,
    suggestedRoomKey: typedItem.suggested_room,
    suggestedBlockType: blockPayload?.type || "text",
    proposedSummary: typedItem.summary ?? null,
    proposedPayload: {
      sourceData: typedItem.source_data || {},
      suggestedBlock: blockPayload || null,
    },
  });

  assertCandidateTransition(candidate.status as CandidateLifecycleState | undefined, "approved_merge");
  const { data: targetBlock, error: targetBlockError } = await supabase
    .from("engagement_blocks")
    .select("*")
    .eq("id", targetBlockId)
    .is("archived_at", null)
    .single();

  if (targetBlockError || !targetBlock) {
    return { success: false as const, error: "Target block not found" };
  }

  const mergedContent = [targetBlock.content || "", blockPayload?.content || typedItem.summary || ""]
    .filter(Boolean)
    .join("\n\n")
    .trim();
  const mergedPreview = deriveBlockPreviewText(targetBlock.title, mergedContent);

  const { data: updatedBlock, error: updateError } = await supabase
    .from("engagement_blocks")
    .update({
      content: mergedContent,
      plain_text: mergedContent,
      preview_text: mergedPreview,
      semantic_summary: mergedPreview,
      source_mode: "mixed",
      updated_by: actor.id ?? null,
      updated_by_type: actor.type,
    })
    .eq("id", targetBlockId)
    .select("*")
    .single();

  if (updateError || !updatedBlock) {
    return { success: false as const, error: "Failed to merge into block" };
  }

  const checkpoint = await checkpointBlockRevision(supabase, {
    engagementId,
    block: {
      id: updatedBlock.id,
      room_id: updatedBlock.room_id,
      block_type: updatedBlock.block_type,
      title: updatedBlock.title,
      content: updatedBlock.content,
      preview_text: updatedBlock.preview_text,
      source_mode: updatedBlock.source_mode,
      caption: updatedBlock.caption,
      metadata: updatedBlock.metadata,
      featured: updatedBlock.featured,
      mask_annotations: updatedBlock.mask_annotations,
      order_index: updatedBlock.order_index,
      current_revision_id: updatedBlock.current_revision_id,
      render_state_version: updatedBlock.render_state_version,
    },
    userId: actor.id ?? null,
    reason: "merged_candidate",
    document: createDefaultBlockDocument(mergedContent),
  });

  const { data: updatedItem, error: queueUpdateError } = await supabase
    .from("ingestion_queue")
    .update({
      status: "approved",
      processed_at: new Date().toISOString(),
      processed_by: actor.id ?? null,
    })
    .eq("id", itemId)
    .eq("engagement_id", engagementId)
    .select()
    .single();

  if (queueUpdateError || !updatedItem) {
    return { success: false as const, error: "Failed to update queue item" };
  }

  await supabase
    .from("extraction_candidates")
    .update({
      status: "approved_merge",
      resolved_block_id: targetBlockId,
      resolved_revision_id: checkpoint.revisionId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", candidate.id);
  await appendCandidateEvent(supabase, {
    candidateId: candidate.id,
    eventType: "approved_merge",
    actorId: actor.id ?? null,
    payload: {
      blockId: targetBlockId,
      revisionId: checkpoint.revisionId,
      queueItemId: itemId,
    },
  });

  return { success: true as const, item: updatedItem, block: updatedBlock };
}

export async function supersedeQueueItem(
  supabase: SupabaseClient,
  {
    engagementId,
    itemId,
    actor,
  }: {
    engagementId: string;
    itemId: string;
    actor: ActorContext;
  },
) {
  const { data: item, error: itemError } = await supabase
    .from("ingestion_queue")
    .select("*")
    .eq("id", itemId)
    .eq("engagement_id", engagementId)
    .single();

  if (itemError || !item) return { success: false as const, error: "Item not found" };
  const typedItem = item as QueueItemRow;
  const candidate = await ensureCandidate(supabase, {
    engagementId,
    sourceItemRevisionId: `${typedItem.source_type}:${typedItem.source_id}`,
    suggestedRoomKey: typedItem.suggested_room,
    suggestedBlockType: typedItem.suggested_block?.type || "text",
    proposedSummary: typedItem.summary ?? null,
    proposedPayload: { sourceData: typedItem.source_data || {}, suggestedBlock: typedItem.suggested_block || null },
  });

  assertCandidateTransition(candidate.status as CandidateLifecycleState | undefined, "superseded");
  await supabase
    .from("ingestion_queue")
    .update({
      status: "rejected",
      processed_at: new Date().toISOString(),
      processed_by: actor.id ?? null,
    })
    .eq("id", itemId)
    .eq("engagement_id", engagementId);

  await supabase
    .from("extraction_candidates")
    .update({
      status: "superseded",
      updated_at: new Date().toISOString(),
    })
    .eq("id", candidate.id);
  await appendCandidateEvent(supabase, {
    candidateId: candidate.id,
    eventType: "superseded",
    actorId: actor.id ?? null,
    payload: { queueItemId: itemId },
  });

  return { success: true as const };
}

export async function revertCandidateResolution(
  supabase: SupabaseClient,
  {
    engagementId,
    itemId,
    actor,
  }: {
    engagementId: string;
    itemId: string;
    actor: ActorContext;
  },
) {
  const { data: item, error: itemError } = await supabase
    .from("ingestion_queue")
    .select("*")
    .eq("id", itemId)
    .eq("engagement_id", engagementId)
    .single();
  if (itemError || !item) return { success: false as const, error: "Item not found" };
  const typedItem = item as QueueItemRow;
  const { data: candidate } = await supabase
    .from("extraction_candidates")
    .select("*")
    .eq("engagement_id", engagementId)
    .eq("source_item_revision_id", `${typedItem.source_type}:${typedItem.source_id}`)
    .maybeSingle();

  if (!candidate) return { success: false as const, error: "Candidate not found" };

  if (candidate.status === "approved_new" && candidate.resolved_block_id) {
    await supabase
      .from("engagement_blocks")
      .update({
        archived_at: new Date().toISOString(),
        archived_by: actor.id ?? null,
        updated_by: actor.id ?? null,
        updated_by_type: actor.type,
      })
      .eq("id", candidate.resolved_block_id);
  } else if (candidate.status === "approved_merge") {
    return { success: false as const, error: "Merge reverts are not implemented yet" };
  } else {
    return { success: false as const, error: "Candidate is not revertible" };
  }

  assertCandidateTransition(candidate.status as CandidateLifecycleState | undefined, "reverted");
  await supabase
    .from("ingestion_queue")
    .update({
      status: "pending",
      processed_at: null,
      processed_by: null,
    })
    .eq("id", itemId)
    .eq("engagement_id", engagementId);

  await supabase
    .from("extraction_candidates")
    .update({
      status: "reverted",
      updated_at: new Date().toISOString(),
    })
    .eq("id", candidate.id);
  await appendCandidateEvent(supabase, {
    candidateId: candidate.id,
    eventType: "reverted",
    actorId: actor.id ?? null,
    payload: { queueItemId: itemId, resolvedBlockId: candidate.resolved_block_id },
  });

  return { success: true as const };
}

export async function queueSuggestedBlock(
  supabase: SupabaseClient,
  {
    engagementId,
    integrationId,
    sourceType,
    sourceId,
    sourceData,
    suggestedRoom,
    suggestedBlock,
    summary,
  }: {
    engagementId: string;
    integrationId?: string | null;
    sourceType: "document" | "meeting" | "email" | "slack" | "discord";
    sourceId: string;
    sourceData: Record<string, unknown>;
    suggestedRoom: string;
    suggestedBlock: {
      type: string;
      title?: string;
      content: string;
      metadata?: Record<string, unknown>;
    };
    summary: string;
  },
) {
  const { data: existingItem, error: existingError } = await supabase
    .from("ingestion_queue")
    .select("*")
    .eq("engagement_id", engagementId)
    .eq("source_type", sourceType)
    .eq("source_id", sourceId)
    .maybeSingle();

  if (existingError) {
    return { success: false as const, error: "Failed to check existing queue item" };
  }

  if (existingItem) {
    await ensureCandidate(supabase, {
      engagementId,
      integrationId: integrationId ?? existingItem.integration_id ?? null,
      sourceItemRevisionId: `${sourceType}:${sourceId}`,
      suggestedRoomKey: suggestedRoom,
      suggestedBlockType: suggestedBlock.type,
      proposedSummary: summary,
      proposedPayload: {
        sourceData,
        suggestedBlock,
      },
    });
    return { success: true as const, item: existingItem };
  }

  const { data, error } = await supabase
    .from("ingestion_queue")
    .insert({
      engagement_id: engagementId,
      integration_id: integrationId ?? null,
      source_type: sourceType,
      source_id: sourceId,
      source_data: sourceData,
      suggested_room: suggestedRoom,
      suggested_block: suggestedBlock,
      summary,
      status: "pending",
    })
    .select()
    .single();

  if (error || !data) {
    return { success: false as const, error: "Failed to enqueue suggested block" };
  }

  await ensureCandidate(supabase, {
    engagementId,
    sourceItemRevisionId: `${sourceType}:${sourceId}`,
    suggestedRoomKey: suggestedRoom,
    suggestedBlockType: suggestedBlock.type,
    proposedSummary: summary,
    proposedPayload: {
      sourceData,
      suggestedBlock,
    },
  });

  return { success: true as const, item: data };
}
