import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { processJobs } from "@/lib/jobs/processor";
import {
  getLogger,
  serializeError,
  updateObservabilityContext,
  withRequestObservability,
} from "@/lib/observability/logger";
import { captureException } from "@/lib/observability/sentry";
import { recordOperationRun } from "@/lib/operations/monitoring";

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error("Missing Supabase configuration");
  }

  return createClient(url, serviceKey);
}

function verifyCronSecret(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return process.env.NODE_ENV === "development";
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return false;
  }

  return authHeader.slice(7) === secret;
}

export async function GET(request: NextRequest) {
  return withRequestObservability(
    {
      headers: request.headers,
      route: "/api/cron/process-jobs",
    },
    async (context) => {
      const logger = getLogger({ component: "cron.process-jobs" });

      if (!verifyCronSecret(request)) {
        logger.warn({ statusCode: 401 }, "Rejected unauthorized process-jobs cron request");
        return NextResponse.json(
          { error: "Unauthorized", requestId: context.requestId },
          { status: 401 },
        );
      }

      const startTime = Date.now();
      const { searchParams } = new URL(request.url);
      const maxJobs = Number.parseInt(searchParams.get("maxJobs") || "20", 10);
      const workerId = searchParams.get("workerId") || `cron-${Date.now()}`;
      updateObservabilityContext({ workerId });

      try {
        const supabase = getSupabaseAdmin();

        logger.info({ maxJobs, workerId }, "Processing background jobs");

        const result = await processJobs(supabase, {
          maxJobs,
          workerId,
        });

        const durationMs = Date.now() - startTime;

        await recordOperationRun(supabase, {
          operationType: "process_jobs",
          status: result.failed > 0 || result.deadLettered > 0 ? "failed" : "succeeded",
          payload: {
            processed: result.processed,
            succeeded: result.succeeded,
            failed: result.failed,
            retried: result.retried,
            deadLettered: result.deadLettered,
            queuedCronJobs: result.queuedCronJobs,
            releasedStaleJobs: result.releasedStaleJobs,
            errors: result.errors,
            durationMs,
          },
        });

        logger.info(
          {
            workerId,
            processed: result.processed,
            succeeded: result.succeeded,
            failed: result.failed,
            retried: result.retried,
            deadLettered: result.deadLettered,
            queuedCronJobs: result.queuedCronJobs,
            releasedStaleJobs: result.releasedStaleJobs,
            durationMs,
          },
          "Processed background jobs",
        );

        return NextResponse.json({
          success: true,
          processed: result.processed,
          succeeded: result.succeeded,
          failed: result.failed,
          retried: result.retried,
          deadLettered: result.deadLettered,
          queuedCronJobs: result.queuedCronJobs,
          releasedStaleJobs: result.releasedStaleJobs,
          errors: result.errors,
          durationMs,
          requestId: context.requestId,
        });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        logger.error({ err: serializeError(error) }, "Background job cron failed");
        await captureException(error, {
          extra: {
            operationType: "process_jobs",
            workerId,
          },
        });

        try {
          await recordOperationRun(getSupabaseAdmin(), {
            operationType: "process_jobs",
            status: "failed",
            payload: {
              error: errorMessage,
              durationMs: Date.now() - startTime,
            },
          });
        } catch (monitoringError) {
          logger.warn(
            { err: serializeError(monitoringError) },
            "Failed to persist process_jobs failure run",
          );
        }

        return NextResponse.json(
          {
            success: false,
            error: errorMessage,
            durationMs: Date.now() - startTime,
            requestId: context.requestId,
          },
          { status: 500 },
        );
      }
    },
  );
}

export async function POST(request: NextRequest) {
  return GET(request);
}
