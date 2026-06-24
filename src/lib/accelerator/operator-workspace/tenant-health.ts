import type { SupabaseClient } from "@supabase/supabase-js";
import { loadPersistedTenantPortfolioIndexProjection } from "@/lib/accelerator/background-jobs/tenant-index-projections";
import {
  buildProjectionStalenessSignal,
  loadTenantPortfolioProjectionFreshnessRows,
} from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index-staleness";
import {
  isMissingSupabaseRelationError,
  warnSupabaseMissingRelation,
} from "@/lib/accelerator/schema-fallback";
import type {
  OperatorWorkspaceDocumentIndexHealthSummary,
  OperatorWorkspaceJobLagSummary,
  OperatorWorkspaceProjectionDriftSummary,
  OperatorWorkspaceTenantHealthStatus,
  OperatorWorkspaceTenantHealthSummary,
} from "./types";

const RELEVANT_JOB_NAMES = [
  "accelerator.analytics-health.refresh",
  "accelerator.document-context.process",
  "accelerator.document-context.reembed",
  "accelerator.founder-history.refresh",
  "accelerator.records.evidence.process",
  "accelerator.records.projection.refresh",
  "accelerator.tenant-index.refresh",
  "accelerator.tenant-index.safety-rebuild",
  "accelerator.tenant-matches.recompute",
] as const;

const JOB_LAG_WARNING_THRESHOLD_MINUTES = 10;
const JOB_PROCESSING_STUCK_THRESHOLD_MINUTES = 15;
const PROJECTION_DRIFT_THRESHOLD_MINUTES = 15;
const DOCUMENT_INDEX_STUCK_THRESHOLD_MINUTES = 15;

type BackgroundJobHealthRow = {
  job_type?: string | null;
  status?: string | null;
  scheduled_for?: string | null;
  locked_at?: string | null;
};

type DocumentContextHealthRow = {
  processing_status?: string | null;
  processed_at?: string | null;
  uploaded_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readIsoMs(value: string | null | undefined) {
  if (!value) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function diffMinutes(nowMs: number, value: string | null | undefined) {
  const valueMs = readIsoMs(value);
  if (valueMs === null) return null;
  return Math.max(0, Math.round((nowMs - valueMs) / 60_000));
}

function diffBetweenMinutes(later: string | null | undefined, earlier: string | null | undefined) {
  const laterMs = readIsoMs(later);
  const earlierMs = readIsoMs(earlier);
  if (laterMs === null || earlierMs === null) return null;
  return laterMs > earlierMs
    ? Math.round((laterMs - earlierMs) / 60_000)
    : 0;
}

function mergeHealthStatuses(
  ...statuses: readonly OperatorWorkspaceTenantHealthStatus[]
): OperatorWorkspaceTenantHealthStatus {
  if (statuses.includes("blocked")) return "blocked";
  if (statuses.includes("needs_attention")) return "needs_attention";
  return "healthy";
}

function pickEarlierIso(left: string | null, right: string | null) {
  if (!left) return right;
  if (!right) return left;
  return readIsoMs(left)! <= readIsoMs(right)! ? left : right;
}

function pickLaterIso(left: string | null, right: string | null) {
  if (!left) return right;
  if (!right) return left;
  return readIsoMs(left)! >= readIsoMs(right)! ? left : right;
}

function buildJobLagSummary(args: {
  jobs: readonly BackgroundJobHealthRow[];
  nowMs: number;
}): OperatorWorkspaceJobLagSummary {
  const pendingJobs = args.jobs.filter((job) => job.status === "pending");
  const processingJobs = args.jobs.filter((job) => job.status === "processing");
  const failedJobs = args.jobs.filter((job) => job.status === "failed");
  const deadLetterJobs = args.jobs.filter((job) => job.status === "dead_letter");
  const overdueJobs = pendingJobs.filter((job) => {
    const lagMinutes = diffMinutes(args.nowMs, readString(job.scheduled_for));
    return lagMinutes !== null && lagMinutes >= JOB_LAG_WARNING_THRESHOLD_MINUTES;
  });
  const stuckJobs = processingJobs.filter((job) => {
    const processingMinutes = diffMinutes(args.nowMs, readString(job.locked_at));
    return processingMinutes !== null && processingMinutes >= JOB_PROCESSING_STUCK_THRESHOLD_MINUTES;
  });

  let maxLagMinutes: number | null = null;
  let oldestPendingJobName: string | null = null;
  let oldestPendingScheduledFor: string | null = null;
  for (const job of overdueJobs) {
    const lagMinutes = diffMinutes(args.nowMs, readString(job.scheduled_for));
    if (lagMinutes === null || (maxLagMinutes !== null && lagMinutes <= maxLagMinutes)) {
      continue;
    }

    maxLagMinutes = lagMinutes;
    oldestPendingJobName = readString(job.job_type);
    oldestPendingScheduledFor = readString(job.scheduled_for);
  }

  let maxProcessingMinutes: number | null = null;
  let oldestStuckJobName: string | null = null;
  let oldestLockedAt: string | null = null;
  for (const job of stuckJobs) {
    const processingMinutes = diffMinutes(args.nowMs, readString(job.locked_at));
    if (processingMinutes === null || (maxProcessingMinutes !== null && processingMinutes <= maxProcessingMinutes)) {
      continue;
    }

    maxProcessingMinutes = processingMinutes;
    oldestStuckJobName = readString(job.job_type);
    oldestLockedAt = readString(job.locked_at);
  }

  return {
    status: failedJobs.length > 0 || deadLetterJobs.length > 0 || stuckJobs.length > 0
      ? "blocked"
      : overdueJobs.length > 0
        ? "needs_attention"
        : "healthy",
    pendingCount: pendingJobs.length,
    overdueCount: overdueJobs.length,
    processingCount: processingJobs.length,
    stuckCount: stuckJobs.length,
    failedCount: failedJobs.length,
    deadLetterCount: deadLetterJobs.length,
    maxLagMinutes,
    maxProcessingMinutes,
    oldestPendingJobName,
    oldestPendingScheduledFor,
    oldestStuckJobName,
    oldestLockedAt,
  };
}

function buildProjectionDriftSummary(args: {
  analyticsSnapshotGeneratedAt?: string | null;
  capabilityProjectionGeneratedAt?: string | null;
  capabilityProjectionIndexGeneratedAt?: string | null;
  projectionGeneratedAt?: string | null;
  latestPublishedRuntimeUpdatedAt?: string | null;
}): OperatorWorkspaceProjectionDriftSummary {
  const stalenessSignal = buildProjectionStalenessSignal({
    rows: [
      {
        published_runtime_updated_at: args.latestPublishedRuntimeUpdatedAt ?? null,
        updated_at: args.latestPublishedRuntimeUpdatedAt ?? null,
      },
    ],
    projectionGeneratedAt: args.projectionGeneratedAt ?? null,
    thresholdMs: PROJECTION_DRIFT_THRESHOLD_MINUTES * 60_000,
    fallbackToPublishedRuntime: false,
  });

  const capabilityProjectionLagMinutes = diffBetweenMinutes(
    args.projectionGeneratedAt ?? null,
    args.capabilityProjectionIndexGeneratedAt ?? args.capabilityProjectionGeneratedAt ?? null,
  );
  const analyticsSnapshotLagMinutes = diffBetweenMinutes(
    args.projectionGeneratedAt ?? null,
    args.analyticsSnapshotGeneratedAt ?? null,
  );
  const hasPublishedRuntime = Boolean(args.latestPublishedRuntimeUpdatedAt);
  const hasProjection = Boolean(args.projectionGeneratedAt);

  return {
    status: !hasProjection && hasPublishedRuntime
      ? "blocked"
      : stalenessSignal.exceededThreshold
        ? "needs_attention"
        : "healthy",
    thresholdMinutes: PROJECTION_DRIFT_THRESHOLD_MINUTES,
    projectionGeneratedAt: args.projectionGeneratedAt ?? null,
    latestPublishedRuntimeUpdatedAt: args.latestPublishedRuntimeUpdatedAt ?? null,
    gapMinutes: stalenessSignal.gapMs === null
      ? null
      : Math.round(stalenessSignal.gapMs / 60_000),
    exceededThreshold: stalenessSignal.exceededThreshold,
    capabilityProjectionGeneratedAt: args.capabilityProjectionGeneratedAt ?? null,
    capabilityProjectionIndexGeneratedAt: args.capabilityProjectionIndexGeneratedAt ?? null,
    capabilityProjectionLagMinutes,
    analyticsSnapshotGeneratedAt: args.analyticsSnapshotGeneratedAt ?? null,
    analyticsSnapshotLagMinutes,
  };
}

function buildDocumentIndexHealthSummary(args: {
  contexts: readonly DocumentContextHealthRow[];
  nowMs: number;
}): OperatorWorkspaceDocumentIndexHealthSummary {
  let readyCount = 0;
  let pendingCount = 0;
  let processingCount = 0;
  let errorCount = 0;
  let unsupportedCount = 0;
  let stalledCount = 0;
  let latestProcessedAt: string | null = null;
  let oldestOutstandingAt: string | null = null;

  for (const context of args.contexts) {
    const status = readString(context.processing_status);
    if (status === "ready") {
      readyCount += 1;
      latestProcessedAt = pickLaterIso(latestProcessedAt, readString(context.processed_at));
      continue;
    }

    if (status === "pending") {
      pendingCount += 1;
    } else if (status === "processing") {
      processingCount += 1;
      const processingAnchor = readString(context.updated_at) ?? readString(context.created_at);
      const processingMinutes = diffMinutes(args.nowMs, processingAnchor);
      if (processingMinutes !== null && processingMinutes >= DOCUMENT_INDEX_STUCK_THRESHOLD_MINUTES) {
        stalledCount += 1;
      }
    } else if (status === "error") {
      errorCount += 1;
    } else if (status === "unsupported") {
      unsupportedCount += 1;
    }

    if (status !== "unsupported") {
      oldestOutstandingAt = pickEarlierIso(
        oldestOutstandingAt,
        readString(context.uploaded_at) ?? readString(context.created_at) ?? readString(context.updated_at),
      );
    }
  }

  return {
    status: errorCount > 0 || stalledCount > 0
      ? "blocked"
      : pendingCount > 0 || processingCount > 0
        ? "needs_attention"
        : "healthy",
    totalCount: args.contexts.length,
    readyCount,
    pendingCount,
    processingCount,
    errorCount,
    unsupportedCount,
    stalledCount,
    latestProcessedAt,
    oldestOutstandingAt,
  };
}

async function loadProjectionGeneratedAt(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  try {
    const projection = await loadPersistedTenantPortfolioIndexProjection({
      db: args.db,
      tenantId: args.tenantId,
      lightweight: true,
    });
    return projection?.generatedAt ?? null;
  } catch (error) {
    if (!isMissingSupabaseRelationError(error, "accelerator_tenant_index_projections")) {
      throw error;
    }

    warnSupabaseMissingRelation({
      error,
      table: "accelerator_tenant_index_projections",
      fallback: "empty operator projection drift summary",
    });
    return null;
  }
}

async function loadBackgroundJobHealthRows(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("background_jobs")
    .select("job_type, status, scheduled_for, locked_at")
    .eq("tenant_id", args.tenantId)
    .in("job_type", [...RELEVANT_JOB_NAMES])
    .in("status", ["pending", "processing", "failed", "dead_letter"]);

  if (error) {
    if (isMissingSupabaseRelationError(error, "background_jobs")) {
      warnSupabaseMissingRelation({
        error,
        table: "background_jobs",
        fallback: "healthy operator job lag summary",
      });
      return [];
    }

    throw new Error(error.message || "Failed to load tenant background jobs.");
  }

  return Array.isArray(data) ? data as BackgroundJobHealthRow[] : [];
}

async function loadDocumentContextHealthRows(args: {
  db: SupabaseClient;
  tenantId: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_document_contexts")
    .select("processing_status, processed_at, uploaded_at, created_at, updated_at")
    .eq("tenant_id", args.tenantId);

  if (error) {
    if (isMissingSupabaseRelationError(error, "accelerator_document_contexts")) {
      warnSupabaseMissingRelation({
        error,
        table: "accelerator_document_contexts",
        fallback: "healthy operator document indexing summary",
      });
      return [];
    }

    throw new Error(error.message || "Failed to load tenant document indexing health.");
  }

  return Array.isArray(data) ? data as DocumentContextHealthRow[] : [];
}

export async function loadOperatorWorkspaceTenantHealthSummary(args: {
  analyticsSnapshotGeneratedAt?: string | null;
  capabilityProjectionGeneratedAt?: string | null;
  capabilityProjectionIndexGeneratedAt?: string | null;
  db: SupabaseClient;
  tenantId: string;
}): Promise<OperatorWorkspaceTenantHealthSummary> {
  const nowMs = Date.now();
  const [projectionGeneratedAt, freshnessRows, jobs, contexts] = await Promise.all([
    loadProjectionGeneratedAt({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadTenantPortfolioProjectionFreshnessRows({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadBackgroundJobHealthRows({
      db: args.db,
      tenantId: args.tenantId,
    }),
    loadDocumentContextHealthRows({
      db: args.db,
      tenantId: args.tenantId,
    }),
  ]);

  const latestPublishedRuntimeUpdatedAt = freshnessRows.reduce<string | null>((latest, row) => {
    const candidate = readString(row.published_runtime_updated_at) ?? readString(row.updated_at);
    return pickLaterIso(latest, candidate);
  }, null);

  const jobLag = buildJobLagSummary({
    jobs,
    nowMs,
  });
  const projectionDrift = buildProjectionDriftSummary({
    analyticsSnapshotGeneratedAt: args.analyticsSnapshotGeneratedAt ?? null,
    capabilityProjectionGeneratedAt: args.capabilityProjectionGeneratedAt ?? null,
    capabilityProjectionIndexGeneratedAt: args.capabilityProjectionIndexGeneratedAt ?? null,
    projectionGeneratedAt,
    latestPublishedRuntimeUpdatedAt,
  });
  const documentIndexing = buildDocumentIndexHealthSummary({
    contexts,
    nowMs,
  });

  return {
    generatedAt: new Date(nowMs).toISOString(),
    overallStatus: mergeHealthStatuses(
      jobLag.status,
      projectionDrift.status,
      documentIndexing.status,
    ),
    jobLag,
    projectionDrift,
    documentIndexing,
  };
}
