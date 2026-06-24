import type { AcceleratorQuestionnaireTemplateRecord } from "./questionnaire-templates-shared";

function mergeTemplateWithFallback(
  persisted: AcceleratorQuestionnaireTemplateRecord,
  fallback: AcceleratorQuestionnaireTemplateRecord | null,
) {
  if (!fallback) return persisted;
  return {
    ...fallback,
    ...persisted,
    sections: persisted.sections.length > 0 ? persisted.sections : fallback.sections,
    distribution: { ...fallback.distribution, ...persisted.distribution },
    integration: { airtable: persisted.integration.airtable ?? fallback.integration.airtable },
    ui: {
      ...fallback.ui,
      ...persisted.ui,
      builderVisibleSectionIds: persisted.ui.builderVisibleSectionIds.length > 0
        ? persisted.ui.builderVisibleSectionIds
        : fallback.ui.builderVisibleSectionIds,
    },
    metadata: { ...fallback.metadata, ...persisted.metadata },
  } satisfies AcceleratorQuestionnaireTemplateRecord;
}

export function mergeAcceleratorQuestionnaireTemplatesWithDefaults(args: {
  defaults: readonly AcceleratorQuestionnaireTemplateRecord[];
  persisted: readonly AcceleratorQuestionnaireTemplateRecord[];
}) {
  const persistedBySlug = new Map(args.persisted.map((template) => [template.questionnaireSlug, template] as const));
  const merged = args.defaults.map((fallback) => {
    const persisted = persistedBySlug.get(fallback.questionnaireSlug);
    return persisted ? mergeTemplateWithFallback(persisted, fallback) : fallback;
  });
  const seen = new Set(merged.map((template) => template.questionnaireSlug));
  for (const template of args.persisted) {
    if (!seen.has(template.questionnaireSlug)) merged.push(template);
  }
  return merged;
}
