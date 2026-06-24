import type { SupabaseClient } from "@supabase/supabase-js";
import { enqueueJob } from "./client";
import type { QueueEnqueueOptions, QueueEnqueueResult } from "./types";

function buildQueueScheduleOptions(args: {
  tenantId?: string | null;
  idempotencyKey?: string | null;
  scheduledFor?: Date | string | null;
}) : QueueEnqueueOptions {
  return {
    tenantId: args.tenantId ?? null,
    idempotencyKey: args.idempotencyKey ?? null,
    scheduledFor: args.scheduledFor ?? null,
  };
}

export function enqueueFounderCampaignDeliveryJob(
  db: SupabaseClient,
  args: {
    tenantId?: string | null;
    campaignId: string;
    scheduledFor?: Date | string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "accelerator.founder-campaign-delivery",
    {
      tenantId: args.tenantId ?? undefined,
      campaignId: args.campaignId,
    },
    buildQueueScheduleOptions({
      tenantId: args.tenantId ?? null,
      idempotencyKey: `accelerator.founder-campaign-delivery:${args.campaignId}`,
      scheduledFor: args.scheduledFor ?? null,
    }),
  );
}

export function enqueueAnalyticsHealthRefreshJob(
  db: SupabaseClient,
  args: {
    tenantId: string;
    portalId?: string | null;
    reason?: string | null;
    triggerEventType?: string | null;
    scheduledFor?: Date | string | null;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "accelerator.analytics-health.refresh",
    {
      tenantId: args.tenantId,
      portalId: args.portalId ?? null,
      reason: args.reason ?? null,
      triggerEventType: args.triggerEventType ?? null,
    },
    buildQueueScheduleOptions({
      tenantId: args.tenantId,
      idempotencyKey: args.idempotencyKey ?? null,
      scheduledFor: args.scheduledFor ?? null,
    }),
  );
}

export function enqueueAcceleratorRecordEvidenceProcessJob(
  db: SupabaseClient,
  args: {
    tenantId: string;
    portalId?: string | null;
    founderId?: string | null;
    evidenceId?: string | null;
    reason?: string | null;
    scheduledFor?: Date | string | null;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "accelerator.records.evidence.process",
    {
      tenantId: args.tenantId,
      portalId: args.portalId ?? null,
      founderId: args.founderId ?? null,
      evidenceId: args.evidenceId ?? null,
      reason: args.reason ?? null,
    },
    buildQueueScheduleOptions({
      tenantId: args.tenantId,
      idempotencyKey: args.idempotencyKey ?? null,
      scheduledFor: args.scheduledFor ?? null,
    }),
  );
}

export function enqueueAcceleratorRecordCrawlRefreshJob(
  db: SupabaseClient,
  args: {
    tenantId: string;
    portalId?: string | null;
    crawlSourceId?: string | null;
    reason?: string | null;
    scheduledFor?: Date | string | null;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "accelerator.records.crawl.refresh",
    {
      tenantId: args.tenantId,
      portalId: args.portalId ?? null,
      crawlSourceId: args.crawlSourceId ?? null,
      reason: args.reason ?? null,
    },
    buildQueueScheduleOptions({
      tenantId: args.tenantId,
      idempotencyKey: args.idempotencyKey ?? null,
      scheduledFor: args.scheduledFor ?? null,
    }),
  );
}

export function enqueueAcceleratorRecordProjectionRefreshJob(
  db: SupabaseClient,
  args: {
    tenantId: string;
    portalId?: string | null;
    founderId?: string | null;
    ventureId?: string | null;
    reason?: string | null;
    triggerEventType?: string | null;
    scheduledFor?: Date | string | null;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "accelerator.records.projection.refresh",
    {
      tenantId: args.tenantId,
      portalId: args.portalId ?? null,
      founderId: args.founderId ?? null,
      ventureId: args.ventureId ?? null,
      reason: args.reason ?? null,
      triggerEventType: args.triggerEventType ?? null,
    },
    buildQueueScheduleOptions({
      tenantId: args.tenantId,
      idempotencyKey: args.idempotencyKey ?? null,
      scheduledFor: args.scheduledFor ?? null,
    }),
  );
}

export function enqueueAcceleratorFieldGatingApplyJob(
  db: SupabaseClient,
  args: {
    tenantId: string;
    fieldPath: string;
    portalId?: string | null;
    reason?: string | null;
    actorId?: string | null;
    actorType?: "user" | "system" | "operator" | null;
    maxRecords?: number | null;
    scheduledFor?: Date | string | null;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "accelerator.field-gating.apply",
    {
      tenantId: args.tenantId,
      fieldPath: args.fieldPath,
      portalId: args.portalId ?? null,
      reason: args.reason ?? null,
      actorId: args.actorId ?? null,
      actorType: args.actorType ?? null,
      maxRecords: args.maxRecords ?? null,
    },
    buildQueueScheduleOptions({
      tenantId: args.tenantId,
      idempotencyKey: args.idempotencyKey ?? null,
      scheduledFor: args.scheduledFor ?? null,
    }),
  );
}

export function enqueueAcceleratorFieldGatingRevokeJob(
  db: SupabaseClient,
  args: {
    tenantId: string;
    fieldPath: string;
    portalId?: string | null;
    reason?: string | null;
    actorId?: string | null;
    actorType?: "user" | "system" | "operator" | null;
    maxRecords?: number | null;
    scheduledFor?: Date | string | null;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "accelerator.field-gating.revoke",
    {
      tenantId: args.tenantId,
      fieldPath: args.fieldPath,
      portalId: args.portalId ?? null,
      reason: args.reason ?? null,
      actorId: args.actorId ?? null,
      actorType: args.actorType ?? null,
      maxRecords: args.maxRecords ?? null,
    },
    buildQueueScheduleOptions({
      tenantId: args.tenantId,
      idempotencyKey: args.idempotencyKey ?? null,
      scheduledFor: args.scheduledFor ?? null,
    }),
  );
}

export function enqueueTenantIndexRefreshJob(
  db: SupabaseClient,
  args: {
    tenantId: string;
    portalId?: string | null;
    reason?: string | null;
    triggerEventType?: string | null;
    scheduledFor?: Date | string | null;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "accelerator.tenant-index.refresh",
    {
      tenantId: args.tenantId,
      portalId: args.portalId ?? null,
      reason: args.reason ?? null,
      triggerEventType: args.triggerEventType ?? null,
    },
    buildQueueScheduleOptions({
      tenantId: args.tenantId,
      idempotencyKey: args.idempotencyKey ?? null,
      scheduledFor: args.scheduledFor ?? null,
    }),
  );
}

export function enqueueFounderHistoryRefreshJob(
  db: SupabaseClient,
  args: {
    tenantId: string;
    reason?: string | null;
    triggerEventType?: string | null;
    indexGeneratedAt?: string | null;
    scheduledFor?: Date | string | null;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "accelerator.founder-history.refresh",
    {
      tenantId: args.tenantId,
      reason: args.reason ?? null,
      triggerEventType: args.triggerEventType ?? null,
      indexGeneratedAt: args.indexGeneratedAt ?? null,
    },
    buildQueueScheduleOptions({
      tenantId: args.tenantId,
      idempotencyKey: args.idempotencyKey ?? null,
      scheduledFor: args.scheduledFor ?? null,
    }),
  );
}

export function enqueueTenantIndexSafetyRebuildJob(
  db: SupabaseClient,
  args: {
    tenantId?: string | null;
    reason?: string | null;
    forceFullRebuild?: boolean;
    scheduledFor?: Date | string | null;
    idempotencyKey?: string | null;
  } = {},
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "accelerator.tenant-index.safety-rebuild",
    {
      tenantId: args.tenantId ?? undefined,
      reason: args.reason ?? null,
      forceFullRebuild: args.forceFullRebuild ?? false,
    },
    buildQueueScheduleOptions({
      tenantId: args.tenantId ?? null,
      idempotencyKey: args.idempotencyKey ?? null,
      scheduledFor: args.scheduledFor ?? null,
    }),
  );
}

export function enqueueTenantMatchRecomputeJob(
  db: SupabaseClient,
  args: {
    tenantId: string;
    reason?: string | null;
    indexGeneratedAt?: string | null;
    scheduledFor?: Date | string | null;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "accelerator.tenant-matches.recompute",
    {
      tenantId: args.tenantId,
      reason: args.reason ?? null,
      indexGeneratedAt: args.indexGeneratedAt ?? null,
    },
    buildQueueScheduleOptions({
      tenantId: args.tenantId,
      idempotencyKey: args.idempotencyKey ?? null,
      scheduledFor: args.scheduledFor ?? null,
    }),
  );
}

export function enqueueFounderCampaignDispatchJob(
  db: SupabaseClient,
  args: {
    tenantId?: string | null;
    campaignId: string;
    scheduledFor?: Date | string | null;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "accelerator.founder-campaign.dispatch",
    {
      tenantId: args.tenantId ?? undefined,
      campaignId: args.campaignId,
    },
    buildQueueScheduleOptions({
      tenantId: args.tenantId ?? null,
      idempotencyKey: args.idempotencyKey ?? `accelerator.founder-campaign.dispatch:${args.campaignId}`,
      scheduledFor: args.scheduledFor ?? null,
    }),
  );
}

export function enqueueProposalPersistenceJob(
  db: SupabaseClient,
  args: {
    tenantId: string;
    portalId: string;
    proposalId: string;
    reason?: string | null;
    triggerEventType?: string | null;
    scheduledFor?: Date | string | null;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "accelerator.proposal.persist",
    {
      tenantId: args.tenantId,
      portalId: args.portalId,
      proposalId: args.proposalId,
      reason: args.reason ?? null,
      triggerEventType: args.triggerEventType ?? null,
    },
    buildQueueScheduleOptions({
      tenantId: args.tenantId,
      idempotencyKey: args.idempotencyKey ?? null,
      scheduledFor: args.scheduledFor ?? null,
    }),
  );
}

export function enqueueStaleProfileDetectJob(
  db: SupabaseClient,
  args: {
    tenantId?: string | null;
    reason?: string | null;
    scheduledFor?: Date | string | null;
    idempotencyKey?: string | null;
  } = {},
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "accelerator.stale-profile.detect",
    {
      tenantId: args.tenantId ?? undefined,
      reason: args.reason ?? null,
    },
    buildQueueScheduleOptions({
      tenantId: args.tenantId ?? null,
      idempotencyKey: args.idempotencyKey ?? null,
      scheduledFor: args.scheduledFor ?? null,
    }),
  );
}

export function enqueueSummarizeJob(
  db: SupabaseClient,
  args: {
    tenantId?: string | null;
    queueItemId: string;
    engagementId: string;
    sourceType?: string;
    content: string | Record<string, unknown>;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "ingestion.summarize",
    {
      queueItemId: args.queueItemId,
      engagementId: args.engagementId,
      sourceType: args.sourceType,
      content: args.content,
    },
    {
      tenantId: args.tenantId ?? null,
      idempotencyKey: `ingestion.summarize:${args.queueItemId}`,
    },
  );
}

export function enqueueSummarizeAndIngestJob(
  db: SupabaseClient,
  args: {
    tenantId?: string | null;
    queueItemId: string;
    engagementId: string;
    integrationId?: string;
    sourceType?: string;
    sourceId?: string;
    content: string | Record<string, unknown>;
    sourceData?: Record<string, unknown>;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "ingestion.summarize-and-ingest",
    {
      queueItemId: args.queueItemId,
      engagementId: args.engagementId,
      integrationId: args.integrationId,
      sourceType: args.sourceType,
      sourceId: args.sourceId,
      content: args.content,
      sourceData: args.sourceData,
    },
    {
      tenantId: args.tenantId ?? null,
      idempotencyKey: `ingestion.summarize-and-ingest:${args.queueItemId}`,
    },
  );
}

export function enqueueCreateBlockJob(
  db: SupabaseClient,
  args: {
    tenantId?: string | null;
    engagementId: string;
    roomKey: string;
    blockType?: string;
    blockContent: string;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "engagement.create-block",
    {
      engagementId: args.engagementId,
      roomKey: args.roomKey,
      blockType: args.blockType,
      blockContent: args.blockContent,
    },
    {
      tenantId: args.tenantId ?? null,
      idempotencyKey: args.idempotencyKey ?? null,
    },
  );
}

export function enqueueObservationFollowupJob(
  db: SupabaseClient,
  args: {
    tenantId?: string | null;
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
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "live-deal-room.observation-followup",
    {
      observationId: args.observationId,
      engagementId: args.engagementId,
      sourceKind: args.sourceKind,
      observationType: args.observationType,
      provider: args.provider,
      externalId: args.externalId,
      content: args.content,
      actorId: args.actorId,
      actorType: args.actorType,
      automationAccountId: args.automationAccountId,
      workerIdPrefix: args.workerIdPrefix,
    },
    {
      tenantId: args.tenantId ?? null,
      idempotencyKey: `live-deal-room.observation-followup:${args.observationId}`,
    },
  );
}

export function enqueueLiveDealRoomRuntimeJob(
  db: SupabaseClient,
  args: {
    tenantId?: string | null;
    engagementId?: string;
    maxObservations?: number;
    maxDocumentRuns?: number;
    staleMinutes?: number;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "live-deal-room.runtime",
    {
      engagementId: args.engagementId,
      maxObservations: args.maxObservations,
      maxDocumentRuns: args.maxDocumentRuns,
      staleMinutes: args.staleMinutes,
    },
    {
      tenantId: args.tenantId ?? null,
      idempotencyKey: args.idempotencyKey ?? null,
    },
  );
}

export function enqueueAutomationEventsRuntimeJob(
  db: SupabaseClient,
  args: {
    tenantId?: string | null;
    maxEvents?: number;
    maxDeliveries?: number;
    sinceHours?: number;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "automation-events.runtime",
    {
      tenantId: args.tenantId ?? undefined,
      maxEvents: args.maxEvents,
      maxDeliveries: args.maxDeliveries,
      sinceHours: args.sinceHours,
    },
    {
      tenantId: args.tenantId ?? null,
      idempotencyKey: args.idempotencyKey ?? null,
    },
  );
}

export function enqueueEmailReputationCheckJob(
  db: SupabaseClient,
  args: {
    tenantId?: string | null;
    lookbackHours?: number;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "email.reputation-check",
    {
      tenantId: args.tenantId ?? undefined,
      lookbackHours: args.lookbackHours,
    },
    {
      tenantId: args.tenantId ?? null,
      idempotencyKey: args.idempotencyKey ?? null,
    },
  );
}

export function enqueueNotificationsRuntimeJob(
  db: SupabaseClient,
  args: {
    tenantId?: string | null;
    fleetId?: string;
    engagementId?: string;
    maxEvents?: number;
    maxRecords?: number;
    sinceHours?: number;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "notifications.runtime",
    {
      tenantId: args.tenantId ?? undefined,
      fleetId: args.fleetId,
      engagementId: args.engagementId,
      maxEvents: args.maxEvents,
      maxRecords: args.maxRecords,
      sinceHours: args.sinceHours,
    },
    {
      tenantId: args.tenantId ?? null,
      idempotencyKey: args.idempotencyKey ?? null,
    },
  );
}

export function enqueueBillingDailyUsageRollupJob(
  db: SupabaseClient,
  args: {
    tenantId?: string | null;
    usageDate?: string;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "billing.daily-usage-rollup",
    {
      tenantId: args.tenantId ?? undefined,
      usageDate: args.usageDate,
    },
    {
      tenantId: args.tenantId ?? null,
      idempotencyKey: args.idempotencyKey ?? null,
    },
  );
}

export function enqueueBillingDunningReminderJob(
  db: SupabaseClient,
  args: {
    tenantId?: string | null;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "billing.dunning-reminder",
    {
      tenantId: args.tenantId ?? undefined,
    },
    {
      tenantId: args.tenantId ?? null,
      idempotencyKey: args.idempotencyKey ?? null,
    },
  );
}

export function enqueueTenantInvitationExpiryJob(
  db: SupabaseClient,
  args: {
    tenantId?: string | null;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "tenant.invitation-expiry",
    {
      tenantId: args.tenantId ?? undefined,
    },
    {
      tenantId: args.tenantId ?? null,
      idempotencyKey: args.idempotencyKey ?? null,
    },
  );
}

export function enqueueImmigrationQuestionnaireNormalizationJob(
  db: SupabaseClient,
  args: {
    tenantId?: string | null;
    submissionId: string;
    scheduledFor?: Date | string | null;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "immigration.questionnaire.normalize",
    {
      tenantId: args.tenantId ?? undefined,
      submissionId: args.submissionId,
    },
    buildQueueScheduleOptions({
      tenantId: args.tenantId ?? null,
      idempotencyKey: args.idempotencyKey ?? `immigration.questionnaire.normalize:${args.submissionId}`,
      scheduledFor: args.scheduledFor ?? null,
    }),
  );
}

export function enqueueImmigrationSmartIntakeRenderJob(
  db: SupabaseClient,
  args: {
    tenantId?: string | null;
    renderRunId: string;
    scheduledFor?: Date | string | null;
    idempotencyKey?: string | null;
  },
): Promise<QueueEnqueueResult> {
  return enqueueJob(
    db,
    "immigration.forms.render",
    {
      tenantId: args.tenantId ?? undefined,
      renderRunId: args.renderRunId,
    },
    buildQueueScheduleOptions({
      tenantId: args.tenantId ?? null,
      idempotencyKey: args.idempotencyKey ?? `immigration.forms.render:${args.renderRunId}`,
      scheduledFor: args.scheduledFor ?? null,
    }),
  );
}
