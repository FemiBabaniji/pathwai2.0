import { buildSmartIntakeBankFormSufficiencyAudit } from "./bank-sufficiency";
import { getSmartIntakeCatalogEntry } from "./catalog-registry";
import { findOfficialImmigrationFormPackageBySlug } from "./official-form-packages";
import type {
  SmartIntakeBankFormCatalogReadinessState,
  SmartIntakeBankFormCoverageItem,
  SmartIntakeBankFormWorkflowClass,
  SmartIntakeFormTemplateVersion,
} from "./types";

function mappedRequirementCount(version: SmartIntakeFormTemplateVersion) {
  return (version.bankRequirements ?? []).filter((requirement) => (
    (version.bankFieldMappings ?? []).some((mapping) => {
      if (mapping.questionId !== requirement.questionId) {
        return false;
      }

      if (typeof mapping.mappingJson.xfaPathTemplate === "string" && mapping.mappingJson.xfaPathTemplate.trim().length > 0) {
        return true;
      }

      if (Array.isArray(mapping.mappingJson.bindings)) {
        return mapping.mappingJson.bindings.some((binding) => (
          binding
          && typeof binding === "object"
          && typeof (binding as { xfaPathTemplate?: unknown }).xfaPathTemplate === "string"
          && ((binding as { xfaPathTemplate: string }).xfaPathTemplate.trim().length > 0)
        ));
      }

      return false;
    })
  )).length;
}

function readinessLabel(state: SmartIntakeBankFormCatalogReadinessState) {
  switch (state) {
    case "ready_now":
      return "Ready now";
    case "candidate_gap":
      return "Current form, onboarding gap";
    case "manual_supporting":
      return "Manual/supporting artifact";
    case "exception_only":
      return "Exception-only workflow";
    case "needs_correction":
    default:
      return "Normalized current target";
  }
}

function defaultReadinessState(workflowClass: SmartIntakeBankFormWorkflowClass) {
  switch (workflowClass) {
    case "manual_supporting":
      return "manual_supporting";
    case "exception_only":
      return "exception_only";
    case "normalized_target":
      return "needs_correction";
    case "current_pdf_target":
    default:
      return "candidate_gap";
  }
}

export function buildSmartIntakeBankFormCoverageItem(version: SmartIntakeFormTemplateVersion): SmartIntakeBankFormCoverageItem {
  const catalogEntry = getSmartIntakeCatalogEntry(version.officialFormCode);
  const workflowClass = version.workflowClass
    ?? catalogEntry?.workflowClass
    ?? "current_pdf_target";
  const normalizedFrom = [...new Set([...(version.normalizedFrom ?? []), ...(catalogEntry?.normalizedFrom ?? [])])];
  const normalizedTo = [...new Set([...(version.normalizedTo ?? []), ...(catalogEntry?.normalizedTo ?? [])])];
  const legacyAliases = [...new Set([...(version.legacyAliases ?? []), ...(catalogEntry?.legacyAliases ?? [])])];
  const currentIrccUrl = version.currentIrccUrl ?? catalogEntry?.currentIrccUrl ?? null;
  const questionCount = version.bankRequirements?.length ?? 0;
  const mappedCount = mappedRequirementCount(version);
  const hasPinnedAsset = Boolean(version.assetStoragePath || version.assetFileName);
  const hasXfaCatalog = (version.xfaPaths?.length ?? 0) > 0;
  const officialPackage = findOfficialImmigrationFormPackageBySlug(version.slug);
  const hasOfficialPackage = Boolean(officialPackage);
  const hasVerifiedOfficialPackage = officialPackage?.verificationStage === "verified";
  const readyNow = workflowClass === "current_pdf_target"
    && questionCount > 0
    && mappedCount === questionCount
    && hasPinnedAsset
    && hasXfaCatalog
    && hasVerifiedOfficialPackage;
  const readinessState = readyNow
    ? "ready_now"
    : (catalogEntry?.readinessState ?? defaultReadinessState(workflowClass));
  const readinessReasons = readyNow
    ? ["This form already has an official package, pinned source PDF, XFA catalog, and mapped bank questions in the codebase."]
    : officialPackage?.verificationStage === "pilot"
      ? [
        "This form now has a pilot official package with live XFA mappings for the easiest verified fields, but it is still completing end-to-end package verification before we mark it ready now.",
        ...(catalogEntry?.readinessReasons ?? []),
      ]
    : (catalogEntry?.readinessReasons ?? [
      "This form is in the tenant bank, but the current IRCC workflow still needs packaging and mapping work before it should be treated as generation-ready.",
    ]);
  const sufficiencyAudit = buildSmartIntakeBankFormSufficiencyAudit({
    version,
    workflowClass,
    normalizedTo,
  });

  return {
    description: version.description ?? null,
    formTemplateId: version.formTemplateId,
    formTemplateVersionId: version.id,
    officialFormCode: version.officialFormCode,
    questionCount,
    rawFieldCount: typeof version.metadata?.rawFieldCount === "number"
      ? version.metadata.rawFieldCount
      : (version.bankFieldMappings?.length ?? 0),
    scopeLabel: version.scopeLabel ?? null,
    slug: version.slug,
    title: version.title,
    workflowClass,
    normalizedFrom,
    normalizedTo,
    legacyAliases,
    currentIrccTitle: catalogEntry?.currentIrccTitle ?? null,
    currentIrccUrl,
    deliveryModeLabel: catalogEntry?.deliveryModeLabel ?? "Current form workflow needs confirmation",
    readinessState,
    readinessLabel: readinessLabel(readinessState),
    readinessReasons,
    mappedRequirementCount: mappedCount,
    hasOfficialPackage,
    hasPinnedAsset,
    hasXfaCatalog,
    sufficiencyAudit,
    usedByQuestionIds: (version.bankRequirements ?? []).map((requirement) => requirement.questionId),
  };
}
