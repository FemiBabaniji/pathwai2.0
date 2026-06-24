import type { FounderIntakeRequiredKey } from "@/lib/accelerator/intake/mapping";
import type { AcceleratorSourceMappingProfile } from "@/lib/accelerator/productization";
import type {
  FounderQuestionnaireBlock,
  FounderQuestionnaireSection,
} from "@/lib/accelerator/portfolio/schema";
import {
  KNOWN_INTAKE_FIELD_KEYS,
  QUESTIONNAIRE_TARGET_FIELD_TO_INTAKE_FIELD,
  type AcceleratorQuestionnaireAutomationPreset,
  type AcceleratorQuestionnaireDistributionConfig,
  type AcceleratorQuestionnaireTemplateRecord,
  type FounderQuestionnaireDefinition,
} from "./questionnaire-templates-shared";
import { readString } from "./questionnaire-templates-normalize-shared";

export function selectLivePublicIntakeQuestionnaireTemplate(args: {
  templates: readonly AcceleratorQuestionnaireTemplateRecord[];
}) {
  return args.templates.find((template) => template.kind === "public_intake" && template.status === "live") ?? null;
}

export function buildFounderQuestionnaireDefinitionFromTemplate(
  template: AcceleratorQuestionnaireTemplateRecord,
): FounderQuestionnaireDefinition | null {
  const sections: FounderQuestionnaireSection[] = template.sections.map((section) => {
    const blocks: FounderQuestionnaireBlock[] = [];

    for (const block of section.blocks) {
      if (block.kind === "question" && block.field.saveTarget.kind === "intake_field") {
        continue;
      }

      if (block.kind === "question") {
        blocks.push({
          id: block.id,
          kind: "question" as const,
          field: block.field,
          metadata: block.metadata ?? null,
        });
        continue;
      }

      blocks.push(block);
    }

    return {
      id: section.id,
      title: section.title,
      description: section.description,
      blocks,
    };
  }).filter((section) => section.blocks.length > 0);
  const questions = sections
    .flatMap((section) => section.blocks)
    .flatMap((block) => block.kind === "question" ? [block.field] : []);

  if (sections.length === 0) return null;

  return {
    id: template.id,
    title: template.title,
    description: template.description,
    sections,
    questions,
    portalOnly: sections.some((section) => section.blocks.some((block) => block.kind !== "question")),
  };
}

export function buildQuestionnaireCampaignTemplateKey(questionnaireSlug: string) {
  return `questionnaire:${questionnaireSlug.trim().toLowerCase()}`;
}

export function readAcceleratorQuestionnaireAutomationPreset(
  distribution: AcceleratorQuestionnaireDistributionConfig,
): AcceleratorQuestionnaireAutomationPreset | null {
  if (distribution.cadence === "weekly") return "weekly";
  if (distribution.cadence === "quarterly") return "quarterly";
  if (distribution.triggerType === "readiness_threshold") return "readiness_threshold";
  if (distribution.triggerType === "goal_completion") return "goal_completion";
  return null;
}

export function listRequiredFounderIntakeFieldKeysForTemplate(
  template: AcceleratorQuestionnaireTemplateRecord | null | undefined,
) {
  if (!template) return [] as FounderIntakeRequiredKey[];
  return template.sections
    .flatMap((section) => section.blocks)
    .flatMap((block) => (
      block.kind === "question"
      && block.field.required
      && block.field.saveTarget.kind === "intake_field"
        ? [block.field.saveTarget.fieldKey]
        : []
    ))
    .filter((fieldKey): fieldKey is FounderIntakeRequiredKey => KNOWN_INTAKE_FIELD_KEYS.has(fieldKey))
    .filter((fieldKey, index, all) => all.indexOf(fieldKey) === index);
}

export function buildIntakePageCopyOverrideFromTemplate(
  template: AcceleratorQuestionnaireTemplateRecord | null | undefined,
) {
  return template ? { introLine: template.description } : null;
}

function readCanonicalIntakeFieldForQuestionnaireTargetField(targetField: string) {
  const normalizedTarget = targetField.trim();
  if (!normalizedTarget) return null;
  if (normalizedTarget in QUESTIONNAIRE_TARGET_FIELD_TO_INTAKE_FIELD) {
    return QUESTIONNAIRE_TARGET_FIELD_TO_INTAKE_FIELD[normalizedTarget as keyof typeof QUESTIONNAIRE_TARGET_FIELD_TO_INTAKE_FIELD];
  }
  return KNOWN_INTAKE_FIELD_KEYS.has(normalizedTarget) ? normalizedTarget : null;
}

export function mergeAcceleratorSourceMappingProfileWithQuestionnaireTemplate(args: {
  fallbackProfile: AcceleratorSourceMappingProfile;
  template: AcceleratorQuestionnaireTemplateRecord | null | undefined;
}) {
  const airtableConfig = args.template?.integration.airtable;
  if (!airtableConfig || airtableConfig.fieldMappings.length === 0) return args.fallbackProfile;

  const additionsByCanonicalField = new Map<string, string[]>();
  for (const fieldMapping of airtableConfig.fieldMappings) {
    const sourceField = readString(fieldMapping.sourceField);
    const targetField = readString(fieldMapping.targetField);
    if (!sourceField || !targetField) continue;
    const canonicalField = readCanonicalIntakeFieldForQuestionnaireTargetField(targetField);
    if (!canonicalField) continue;
    const current = additionsByCanonicalField.get(canonicalField) ?? [];
    if (!current.includes(sourceField)) current.push(sourceField);
    additionsByCanonicalField.set(canonicalField, current);
  }

  if (additionsByCanonicalField.size === 0) return args.fallbackProfile;
  const fieldMappings = args.fallbackProfile.fieldMappings.map((fieldMapping) => {
    const additions = additionsByCanonicalField.get(fieldMapping.canonicalField) ?? [];
    if (additions.length === 0) return fieldMapping;
    return {
      ...fieldMapping,
      sourceFields: [...additions, ...fieldMapping.sourceFields.filter((sourceField) => !additions.includes(sourceField))],
    };
  });

  return {
    ...args.fallbackProfile,
    name: `${args.fallbackProfile.name} · questionnaire template`,
    sourceFields: [...new Set(fieldMappings.flatMap((fieldMapping) => fieldMapping.sourceFields))],
    fieldMappings,
  } satisfies AcceleratorSourceMappingProfile;
}
