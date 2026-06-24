import { describe, expect, it } from "vitest";
import { buildDocumentsExplorerModelFromItems } from "@/lib/accelerator/portfolio";
import {
  buildAcceleratorDocumentsFilterSystemAiIndex,
  normalizeAcceleratorDocumentsFilterSystem,
  resolveAcceleratorDocumentFilterCapabilityIdsFromConfig,
} from "@/lib/accelerator/productization";

describe("document filter capabilities", () => {
  it("resolves tenant-backed immigration filtering presets from product config", () => {
    expect(resolveAcceleratorDocumentFilterCapabilityIdsFromConfig({
      presetKey: "immigration_workspace_accelerator_v1",
      documentsFilterCapabilityPresetKey: "immigration_workspace_default_v1",
    })).toEqual(["all", "pdfs", "docs"]);

    expect(resolveAcceleratorDocumentFilterCapabilityIdsFromConfig({
      workspaceStructureKey: "immigration_reference_stack_v1",
    })).toEqual(["all", "pdfs", "docs"]);

    expect(resolveAcceleratorDocumentFilterCapabilityIdsFromConfig({
      runtimeFamily: "immigration",
    })).toEqual(["all", "pdfs", "docs"]);

    expect(resolveAcceleratorDocumentFilterCapabilityIdsFromConfig({
      presetKey: "bfn_networking",
      documentsFilterCapabilityPresetKey: "founder_portfolio_default_v1",
    })).toEqual(["all", "decks", "pdfs", "docs", "links"]);
  });

  it("segments explorer filters to the enabled tenant capability set", () => {
    const explorer = buildDocumentsExplorerModelFromItems([
      {
        label: "Passport",
        description: "Identity document",
        href: "https://example.com/passport.pdf",
        kind: "document",
        contentType: "application/pdf",
        contentOrigin: "upload",
      },
      {
        label: "Linked folder",
        description: "Drive reference",
        href: "https://drive.google.com/example",
        kind: "link",
        contentType: null,
        contentOrigin: "external",
      },
    ], {
      enabledFilterIds: ["all", "pdfs", "docs"],
    });

    expect(explorer.enabledFilterIds).toEqual(["all", "pdfs", "docs"]);
    expect(explorer.filterOptions.map((option) => option.id)).toEqual(["all", "pdfs", "docs"]);
  });

  it("lets tenants define custom document filter systems with AI-indexable metadata", () => {
    const filterSystem = normalizeAcceleratorDocumentsFilterSystem({
      filters: [
        {
          id: "all",
          label: "All",
        },
        {
          id: "identity",
          label: "Identity",
          description: "Identity records such as passports and government IDs.",
          indexTerms: ["passport", "government id", "identity"],
          documentClassifications: ["passport", "id_document"],
        },
        {
          id: "financials",
          label: "Financials",
          description: "Proof-of-funds and banking documents.",
          indexTerms: ["bank statement", "proof of funds"],
          documentClassifications: ["financial_proof"],
        },
        {
          id: "ignored",
          label: "Ignored",
        },
      ],
    });

    const explorer = buildDocumentsExplorerModelFromItems([
      {
        label: "Passport",
        description: "Identity document",
        href: "https://example.com/passport.pdf",
        kind: "document",
        contentType: "application/pdf",
        contentOrigin: "upload",
        documentClassification: "passport",
      },
      {
        label: "Bank statement",
        description: "Proof of funds",
        href: "https://example.com/bank-statement.pdf",
        kind: "document",
        contentType: "application/pdf",
        contentOrigin: "upload",
        documentClassification: "financial_proof",
      },
    ], {
      filterSystem,
    });

    expect(filterSystem?.filters.map((filter) => filter.id)).toEqual([
      "all",
      "identity",
      "financials",
    ]);
    expect(explorer.filterOptions.map((option) => ({
      id: option.id,
      label: option.label,
      count: option.count,
    }))).toEqual([
      { id: "all", label: "All", count: 2 },
      { id: "identity", label: "Identity", count: 1 },
      { id: "financials", label: "Financials", count: 1 },
    ]);
    expect(buildAcceleratorDocumentsFilterSystemAiIndex(filterSystem)).toContain(
      "id=identity | label=Identity | description=Identity records such as passports and government IDs.",
    );
    expect(explorer.aiIndexText).toContain("index_terms=bank statement, proof of funds");
  });
});
