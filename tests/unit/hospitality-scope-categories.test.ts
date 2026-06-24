import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  HOSPITALITY_FIELD_CATEGORY_DESCRIPTIONS,
} from "@/lib/hospitality/scope/categories";
import { HOSPITALITY_AUDIENCES } from "@/lib/hospitality/scope/audience";
import { HOSPITALITY_SCOPE_OWNERSHIP_TABLE } from "@/lib/hospitality/scope/ownership-table";

const ROOT = process.cwd();
const MIGRATION_PATH = path.join(
  ROOT,
  "supabase",
  "migrations",
  "053_hospitality_fleets.sql",
);
const RULES_DOC_PATH = path.join(
  ROOT,
  "docs",
  "HOSPITALITY_FLEET_AUDIENCE_RULES.md",
);
const SCOPE_DIR = path.join(ROOT, "src", "lib", "hospitality", "scope");
const TYPECHECK_CONFIG = path.join(
  ROOT,
  "tests",
  "typecheck",
  "tsconfig.hospitality-scope.json",
);
const TSC_BIN = path.join(
  ROOT,
  "node_modules",
  "typescript",
  "bin",
  "tsc",
);

function readSeededAudienceSlugs() {
  const sql = fs.readFileSync(MIGRATION_PATH, "utf8");
  const valuesBlock = sql.match(/CROSS JOIN \(\s*VALUES([\s\S]*?)\)\s+AS v\(slug/m)?.[1] ?? "";
  const slugs = Array.from(
    valuesBlock.matchAll(/\(\s*'([a-z_]+)'/g),
    (match) => match[1],
  );
  return Array.from(new Set(slugs));
}

describe("hospitality scope categories", () => {
  it("matches the audience slugs seeded in migration 053", () => {
    expect(HOSPITALITY_AUDIENCES).toEqual(readSeededAudienceSlugs());
  });

  it("requires every ownership-table row to declare a category", () => {
    expect(
      HOSPITALITY_SCOPE_OWNERSHIP_TABLE.every((row) => row.category.length > 0),
    ).toBe(true);
  });

  it("keeps the audience rules markdown aligned with the source category descriptions", () => {
    const doc = fs.readFileSync(RULES_DOC_PATH, "utf8");

    for (const [category, description] of Object.entries(
      HOSPITALITY_FIELD_CATEGORY_DESCRIPTIONS,
    )) {
      expect(doc).toContain(`## ${category}`);
      expect(doc).toContain(description);
    }
  });

  it("keeps PropertyContext isolated from the layered scope modules", () => {
    const scopeFiles = fs
      .readdirSync(SCOPE_DIR)
      .filter((file) => file.endsWith(".ts") && file !== "property-context.ts");

    for (const file of scopeFiles) {
      const source = fs.readFileSync(path.join(SCOPE_DIR, file), "utf8");
      expect(source).not.toMatch(/\bPropertyContext\b/);
    }
  });

  it("enforces category constraints at compile time", () => {
    expect(() =>
      execFileSync(
        process.execPath,
        [TSC_BIN, "-p", TYPECHECK_CONFIG, "--noEmit", "--pretty", "false"],
        {
          cwd: ROOT,
          stdio: "pipe",
        },
      ),
    ).not.toThrow();
  });
});
