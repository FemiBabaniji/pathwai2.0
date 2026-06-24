import type { QueueJobDefinition } from "@/lib/queue/types";
import { assertEngagementTenantScope } from "./shared";

export const engagementCreateBlockJob: QueueJobDefinition<"engagement.create-block"> = {
  jobName: "engagement.create-block",
  aliases: ["create_block"],
  async handler({ db, job }) {
    const payload = job.payload;

    if (!payload.engagementId || !payload.roomKey || !payload.blockContent) {
      throw new Error("Missing required fields for create-block job");
    }

    await assertEngagementTenantScope(db, payload.engagementId, job.tenantId);

    const { data: room, error: roomError } = await db
      .from("engagement_rooms")
      .select("id")
      .eq("engagement_id", payload.engagementId)
      .eq("key", payload.roomKey)
      .single();

    if (roomError) {
      throw new Error(roomError.message || `Room ${payload.roomKey} not found`);
    }

    const { data: nextOrder, error: nextOrderError } = await db.rpc("get_next_block_order", {
      p_room_id: room.id,
    });

    if (nextOrderError) {
      throw new Error(nextOrderError.message || "Failed to resolve next block order");
    }

    const { data: block, error: blockError } = await db
      .from("engagement_blocks")
      .insert({
        room_id: room.id,
        block_type: payload.blockType || "text",
        content: payload.blockContent,
        order_index: typeof nextOrder === "number" ? nextOrder : 0,
        updated_by_type: "system",
      })
      .select("id")
      .single();

    if (blockError) {
      throw new Error(blockError.message || "Failed to create block");
    }

    return {
      blockId: typeof block?.id === "string" ? block.id : null,
    };
  },
};
