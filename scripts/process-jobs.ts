import { createClient } from "@supabase/supabase-js";
import { processJobs } from "@/lib/jobs/processor";
import { recordOperationRun } from "@/lib/operations/monitoring";
import { loadLocalEnvFiles } from "./_load-env";

loadLocalEnvFiles();

type ArgMap = Record<string, string | boolean>;

function parseArgs(argv: string[]): ArgMap {
  const args: ArgMap = {};

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) continue;

    const [flag, inlineValue] = token.slice(2).split("=", 2);
    if (inlineValue != null) {
      args[flag] = inlineValue;
      continue;
    }

    const next = argv[index + 1];
    if (!next || next.startsWith("--")) {
      args[flag] = true;
      continue;
    }

    args[flag] = next;
    index += 1;
  }

  return args;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readInteger(value: unknown, fallback: number) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.trunc(value);
  }

  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number.parseInt(value.trim(), 10);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return fallback;
}

function readBoolean(value: unknown, fallback: boolean) {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (normalized === "true" || normalized === "1" || normalized === "yes") return true;
    if (normalized === "false" || normalized === "0" || normalized === "no") return false;
  }

  return fallback;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  const supabaseUrl = readString(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const serviceRoleKey = readString(process.env.SUPABASE_SERVICE_ROLE_KEY);

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  const maxJobs = readInteger(args["max-jobs"], 20);
  const staleAfterMinutes = readInteger(args["stale-after-minutes"], 10);
  const workerId = readString(args["worker-id"]) ?? `local-process-jobs-${Date.now()}`;
  const seedCrons = !readBoolean(args["no-seed-crons"], false);
  const releaseStaleJobs = !readBoolean(args["no-release-stale"], false);
  const startTime = Date.now();

  try {
    const result = await processJobs(supabase, {
      maxJobs,
      workerId,
      seedCrons,
      releaseStaleJobs,
      staleAfterMinutes,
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
        trigger: "local_script",
        workerId,
      },
    });

    console.log(JSON.stringify({
      success: true,
      workerId,
      processed: result.processed,
      succeeded: result.succeeded,
      failed: result.failed,
      retried: result.retried,
      deadLettered: result.deadLettered,
      queuedCronJobs: result.queuedCronJobs,
      releasedStaleJobs: result.releasedStaleJobs,
      errors: result.errors,
      durationMs,
    }, null, 2));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown process-jobs error";

    try {
      await recordOperationRun(supabase, {
        operationType: "process_jobs",
        status: "failed",
        payload: {
          error: message,
          durationMs: Date.now() - startTime,
          trigger: "local_script",
          workerId,
        },
      });
    } catch {
      // Best-effort logging only.
    }

    throw error;
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
