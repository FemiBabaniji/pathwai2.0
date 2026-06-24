import { spawnSync } from "node:child_process";

const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";

const ESLINT_TARGETS = [
  "src/lib/hospitality/intake-context.ts",
  "src/lib/hospitality/intake-enrichments.ts",
  "src/lib/hospitality/create-portal.ts",
  "src/lib/hospitality/tally.ts",
  "src/lib/hospitality/context-loaders.ts",
  "src/lib/hospitality/automation-room.ts",
  "src/app/api/automation/v1/rooms/[roomId]/intake-enrichments/route.ts",
  "src/app/api/intake/tally/route.ts",
  "tests/unit/hospitality-intake-context.test.ts",
  "tests/unit/hospitality-context-loaders.test.ts",
  "tests/unit/hospitality-portal-state.test.ts",
  "tests/unit/hospitality-room-hydration.test.ts",
  "tests/unit/hospitality-intake-enrichments.test.ts",
  "tests/unit/hospitality-tally.test.ts",
  "tests/api/automation-rooms-hospitality.route.test.ts",
  "tests/api/automation-room-intake-enrichments.route.test.ts",
  "tests/api/hospitality-portals.route.test.ts",
  "tests/api/tally-intake.route.test.ts",
  "tests/api/composio-webhook.route.test.ts",
  "tests/helpers/supabase.ts",
];

const TYPECHECK_PATTERN = new RegExp([
  "src/lib/hospitality/intake-context\\.ts",
  "src/lib/hospitality/intake-enrichments\\.ts",
  "src/lib/hospitality/create-portal\\.ts",
  "src/lib/hospitality/tally\\.ts",
  "src/lib/hospitality/context-loaders\\.ts",
  "src/lib/hospitality/automation-room\\.ts",
  "src/app/api/automation/v1/rooms/\\[roomId\\]/intake-enrichments/route\\.ts",
  "src/app/api/intake/tally/route\\.ts",
  "tests/unit/hospitality-intake-context\\.test\\.ts",
  "tests/unit/hospitality-context-loaders\\.test\\.ts",
  "tests/unit/hospitality-portal-state\\.test\\.ts",
  "tests/unit/hospitality-room-hydration\\.test\\.ts",
  "tests/unit/hospitality-intake-enrichments\\.test\\.ts",
  "tests/unit/hospitality-tally\\.test\\.ts",
  "tests/api/automation-rooms-hospitality\\.route\\.test\\.ts",
  "tests/api/automation-room-intake-enrichments\\.route\\.test\\.ts",
  "tests/api/hospitality-portals\\.route\\.test\\.ts",
  "tests/api/tally-intake\\.route\\.test\\.ts",
  "tests/api/composio-webhook\\.route\\.test\\.ts",
  "tests/helpers/supabase\\.ts",
].join("|"));

function run(label: string, args: string[]) {
  console.log(`\n[check:hospitality] ${label}`);
  const result = spawnSync(npmCmd, args, {
    stdio: "inherit",
    env: process.env,
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

function runFilteredTypecheck() {
  console.log("\n[check:hospitality] Filtered typecheck");

  const result = spawnSync(npmCmd, ["exec", "tsc", "--", "--noEmit", "--pretty", "false"], {
    encoding: "utf8",
    env: process.env,
  });

  const combinedOutput = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  const matchingLines = combinedOutput
    .split("\n")
    .filter((line) => TYPECHECK_PATTERN.test(line));

  if (matchingLines.length > 0) {
    console.error(matchingLines.join("\n"));
    process.exit(1);
  }

  console.log("[check:hospitality] No Hospitality-slice TypeScript errors found");
}

run("Vitest suite", ["run", "test:hospitality"]);
run("Targeted eslint", ["exec", "eslint", "--", ...ESLINT_TARGETS]);
runFilteredTypecheck();
