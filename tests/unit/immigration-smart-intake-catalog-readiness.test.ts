import { describe, expect, it } from "vitest";
import { buildSmartIntakeBankFormCoverageItem } from "@/lib/immigration/smart-intakes/catalog-readiness";
import type { SmartIntakeFormTemplateVersion } from "@/lib/immigration/smart-intakes/types";

function buildVersion(overrides: Partial<SmartIntakeFormTemplateVersion>): SmartIntakeFormTemplateVersion {
  return {
    id: "version-1",
    formTemplateId: "template-1",
    slug: "imm5562",
    title: "Supplementary Information: Travels",
    officialFormCode: "IMM 5562",
    jurisdiction: "IRCC",
    description: null,
    scopeLabel: null,
    metadata: { rawFieldCount: 5 },
    versionLabel: "test",
    locale: "en",
    activationStatus: "active",
    assetStoragePath: "storage://immigration-form-assets/ircc/imm5562/2024-07-01/imm5562e.pdf",
    assetFileName: "imm5562e.pdf",
    assetChecksum: null,
    fieldMappingJson: {},
    formatterBindingsJson: {},
    ruleJson: {},
    samplePayloadJson: {},
    bankRequirements: [
      {
        id: "req-1",
        formTemplateVersionId: "version-1",
        questionId: "question-1",
        questionVersionId: "question-version-1",
        canonicalIdentifier: "client.family_name",
        prompt: "Family name",
        helpText: null,
        inputType: "text",
        validationJson: { required: true },
        options: [],
        visibilityRuleJson: {},
        requirementRuleJson: {},
        sortOrder: 1,
        metadata: {},
      },
    ],
    bankFieldMappings: [
      {
        id: "map-1",
        formTemplateVersionId: "version-1",
        questionId: "question-1",
        canonicalIdentifier: "client.family_name",
        formatterKey: "verbatim_text",
        mappingJson: {
          xfaPathTemplate: "IMM_5562.Page1.Name.Item1.FamilyName",
        },
        metadata: {},
      },
    ],
    xfaPaths: [
      {
        id: "xfa-1",
        formTemplateVersionId: "version-1",
        xfaPathTemplate: "IMM_5562.Page1.Name.Item1.FamilyName",
        xfaDatasetPath: "$record/IMM_5562/Page1/Name/Item1/FamilyName",
        fieldType: "text",
        repeatMode: "single",
        isRequired: true,
        irccValidationJson: {},
        verificationStatus: "verified",
      },
    ],
    ...overrides,
  };
}

describe("smart intake catalog readiness", () => {
  it("marks IMM 5562 as ready now when the official package is wired", () => {
    const item = buildSmartIntakeBankFormCoverageItem(buildVersion({}));
    expect(item.readinessState).toBe("ready_now");
    expect(item.workflowClass).toBe("current_pdf_target");
    expect(item.hasOfficialPackage).toBe(true);
    expect(item.mappedRequirementCount).toBe(1);
  });

  it("marks IMM 1344 ready now once the official package is verified", () => {
    const item = buildSmartIntakeBankFormCoverageItem(buildVersion({
      slug: "imm1344",
      title: "Application to Sponsor, Sponsorship Agreement and Undertaking",
      officialFormCode: "IMM 1344",
    }));
    expect(item.hasOfficialPackage).toBe(true);
    expect(item.readinessState).toBe("ready_now");
    expect(item.readinessReasons[0]).toContain("official package");
  });

  it("marks newly verified family-grid packages as ready now", () => {
    const item = buildSmartIntakeBankFormCoverageItem(buildVersion({
      slug: "imm5406",
      title: "Additional Family Information Form – Permanent Residence",
      officialFormCode: "IMM 5406",
    }));
    expect(item.hasOfficialPackage).toBe(true);
    expect(item.readinessState).toBe("ready_now");
  });

  it("marks legacy exception workflows honestly", () => {
    const item = buildSmartIntakeBankFormCoverageItem(buildVersion({
      slug: "imm5802",
      title: "Offer of Employment to a Foreign National",
      officialFormCode: "IMM 5802",
      assetStoragePath: null,
      assetFileName: null,
      bankRequirements: [],
      bankFieldMappings: [],
      xfaPaths: [],
    }));
    expect(item.readinessState).toBe("exception_only");
    expect(item.workflowClass).toBe("exception_only");
    expect(item.sufficiencyAudit.status).toBe("exception_only");
    expect(item.readinessLabel).toContain("Exception");
  });

  it("flags normalized legacy entries for correction", () => {
    const item = buildSmartIntakeBankFormCoverageItem(buildVersion({
      slug: "schedule-4-fsw",
      title: "Legacy bank alias for Schedule 4 (normalize to IMM 0008 SCH4)",
      officialFormCode: "Schedule 4 (FSW)",
      assetStoragePath: null,
      assetFileName: null,
      bankRequirements: [],
      bankFieldMappings: [],
      xfaPaths: [],
    }));
    expect(item.readinessState).toBe("needs_correction");
    expect(item.workflowClass).toBe("normalized_target");
    expect(item.sufficiencyAudit.status).toBe("normalized_target");
    expect(item.sufficiencyAudit.normalizedTarget).toContain("IMM 0008 SCH4");
    expect(item.currentIrccTitle).toContain("Provincial Nominees");
  });
});
