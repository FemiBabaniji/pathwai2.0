#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const root = process.cwd();

const requiredPaths = [
  "README.md",
  "HANDOFF.md",
  "ARCHITECTURE.md",
  "CONTRIBUTING.md",
  "docs/HANDOFF_DEMO_SCRIPT.md",
  "docs/HANDOFF_ENVIRONMENT.md",
  "docs/HANDOFF_STATUS.md",
  "docs/NEXT_DEVELOPER_MAP.md",
  "docs/KNOWN_LIMITATIONS.md",
  "docs/QUALITY_GATES.md",
  "docs/RELEASE_READINESS_CHECKLIST.md",
  ".env.example",
  "compose.yml",
  "Dockerfile",
  "package.json",
  "package-lock.json",
  ".nvmrc",
  "tsconfig.handoff-smoke.json",
  ".github/PULL_REQUEST_TEMPLATE.md",
  ".github/ISSUE_TEMPLATE/bug_report.yml",
  ".github/ISSUE_TEMPLATE/readiness_gap.yml",
  ".github/workflows/handoff-ci.yml",
  "src/app/admin/accelerator/solutions/page.tsx",
  "src/app/admin/accelerator/primitives/page.tsx",
  "src/app/api/admin/accelerator/solutions/route.ts",
  "src/app/api/admin/accelerator/solutions/[solutionSlug]/publish/route.ts",
  "src/lib/accelerator/orchestration/temporal/worker.ts",
  "src/lib/accelerator/orchestration/temporal/workflows.ts",
  "src/lib/accelerator/orchestration/temporal/portal-app-workflow-model.ts",
  "src/lib/accelerator/platform/super-admin-primitives.ts",
  "src/lib/accelerator/network-directory/render-workspace-directory-page.tsx",
  "scripts/start-accelerator-temporal-worker.ts",
  "scripts/seed-bfn-demo-founders.ts",
  "tests/api/admin-accelerator-solutions.route.test.ts",
  "tests/unit/accelerator-temporal-worker-contracts.test.ts",
  "tests/integration/accelerator-temporal-worker.test.ts",
];

const requiredPackageScripts = [
  "dev",
  "build",
  "lint",
  "typecheck",
  "handoff:verify",
  "handoff:typecheck",
  "handoff:lint",
  "handoff:smoke",
  "handoff:status",
  "worker:temporal:accelerator",
  "worker:temporal:accelerator:dev",
  "test:accelerator:platform",
  "test:temporal:worker",
  "test:e2e:accelerator-solutions",
];

const requiredEnvKeys = [
  "NEXT_PUBLIC_APP_URL",
  "USE_SUPABASE",
  "TEMPORAL_ADDRESS",
  "TEMPORAL_NAMESPACE",
  "TEMPORAL_TASK_QUEUE",
  "TEMPORAL_WORKER_IDENTITY",
  "ACCELERATOR_PORTAL_APP_OBJECT_STORE_DIR",
  "BFN_DEMO_ADMIN_DEV_BYPASS",
  "BFN_DEMO_ADMIN_TENANT_SLUG",
  "NEXT_PUBLIC_SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
];

const forbiddenReadmeFragments = [
  "/Users/femiade/CoArray",
];

const failures = [];

function readFile(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

function exists(relativePath) {
  return fs.existsSync(path.join(root, relativePath));
}

for (const requiredPath of requiredPaths) {
  if (!exists(requiredPath)) {
    failures.push(`Missing required handoff path: ${requiredPath}`);
  }
}

if (exists("package.json")) {
  const packageJson = JSON.parse(readFile("package.json"));
  if (packageJson.name !== "pathwai-handoff") {
    failures.push(`package.json name must be "pathwai-handoff"; found "${packageJson.name}".`);
  }
  for (const scriptName of requiredPackageScripts) {
    if (!packageJson.scripts?.[scriptName]) {
      failures.push(`Missing package script: ${scriptName}`);
    }
  }
}

if (exists("package-lock.json")) {
  const packageLock = JSON.parse(readFile("package-lock.json"));
  if (packageLock.name !== "pathwai-handoff") {
    failures.push(`package-lock.json name must be "pathwai-handoff"; found "${packageLock.name}".`);
  }
  if (packageLock.packages?.[""]?.name !== "pathwai-handoff") {
    failures.push(`package-lock root package name must be "pathwai-handoff"; found "${packageLock.packages?.[""]?.name}".`);
  }
}

if (exists("README.md")) {
  const readme = readFile("README.md");
  if (!readme.startsWith("# Pathwai Handoff")) {
    failures.push("README.md must start with '# Pathwai Handoff'.");
  }
  for (const fragment of forbiddenReadmeFragments) {
    if (readme.includes(fragment)) {
      failures.push(`README.md contains stale local path: ${fragment}`);
    }
  }
}

if (exists(".nvmrc")) {
  const nodeVersion = readFile(".nvmrc").trim();
  if (nodeVersion !== "22") {
    failures.push(`.nvmrc should pin Node 22 for the handoff; found "${nodeVersion}".`);
  }
}

if (exists(".env.example")) {
  const envExample = readFile(".env.example");
  for (const envKey of requiredEnvKeys) {
    if (!new RegExp(`^${envKey}=`, "m").test(envExample)) {
      failures.push(`.env.example is missing ${envKey}.`);
    }
  }
}

if (exists("compose.yml")) {
  const compose = readFile("compose.yml");
  for (const serviceName of [
    "pathwai-handoff-app",
    "pathwai-handoff-temporal",
    "pathwai-handoff-temporal-ui",
    "pathwai-handoff-temporal-worker",
  ]) {
    if (!compose.includes(serviceName)) {
      failures.push(`compose.yml missing container/service identity: ${serviceName}`);
    }
  }
  if (!compose.includes("TEMPORAL_TASK_QUEUE")) {
    failures.push("compose.yml does not expose TEMPORAL_TASK_QUEUE.");
  }
}

for (const docPath of ["HANDOFF.md", "ARCHITECTURE.md", "CONTRIBUTING.md", "docs/HANDOFF_DEMO_SCRIPT.md", "docs/QUALITY_GATES.md", "docs/RELEASE_READINESS_CHECKLIST.md"]) {
  if (!exists(docPath)) continue;
  const doc = readFile(docPath);
  for (const phrase of ["Temporal", "Superadmin", "BFN"]) {
    if (!doc.includes(phrase)) {
      failures.push(`${docPath} should mention ${phrase}.`);
    }
  }
}

if (failures.length > 0) {
  console.error("Pathwai handoff verification failed:");
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log("Pathwai handoff verification passed.");
console.log(`Checked ${requiredPaths.length} paths, ${requiredPackageScripts.length} scripts, and ${requiredEnvKeys.length} env keys.`);
