import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildSurfaceCatalogEntries } from "@/lib/hospitality/surface-catalog/catalog";
import { buildScopeOwnershipMarkdown } from "@/lib/hospitality/scope/provenance";
import { HOSPITALITY_SCOPE_OWNERSHIP_TABLE } from "@/lib/hospitality/scope/ownership-table";
import { OPERATOR_WORKSPACE_ACTION_DEFINITIONS } from "@/lib/hospitality/operator-workspace/actions";

const DOC_PATH = path.join(
  process.cwd(),
  "docs",
  "HOSPITALITY_SCOPE_OWNERSHIP_TABLE.md",
);

describe("hospitality scope ownership table", () => {
  it("covers every field referenced by the surface catalog", () => {
    const catalogEntries = buildSurfaceCatalogEntries({
      stage: "recommendation",
      stageLabel: "Proposal",
      useCaseDefinition: null,
    });
    const tableKeys = new Set(HOSPITALITY_SCOPE_OWNERSHIP_TABLE.map((row) => row.key));

    for (const entry of catalogEntries) {
      expect(entry.placeableAt.length).toBeGreaterThan(0);
      for (const key of entry.ownershipKeys) {
        expect(tableKeys.has(key)).toBe(true);
      }
    }

    expect(
      HOSPITALITY_SCOPE_OWNERSHIP_TABLE.every((row) => row.category.length > 0),
    ).toBe(true);
  });

  it("covers every field referenced by operator actions", () => {
    const tableKeys = new Set(HOSPITALITY_SCOPE_OWNERSHIP_TABLE.map((row) => row.key));

    for (const definition of Object.values(OPERATOR_WORKSPACE_ACTION_DEFINITIONS)) {
      for (const key of definition.affectedKeys) {
        expect(tableKeys.has(key)).toBe(true);
      }
    }
  });

  it("matches the checked-in markdown companion doc", () => {
    const generated = buildScopeOwnershipMarkdown(HOSPITALITY_SCOPE_OWNERSHIP_TABLE);
    const checkedIn = fs.readFileSync(DOC_PATH, "utf8");
    expect(checkedIn).toBe(generated);
  });
});
