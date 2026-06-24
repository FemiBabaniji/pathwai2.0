import { describe, expect, it } from "vitest";
import { migrateHospitalityTemplateDocumentToBlocks } from "@/lib/hospitality/block-migration";
import { getHospitalityTemplate } from "@/lib/hospitality/templates";

describe("hospitality block migration", () => {
  it("adds the seeded corporate v2 document fields onto a legacy corporate draft", () => {
    const template = getHospitalityTemplate("corporate");
    if (!template) {
      throw new Error("Corporate template not found");
    }

    const legacyDraft = {
      stages: template.stages,
      intakeFields: template.intakeFields,
      documents: template.documents,
      enrichmentSources: template.enrichmentSources,
      portfolioPreview: template.portfolioPreview,
      listenerConfig: template.listenerConfig,
      automationConfig: template.automationConfig,
    };

    const migrated = migrateHospitalityTemplateDocumentToBlocks("corporate", legacyDraft) as Record<string, unknown>;

    expect(migrated.schemaVersion).toBe(2);
    expect(migrated.shell).toMatchObject({
      header: { type: "portal_header", locked: true },
      tabNavigation: { type: "tab_navigation", locked: true },
      footer: { type: "portal_footer", locked: true },
    });
    expect(Object.keys((migrated.blocksByStage ?? {}) as Record<string, unknown>)).toEqual([
      "intake",
      "scoping",
      "agreement",
      "account_hub",
    ]);
  });

  it("preserves existing custom block stages while filling missing defaults", () => {
    const template = getHospitalityTemplate("corporate");
    if (!template?.blocksByStage) {
      throw new Error("Corporate block defaults not found");
    }

    const customIntakeHero = {
      ...template.blocksByStage.intake[0],
      props: {
        ...template.blocksByStage.intake[0].props,
        headline: "Custom corporate intake",
      },
    };

    const migrated = migrateHospitalityTemplateDocumentToBlocks("corporate", {
      schemaVersion: 2,
      blocksByStage: {
        intake: [customIntakeHero],
      },
    }) as Record<string, unknown>;

    const blocksByStage = migrated.blocksByStage as Record<string, Array<{ props: Record<string, unknown> }>>;
    expect(blocksByStage.intake[0]?.props.headline).toBe("Custom corporate intake");
    expect(blocksByStage.scoping?.length).toBeGreaterThan(0);
    expect(blocksByStage.agreement?.length).toBeGreaterThan(0);
    expect(blocksByStage.account_hub?.length).toBeGreaterThan(0);
  });
});
