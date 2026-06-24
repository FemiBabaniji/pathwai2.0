import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { renderSchemaOwnershipMapMarkdown } from "@/lib/schema/ownership-map-markdown";
import {
  SCHEMA_OWNERSHIP_CONTRACTS,
  SCHEMA_OWNERSHIP_MAP,
  SCHEMA_OWNERSHIP_TABLES,
} from "@/lib/schema/ownership-map";

function listMigrationTables() {
  const migrationsDir = path.join(process.cwd(), "supabase/migrations");
  const files = fs.readdirSync(migrationsDir).filter((file) => file.endsWith(".sql")).sort();
  const tables = new Set<string>();

  for (const file of files) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    const matcher = /create\s+table\s+(?:if\s+not\s+exists\s+)?(?:(?:public|internal)\.)?([a-z_][a-z0-9_]*)/ig;
    let match: RegExpExecArray | null;
    while ((match = matcher.exec(sql))) {
      tables.add(match[1]);
    }
  }

  return [...tables].sort();
}

describe("schema ownership map", () => {
  it("covers every migration-defined table with an explicit owner", () => {
    expect(Object.keys(SCHEMA_OWNERSHIP_MAP).sort()).toEqual(listMigrationTables());
  });

  it("requires discriminator and access contracts for every shared table", () => {
    for (const entry of SCHEMA_OWNERSHIP_TABLES) {
      expect(entry.usageContract.length).toBeGreaterThan(0);
      const contract = SCHEMA_OWNERSHIP_CONTRACTS[entry.contractKey];
      expect(contract.accessRules.length).toBeGreaterThan(0);

      if (entry.owner === "shared") {
        expect(contract.requiredDiscriminators.length).toBeGreaterThan(0);
      }
    }
  });

  it("keeps the human-facing ownership doc synced to the registry", () => {
    const docPath = path.join(process.cwd(), "docs/architecture/SCHEMA_OWNERSHIP_MAP.md");
    const actual = fs.readFileSync(docPath, "utf8");

    expect(actual).toBe(renderSchemaOwnershipMapMarkdown());
  });

  it("pins key tables to the intended ownership boundaries", () => {
    expect(SCHEMA_OWNERSHIP_MAP.tenants).toMatchObject({
      owner: "shared",
      contractKey: "tenant_core_shared",
    });
    expect(SCHEMA_OWNERSHIP_MAP.engagements).toMatchObject({
      owner: "shared",
      contractKey: "engagement_core_shared",
    });
    expect(SCHEMA_OWNERSHIP_MAP.portal_instances).toMatchObject({
      owner: "hospitality",
      contractKey: "hospitality_runtime",
    });
    expect(SCHEMA_OWNERSHIP_MAP.accelerator_document_contexts).toMatchObject({
      owner: "shared",
      contractKey: "founder_runtime_shared",
    });
    expect(SCHEMA_OWNERSHIP_MAP.accelerator_ask_threads).toMatchObject({
      owner: "accelerator",
      contractKey: "accelerator_runtime",
    });
  });
});
