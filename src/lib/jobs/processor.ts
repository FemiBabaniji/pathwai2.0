import type { SupabaseClient } from "@supabase/supabase-js";
import { getQueueJobDefinition, queueCronDefinitions, supportedQueueJobNames } from "@/jobs";
import {
  claimQueueJob,
  completeQueueJob,
  releaseStaleQueueJobs,
  retryOrDeadLetterQueueJob,
  seedQueueCronJobs,
} from "@/lib/queue/client";
import {
  isNonRetryableQueueJobError,
  readQueueJobDiagnostics,
  readQueueJobErrorCode,
} from "@/lib/queue/errors";
import type { KnownQueueJobName, QueueProcessResult } from "@/lib/queue/types";

export async function processJobs(
  supabase: SupabaseClient,
  options?: {
    jobNames?: KnownQueueJobName[];
    maxJobs?: number;
    workerId?: string;
    seedCrons?: boolean;
    releaseStaleJobs?: boolean;
    staleAfterMinutes?: number;
    now?: Date;
  },
): Promise<QueueProcessResult> {
  const now = options?.now ?? new Date();
  const workerId = options?.workerId || `queue-worker-${now.getTime()}`;
  const maxJobs = options?.maxJobs ?? 20;
  const jobNames = options?.jobNames?.length ? options.jobNames : supportedQueueJobNames;

  const result: QueueProcessResult = {
    processed: 0,
    succeeded: 0,
    failed: 0,
    retried: 0,
    deadLettered: 0,
    queuedCronJobs: 0,
    releasedStaleJobs: 0,
    errors: [],
    results: [],
  };

  if (options?.seedCrons !== false) {
    result.queuedCronJobs = await seedQueueCronJobs(supabase, queueCronDefinitions, now);
  }

  if (options?.releaseStaleJobs !== false) {
    const staleAfterMinutes = options?.staleAfterMinutes ?? 10;
    const staleBeforeIso = new Date(now.getTime() - staleAfterMinutes * 60 * 1000).toISOString();
    result.releasedStaleJobs = await releaseStaleQueueJobs(supabase, staleBeforeIso);
  }

  for (let index = 0; index < maxJobs; index += 1) {
    const job = await claimQueueJob(supabase, {
      jobNames,
      workerId,
    });

    if (!job) {
      break;
    }

    result.processed += 1;
    const definition = getQueueJobDefinition(job.jobName);

    if (!definition) {
      const failure = await retryOrDeadLetterQueueJob(
        supabase,
        job,
        `Unknown queue job: ${job.jobName}`,
      );

      result.failed += 1;
      if (failure.status === "dead_lettered") {
        result.deadLettered += 1;
      } else {
        result.retried += 1;
      }

      result.errors.push(`Job ${job.id}: unknown job ${job.jobName}`);
      continue;
    }

    try {
      const output = await (definition.handler as (context: {
        db: SupabaseClient;
        job: typeof job;
        workerId: string;
        now: Date;
      }) => Promise<Record<string, unknown> | null | void>)({
        db: supabase,
        job,
        workerId,
        now,
      });

      const normalizedResult = output && typeof output === "object" ? output : null;
      await completeQueueJob(supabase, job.id, normalizedResult);

      result.succeeded += 1;
      result.results.push({
        jobId: job.id,
        jobName: job.jobName,
        result: normalizedResult,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown queue processing error";
      result.failed += 1;
      result.errors.push(`Job ${job.id}: ${message}`);

      const failure = await retryOrDeadLetterQueueJob(supabase, job, message, {
        forceDeadLetter: isNonRetryableQueueJobError(error),
        errorCode: readQueueJobErrorCode(error),
        diagnostics: readQueueJobDiagnostics(error),
      });
      if (failure.status === "dead_lettered") {
        result.deadLettered += 1;
      } else {
        result.retried += 1;
      }
    }
  }

  return result;
}
