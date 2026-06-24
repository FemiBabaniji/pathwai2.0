import type { PortalRuntimeFamily } from "@/lib/portal/runtime-family";
import { resolvePortalRuntimeFamilyFromPathname } from "@/lib/public-runtime/shared/routes";
import type { QueueJobPayloadByName } from "@/lib/queue/types";

type FounderDocumentRuntimeFamily = Extract<PortalRuntimeFamily, "accelerator" | "immigration">;
type FounderDocumentProcessingPayload = QueueJobPayloadByName["accelerator.document-context.process"];

export const IMMIGRATION_DOCUMENT_OPERATION_BUDGETS_MS = {
  access: 1_500,
  upload: 5_000,
  processing: 120_000,
} as const;

export type ImmigrationDocumentOperationName = keyof typeof IMMIGRATION_DOCUMENT_OPERATION_BUDGETS_MS;
export type ImmigrationDocumentBudgetStatus = "within_budget" | "breached";

export type ImmigrationDocumentReplayableJob = {
  jobId: string;
  runtimeFamily: FounderDocumentRuntimeFamily;
  portalId: string;
  fileRef: string;
  label: string | null;
  idempotencyKey: string;
  replayReason: string;
  replayOfJobId: string | null;
  errorMessage: string | null;
  attempts: number;
  maxAttempts: number;
  updatedAt: string | null;
};

export type ImmigrationDocumentOperationSummary = {
  latencyBudgetsMs: {
    access: number;
    upload: number;
    processing: number;
  };
  summary: {
    accessDenied: number;
    policyDenials: number;
    processingFailures: number;
    latencyBreaches: number;
    deadLetterJobs: number;
    replayableJobs: number;
  };
  replayableJobs: ImmigrationDocumentReplayableJob[];
  recentPolicyDenials: Array<{
    portalId: string;
    resourceId: string;
    reason: string | null;
    createdAt: string | null;
  }>;
  recentProcessingFailures: Array<{
    portalId: string;
    resourceId: string;
    reason: string | null;
    createdAt: string | null;
  }>;
};

type ImmigrationDocumentAuditRow = {
  portal_id?: string | null;
  event_kind?: string | null;
  reason?: string | null;
  resource_id?: string | null;
  created_at?: string | null;
  metadata_json?: unknown;
};

type ImmigrationDocumentJobRow = {
  id: string;
  status: string;
  error_message?: string | null;
  attempts?: number | null;
  max_attempts?: number | null;
  updated_at?: string | null;
  payload?: unknown;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readObject(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readFounderDocumentFileRefUrl(fileRef: string | null | undefined) {
  const normalized = readString(fileRef);
  if (!normalized) return null;

  try {
    return new URL(normalized, "https://coarray.local");
  } catch {
    return null;
  }
}

export function readFounderDocumentFileRefPathname(fileRef: string | null | undefined) {
  return readFounderDocumentFileRefUrl(fileRef)?.pathname ?? null;
}

export function readFounderDocumentPortalSlugFromFileRef(fileRef: string | null | undefined) {
  const pathname = readFounderDocumentFileRefPathname(fileRef);
  if (!pathname) return null;

  const match = pathname.match(/^\/(?:api\/)?(?:portal|t\/portal|i\/portal)\/([^/]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

export function resolveFounderDocumentJobRuntimeFamily(
  payload: Pick<FounderDocumentProcessingPayload, "fileRef" | "runtimeFamily">,
): FounderDocumentRuntimeFamily {
  if (payload.runtimeFamily === "accelerator" || payload.runtimeFamily === "immigration") {
    return payload.runtimeFamily;
  }

  const parsedFamily = resolvePortalRuntimeFamilyFromPathname(
    readFounderDocumentFileRefPathname(payload.fileRef),
  );

  return parsedFamily === "immigration" ? "immigration" : "accelerator";
}

export function evaluateImmigrationDocumentLatencyBudget(args: {
  operation: ImmigrationDocumentOperationName;
  durationMs: number;
}) {
  const budgetMs = IMMIGRATION_DOCUMENT_OPERATION_BUDGETS_MS[args.operation];
  return {
    budgetMs,
    status: args.durationMs > budgetMs ? "breached" : "within_budget" as ImmigrationDocumentBudgetStatus,
  };
}

export function buildFounderDocumentReplayPayload(args: {
  jobId: string;
  payload: FounderDocumentProcessingPayload;
  replayReason: string;
}) {
  return {
    ...args.payload,
    runtimeFamily: resolveFounderDocumentJobRuntimeFamily(args.payload),
    replayOfJobId: args.jobId,
    replayReason: args.replayReason,
  } satisfies FounderDocumentProcessingPayload;
}

export function buildFounderDocumentReplayIdempotencyKey(args: {
  jobId: string;
  portalId: string;
  runtimeFamily: FounderDocumentRuntimeFamily;
}) {
  return `accelerator.document-context.process:replay:${args.runtimeFamily}:${args.portalId}:${args.jobId}`;
}

const POLICY_DENIAL_REASONS = new Set([
  "retention_expired",
  "retention_missing",
  "owner_access_required",
  "sensitivity_policy_mismatch",
  "access_policy_violation",
  "quarantined",
  "scan_incomplete",
]);

function isLatencyBreach(metadata: unknown) {
  return readObject(metadata)?.budgetStatus === "breached";
}

function isReplayableDocumentJob(job: ImmigrationDocumentJobRow) {
  return job.status === "dead_letter" || job.status === "failed";
}

export function summarizeImmigrationDocumentOperations(args: {
  auditRows: ImmigrationDocumentAuditRow[];
  jobs: ImmigrationDocumentJobRow[];
}): ImmigrationDocumentOperationSummary {
  const policyDenials = args.auditRows.filter((row) => (
    row.event_kind === "access_denied" && POLICY_DENIAL_REASONS.has(readString(row.reason) ?? "")
  ));
  const processingFailures = args.auditRows.filter((row) => row.event_kind === "process_failed");
  const latencyBreaches = args.auditRows.filter((row) => isLatencyBreach(row.metadata_json));
  const replayableJobs = args.jobs
    .filter((job) => isReplayableDocumentJob(job))
    .map((job) => {
      const payload = readObject(job.payload) as FounderDocumentProcessingPayload | null;
      const fileRef = readString(payload?.fileRef) ?? "";
      const portalId = readString(payload?.portalId) ?? "";
      if (!fileRef || !portalId) return null;

      const runtimeFamily = resolveFounderDocumentJobRuntimeFamily({
        fileRef,
        runtimeFamily: payload?.runtimeFamily ?? null,
      });

      return {
        jobId: job.id,
        runtimeFamily,
        portalId,
        fileRef,
        label: readString(payload?.label),
        idempotencyKey: buildFounderDocumentReplayIdempotencyKey({
          jobId: job.id,
          portalId,
          runtimeFamily,
        }),
        replayReason: readString(payload?.replayReason) ?? "support_replay",
        replayOfJobId: readString(payload?.replayOfJobId),
        errorMessage: readString(job.error_message),
        attempts: typeof job.attempts === "number" ? job.attempts : 0,
        maxAttempts: typeof job.max_attempts === "number" ? job.max_attempts : 0,
        updatedAt: readString(job.updated_at),
      } satisfies ImmigrationDocumentReplayableJob;
    })
    .filter((job): job is ImmigrationDocumentReplayableJob => Boolean(job));

  return {
    latencyBudgetsMs: {
      access: IMMIGRATION_DOCUMENT_OPERATION_BUDGETS_MS.access,
      upload: IMMIGRATION_DOCUMENT_OPERATION_BUDGETS_MS.upload,
      processing: IMMIGRATION_DOCUMENT_OPERATION_BUDGETS_MS.processing,
    },
    summary: {
      accessDenied: args.auditRows.filter((row) => row.event_kind === "access_denied").length,
      policyDenials: policyDenials.length,
      processingFailures: processingFailures.length,
      latencyBreaches: latencyBreaches.length,
      deadLetterJobs: args.jobs.filter((job) => job.status === "dead_letter").length,
      replayableJobs: replayableJobs.length,
    },
    replayableJobs: replayableJobs.slice(0, 5),
    recentPolicyDenials: policyDenials.slice(0, 5).map((row) => ({
      portalId: readString(row.portal_id) ?? "unknown",
      resourceId: readString(row.resource_id) ?? "unknown",
      reason: readString(row.reason),
      createdAt: readString(row.created_at),
    })),
    recentProcessingFailures: processingFailures.slice(0, 5).map((row) => ({
      portalId: readString(row.portal_id) ?? "unknown",
      resourceId: readString(row.resource_id) ?? "unknown",
      reason: readString(row.reason),
      createdAt: readString(row.created_at),
    })),
  };
}
