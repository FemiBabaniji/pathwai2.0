import { acceleratorAnalyticsHealthRefreshJob } from "../accelerator-analytics-health-refresh";
import { acceleratorDocumentContextProcessJob } from "../accelerator-document-context-process";
import { acceleratorDocumentContextReembedJob } from "../accelerator-document-context-reembed";
import { acceleratorFieldGatingApplyJob } from "../accelerator-field-gating-apply";
import { acceleratorFieldGatingRevokeJob } from "../accelerator-field-gating-revoke";
import { acceleratorRecordsCrawlRefreshJob } from "../accelerator-records-crawl-refresh";
import { acceleratorRecordsEvidenceProcessJob } from "../accelerator-records-evidence-process";
import { acceleratorRecordsProjectionRefreshJob } from "../accelerator-records-projection-refresh";
import { acceleratorFounderHistoryRefreshJob } from "../accelerator-founder-history-refresh";
import { acceleratorFounderCampaignDeliveryJob } from "../accelerator-founder-campaign-delivery";
import { acceleratorFounderCampaignDispatchJob } from "../accelerator-founder-campaign-dispatch";
import { acceleratorRequestCycleMaterializeJob } from "../accelerator-request-cycle-materialize";
import { acceleratorProposalPersistJob } from "../accelerator-proposal-persist";
import { acceleratorStaleProfileDetectJob } from "../accelerator-stale-profile-detect";
import { acceleratorTenantIndexRefreshJob } from "../accelerator-tenant-index-refresh";
import { acceleratorTenantIndexSafetyRebuildJob } from "../accelerator-tenant-index-safety-rebuild";
import { acceleratorTenantMatchesRecomputeJob } from "../accelerator-tenant-matches-recompute";
import type { KnownQueueJobName, QueueCronDefinition, QueueJobDefinition } from "@/lib/queue/types";

type AnyQueueJobDefinition = {
  [Name in KnownQueueJobName]: QueueJobDefinition<Name>;
}[KnownQueueJobName];

function defineQueueJobFamily<const T extends readonly AnyQueueJobDefinition[]>(definitions: T) {
  return definitions;
}

export const acceleratorQueueJobDefinitions = defineQueueJobFamily([
  acceleratorAnalyticsHealthRefreshJob,
  acceleratorDocumentContextProcessJob,
  acceleratorDocumentContextReembedJob,
  acceleratorFieldGatingApplyJob,
  acceleratorFieldGatingRevokeJob,
  acceleratorRecordsEvidenceProcessJob,
  acceleratorRecordsCrawlRefreshJob,
  acceleratorRecordsProjectionRefreshJob,
  acceleratorFounderHistoryRefreshJob,
  acceleratorTenantIndexRefreshJob,
  acceleratorTenantIndexSafetyRebuildJob,
  acceleratorTenantMatchesRecomputeJob,
  acceleratorRequestCycleMaterializeJob,
  acceleratorFounderCampaignDispatchJob,
  acceleratorFounderCampaignDeliveryJob,
  acceleratorProposalPersistJob,
  acceleratorStaleProfileDetectJob,
] as const);

export const acceleratorQueueCronDefinitions: QueueCronDefinition[] = [
  {
    jobName: "accelerator.document-context.reembed",
    cadenceMinutes: 60,
    buildPayload: () => ({
      reason: "document_context_reembed_scan",
      maxDocuments: 25,
    }),
  },
  {
    jobName: "accelerator.records.crawl.refresh",
    cadenceMinutes: 12 * 60,
    buildPayload: () => ({
      reason: "records_crawl_refresh_cron",
    }),
  },
  {
    jobName: "accelerator.tenant-index.safety-rebuild",
    cadenceMinutes: 6 * 60,
    buildPayload: () => ({
      reason: "tenant_index_safety_rebuild",
      forceFullRebuild: true,
    }),
  },
  {
    jobName: "accelerator.request-cycle.materialize",
    cadenceMinutes: 15,
    buildPayload: () => ({
      reason: "request_cycle_materialize_cron",
    }),
  },
  {
    jobName: "accelerator.stale-profile.detect",
    cadenceMinutes: 24 * 60,
    buildPayload: () => ({
      reason: "stale_profile_detect_cron",
    }),
  },
];
