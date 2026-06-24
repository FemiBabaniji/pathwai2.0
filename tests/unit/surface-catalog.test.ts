import { describe, expect, it } from "vitest";
import {
  buildSurfaceCatalogModel,
  buildSurfaceCatalogEntries,
} from "@/lib/hospitality/surface-catalog/catalog";

describe("surface catalog", () => {
  it("groups live entries by client, operator, and shared surfaces", () => {
    const model = buildSurfaceCatalogModel({
      context: {
        stage: "recommendation",
        stageLabel: "Proposal",
        useCaseDefinition: null,
      },
      search: "",
    });

    expect(model.groups.map((group) => group.label)).toEqual([
      "Client surfaces",
      "Operator surfaces",
      "Shared surfaces",
    ]);
    expect(model.groups.every((group) => group.entries.length > 0)).toBe(true);
    expect(model.recommended.length).toBeGreaterThan(0);
    expect(model.recommended.every((entry) => entry.stageFitLabel.includes("Proposal"))).toBe(true);
    expect(model.entries.every((entry) => entry.placeableAt.length > 0)).toBe(true);
  });

  it("filters entries by live surface language instead of template tabs", () => {
    const entries = buildSurfaceCatalogEntries({
      stage: "recommendation",
      stageLabel: "Proposal",
      useCaseDefinition: null,
    });
    const model = buildSurfaceCatalogModel({
      context: {
        stage: "recommendation",
        stageLabel: "Proposal",
        useCaseDefinition: null,
      },
      search: "documents",
    });

    expect(entries.length).toBeGreaterThan(model.entries.length);
    expect(model.entries.every((entry) => {
      const haystack = `${entry.label} ${entry.description}`.toLowerCase();
      return haystack.includes("document") || haystack.includes("asset");
    })).toBe(true);
  });
});
