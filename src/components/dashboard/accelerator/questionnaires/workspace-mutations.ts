import type {
  AcceleratorQuestionnaireAirtableConfig,
} from "@/lib/accelerator/questionnaire-templates-shared";

export {
  updateBlockInSections,
  updateQuestionInSections,
  updateSectionInSections,
} from "@/lib/accelerator/questionnaire-block-primitives";

export function ensureAirtableConfig(
  current: AcceleratorQuestionnaireAirtableConfig | null,
): AcceleratorQuestionnaireAirtableConfig {
  return current ?? {
    connected: false,
    workspaceName: null,
    baseName: null,
    sourceTable: null,
    sourceRecordCount: null,
    syncDirection: "read_only",
    cadenceLabel: null,
    autoCreateProfiles: false,
    aiEnrichment: false,
    unmappedFields: [],
    fieldMappings: [],
    recentSyncs: [],
  };
}
