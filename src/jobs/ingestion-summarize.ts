import type { QueueJobDefinition } from "@/lib/queue/types";
import { assertEngagementTenantScope, generateAISummary, stringifyJobContent } from "./shared";

export const ingestionSummarizeJob: QueueJobDefinition<"ingestion.summarize"> = {
  jobName: "ingestion.summarize",
  aliases: ["summarize"],
  async handler({ db, job }) {
    const payload = job.payload;

    if (!payload.queueItemId || !payload.engagementId || !payload.content) {
      throw new Error("Missing queueItemId, engagementId, or content for ingestion summarize job");
    }

    await assertEngagementTenantScope(db, payload.engagementId, job.tenantId);

    const contentText = stringifyJobContent(payload.content);
    const summary = await generateAISummary(contentText, payload.sourceType || "unknown");

    const { error } = await db
      .from("ingestion_queue")
      .update({
        summary: summary.text,
        suggested_room: summary.suggestedRoom,
        suggested_block: summary.suggestedBlock,
      })
      .eq("id", payload.queueItemId);

    if (error) {
      throw new Error(error.message || "Failed to update ingestion queue summary");
    }

    return {
      queueItemId: payload.queueItemId,
      summary: summary.text,
      suggestedRoom: summary.suggestedRoom,
    };
  },
};
