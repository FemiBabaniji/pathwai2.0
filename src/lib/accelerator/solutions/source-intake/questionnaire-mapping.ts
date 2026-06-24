import {
  readQuestionnaireQuestionContractMetadata,
  readQuestionnaireSourceMappingMetadata,
} from "@/lib/accelerator/questionnaire-block-metadata";
import type {
  SourceIntakeFieldMapping,
  SourceIntakeMapping,
} from "./types";
import {
  normalizePathPart,
  readNonEmptyString,
  slugify,
} from "./utils";

export type SourceIntakeQuestionnaireMappingIssue = {
  blockId: string;
  fieldId: string | null;
  message: string;
};

type QuestionnaireSectionInput = {
  blocks: readonly QuestionnaireBlockInput[];
};

type QuestionnaireBlockInput = {
  fields?: readonly QuestionnaireFieldInput[];
  id: string;
  kind: string;
  metadata?: unknown;
  title?: string | null;
};

type QuestionnaireFieldInput = {
  id: string;
  label: string;
  metadata?: unknown;
  required?: boolean;
  validation?: { format?: string | null } | null;
};

export function mapSourceMappingsFromQuestionnaireSections<T extends SourceIntakeMapping>(args: {
  sections: readonly QuestionnaireSectionInput[];
  sourceMappings: readonly T[];
}): T[] {
  const rowsByMappingId = new Map<string, SourceIntakeFieldMapping[]>();

  for (const section of args.sections) {
    for (const block of section.blocks) {
      if (block.kind !== "request") continue;
      const blockMapping = readSourceMappingMetadata(block.metadata);
      for (const field of block.fields ?? []) {
        const fieldMapping = readSourceMappingMetadata(field.metadata) ?? blockMapping;
        const mappingId = fieldMapping?.mappingId;
        if (!mappingId) continue;
        const objectField = readNonEmptyString(fieldMapping.objectField) ?? (slugify(field.label) || field.id);
        const sourceField = readNonEmptyString(fieldMapping.sourceField) ?? objectField;
        const rows = rowsByMappingId.get(mappingId) ?? [];
        const questionContract = readQuestionContractMetadata(field.metadata);
        rows.push({
          objectField,
          parentInstanceId: readNonEmptyString(questionContract?.parentInstanceId) ?? undefined,
          parentWidgetId: readNonEmptyString(questionContract?.parentWidgetId) ?? undefined,
          questionBlockIdentity: readNonEmptyString(questionContract?.childIdentity) ?? undefined,
          questionContractHash: readNonEmptyString(questionContract?.contractHash) ?? undefined,
          questionCopyKey: readNonEmptyString(questionContract?.copyKey) ?? undefined,
          questionSurface: readQuestionSurface(questionContract?.surface),
          sourceField,
          required: field.required === true,
          identity: field.validation?.format === "email" || normalizePathPart(objectField).includes("email"),
        });
        rowsByMappingId.set(mappingId, rows);
      }
    }
  }

  return args.sourceMappings.map((mapping) => {
    const rows = rowsByMappingId.get(mapping.mappingId);
    if (!rows || rows.length === 0) return mapping;
    return {
      ...mapping,
      fieldMappings: mergeFieldIdentity({
        existingFields: mapping.fieldMappings,
        nextFields: rows,
      }),
    };
  });
}

export function findUnmappedSourceIntakeQuestionnaireFields(
  sections: readonly QuestionnaireSectionInput[],
): SourceIntakeQuestionnaireMappingIssue[] {
  const issues: SourceIntakeQuestionnaireMappingIssue[] = [];
  let mappedRequestBlockCount = 0;

  for (const section of sections) {
    for (const block of section.blocks) {
      if (block.kind !== "request") continue;
      const blockMapping = readSourceMappingMetadata(block.metadata);
      if (!blockMapping?.mappingId) continue;
      mappedRequestBlockCount += 1;
      validateBlockMapping({ blockId: block.id, blockTitle: block.title ?? block.id, blockMapping, issues });

      for (const field of block.fields ?? []) {
        const fieldMapping = readSourceMappingMetadata(field.metadata);
        if (!fieldMapping) {
          issues.push({
          blockId: block.id,
          fieldId: field.id,
          message: `${block.title ?? block.id}.${field.label}: field has no source-to-object mapping metadata`,
          });
          continue;
        }
        validateFieldMapping({
          blockId: block.id,
          blockMappingId: blockMapping.mappingId,
          blockTitle: block.title ?? block.id,
          fieldId: field.id,
          fieldLabel: field.label,
          fieldMapping,
          issues,
        });
      }
    }
  }

  if (mappedRequestBlockCount === 0) {
    issues.push({
      blockId: "source-intake",
      fieldId: null,
      message: "Member instantiation intake has no mapped request blocks.",
    });
  }

  return issues;
}

function mergeFieldIdentity(args: {
  existingFields: readonly SourceIntakeFieldMapping[];
  nextFields: readonly SourceIntakeFieldMapping[];
}) {
  return args.nextFields.map((field) => {
    const existing = args.existingFields.find((candidate) => (
      candidate.objectField === field.objectField || candidate.sourceField === field.sourceField
    ));
    return {
      ...field,
      identity: existing?.identity ?? field.identity,
    };
  });
}

function validateBlockMapping(args: {
  blockId: string;
  blockTitle: string;
  blockMapping: NonNullable<ReturnType<typeof readQuestionnaireSourceMappingMetadata>>;
  issues: SourceIntakeQuestionnaireMappingIssue[];
}) {
  if (!args.blockMapping.sourceKind || !args.blockMapping.objectClass || args.blockMapping.requiredBeforeInstantiation !== true) {
    args.issues.push({
      blockId: args.blockId,
      fieldId: null,
      message: `${args.blockTitle}: request block is missing source kind, object class, or required-before-instantiation metadata`,
    });
  }
}

function validateFieldMapping(args: {
  blockId: string;
  blockMappingId: string | null;
  blockTitle: string;
  fieldId: string;
  fieldLabel: string;
  fieldMapping: NonNullable<ReturnType<typeof readQuestionnaireSourceMappingMetadata>>;
  issues: SourceIntakeQuestionnaireMappingIssue[];
}) {
  if (args.fieldMapping.mappingId !== args.blockMappingId) {
    args.issues.push({
      blockId: args.blockId,
      fieldId: args.fieldId,
      message: `${args.blockTitle}.${args.fieldLabel}: field mappingId does not match its request block`,
    });
  }
  if (!args.fieldMapping.sourceField || !args.fieldMapping.objectField || !args.fieldMapping.objectClass || !args.fieldMapping.sourceKind) {
    args.issues.push({
      blockId: args.blockId,
      fieldId: args.fieldId,
      message: `${args.blockTitle}.${args.fieldLabel}: field is missing source field, object field, source kind, or object class`,
    });
  }
  if (args.fieldMapping.requiredBeforeInstantiation !== true) {
    args.issues.push({
      blockId: args.blockId,
      fieldId: args.fieldId,
      message: `${args.blockTitle}.${args.fieldLabel}: field is not marked required-before-instantiation`,
    });
  }
}

function readSourceMappingMetadata(metadata: unknown) {
  return readQuestionnaireSourceMappingMetadata(
    metadata as Parameters<typeof readQuestionnaireSourceMappingMetadata>[0],
  );
}

function readQuestionContractMetadata(metadata: unknown) {
  const record = metadata && typeof metadata === "object" && !Array.isArray(metadata)
    ? metadata as Record<string, unknown>
    : {};
  return readQuestionnaireQuestionContractMetadata(record.questionContract);
}

function readQuestionSurface(value: unknown) {
  return value === "compact" || value === "sidebar" || value === "workspace" ? value : undefined;
}
