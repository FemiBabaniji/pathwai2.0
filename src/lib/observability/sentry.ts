import * as Sentry from "@sentry/nextjs";
import { getObservabilityContext } from "@/lib/observability/logger";

type InitArgs = {
  runtime?: string;
};

type CaptureArgs = {
  extra?: Record<string, unknown>;
  tags?: Record<string, string | number | boolean | null | undefined>;
  fingerprint?: string[];
  flushTimeoutMs?: number;
};

let sentryInitialized = false;
let workerHandlersInstalled = false;

function getSentryDsn() {
  return process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN || "";
}

function parseSampleRate(value: string | undefined, fallback: number) {
  if (!value) return fallback;
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function isSensitiveKey(key: string) {
  const normalized = key.toLowerCase();
  return (
    normalized.includes("authorization")
    || normalized.includes("cookie")
    || normalized.includes("token")
    || normalized.includes("secret")
    || normalized.includes("password")
    || normalized === "email"
    || normalized === "phone"
    || normalized === "address"
    || normalized === "rawbody"
  );
}

function redactValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((entry) => redactValue(entry));
  }

  if (!value || typeof value !== "object") {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).map(([key, nestedValue]) => [
      key,
      isSensitiveKey(key) ? "[redacted]" : redactValue(nestedValue),
    ]),
  );
}

export function isSentryConfigured() {
  return Boolean(getSentryDsn());
}

export function initSentry(args?: InitArgs) {
  if (sentryInitialized || !isSentryConfigured()) {
    return;
  }

  Sentry.init({
    dsn: getSentryDsn(),
    environment: process.env.SENTRY_ENVIRONMENT ?? process.env.NODE_ENV,
    release: process.env.SENTRY_RELEASE,
    sendDefaultPii: false,
    tracesSampleRate: parseSampleRate(process.env.SENTRY_TRACES_SAMPLE_RATE, 0),
    beforeSend(event) {
      const nextEvent = {
        ...event,
        user: undefined,
        request: event.request
          ? {
              ...event.request,
              data: undefined,
              cookies: undefined,
              headers: event.request.headers
                ? Object.fromEntries(
                    Object.entries(event.request.headers).map(([key, value]) => [
                      key,
                      isSensitiveKey(key) ? "[redacted]" : value,
                    ]),
                  )
                : event.request.headers,
            }
          : event.request,
        extra: redactValue(event.extra) as typeof event.extra,
        contexts: redactValue(event.contexts) as typeof event.contexts,
      };

      if (args?.runtime) {
        nextEvent.tags = {
          ...(nextEvent.tags ?? {}),
          runtime: args.runtime,
        };
      }

      return nextEvent;
    },
  });

  sentryInitialized = true;
}

export function installWorkerErrorHandlers() {
  if (workerHandlersInstalled) {
    return;
  }

  workerHandlersInstalled = true;

  process.on("unhandledRejection", (reason) => {
    void captureException(reason, {
      tags: { mechanism: "unhandled_rejection" },
      flushTimeoutMs: 2_000,
    });
  });

  process.on("uncaughtExceptionMonitor", (error) => {
    void captureException(error, {
      tags: { mechanism: "uncaught_exception" },
      flushTimeoutMs: 2_000,
    });
  });
}

export async function captureException(error: unknown, args?: CaptureArgs) {
  initSentry();
  if (!isSentryConfigured()) {
    return;
  }

  const context = getObservabilityContext();

  Sentry.withScope((scope) => {
    scope.setTag("route", context.route);
    scope.setTag("request_id", context.requestId);
    scope.setTag("runtime", context.runtime);

    if (context.workerId) {
      scope.setTag("worker_id", context.workerId);
    }

    if (context.tenantId) {
      scope.setTag("tenant_id", context.tenantId);
    }

    for (const [key, value] of Object.entries(args?.tags ?? {})) {
      if (value !== null && value !== undefined) {
        scope.setTag(key, String(value));
      }
    }

    scope.setContext(
      "observability",
      redactValue({
        ...context,
        ...(args?.extra ?? {}),
      }) as Record<string, unknown>,
    );

    if (args?.fingerprint?.length) {
      scope.setFingerprint(args.fingerprint);
    }

    Sentry.captureException(error instanceof Error ? error : new Error(String(error)));
  });

  await Sentry.flush(args?.flushTimeoutMs ?? 1_500);
}
