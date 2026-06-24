import { SMART_INTAKE_CATALOG_REGISTRY } from "./catalog-registry";
import type { SmartIntakePdfWorkflowKind } from "./pdf-capabilities";
import type { OfficialImmigrationFormPackage } from "./official-form-packages";

export type IrccOnboardingEntry =
  | {
      bankFormCode: string;
      mode: "scaffold_pdf";
      liveIrccFormCode?: string | null;
      answerScopeStrategy: OfficialImmigrationFormPackage["answerScopeStrategy"];
      workflowKind?: SmartIntakePdfWorkflowKind | null;
      notes?: readonly string[];
    }
  | {
      bankFormCode: string;
      mode: "manual_supporting";
      notes: readonly string[];
    }
  | {
      bankFormCode: string;
      mode: "exception_only";
      notes: readonly string[];
    }
  | {
      bankFormCode: string;
      mode: "needs_normalization";
      normalizedTargetFormCode?: string | null;
      normalizedTargetTitle?: string | null;
      notes: readonly string[];
    };

export const IRCC_ONBOARDING_MANIFEST: readonly IrccOnboardingEntry[] = SMART_INTAKE_CATALOG_REGISTRY.map((entry) => {
  if (entry.workflowClass === "current_pdf_target") {
    return {
      bankFormCode: entry.bankFormCode,
      mode: "scaffold_pdf",
      liveIrccFormCode: entry.bankFormCode.startsWith("IMM") || entry.bankFormCode.startsWith("CIT")
        ? entry.bankFormCode
        : null,
      answerScopeStrategy: entry.answerScopeStrategy ?? "selected_person",
      workflowKind: entry.workflowKind ?? null,
      notes: entry.readinessReasons,
    } satisfies IrccOnboardingEntry;
  }

  if (entry.workflowClass === "manual_supporting") {
    return {
      bankFormCode: entry.bankFormCode,
      mode: "manual_supporting",
      notes: entry.readinessReasons,
    } satisfies IrccOnboardingEntry;
  }

  if (entry.workflowClass === "exception_only") {
    return {
      bankFormCode: entry.bankFormCode,
      mode: "exception_only",
      notes: entry.readinessReasons,
    } satisfies IrccOnboardingEntry;
  }

  return {
    bankFormCode: entry.bankFormCode,
    mode: "needs_normalization",
    normalizedTargetFormCode: entry.normalizedTo.join(" / ") || null,
    normalizedTargetTitle: entry.normalizedTargetTitle,
    notes: entry.readinessReasons,
  } satisfies IrccOnboardingEntry;
});
