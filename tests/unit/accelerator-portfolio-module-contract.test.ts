import { describe, expect, it } from "vitest";
import {
  getAcceleratorPortfolioModuleContract,
  getAcceleratorPortfolioModuleSchema,
  listAcceleratorPortfolioModuleContracts,
  upgradeLegacyAcceleratorPortfolioModuleDocument,
} from "@/lib/accelerator/portfolio";

describe("accelerator portfolio module contract", () => {
  it("builds an operator-readable contract with founder asks, surfaces, states, and explicit IO", () => {
    const contract = getAcceleratorPortfolioModuleContract("founder_snapshot");

    expect(contract.identity).toMatchObject({
      name: "Founder Snapshot",
      purpose: "Explains the founder's story, strengths, and growth edges in operator-ready language.",
    });
    expect(contract.founderAsk.requirements.map((requirement) => ({
      key: requirement.key,
      required: requirement.required,
    }))).toEqual([
      { key: "founderBio", required: true },
      { key: "strengths", required: true },
      { key: "growthAreas", required: false },
    ]);
    expect(contract.surfaces.map((surface) => ({
      audience: surface.audience,
      surface: surface.surface,
      visible: surface.visible,
    }))).toEqual([
      { audience: "founder", surface: "workspace", visible: true },
      { audience: "operator", surface: "workspace", visible: true },
      { audience: "investor", surface: "dropdown", visible: true },
      { audience: "public_directory", surface: "hidden", visible: false },
    ]);
    expect(contract.states.map((state) => state.id)).toEqual([
      "empty",
      "partial",
      "complete",
      "stale",
    ]);
    expect(contract.io.inputs.some((binding) => binding.binding === "founder.bio")).toBe(true);
    expect(contract.io.outputs.some((binding) => binding.binding === "visible.snapshot.bio")).toBe(true);
    expect(contract.io.outputs.some((binding) => binding.binding === "strengths")).toBe(true);
  });

  it("keeps every founder-portfolio module on the current validated contract schema", () => {
    const contracts = listAcceleratorPortfolioModuleContracts("accelerator_portfolio_v1");

    expect(contracts.map((contract) => contract.registration.id)).toEqual([
      "founder_identity",
      "metric_strip",
      "founder_snapshot",
      "venture_summary",
      "program_goals",
      "open_to",
      "latest_activity",
      "contact",
      "venture_website",
      "documents",
      "intro_video",
    ]);
    expect(contracts.every((contract) => contract.validationIssues.length === 0)).toBe(true);
    expect(contracts.every((contract) => contract.versioning.contractSchemaVersion === 2)).toBe(true);
  });

  it("upgrades a legacy module instance document into the current explicit contract document", () => {
    const upgraded = upgradeLegacyAcceleratorPortfolioModuleDocument({
      schemaVersion: 1,
      widgetId: "documents",
      enabled: false,
      instanceVersion: 4,
      upgradeStrategy: "freeze_existing",
    });

    expect(upgraded).toMatchObject({
      schemaVersion: 2,
      widgetId: "documents",
      instanceVersion: 4,
      upgradeStrategy: "freeze_existing",
      visibility: {
        enabled: false,
      },
    });
  });

  it("exposes the contract through the portfolio module schema so shells stay declarative", () => {
    const schema = getAcceleratorPortfolioModuleSchema("documents");

    expect(schema.contract.identity.name).toBe("Documents");
    expect(schema.contract.document.widgetId).toBe("documents");
    expect(schema.contract.versioning.contractSchemaVersion).toBe(2);
    expect(schema.behavior.workspaceRoute).toBe("documents_workspace");
  });
});
