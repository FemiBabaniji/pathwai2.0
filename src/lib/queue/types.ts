import type { SupabaseClient } from "@supabase/supabase-js";

export const DEFAULT_QUEUE_MAX_ATTEMPTS = 4;
export const DEFAULT_QUEUE_RETRY_DELAYS_MS = [60_000, 5 * 60_000, 15 * 60_000] as const;

export type QueueJobName =
  | "accelerator.analytics-health.refresh"
  | "accelerator.document-context.process"
  | "accelerator.document-context.reembed"
  | "accelerator.records.evidence.process"
  | "accelerator.records.crawl.refresh"
  | "accelerator.records.projection.refresh"
  | "accelerator.field-gating.apply"
  | "accelerator.field-gating.revoke"
  | "accelerator.founder-history.refresh"
  | "accelerator.tenant-index.refresh"
  | "accelerator.tenant-index.safety-rebuild"
  | "accelerator.tenant-matches.recompute"
  | "accelerator.request-cycle.materialize"
  | "accelerator.founder-campaign.dispatch"
  | "accelerator.proposal.persist"
  | "accelerator.stale-profile.detect"
  | "accelerator.founder-campaign-delivery"
  | "ingestion.summarize"
  | "ingestion.summarize-and-ingest"
  | "engagement.create-block"
  | "live-deal-room.observation-followup"
  | "live-deal-room.runtime"
  | "automation-events.runtime"
  | "email.reputation-check"
  | "notifications.runtime"
  | "billing.daily-usage-rollup"
  | "billing.dunning-reminder"
  | "tenant.invitation-expiry"
  | "immigration.questionnaire.normalize"
  | "immigration.forms.render";

export type LegacyQueueJobName =
  | "summarize"
  | "summarize_and_ingest"
  | "create_block"
  | "process_observation_followup";

export type KnownQueueJobName = QueueJobName | LegacyQueueJobName;

export type QueueJobPayloadByName = {
  "accelerator.analytics-health.refresh": {
    tenantId?: string;
    portalId?: string | null;
    reason?: string | null;
    triggerEventType?: string | null;
  };
  "accelerator.document-context.process": {
    tenantId?: string;
    portalId: string;
    fileRef: string;
    processingFileRef?: string | null;
    contentHash?: string | null;
    documentAssetId?: string | null;
    managedObjectId?: string | null;
    memberId?: string | null;
    sourceEventId?: string | null;
    accessPolicySnapshot?: Record<string, unknown> | null;
    label: string;
    contentType?: string | null;
    documentClassification?: string | null;
    portalGroup?: "pitch_investor" | "pilot_results" | "reference" | null;
    contentOrigin?: "upload" | "external" | null;
    uploadedAt?: string | null;
    actorType?: string | null;
    runtimeFamily?: "accelerator" | "immigration" | null;
    replayOfJobId?: string | null;
    replayReason?: string | null;
  };
  "accelerator.document-context.reembed": {
    tenantId?: string;
    portalId?: string | null;
    reason?: string | null;
    maxDocuments?: number | null;
  };
  "accelerator.records.evidence.process": {
    tenantId?: string;
    portalId?: string | null;
    founderId?: string | null;
    evidenceId?: string | null;
    reason?: string | null;
  };
  "accelerator.records.crawl.refresh": {
    tenantId?: string;
    portalId?: string | null;
    crawlSourceId?: string | null;
    reason?: string | null;
  };
  "accelerator.records.projection.refresh": {
    tenantId?: string;
    portalId?: string | null;
    founderId?: string | null;
    ventureId?: string | null;
    reason?: string | null;
    triggerEventType?: string | null;
  };
  "accelerator.field-gating.apply": {
    tenantId?: string;
    fieldPath: string;
    portalId?: string | null;
    reason?: string | null;
    actorId?: string | null;
    actorType?: "user" | "system" | "operator" | null;
    maxRecords?: number | null;
  };
  "accelerator.field-gating.revoke": {
    tenantId?: string;
    fieldPath: string;
    portalId?: string | null;
    reason?: string | null;
    actorId?: string | null;
    actorType?: "user" | "system" | "operator" | null;
    maxRecords?: number | null;
  };
  "accelerator.founder-history.refresh": {
    tenantId?: string;
    reason?: string | null;
    triggerEventType?: string | null;
    indexGeneratedAt?: string | null;
  };
  "accelerator.tenant-index.refresh": {
    tenantId?: string;
    portalId?: string | null;
    reason?: string | null;
    triggerEventType?: string | null;
  };
  "accelerator.tenant-index.safety-rebuild": {
    tenantId?: string;
    reason?: string | null;
    forceFullRebuild?: boolean;
  };
  "accelerator.tenant-matches.recompute": {
    tenantId?: string;
    reason?: string | null;
    indexGeneratedAt?: string | null;
  };
  "accelerator.request-cycle.materialize": {
    tenantId?: string;
    maxTemplates?: number;
    reason?: string | null;
  };
  "accelerator.founder-campaign.dispatch": {
    tenantId?: string;
    campaignId: string;
  };
  "accelerator.proposal.persist": {
    tenantId?: string;
    portalId: string;
    proposalId: string;
    reason?: string | null;
    triggerEventType?: string | null;
  };
  "accelerator.stale-profile.detect": {
    tenantId?: string;
    reason?: string | null;
  };
  "accelerator.founder-campaign-delivery": {
    tenantId?: string;
    campaignId: string;
  };
  "ingestion.summarize": {
    queueItemId: string;
    engagementId: string;
    sourceType?: string;
    content: string | Record<string, unknown>;
  };
  "ingestion.summarize-and-ingest": {
    queueItemId: string;
    engagementId: string;
    integrationId?: string;
    sourceType?: string;
    sourceId?: string;
    content: string | Record<string, unknown>;
    sourceData?: Record<string, unknown>;
  };
  "engagement.create-block": {
    engagementId: string;
    roomKey: string;
    blockType?: string;
    blockContent: string;
  };
  "live-deal-room.observation-followup": {
    observationId: string;
    engagementId: string;
    sourceKind: string;
    observationType: string;
    provider: string;
    externalId: string | null;
    content: Record<string, unknown>;
    actorId: string | null;
    actorType: "user" | "ai" | "system";
    automationAccountId: string | null;
    workerIdPrefix: string;
  };
  "live-deal-room.runtime": {
    engagementId?: string;
    maxObservations?: number;
    maxDocumentRuns?: number;
    staleMinutes?: number;
  };
  "automation-events.runtime": {
    tenantId?: string;
    maxEvents?: number;
    maxDeliveries?: number;
    sinceHours?: number;
  };
  "email.reputation-check": {
    tenantId?: string;
    lookbackHours?: number;
  };
  "notifications.runtime": {
    tenantId?: string;
    fleetId?: string;
    engagementId?: string;
    maxEvents?: number;
    maxRecords?: number;
    sinceHours?: number;
  };
  "billing.daily-usage-rollup": {
    tenantId?: string;
    usageDate?: string;
  };
  "billing.dunning-reminder": {
    tenantId?: string;
  };
  "tenant.invitation-expiry": {
    tenantId?: string;
  };
  "immigration.questionnaire.normalize": {
    tenantId?: string;
    submissionId: string;
  };
  "immigration.forms.render": {
    tenantId?: string;
    renderRunId: string;
  };
  summarize: QueueJobPayloadByName["ingestion.summarize"];
  summarize_and_ingest: QueueJobPayloadByName["ingestion.summarize-and-ingest"];
  create_block: QueueJobPayloadByName["engagement.create-block"];
  process_observation_followup: QueueJobPayloadByName["live-deal-room.observation-followup"];
};

export type QueueJobPayload<Name extends KnownQueueJobName = KnownQueueJobName> =
  QueueJobPayloadByName[Name];

export type QueueJobRecord<Name extends KnownQueueJobName = KnownQueueJobName> = {
  id: string;
  jobName: Name;
  payload: QueueJobPayload<Name>;
  tenantId: string | null;
  attempts: number;
  maxAttempts: number;
  scheduledFor: string;
  lockedBy: string | null;
  idempotencyKey: string | null;
  status: string;
  errorMessage: string | null;
};

export type QueueEnqueueOptions = {
  delayMs?: number;
  scheduledFor?: Date | string | null;
  maxAttempts?: number;
  tenantId?: string | null;
  idempotencyKey?: string | null;
  queueName?: string;
};

export type QueueEnqueueResult = {
  jobId: string | null;
  duplicate: boolean;
  scheduledFor: string;
};

export type QueueRetryOutcome =
  | { status: "retried"; scheduledFor: string }
  | { status: "dead_lettered"; scheduledFor: null };

export type QueueJobHandlerContext<Name extends KnownQueueJobName = KnownQueueJobName> = {
  db: SupabaseClient;
  job: QueueJobRecord<Name>;
  workerId: string;
  now: Date;
};

export type QueueJobHandler<Name extends KnownQueueJobName = KnownQueueJobName> =
  (context: QueueJobHandlerContext<Name>) => Promise<Record<string, unknown> | null | void>;

export type QueueJobDefinition<Name extends KnownQueueJobName = KnownQueueJobName> = {
  jobName: Name;
  aliases?: KnownQueueJobName[];
  handler: QueueJobHandler<Name>;
};

export type QueueCronDefinition<Name extends QueueJobName = QueueJobName> = {
  jobName: Name;
  cadenceMinutes: number;
  buildPayload: (args: {
    now: Date;
    slotStartIso: string;
  }) => QueueJobPayloadByName[Name];
};

export type ClaimedQueueJobRow = {
  job_id?: string | null;
  job_type?: string | null;
  payload?: unknown;
  attempts?: number | null;
  max_attempts?: number | null;
  scheduled_for?: string | null;
  tenant_id?: string | null;
  idempotency_key?: string | null;
};

export type QueueProcessResult = {
  processed: number;
  succeeded: number;
  failed: number;
  retried: number;
  deadLettered: number;
  queuedCronJobs: number;
  releasedStaleJobs: number;
  errors: string[];
  results: Array<{
    jobId: string;
    jobName: string;
    result: Record<string, unknown> | null;
  }>;
};
