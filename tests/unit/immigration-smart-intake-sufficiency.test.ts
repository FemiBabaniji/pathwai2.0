import { describe, expect, it } from "vitest";
import { loadCanonicalImmigrationBankDocument } from "@/lib/immigration/smart-intakes/canonical-bank-import";
import { buildSmartIntakeBankFormCoverageItem } from "@/lib/immigration/smart-intakes/catalog-readiness";
import type { SmartIntakeFormTemplateVersion } from "@/lib/immigration/smart-intakes/types";

function buildSyntheticVersion(args: {
  form: Awaited<ReturnType<typeof loadCanonicalImmigrationBankDocument>>["forms"][number];
  questions: Awaited<ReturnType<typeof loadCanonicalImmigrationBankDocument>>["questions"];
}): SmartIntakeFormTemplateVersion {
  const requirements = args.questions
    .filter((question) => question.formCodes.includes(args.form.officialFormCode))
    .map((question, index) => ({
      id: `req-${args.form.slug}-${index}`,
      formTemplateVersionId: args.form.slug,
      questionId: question.canonicalIdentifier,
      questionVersionId: `qv-${args.form.slug}-${index}`,
      canonicalIdentifier: question.canonicalIdentifier,
      prompt: question.prompt,
      helpText: question.helpText,
      inputType: question.inputType,
      validationJson: question.validationJson,
      options: question.options,
      visibilityRuleJson: question.visibilityRuleJson,
      requirementRuleJson: question.requirementRuleJson,
      sortOrder: question.displayOrder,
      metadata: {},
    }));

  return {
    id: args.form.slug,
    formTemplateId: args.form.slug,
    slug: args.form.slug,
    title: args.form.title,
    officialFormCode: args.form.officialFormCode,
    jurisdiction: "IRCC",
    description: null,
    scopeLabel: null,
    metadata: { rawFieldCount: requirements.length },
    workflowClass: args.form.workflowClass,
    normalizedFrom: args.form.normalizedFrom,
    normalizedTo: args.form.normalizedTo,
    legacyAliases: args.form.legacyAliases,
    currentIrccUrl: args.form.currentIrccUrl,
    versionLabel: "synthetic-test",
    locale: "en",
    activationStatus: "active",
    assetStoragePath: null,
    assetFileName: null,
    assetChecksum: null,
    fieldMappingJson: {},
    formatterBindingsJson: {},
    ruleJson: {},
    samplePayloadJson: {},
    bankRequirements: requirements,
    bankFieldMappings: [],
    xfaPaths: [],
  };
}

describe("smart intake bank sufficiency coverage", () => {
  it("marks every current PDF-backed catalog entry as sufficient and keeps non-target entries truthful", async () => {
    const document = await loadCanonicalImmigrationBankDocument();
    const coverage = document.forms.map((form) => buildSmartIntakeBankFormCoverageItem(buildSyntheticVersion({
      form,
      questions: document.questions,
    })));

    const currentTargets = coverage.filter((item) => item.workflowClass === "current_pdf_target");
    const normalizedTargets = coverage.filter((item) => item.workflowClass === "normalized_target");
    const manualSupporting = coverage.filter((item) => item.workflowClass === "manual_supporting");
    const exceptionOnly = coverage.filter((item) => item.workflowClass === "exception_only");

    expect(currentTargets).toHaveLength(20);
    expect(currentTargets.every((item) => item.sufficiencyAudit.status === "sufficient")).toBe(true);
    expect(currentTargets.every((item) => item.sufficiencyAudit.majorSectionGaps.length === 0)).toBe(true);

    expect(normalizedTargets.map((item) => item.officialFormCode)).toEqual([
      "Schedule 4 (FSW)",
      "Schedule 8",
      "IMM 5455",
      "IMM 5712",
      "IMM 5710 RES",
    ]);
    expect(normalizedTargets.every((item) => item.sufficiencyAudit.status === "normalized_target")).toBe(true);

    expect(manualSupporting.map((item) => item.officialFormCode)).toEqual(["IMM 5533"]);
    expect(manualSupporting[0]?.sufficiencyAudit.status).toBe("manual_supporting");

    expect(exceptionOnly.map((item) => item.officialFormCode)).toEqual(["IMM 5802"]);
    expect(exceptionOnly[0]?.sufficiencyAudit.status).toBe("exception_only");
  });
});
