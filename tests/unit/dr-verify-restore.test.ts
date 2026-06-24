import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * PR 18: smoke tests that the DR verify-restore script and runbook stay coherent.
 *
 * We can't run the actual restore in CI without a live database, but we can
 * verify:
 *   - the script exists and is well-formed
 *   - the table list it expects matches what the migration set actually creates
 *   - the runbook references the script
 */

describe("DR verify-restore script", () => {
  const scriptPath = join(process.cwd(), "scripts", "dr", "verify-restore.ts");
  const runbookPath = join(process.cwd(), "docs", "runbooks", "DISASTER_RECOVERY.md");

  it("script file exists and exports expectedTables list", () => {
    const source = readFileSync(scriptPath, "utf8");
    expect(source).toContain("function expectedTables()");
    expect(source).toContain("function querySchema(");
    expect(source).toContain("function digest(");
  });

  it("expected tables are all created by current migration set", () => {
    const source = readFileSync(scriptPath, "utf8");
    const match = source.match(/function expectedTables\(\): string\[\] \{[\s\S]*?return \[([\s\S]*?)\];/);
    expect(match).not.toBeNull();
    const tableNames = (match![1]
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => s.replace(/^"|"$/g, "")));

    const migrationsDir = join(process.cwd(), "supabase", "migrations");
    const files = readdirSync(migrationsDir).filter((f) => f.endsWith(".sql"));
    const migrationCorpus = files
      .map((f) => readFileSync(join(migrationsDir, f), "utf8"))
      .join("\n");

    for (const table of tableNames) {
      const pattern = new RegExp(`(CREATE\\s+TABLE\\s+(IF\\s+NOT\\s+EXISTS\\s+)?(public\\.)?${table})`, "i");
      expect(migrationCorpus, `migration set should create ${table}`).toMatch(pattern);
    }
  });

  it("runbook references the verify-restore script and links to migration-dry-run.yml", () => {
    const runbook = readFileSync(runbookPath, "utf8");
    expect(runbook).toContain("scripts/dr/verify-restore.ts");
    expect(runbook).toContain("migration-dry-run.yml");
    expect(runbook).toMatch(/RTO target/);
    expect(runbook).toMatch(/RPO target/);
  });

  it("runbook documents test cadence", () => {
    const runbook = readFileSync(runbookPath, "utf8");
    expect(runbook).toMatch(/Quarterly drill/);
    expect(runbook).toMatch(/Test cadence/);
  });
});
