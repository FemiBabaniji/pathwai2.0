#!/usr/bin/env node
/**
 * PR 18: Disaster Recovery — restore verification script.
 *
 * Connects to a Supabase project (defaulting to `SUPABASE_DB_URL` from env or
 * the linked CLI project), introspects the schema, and emits a deterministic
 * digest. The digest is what the DR runbook compares against to prove a restore
 * came back intact.
 *
 * Usage:
 *   ts-node scripts/dr/verify-restore.ts                 # against linked project
 *   ts-node scripts/dr/verify-restore.ts --target=URL    # against arbitrary DB URL
 *   ts-node scripts/dr/verify-restore.ts --print-only    # don't fail on drift, just print
 *
 * Exits 0 when schema is intact, non-zero when expectations are missing.
 */
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";

type CliFlags = {
  target?: string;
  printOnly: boolean;
};

function parseArgs(argv: string[]): CliFlags {
  const flags: CliFlags = { printOnly: false };
  for (const arg of argv.slice(2)) {
    if (arg.startsWith("--target=")) {
      flags.target = arg.slice("--target=".length);
    } else if (arg === "--print-only") {
      flags.printOnly = true;
    }
  }
  return flags;
}

function expectedTables(): string[] {
  // Tables that must exist on every healthy production restore. Add new ones
  // here when migrations introduce a critical table; removing one here is a
  // breaking-change PR signal.
  return [
    "tenants",
    "tenant_members",
    "tenant_invitations",
    "tenant_membership_audit_events",
    "tenant_onboarding_progress",
    "billing_subscriptions",
    "billing_webhook_events",
    "billing_usage_daily",
    "data_subject_requests",
    "subject_consents",
    "tenant_audit_retention_policies",
    "email_sending_domains",
    "email_delivery_events",
    "portal_templates",
  ];
}

function migrationCount(): number {
  const dir = join(process.cwd(), "supabase", "migrations");
  return readdirSync(dir).filter((name) => name.endsWith(".sql")).length;
}

function querySchema(target: string): { tables: string[]; functions: string[]; policies: number } {
  const sql = `
    SELECT json_build_object(
      'tables', (SELECT json_agg(table_name ORDER BY table_name) FROM information_schema.tables WHERE table_schema = 'public'),
      'functions', (SELECT json_agg(routine_name ORDER BY routine_name) FROM information_schema.routines WHERE routine_schema = 'public' AND routine_type = 'FUNCTION'),
      'policy_count', (SELECT count(*) FROM pg_policies WHERE schemaname = 'public')
    );
  `;

  const result = spawnSync("psql", [target, "-At", "-c", sql], {
    encoding: "utf8",
    env: process.env,
  });

  if (result.status !== 0) {
    throw new Error(`psql failed: ${result.stderr || result.stdout}`);
  }

  const parsed = JSON.parse(result.stdout.trim());
  return {
    tables: Array.isArray(parsed.tables) ? parsed.tables : [],
    functions: Array.isArray(parsed.functions) ? parsed.functions : [],
    policies: typeof parsed.policy_count === "number" ? parsed.policy_count : 0,
  };
}

function digest(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

function main(): void {
  const flags = parseArgs(process.argv);
  const target = flags.target ?? process.env.SUPABASE_DB_URL;
  if (!target) {
    console.error(
      "verify-restore: provide --target=<DB_URL> or set SUPABASE_DB_URL",
    );
    process.exit(2);
  }

  const expected = expectedTables();
  const liveSchema = querySchema(target);
  const missing = expected.filter((t) => !liveSchema.tables.includes(t));
  const migrations = migrationCount();

  const summary = {
    targetMasked: target.replace(/:[^:@]+@/, ":****@"),
    migrationCount: migrations,
    tableCount: liveSchema.tables.length,
    functionCount: liveSchema.functions.length,
    policyCount: liveSchema.policies,
    missingTables: missing,
    schemaDigest: digest(JSON.stringify({
      tables: liveSchema.tables,
      functions: liveSchema.functions,
      policies: liveSchema.policies,
    })),
  };

  console.log(JSON.stringify(summary, null, 2));

  if (missing.length > 0 && !flags.printOnly) {
    console.error(`verify-restore: ${missing.length} expected tables missing`);
    process.exit(1);
  }
}

main();
