import crypto from "node:crypto";
import { AsyncLocalStorage } from "node:async_hooks";
import pino, { type Bindings, type LevelWithSilent } from "pino";

export type ObservabilityContext = {
  requestId: string;
  route: string;
  tenantId: string | null;
  workerId: string | null;
  runtimeFamily: string | null;
  routeFamily: string | null;
  portalId: string | null;
  actorId: string | null;
  resourceId: string | null;
  canonicalPath: string | null;
  runtime: "route" | "worker" | "script";
};

type ObservabilityContextInput = Pick<ObservabilityContext, "route" | "runtime"> & {
  requestId?: string;
  tenantId?: string | null;
  workerId?: string | null;
  runtimeFamily?: string | null;
  routeFamily?: string | null;
  portalId?: string | null;
  actorId?: string | null;
  resourceId?: string | null;
  canonicalPath?: string | null;
};

type ObservabilityContextUpdate = Partial<Omit<ObservabilityContext, "requestId" | "route">> & {
  tenantId?: string | null;
  workerId?: string | null;
  runtimeFamily?: string | null;
  routeFamily?: string | null;
  portalId?: string | null;
  actorId?: string | null;
  resourceId?: string | null;
  canonicalPath?: string | null;
};

const LOG_LEVELS: readonly LevelWithSilent[] = [
  "fatal",
  "error",
  "warn",
  "info",
  "debug",
  "trace",
  "silent",
] as const;

const contextStorage = new AsyncLocalStorage<ObservabilityContext>();

function resolveLogLevel(): LevelWithSilent {
  const configuredLevel = process.env.LOG_LEVEL?.trim().toLowerCase();
  if (configuredLevel && LOG_LEVELS.includes(configuredLevel as LevelWithSilent)) {
    return configuredLevel as LevelWithSilent;
  }

  return process.env.NODE_ENV === "production" ? "info" : "debug";
}

const rootLogger = pino({
  level: resolveLogLevel(),
  base: {
    service: "coarray",
    environment: process.env.NODE_ENV ?? "development",
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: [
      "authorization",
      "cookie",
      "headers.authorization",
      "headers.cookie",
      "payload.authorization",
      "payload.cookie",
      "payload.headers.authorization",
      "payload.headers.cookie",
      "payload.email",
      "payload.phone",
      "payload.address",
      "payload.rawBody",
      "payload.body",
      "rawBody",
      "body",
      "email",
      "phone",
      "address",
    ],
    censor: "[redacted]",
  },
});

export function createRequestId() {
  return crypto.randomUUID();
}

export function getRequestIdFromHeaders(headers: Headers) {
  return (
    headers.get("x-request-id")?.trim()
    || headers.get("x-correlation-id")?.trim()
    || createRequestId()
  );
}

function normalizeContext(input: ObservabilityContextInput): ObservabilityContext {
  return {
    requestId: input.requestId ?? createRequestId(),
    route: input.route,
    tenantId: input.tenantId ?? null,
    workerId: input.workerId ?? null,
    runtimeFamily: input.runtimeFamily ?? null,
    routeFamily: input.routeFamily ?? null,
    portalId: input.portalId ?? null,
    actorId: input.actorId ?? null,
    resourceId: input.resourceId ?? null,
    canonicalPath: input.canonicalPath ?? null,
    runtime: input.runtime,
  };
}

function getFallbackContext(): ObservabilityContext {
  return {
    requestId: "unscoped",
    route: "unscoped",
    tenantId: null,
    workerId: null,
    runtimeFamily: null,
    routeFamily: null,
    portalId: null,
    actorId: null,
    resourceId: null,
    canonicalPath: null,
    runtime: "script",
  };
}

export function getObservabilityContext() {
  return contextStorage.getStore() ?? getFallbackContext();
}

export function getLogger(bindings?: Bindings) {
  return rootLogger.child({
    ...getObservabilityContext(),
    ...(bindings ?? {}),
  });
}

export function serializeError(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
    };
  }

  return {
    name: "UnknownError",
    message: typeof error === "string" ? error : "Unknown error",
  };
}

export function runWithObservabilityContext<T>(
  input: ObservabilityContextInput,
  callback: () => T,
) {
  return contextStorage.run(normalizeContext(input), callback);
}

export function updateObservabilityContext(update: ObservabilityContextUpdate) {
  const currentContext = contextStorage.getStore();
  if (!currentContext) {
    return;
  }

  contextStorage.enterWith({
    ...currentContext,
    ...update,
  });
}

export async function withRequestObservability<T extends Response>(
  args: {
    headers: Headers;
    route: string;
    tenantId?: string | null;
    workerId?: string | null;
  },
  callback: (context: ObservabilityContext) => Promise<T>,
): Promise<T> {
  return runWithObservabilityContext(
    {
      requestId: getRequestIdFromHeaders(args.headers),
      route: args.route,
      tenantId: args.tenantId,
      workerId: args.workerId,
      runtime: "route",
    },
    async () => {
      const context = getObservabilityContext();
      const response = await callback(context);
      response.headers.set("x-request-id", context.requestId);
      return response;
    },
  );
}

export async function withWorkerObservability<T>(
  args: {
    route: string;
    tenantId?: string | null;
    workerId?: string | null;
    requestId?: string;
  },
  callback: (context: ObservabilityContext) => Promise<T>,
): Promise<T> {
  return runWithObservabilityContext(
    {
      requestId: args.requestId,
      route: args.route,
      tenantId: args.tenantId,
      workerId: args.workerId,
      runtime: "worker",
    },
    () => callback(getObservabilityContext()),
  );
}
