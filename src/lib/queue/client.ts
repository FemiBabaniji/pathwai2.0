import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DEFAULT_QUEUE_MAX_ATTEMPTS,
  DEFAULT_QUEUE_RETRY_DELAYS_MS,
  type ClaimedQueueJobRow,
  type KnownQueueJobName,
  type QueueCronDefinition,
  type QueueEnqueueOptions,
  type QueueEnqueueResult,
  type QueueJobPayload,
  type QueueJobRecord,
  type QueueRetryOutcome,
} from "./types";

function asErrorCode(error: unknown) {
  if (!error || typeof error !== "object") return null;
  const candidate = error as { code?: unknown };
  return typeof candidate.code === "string" ? candidate.code : null;
}

function asErrorMessage(error: unknown) {
  if (!error || typeof error !== "object") return "Unknown queue error";
  const candidate = error as { message?: unknown };
  return typeof candidate.message === "string" ? candidate.message : "Unknown queue error";
}

function normalizeScheduledFor(options: QueueEnqueueOptions, now: Date) {
  if (options.scheduledFor instanceof Date) {
    return options.scheduledFor.toISOString();
  }

  if (typeof options.scheduledFor === "string" && options.scheduledFor.trim()) {
    return new Date(options.scheduledFor).toISOString();
  }

  if (typeof options.delayMs === "number" && Number.isFinite(options.delayMs) && options.delayMs > 0) {
    return new Date(now.getTime() + options.delayMs).toISOString();
  }

  return now.toISOString();
}

function isDuplicateQueueInsert(error: unknown) {
  if (asErrorCode(error) === "23505") {
    return true;
  }

  const message = asErrorMessage(error).toLowerCase();
  return message.includes("duplicate key") || message.includes("unique");
}

export function buildCronIdempotencyKey(jobName: KnownQueueJobName, slotStartIso: string) {
  return `cron:${jobName}:${slotStartIso}`;
}

export function getRetryDelayMs(attempts: number, maxAttempts: number) {
  if (attempts >= maxAttempts) {
    return null;
  }

  const retryIndex = Math.max(0, attempts - 1);
  const configuredDelay = DEFAULT_QUEUE_RETRY_DELAYS_MS[retryIndex];
  if (configuredDelay != null) {
    return configuredDelay;
  }

  const finalConfiguredDelay = DEFAULT_QUEUE_RETRY_DELAYS_MS[DEFAULT_QUEUE_RETRY_DELAYS_MS.length - 1];
  return finalConfiguredDelay ?? null;
}

function mapClaimedQueueJob(row: ClaimedQueueJobRow | null | undefined): QueueJobRecord | null {
  if (!row?.job_id || !row.job_type) {
    return null;
  }

  const payload = row.payload && typeof row.payload === "object" && !Array.isArray(row.payload)
    ? row.payload as QueueJobPayload
    : {} as QueueJobPayload;

  return {
    id: row.job_id,
    jobName: row.job_type as KnownQueueJobName,
    payload,
    tenantId: typeof row.tenant_id === "string" ? row.tenant_id : null,
    attempts: typeof row.attempts === "number" ? row.attempts : 0,
    maxAttempts: typeof row.max_attempts === "number" ? row.max_attempts : DEFAULT_QUEUE_MAX_ATTEMPTS,
    scheduledFor: typeof row.scheduled_for === "string" ? row.scheduled_for : new Date().toISOString(),
    lockedBy: null,
    idempotencyKey: typeof row.idempotency_key === "string" ? row.idempotency_key : null,
    status: "processing",
    errorMessage: null,
  };
}

export async function enqueueJob<Name extends KnownQueueJobName>(
  db: SupabaseClient,
  jobName: Name,
  payload: QueueJobPayload<Name>,
  options: QueueEnqueueOptions = {},
): Promise<QueueEnqueueResult> {
  const now = new Date();
  const scheduledFor = normalizeScheduledFor(options, now);

  const { data, error } = await db
    .from("background_jobs")
    .insert({
      job_type: jobName,
      queue_name: options.queueName ?? "default",
      status: "pending",
      payload,
      attempts: 0,
      max_attempts: options.maxAttempts ?? DEFAULT_QUEUE_MAX_ATTEMPTS,
      scheduled_for: scheduledFor,
      tenant_id: options.tenantId ?? null,
      idempotency_key: options.idempotencyKey ?? null,
    })
    .select("id, scheduled_for")
    .single();

  if (error) {
    if (options.idempotencyKey && isDuplicateQueueInsert(error)) {
      return {
        jobId: null,
        duplicate: true,
        scheduledFor,
      };
    }

    throw new Error(asErrorMessage(error));
  }

  return {
    jobId: data && typeof data === "object" && typeof (data as { id?: unknown }).id === "string"
      ? (data as { id: string }).id
      : null,
    duplicate: false,
    scheduledFor: data && typeof data === "object" && typeof (data as { scheduled_for?: unknown }).scheduled_for === "string"
      ? (data as { scheduled_for: string }).scheduled_for
      : scheduledFor,
  };
}

export async function claimQueueJob(
  db: SupabaseClient,
  args: {
    jobNames: KnownQueueJobName[];
    workerId: string;
  },
): Promise<QueueJobRecord | null> {
  const { data, error } = await db.rpc("claim_background_job", {
    p_job_types: args.jobNames,
    p_worker_id: args.workerId,
  });

  if (error) {
    throw new Error(asErrorMessage(error));
  }

  const rows = Array.isArray(data) ? data as ClaimedQueueJobRow[] : [];
  return mapClaimedQueueJob(rows[0] ?? null);
}

export async function completeQueueJob(
  db: SupabaseClient,
  jobId: string,
  result: Record<string, unknown> | null,
) {
  const { error } = await db
    .from("background_jobs")
    .update({
      status: "completed",
      result,
      completed_at: new Date().toISOString(),
      locked_at: null,
      locked_by: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", jobId);

  if (error) {
    throw new Error(asErrorMessage(error));
  }
}

export async function retryOrDeadLetterQueueJob(
  db: SupabaseClient,
  job: Pick<QueueJobRecord, "id" | "attempts" | "maxAttempts">,
  errorMessage: string,
  options?: {
    forceDeadLetter?: boolean;
    errorCode?: string | null;
    diagnostics?: Record<string, unknown> | null;
  },
): Promise<QueueRetryOutcome> {
  const now = new Date();
  const retryDelayMs = options?.forceDeadLetter ? null : getRetryDelayMs(job.attempts, job.maxAttempts);
  const failureMetadata = {
    lastFailure: {
      errorMessage,
      errorCode: options?.errorCode ?? null,
      retryable: retryDelayMs != null,
      diagnostics: options?.diagnostics ?? null,
      recordedAt: now.toISOString(),
    },
  };

  if (retryDelayMs == null) {
    const { error } = await db
      .from("background_jobs")
      .update({
        status: "dead_letter",
        error_message: errorMessage,
        last_error_at: now.toISOString(),
        dead_lettered_at: now.toISOString(),
        locked_at: null,
        locked_by: null,
        result: failureMetadata,
        updated_at: now.toISOString(),
      })
      .eq("id", job.id);

    if (error) {
      throw new Error(asErrorMessage(error));
    }

    return {
      status: "dead_lettered",
      scheduledFor: null,
    };
  }

  const scheduledFor = new Date(now.getTime() + retryDelayMs).toISOString();
  const { error } = await db
    .from("background_jobs")
    .update({
      status: "pending",
      error_message: errorMessage,
      last_error_at: now.toISOString(),
      locked_at: null,
      locked_by: null,
      scheduled_for: scheduledFor,
      result: {
        ...failureMetadata,
        nextRetryScheduledFor: scheduledFor,
      },
      updated_at: now.toISOString(),
    })
    .eq("id", job.id);

  if (error) {
    throw new Error(asErrorMessage(error));
  }

  return {
    status: "retried",
    scheduledFor,
  };
}

export async function releaseStaleQueueJobs(
  db: SupabaseClient,
  staleBeforeIso: string,
) {
  const { data, error } = await db
    .from("background_jobs")
    .update({
      status: "pending",
      locked_at: null,
      locked_by: null,
      error_message: "Job processing timed out",
      last_error_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("status", "processing")
    .lt("locked_at", staleBeforeIso)
    .select("id");

  if (error) {
    throw new Error(asErrorMessage(error));
  }

  return Array.isArray(data) ? data.length : 0;
}

function buildCronSlotStart(now: Date, cadenceMinutes: number) {
  const slot = new Date(now);
  slot.setUTCSeconds(0, 0);

  const currentMinute = slot.getUTCMinutes();
  slot.setUTCMinutes(currentMinute - (currentMinute % cadenceMinutes));
  return slot.toISOString();
}

export async function seedQueueCronJobs(
  db: SupabaseClient,
  definitions: QueueCronDefinition[],
  now = new Date(),
) {
  let queued = 0;

  for (const definition of definitions) {
    const slotStartIso = buildCronSlotStart(now, definition.cadenceMinutes);
    const result = await enqueueJob(
      db,
      definition.jobName,
      definition.buildPayload({ now, slotStartIso }),
      {
        scheduledFor: slotStartIso,
        idempotencyKey: buildCronIdempotencyKey(definition.jobName, slotStartIso),
      },
    );

    if (!result.duplicate) {
      queued += 1;
    }
  }

  return queued;
}
