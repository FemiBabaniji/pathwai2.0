import { NextRequest, NextResponse } from "next/server";

export type PublicRateLimitBucket = "portal_page" | "portal_api_read" | "portal_api_mutation" | "webhook";

type BucketConfig = {
  limit: number;
  windowSeconds: number;
  responseKind: "text" | "json";
  identityKind: "ip" | "ip_path";
};

type RateLimitTarget = { bucket: PublicRateLimitBucket; responseKind: "text" | "json"; identityValue: string };

type PersistentRateLimitResult = { allowed: boolean; current_count: number; limit_value: number; remaining: number; window_seconds: number; reset_at: string; retry_after_seconds: number };

const DEFAULT_BUCKETS: Record<PublicRateLimitBucket, BucketConfig> = {
  portal_page: { limit: 120, windowSeconds: 60, responseKind: "text", identityKind: "ip" },
  portal_api_read: { limit: 180, windowSeconds: 60, responseKind: "json", identityKind: "ip" },
  portal_api_mutation: { limit: 60, windowSeconds: 60, responseKind: "json", identityKind: "ip" },
  webhook: { limit: 600, windowSeconds: 60, responseKind: "json", identityKind: "ip_path" },
};

function resolveBucketConfig(bucket: PublicRateLimitBucket) {
  const envKey = `PUBLIC_RATELIMIT_${bucket.toUpperCase()}`;
  const override = process.env[envKey];
  if (override) {
    const [limitRaw, windowRaw] = override.split("/");
    const limit = Number.parseInt(limitRaw ?? "", 10);
    const windowSeconds = Number.parseInt(windowRaw ?? "", 10);
    if (Number.isFinite(limit) && Number.isFinite(windowSeconds) && limit > 0 && windowSeconds > 0) {
      return { ...DEFAULT_BUCKETS[bucket], limit, windowSeconds };
    }
  }
  return DEFAULT_BUCKETS[bucket];
}

function isSafeMethod(method: string) {
  return method === "GET" || method === "HEAD";
}

function extractClientIp(request: NextRequest) {
  const candidates = [
    request.headers.get("cf-connecting-ip"),
    request.headers.get("true-client-ip"),
    request.headers.get("fly-client-ip"),
    request.headers.get("x-real-ip"),
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
  ];

  for (const candidate of candidates) {
    if (candidate && candidate.trim()) {
      return candidate.trim();
    }
  }

  return null;
}

function classifyRequest(request: NextRequest): RateLimitTarget | null {
  if (request.method === "OPTIONS") {
    return null;
  }

  const { pathname } = request.nextUrl;

  if (pathname === "/portal" || pathname.startsWith("/portal/")) {
    const config = resolveBucketConfig("portal_page");
    const ip = extractClientIp(request) ?? `ua:${request.headers.get("user-agent") ?? "unknown"}`;
    return {
      bucket: "portal_page",
      responseKind: config.responseKind,
      identityValue: ip,
    };
  }

  if (pathname.startsWith("/api/portal/")) {
    const bucket = isSafeMethod(request.method) ? "portal_api_read" : "portal_api_mutation";
    const config = resolveBucketConfig(bucket);
    const ip = extractClientIp(request) ?? `ua:${request.headers.get("user-agent") ?? "unknown"}`;
    return {
      bucket,
      responseKind: config.responseKind,
      identityValue: ip,
    };
  }

  if (pathname.startsWith("/api/webhooks/")) {
    const config = resolveBucketConfig("webhook");
    const ip = extractClientIp(request) ?? `ua:${request.headers.get("user-agent") ?? "unknown"}`;
    return {
      bucket: "webhook",
      responseKind: config.responseKind,
      identityValue: `${ip}:${pathname}`,
    };
  }

  return null;
}

async function sha256Hex(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function buildIdentityHash(identityValue: string) {
  const salt = process.env.SECURITY_RATE_LIMIT_SALT?.trim() ?? "";
  return sha256Hex(`${salt}:${identityValue}`);
}

function buildRateLimitHeaders(bucket: PublicRateLimitBucket, result: PersistentRateLimitResult) {
  return {
    "x-ratelimit-bucket": bucket,
    "x-ratelimit-limit": String(result.limit_value),
    "x-ratelimit-remaining": String(Math.max(0, result.remaining)),
    "x-ratelimit-reset": result.reset_at,
    ...(result.allowed ? {} : { "retry-after": String(result.retry_after_seconds) }),
  };
}

function buildRateLimitExceededResponse(
  target: RateLimitTarget,
  result: PersistentRateLimitResult,
) {
  const headers = buildRateLimitHeaders(target.bucket, result);

  if (target.responseKind === "json") {
    return NextResponse.json({
      ok: false,
      error: {
        code: "RATE_LIMITED",
        message: `Rate limit exceeded for bucket '${target.bucket}'`,
        details: {
          bucket: target.bucket,
          limit: result.limit_value,
          remaining: 0,
          resetAt: result.reset_at,
          retryAfterSeconds: result.retry_after_seconds,
          windowSeconds: result.window_seconds,
        },
      },
    }, { status: 429, headers });
  }

  return new NextResponse("Rate limit exceeded", {
    status: 429,
    headers: {
      "content-type": "text/plain; charset=utf-8",
      ...headers,
    },
  });
}

function buildUnavailableResponse(target: RateLimitTarget) {
  if (target.responseKind === "json") {
    return NextResponse.json({ ok: false, error: { code: "RATE_LIMIT_UNAVAILABLE", message: "Rate limit backend unavailable" } }, { status: 503 });
  }

  return new NextResponse("Rate limit backend unavailable", {
    status: 503,
    headers: {
      "content-type": "text/plain; charset=utf-8",
    },
  });
}

async function consumeRateLimit(target: RateLimitTarget) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return null;
  }

  const config = resolveBucketConfig(target.bucket);
  const keyHash = await buildIdentityHash(target.identityValue);
  const rpcUrl = new URL("/rest/v1/rpc/consume_security_rate_limit", supabaseUrl);

  const response = await fetch(rpcUrl, {
    method: "POST",
    headers: {
      apikey: serviceRoleKey,
      authorization: `Bearer ${serviceRoleKey}`,
      "content-type": "application/json",
      accept: "application/vnd.pgrst.object+json",
    },
    body: JSON.stringify({
      p_namespace: target.bucket,
      p_key_hash: keyHash,
      p_limit: config.limit,
      p_window_seconds: config.windowSeconds,
      p_increment: 1,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(body || `Rate limit RPC failed with status ${response.status}`);
  }

  return response.json() as Promise<PersistentRateLimitResult>;
}

export function isPublicRateLimitedPath(pathname: string) {
  return pathname === "/portal"
    || pathname.startsWith("/portal/")
    || pathname.startsWith("/api/portal/")
    || pathname.startsWith("/api/webhooks/");
}

export async function maybeApplyPublicRateLimit(request: NextRequest) {
  const target = classifyRequest(request);
  if (!target) {
    return null;
  }

  let result: PersistentRateLimitResult | null = null;
  try {
    result = await consumeRateLimit(target);
  } catch (error) {
    console.error("Public rate limit check failed:", error);
    if (process.env.NODE_ENV === "production") {
      return buildUnavailableResponse(target);
    }
  }

  if (!result) {
    if (process.env.NODE_ENV === "production") {
      return buildUnavailableResponse(target);
    }
    return NextResponse.next();
  }

  if (!result.allowed) {
    return buildRateLimitExceededResponse(target, result);
  }

  const response = NextResponse.next();
  const headers = buildRateLimitHeaders(target.bucket, result);
  Object.entries(headers).forEach(([key, value]) => {
    response.headers.set(key, value);
  });
  return response;
}
