import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";

export type AutomationRateLimitBucket = "default" | "bulk_request" | "bulk_items";

type BucketConfig = {
  limit: number;
  windowSeconds: number;
};

const DEFAULT_BUCKETS: Record<AutomationRateLimitBucket, BucketConfig> = {
  default: { limit: 60, windowSeconds: 60 },
  bulk_request: { limit: 10, windowSeconds: 60 },
  bulk_items: { limit: 1000, windowSeconds: 3600 },
};

function resolveBucketConfig(bucket: AutomationRateLimitBucket): BucketConfig {
  const envKey = `AUTOMATION_RATELIMIT_${bucket.toUpperCase()}`;
  const override = process.env[envKey];
  if (override) {
    const [limitRaw, windowRaw] = override.split("/");
    const limit = Number.parseInt(limitRaw ?? "", 10);
    const windowSeconds = Number.parseInt(windowRaw ?? "", 10);
    if (Number.isFinite(limit) && Number.isFinite(windowSeconds) && limit > 0 && windowSeconds > 0) {
      return { limit, windowSeconds };
    }
  }
  return DEFAULT_BUCKETS[bucket];
}

function windowStart(now: Date, windowSeconds: number): Date {
  const ms = Math.floor(now.getTime() / (windowSeconds * 1000)) * windowSeconds * 1000;
  return new Date(ms);
}

export type RateLimitCheckArgs = {
  db: SupabaseClient;
  tenantId: string;
  automationAccountId: string;
  bucket: AutomationRateLimitBucket;
  increment?: number;
  now?: Date;
};

export type RateLimitCheckResult =
  | { ok: true; bucket: AutomationRateLimitBucket; remaining: number; limit: number; resetAt: string }
  | {
      ok: false;
      bucket: AutomationRateLimitBucket;
      limit: number;
      windowSeconds: number;
      retryAfterSeconds: number;
      resetAt: string;
    };

export async function checkAutomationRateLimit(args: RateLimitCheckArgs): Promise<RateLimitCheckResult> {
  const increment = args.increment ?? 1;
  if (increment <= 0) {
    const config = resolveBucketConfig(args.bucket);
    return {
      ok: true,
      bucket: args.bucket,
      remaining: config.limit,
      limit: config.limit,
      resetAt: windowStart(args.now ?? new Date(), config.windowSeconds).toISOString(),
    };
  }

  const config = resolveBucketConfig(args.bucket);
  const now = args.now ?? new Date();
  const start = windowStart(now, config.windowSeconds);
  const resetAt = new Date(start.getTime() + config.windowSeconds * 1000);

  const { data: current, error: fetchError } = await args.db
    .from("automation_rate_limits")
    .select("count")
    .eq("automation_account_id", args.automationAccountId)
    .eq("bucket", args.bucket)
    .eq("window_start", start.toISOString())
    .maybeSingle();

  if (fetchError) {
    throw new Error(fetchError.message || "Failed to load automation rate limit window");
  }

  const currentCount = current?.count ?? 0;
  if (currentCount + increment > config.limit) {
    const retryAfter = Math.max(1, Math.ceil((resetAt.getTime() - now.getTime()) / 1000));
    return {
      ok: false,
      bucket: args.bucket,
      limit: config.limit,
      windowSeconds: config.windowSeconds,
      retryAfterSeconds: retryAfter,
      resetAt: resetAt.toISOString(),
    };
  }

  const nextCount = currentCount + increment;
  const { error: upsertError } = await args.db
    .from("automation_rate_limits")
    .upsert(
      {
        automation_account_id: args.automationAccountId,
        tenant_id: args.tenantId,
        bucket: args.bucket,
        window_start: start.toISOString(),
        count: nextCount,
        updated_at: now.toISOString(),
      },
      { onConflict: "automation_account_id,bucket,window_start" },
    );

  if (upsertError) {
    throw new Error(upsertError.message || "Failed to record automation rate limit usage");
  }

  return {
    ok: true,
    bucket: args.bucket,
    remaining: Math.max(0, config.limit - nextCount),
    limit: config.limit,
    resetAt: resetAt.toISOString(),
  };
}

export function rateLimitHeaders(result: RateLimitCheckResult): Record<string, string> {
  if (result.ok) {
    return {
      "x-ratelimit-bucket": result.bucket,
      "x-ratelimit-limit": String(result.limit),
      "x-ratelimit-remaining": String(result.remaining),
      "x-ratelimit-reset": result.resetAt,
    };
  }
  return {
    "x-ratelimit-bucket": result.bucket,
    "x-ratelimit-limit": String(result.limit),
    "x-ratelimit-remaining": "0",
    "x-ratelimit-reset": result.resetAt,
    "retry-after": String(result.retryAfterSeconds),
  };
}

export function buildRateLimitResponse(result: Extract<RateLimitCheckResult, { ok: false }>) {
  return NextResponse.json(
    {
      ok: false,
      error: {
        code: "RATE_LIMITED",
        message: `Rate limit exceeded for bucket '${result.bucket}' (${result.limit}/${result.windowSeconds}s)`,
        details: {
          bucket: result.bucket,
          limit: result.limit,
          windowSeconds: result.windowSeconds,
          retryAfterSeconds: result.retryAfterSeconds,
          resetAt: result.resetAt,
        },
      },
    },
    { status: 429, headers: rateLimitHeaders(result) },
  );
}

export async function enforceAutomationRateLimit(
  args: RateLimitCheckArgs,
): Promise<{ ok: true; headers: Record<string, string> } | { ok: false; response: NextResponse }> {
  const result = await checkAutomationRateLimit(args);
  if (!result.ok) {
    return { ok: false, response: buildRateLimitResponse(result) };
  }
  return { ok: true, headers: rateLimitHeaders(result) };
}
