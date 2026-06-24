import { spawn, type ChildProcess } from "node:child_process";
import { createRequire } from "node:module";
import {
  buildPrewarmUrl,
  hasFlag,
  readArgValue,
  resolvePrewarmHost,
} from "./dev-with-prewarm.shared";

const require = createRequire(import.meta.url);
const nextBinPath = require.resolve("next/dist/bin/next");

const DEFAULT_PORT = "3000";
const DEFAULT_PREWARM_PATH = "/bfn-uoft/directory";
const DEFAULT_PREWARM_TIMEOUT_MS = 90_000;
const DEFAULT_PREWARM_REQUEST_TIMEOUT_MS = 30_000;
const PREWARM_POLL_INTERVAL_MS = 1_000;

const rawArgs = process.argv.slice(2);
const shouldSkipPrewarm = readBooleanEnv("COARRAY_SKIP_DEV_PREWARM");
const shouldSkipForInformationalFlag = hasFlag(rawArgs, ["--help", "-h", "--version", "-v"]);
const port = readArgValue(rawArgs, ["--port", "-p"]) ?? process.env.PORT ?? DEFAULT_PORT;
const hostname = readArgValue(rawArgs, ["--hostname", "-H"]) ?? process.env.HOSTNAME ?? null;
const prewarmPath = process.env.COARRAY_DEV_PREWARM_PATH ?? DEFAULT_PREWARM_PATH;
const prewarmTimeoutMs = readPositiveIntegerEnv("COARRAY_DEV_PREWARM_TIMEOUT_MS") ?? DEFAULT_PREWARM_TIMEOUT_MS;
const prewarmRequestTimeoutMs = readPositiveIntegerEnv("COARRAY_DEV_PREWARM_REQUEST_TIMEOUT_MS") ?? DEFAULT_PREWARM_REQUEST_TIMEOUT_MS;

let child: ChildProcess | null = null;
let isShuttingDown = false;

main();

function main() {
  child = spawn(process.execPath, [nextBinPath, "dev", ...rawArgs], {
    cwd: process.cwd(),
    env: process.env,
    stdio: "inherit",
  });

  registerExitHandlers(child);

  if (!shouldSkipPrewarm && !shouldSkipForInformationalFlag) {
    void prewarmRouteOnce({
      host: resolvePrewarmHost(hostname),
      pathName: prewarmPath,
      port,
    });
  }
}

async function prewarmRouteOnce(args: {
  host: string;
  pathName: string;
  port: string;
}) {
  const targetUrl = buildPrewarmUrl(args);
  let waitingLogged = false;

  for (const deadline = Date.now() + prewarmTimeoutMs; Date.now() < deadline && !isShuttingDown;) {
    try {
      const response = await fetchWithTimeout(targetUrl, prewarmRequestTimeoutMs);
      const location = response.headers.get("location");
      console.log(
        `[dev-prewarm] warmed ${targetUrl.pathname} on ${targetUrl.origin} (${response.status}${location ? ` -> ${location}` : ""})`,
      );
      return;
    } catch {
      if (!waitingLogged) {
        console.log(`[dev-prewarm] waiting for ${targetUrl.origin} before warming ${targetUrl.pathname}`);
        waitingLogged = true;
      }
      await delay(PREWARM_POLL_INTERVAL_MS);
    }
  }

  if (!isShuttingDown) {
    console.warn(
      `[dev-prewarm] gave up warming ${targetUrl.pathname} after ${Math.round(prewarmTimeoutMs / 1000)}s`,
    );
  }
}

async function fetchWithTimeout(url: URL, timeoutMs: number) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      cache: "no-store",
      headers: {
        "x-coarray-dev-prewarm": "1",
      },
      redirect: "manual",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

function registerExitHandlers(nextDevChild: ChildProcess) {
  nextDevChild.on("exit", (code, signal) => {
    isShuttingDown = true;
    if (signal) {
      process.exit(readSignalExitCode(signal));
      return;
    }
    process.exit(code ?? 0);
  });

  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.on(signal, () => {
      isShuttingDown = true;
      if (!nextDevChild.killed) {
        nextDevChild.kill(signal);
      }
    });
  }
}

function readBooleanEnv(name: string) {
  const value = process.env[name]?.trim().toLowerCase();
  return value === "1" || value === "true" || value === "yes";
}

function readPositiveIntegerEnv(name: string) {
  const rawValue = process.env[name]?.trim();
  if (!rawValue) {
    return null;
  }

  const parsed = Number(rawValue);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null;
  }

  return Math.round(parsed);
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readSignalExitCode(signal: NodeJS.Signals) {
  switch (signal) {
    case "SIGINT":
      return 130;
    case "SIGTERM":
      return 143;
    default:
      return 1;
  }
}
