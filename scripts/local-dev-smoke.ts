import { spawnSync } from "node:child_process";

type Probe = {
  name: string;
  url: string;
  headers?: string[];
  expectedStatus: number;
  expectedLocation?: string;
};

const args = process.argv.slice(2);

function readArgValue(flag: string) {
  const index = args.indexOf(flag);
  if (index < 0) {
    return null;
  }
  return args[index + 1] ?? null;
}

function hasFlag(flag: string) {
  return args.includes(flag);
}

function shellQuote(value: string) {
  if (/^[a-zA-Z0-9_./:=?&%-]+$/.test(value)) {
    return value;
  }
  return `'${value.replace(/'/g, `'\\''`)}'`;
}

function printHelp() {
  console.log("local-dev-smoke");
  console.log("");
  console.log("Curls the local-dev routes we use for regression checks.");
  console.log("");
  console.log("Usage:");
  console.log("  npm run smoke:local-dev");
  console.log("  npm run smoke:local-dev -- --port 3001 --timeout 30");
  console.log("");
  console.log("Options:");
  console.log("  --port <number>     Local dev port. Default: 3000");
  console.log("  --timeout <seconds> Curl max-time per request. Default: 25");
}

if (hasFlag("--help")) {
  printHelp();
  process.exit(0);
}

const port = readArgValue("--port") ?? process.env.LOCAL_DEV_SMOKE_PORT ?? "3000";
const timeoutSeconds = readArgValue("--timeout") ?? process.env.LOCAL_DEV_SMOKE_TIMEOUT_SECONDS ?? "25";
const hostHeader = `lvh.me:${port}`;
const metaMarker = "__COARRAY_LOCAL_DEV_SMOKE__";

const probes: Probe[] = [
  {
    name: "localhost_root",
    url: `http://localhost:${port}/`,
    expectedStatus: 307,
    expectedLocation: `http://lvh.me:${port}/`,
  },
  {
    name: "lvh_root",
    url: `http://127.0.0.1:${port}/`,
    headers: [`Host: ${hostHeader}`],
    expectedStatus: 200,
  },
  {
    name: "campaigns",
    url: `http://127.0.0.1:${port}/bfn-uoft/dashboard/campaigns`,
    headers: [`Host: ${hostHeader}`],
    expectedStatus: 307,
    expectedLocation: "/auth/login?next=%2Fbfn-uoft%2Fdashboard%2Fcampaigns",
  },
  {
    name: "tenant_context",
    url: `http://127.0.0.1:${port}/api/tenant/context`,
    headers: [`Host: ${hostHeader}`],
    expectedStatus: 401,
  },
];

function runProbe(probe: Probe) {
  const curlArgs = [
    "--max-time",
    timeoutSeconds,
    "--silent",
    "--show-error",
    "--dump-header",
    "-",
    "--output",
    "/dev/null",
    "--write-out",
    `\n${metaMarker} %{http_code} %{time_total}\n`,
  ];

  for (const header of probe.headers ?? []) {
    curlArgs.push("-H", header);
  }

  curlArgs.push(probe.url);

  const result = spawnSync("curl", curlArgs, {
    cwd: process.cwd(),
    encoding: "utf8",
    maxBuffer: 1024 * 1024,
  });

  const stderr = (result.stderr ?? "").trim();
  const stdout = result.stdout ?? "";
  const markerIndex = stdout.lastIndexOf(metaMarker);
  const headerText = markerIndex >= 0 ? stdout.slice(0, markerIndex).trim() : stdout.trim();
  const metaText = markerIndex >= 0 ? stdout.slice(markerIndex).trim() : "";
  const metaMatch = metaText.match(new RegExp(`^${metaMarker} (\\d{3}|000) ([0-9.]+)$`));
  const status = metaMatch ? Number(metaMatch[1]) : null;
  const total = metaMatch ? metaMatch[2] : "n/a";
  const locationLine = headerText
    .split(/\r?\n/)
    .find((line) => /^location:/i.test(line));
  const location = locationLine ? locationLine.replace(/^location:\s*/i, "").trim() : null;
  const ok = result.status === 0
    && status === probe.expectedStatus
    && (!probe.expectedLocation || location === probe.expectedLocation);

  console.log(`\n[${ok ? "PASS" : "FAIL"}] ${probe.name}`);
  console.log(`$ curl ${curlArgs.map(shellQuote).join(" ")}`);
  console.log(`status: ${status ?? "n/a"} (expected ${probe.expectedStatus})`);
  console.log(`time:   ${total}s`);
  if (probe.expectedLocation || location) {
    console.log(`location: ${location ?? "none"}`);
    if (probe.expectedLocation) {
      console.log(`expected-location: ${probe.expectedLocation}`);
    }
  }
  if (stderr) {
    console.log(`stderr: ${stderr}`);
  }

  return ok;
}

console.log(`local-dev-smoke: probing port ${port}`);
console.log("local-dev-smoke: this expects a dev server to already be running.");

const failed = probes.filter((probe) => !runProbe(probe));

if (failed.length > 0) {
  console.error(`\nlocal-dev-smoke: ${failed.length} probe(s) failed.`);
  process.exit(1);
}

console.log("\nlocal-dev-smoke: all probes passed.");
