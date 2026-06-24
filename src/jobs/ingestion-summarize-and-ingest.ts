import type { QueueJobDefinition } from "@/lib/queue/types";
import { assertEngagementTenantScope, generateAISummary, stringifyJobContent } from "./shared";

export const ingestionSummarizeAndIngestJob: QueueJobDefinition<"ingestion.summarize-and-ingest"> = {
  jobName: "ingestion.summarize-and-ingest",
  aliases: ["summarize_and_ingest"],
  async handler({ db, job }) {
    const payload = job.payload;

    if (!payload.queueItemId || !payload.engagementId || !payload.content) {
      throw new Error("Missing required fields for summarize-and-ingest job");
    }

    await assertEngagementTenantScope(db, payload.engagementId, job.tenantId);

    const contentText = stringifyJobContent(payload.content);
    const summary = await generateAISummary(contentText, payload.sourceType || "unknown");

    const { error: queueError } = await db
      .from("ingestion_queue")
      .update({
        summary: summary.text,
        suggested_room: summary.suggestedRoom,
        suggested_block: summary.suggestedBlock,
        processed_at: new Date().toISOString(),
      })
      .eq("id", payload.queueItemId);

    if (queueError) {
      throw new Error(queueError.message || "Failed to update ingestion queue item");
    }

    const { data: room, error: roomError } = await db
      .from("engagement_rooms")
      .select("id")
      .eq("engagement_id", payload.engagementId)
      .eq("key", summary.suggestedRoom || "meetings")
      .maybeSingle();

    if (roomError) {
      throw new Error(roomError.message || "Failed to load engagement room");
    }

    let roomId = typeof room?.id === "string" ? room.id : null;

    if (!roomId) {
      const { data: fallbackRoom, error: fallbackError } = await db
        .from("engagement_rooms")
        .select("id")
        .eq("engagement_id", payload.engagementId)
        .limit(1)
        .maybeSingle();

      if (fallbackError) {
        throw new Error(fallbackError.message || "Failed to load fallback room");
      }

      roomId = typeof fallbackRoom?.id === "string" ? fallbackRoom.id : null;
    }

    if (!roomId) {
      throw new Error(`No room found for engagement ${payload.engagementId}`);
    }

    const { data: nextOrder, error: nextOrderError } = await db.rpc("get_next_block_order", {
      p_room_id: roomId,
    });

    if (nextOrderError) {
      throw new Error(nextOrderError.message || "Failed to resolve next block order");
    }

    const { data: block, error: blockError } = await db
      .from("engagement_blocks")
      .insert({
        room_id: roomId,
        block_type: summary.suggestedBlock.type || "text",
        content: summary.suggestedBlock.content || summary.text || contentText.slice(0, 2000),
        metadata: {
          source: payload.sourceType,
          sourceId: payload.sourceId,
          sourceData: payload.sourceData,
          summary: summary.text,
          autoIngested: true,
          ingestedAt: new Date().toISOString(),
        },
        order_index: typeof nextOrder === "number" ? nextOrder : 0,
        updated_by_type: "system",
      })
      .select("id")
      .single();

    if (blockError) {
      throw new Error(blockError.message || "Failed to create engagement block");
    }

    const { error: eventError } = await db.rpc("insert_engagement_event", {
      p_engagement_id: payload.engagementId,
      p_event_type: "block_auto_ingested",
      p_payload: {
        blockId: block?.id,
        roomKey: summary.suggestedRoom || "meetings",
        sourceType: payload.sourceType,
        sourceId: payload.sourceId,
        queueItemId: payload.queueItemId,
      },
      p_actor_id: null,
      p_actor_type: "system",
    });

    if (eventError) {
      throw new Error(eventError.message || "Failed to record auto-ingest event");
    }

    return {
      queueItemId: payload.queueItemId,
      blockId: typeof block?.id === "string" ? block.id : null,
      roomKey: summary.suggestedRoom || "meetings",
      summary: summary.text,
    };
  },
};
