import { processAcceleratorRecordCrawlSource } from "@/lib/accelerator/records/service";
import type { QueueJobDefinition } from "@/lib/queue/types";

export const acceleratorRecordsCrawlRefreshJob: QueueJobDefinition<"accelerator.records.crawl.refresh"> = {
  jobName: "accelerator.records.crawl.refresh",
  async handler({ db, job }) {
    const payload = job.payload;
    const tenantId = payload.tenantId ?? job.tenantId ?? null;

    if (!tenantId) {
      throw new Error("Missing tenantId for records crawl refresh job");
    }

    if (!payload.crawlSourceId) {
      let query = db
        .from("accelerator_crawl_sources")
        .select("id")
        .eq("tenant_id", tenantId)
        .eq("status", "active")
        .or("next_crawl_at.is.null,next_crawl_at.lte." + new Date().toISOString())
        .order("next_crawl_at", { ascending: true, nullsFirst: true })
        .limit(5);

      if (payload.portalId) {
        query = query.eq("portal_id", payload.portalId);
      }

      const { data, error } = await query;
      if (error) {
        throw new Error(error.message || "Failed to load due records crawl sources");
      }

      const dueSourceIds = (data ?? [])
        .flatMap((row) => typeof row?.id === "string" ? [row.id] : []);

      if (dueSourceIds.length === 0) {
        return {
          tenantId,
          skipped: true,
          reason: "No due crawl sources were available",
        };
      }

      const processed = [];
      for (const crawlSourceId of dueSourceIds) {
        const snapshot = await processAcceleratorRecordCrawlSource({
          db,
          tenantId,
          crawlSourceId,
        });
        processed.push({
          crawlSourceId,
          snapshotId: snapshot?.id ?? null,
          status: snapshot?.status ?? "skipped",
        });
      }

      return {
        tenantId,
        processedCount: processed.length,
        processed,
      };
    }

    const snapshot = await processAcceleratorRecordCrawlSource({
      db,
      tenantId,
      crawlSourceId: payload.crawlSourceId,
    });

    return {
      tenantId,
      crawlSourceId: payload.crawlSourceId,
      snapshotId: snapshot?.id ?? null,
      status: snapshot?.status ?? "skipped",
    };
  },
};
