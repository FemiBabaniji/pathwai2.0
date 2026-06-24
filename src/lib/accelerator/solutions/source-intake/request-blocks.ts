import type {
  FounderQuestionnaireSourceMappingMetadata,
  FounderQuestionnaireFieldTemplate,
} from "@/lib/accelerator/portfolio/schema";
import type { AcceleratorQuestionnaireRequestBlock } from "@/lib/accelerator/questionnaire-templates-shared";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import type {
  MemberInstantiationQuestionBlockContract,
  MemberInstantiationQuestionSurface,
} from "@/lib/accelerator/portal-builder/member-instantiation-question-block-contracts";
import {
  portalBuilderQuestionCopyKey,
  type PortalBuilderQuestionCopyOverrides,
} from "@/lib/accelerator/portal-builder/question-copy-overrides";
import type {
  AcceleratorSolutionSourceIntakeContract,
  AcceleratorSolutionSourceIntakeWidgetRequirement,
  SourceIntakeFieldMapping,
  SourceIntakeMapping,
} from "./types";
import {
  summarizeWidgetRequirements,
} from "./widget-contracts";
import {
  readNonEmptyString,
  slugify,
  titleFromSlug,
} from "./utils";

type ResolvedQuestionContract = {
  block: MemberInstantiationQuestionBlockContract | null;
  copyKey: string;
  field: MemberInstantiationQuestionBlockContract["child"] | null;
  missingReason: string | null;
};

type SourceIntakeQuestionCopyMode =
  NonNullable<NonNullable<FounderQuestionnaireFieldTemplate["metadata"]>["questionContract"]>["copyMode"];

export function buildSourceIntakeRequestBlock(args: {
  mapping: SourceIntakeMapping;
  objectClass: string;
  order: number;
  questionCopyOverrides: PortalBuilderQuestionCopyOverrides;
  widgetRequirements: readonly AcceleratorSolutionSourceIntakeWidgetRequirement[];
}): AcceleratorQuestionnaireRequestBlock {
  const blockId = `source_request_${args.order}_${slugify(args.mapping.sourceKind) || "source"}`;
  const blockSourceMapping = buildSourceMappingMetadata({
    mapping: args.mapping,
    objectClass: args.objectClass,
    widgetRequirements: args.widgetRequirements,
  });
  return {
    id: blockId,
    kind: "request",
    title: `${titleFromSlug(args.mapping.sourceKind)} intake`,
    description: `Collects ${args.objectClass} data for ${args.mapping.sourceKind} before the portal is instantiated. Used by ${summarizeWidgetRequirements(args.widgetRequirements)}.`,
    requestPurpose: "founder_help_request",
    required: true,
    metadata: {
      questionType: "request",
      answerType: null,
      sourceMapping: blockSourceMapping,
    },
    fields: args.mapping.fieldMappings.map((field) => buildRequestField({
      blockId,
      field,
      mapping: args.mapping,
      objectClass: args.objectClass,
      questionCopyOverrides: args.questionCopyOverrides,
      widgetRequirements: args.widgetRequirements,
    })),
  };
}

export function buildSourceIntakeContract(args: {
  mapping: SourceIntakeMapping;
  objectClass: string;
  requestBlock: AcceleratorQuestionnaireRequestBlock;
}): AcceleratorSolutionSourceIntakeContract {
  const fieldBindings = args.requestBlock.fields.map((field) => {
    const mappedField = args.mapping.fieldMappings.find((candidate) => (
      `${args.requestBlock.id}_${slugify(candidate.objectField) || "field"}` === field.id
    ));
    const objectField = mappedField?.objectField ?? field.id;
    return {
      answerRef: `${args.requestBlock.id}.${field.id}`,
      fieldId: field.id,
      identity: mappedField?.identity === true,
      objectField,
      questionContractHash: readNonEmptyString(field.metadata?.questionContract?.contractHash) ?? "missing",
      questionContractVersion: Number(field.metadata?.questionContract?.version ?? 0),
      questionBlockIdentity: readNonEmptyString(field.metadata?.questionContract?.childIdentity),
      questionCopyKey: readNonEmptyString(field.metadata?.questionContract?.copyKey) ?? "missing",
      questionSurface: readQuestionSurface(field.metadata?.questionContract?.surface),
      questionType: field.type,
      required: field.required,
      requestBlockId: args.requestBlock.id,
      sourceField: readNonEmptyString(mappedField?.sourceField) ?? objectField,
      validation: {
        format: field.validation?.format ?? null,
        required: field.validation?.required === true || field.required,
      },
    };
  });
  return {
    schema: "accelerator.solution.source_intake_contract",
    version: 1,
    contractId: `source_intake_contract_${hashAcceleratorPrimitiveValue({
      fieldBindings,
      mappingId: args.mapping.mappingId,
      requestBlockId: args.requestBlock.id,
    }).slice(0, 24)}`,
    mappingId: args.mapping.mappingId,
    objectClass: args.objectClass,
    sourceKind: args.mapping.sourceKind,
    requestBlockId: args.requestBlock.id,
    requiredBeforeInstantiation: true,
    minimumSubmittedObjects: 1,
    primitiveRoute: "accelerator.source.capture",
    temporalWorkflow: "accelerator.workflow.source_event_ingestion",
    fieldBindings,
  };
}

function buildRequestField(args: {
  blockId: string;
  field: SourceIntakeFieldMapping;
  mapping: SourceIntakeMapping;
  objectClass: string;
  questionCopyOverrides: PortalBuilderQuestionCopyOverrides;
  widgetRequirements: readonly AcceleratorSolutionSourceIntakeWidgetRequirement[];
}): FounderQuestionnaireFieldTemplate {
  const fieldRequirements = args.widgetRequirements.filter((requirement) => (
    requirement.consumesObjectFields.includes(args.field.objectField)
  ));
  const question = resolveQuestionContract({
    field: args.field,
    widgetRequirements: fieldRequirements.length > 0 ? fieldRequirements : args.widgetRequirements,
  });
  const copy = question.field
    ? args.questionCopyOverrides[question.copyKey] ?? question.field.copy
    : { helper: "Missing explicit question contract.", prompt: args.field.objectField };
  const required = typeof args.field.required === "boolean"
    ? args.field.required
    : question.field?.required ?? true;
  const copyHash = hashAcceleratorPrimitiveValue(copy).slice(0, 16);
  const copyMode: SourceIntakeQuestionCopyMode = question.field
    ? args.questionCopyOverrides[question.copyKey] ? "runtime_display_override" : "contract_copy"
    : "missing_contract";
  return {
    id: `${args.blockId}_${slugify(args.field.objectField) || "field"}`,
    label: copy.prompt,
    helpText: copy.helper,
    type: question.field?.runtimeQuestionType ?? "text",
    required,
    options: [],
    validation: {
      ...question.field?.validation,
      required,
    },
    metadata: {
      questionContract: {
        childIdentity: question.block?.child.identity ?? null,
        contractHash: question.field?.contractHash ?? null,
        copyHash,
        copyMode,
        copyKey: question.copyKey,
        missingReason: question.missingReason,
        parentInstanceId: question.block?.parent.instanceId ?? null,
        parentWidgetId: question.block?.parent.widgetId ?? null,
        questionType: question.field?.questionType ?? null,
        surface: question.field?.surface ?? null,
        version: question.field?.version ?? null,
      },
      sourceMapping: buildSourceMappingMetadata({
        mapping: args.mapping,
        objectClass: args.objectClass,
        objectField: args.field.objectField,
        sourceField: readNonEmptyString(args.field.sourceField)
          ?? question.field?.sourceField
          ?? args.field.objectField,
        widgetRequirements: fieldRequirements.length > 0 ? fieldRequirements : args.widgetRequirements,
      }),
    },
  };
}

function resolveQuestionContract(args: {
  field: SourceIntakeFieldMapping;
  widgetRequirements: readonly AcceleratorSolutionSourceIntakeWidgetRequirement[];
}): ResolvedQuestionContract {
  const contractsWithMissingRuntime = args.widgetRequirements.some((requirement) => (
    !requirement.runtimeContractHash
    && requirement.questionBlockContracts.some((block) => questionContractMatchesField({ block, mappingField: args.field }))
  ));
  const matches = args.widgetRequirements.flatMap((requirement) => {
    if (!requirement.runtimeContractHash) return [];
    return (
      requirement.questionBlockContracts
        .filter((block) => questionContractMatchesField({ block, mappingField: args.field }))
        .map((block) => ({
          block,
          field: block.child,
        }))
    );
  });
  if (matches.length !== 1) {
    const missingReason = contractsWithMissingRuntime
      ? `Missing runtime contract hash for ${args.field.objectField}`
      : matches.length === 0
        ? `Missing question contract for ${args.field.objectField}`
        : `Ambiguous question contract for ${args.field.objectField}`;
    return {
      copyKey: args.field.questionCopyKey ?? "missing",
      block: null,
      field: null,
      missingReason,
    };
  }
  const { block, field } = matches[0];
  return {
    block,
    copyKey: args.field.questionCopyKey ?? portalBuilderQuestionCopyKey({
      childIdentity: block.child.identity,
    }),
    field,
    missingReason: null,
  };
}

function questionContractMatchesField(args: {
  block: MemberInstantiationQuestionBlockContract;
  mappingField: SourceIntakeFieldMapping;
}) {
  if (args.mappingField.parentWidgetId && args.mappingField.parentWidgetId !== args.block.parent.widgetId) return false;
  if (args.mappingField.parentInstanceId && args.mappingField.parentInstanceId !== args.block.parent.instanceId) return false;
  if (args.mappingField.questionSurface && args.mappingField.questionSurface !== args.block.child.surface) return false;
  const identity = args.mappingField.questionBlockIdentity ?? args.mappingField.questionCopyKey;
  return identity ? args.block.child.identity === identity : false;
}

function buildSourceMappingMetadata(args: {
  mapping: SourceIntakeMapping;
  objectClass: string;
  objectField?: string | null;
  sourceField?: string | null;
  widgetRequirements: readonly AcceleratorSolutionSourceIntakeWidgetRequirement[];
}): FounderQuestionnaireSourceMappingMetadata {
  return {
    mappingId: args.mapping.mappingId,
    sourceKind: args.mapping.sourceKind,
    sourceField: readNonEmptyString(args.sourceField),
    objectClass: args.objectClass,
    objectField: readNonEmptyString(args.objectField),
    primitiveRoute: "accelerator.source.capture",
    temporalWorkflow: "accelerator.workflow.source_event_ingestion",
    requiredBeforeInstantiation: true,
    targetWidgets: args.widgetRequirements.map((requirement) => ({
      widgetId: requirement.widgetId,
      blockId: requirement.blockId,
      instanceId: requirement.instanceId,
      projectionPrimitiveId: requirement.projectionPrimitiveId,
      runtimeKind: requirement.runtimeKind,
      consumesObjectFields: requirement.consumesObjectFields,
      dataMappingPaths: requirement.dataMappingPaths,
      questionBlockIdentities: requirement.questionBlockContracts.map((contract) => contract.child.identity),
      renderSurfaces: Array.from(new Set(requirement.questionGroupContracts.flatMap((contract) => contract.parent.surfaces))),
      runtimeFieldPaths: requirement.runtimeFieldPaths,
    })),
  };
}

function readQuestionSurface(value: unknown): MemberInstantiationQuestionSurface | null {
  return value === "compact" || value === "sidebar" || value === "workspace" ? value : null;
}
