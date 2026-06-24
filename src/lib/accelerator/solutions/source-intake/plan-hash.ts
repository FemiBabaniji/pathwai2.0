import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import type { AcceleratorSolutionSourceIntakePlan } from "./types";
import { readNonEmptyString, readRecord } from "./utils";

export function hashCanonicalSolutionSourceIntakePlan(plan: AcceleratorSolutionSourceIntakePlan) {
  return hashAcceleratorPrimitiveValue({
    schema: plan.schema,
    version: plan.version,
    tenantId: plan.tenantId,
    solutionSlug: plan.solutionSlug,
    questionnaireSlug: plan.questionnaireSlug,
    requestBlocks: plan.requestBlocks.map(canonicalRequestBlock),
    contracts: plan.contracts.map((contract) => ({
      fieldBindings: contract.fieldBindings.map((binding) => ({
        identity: binding.identity,
        objectField: binding.objectField,
        questionBlockIdentity: binding.questionBlockIdentity,
        questionContractHash: binding.questionContractHash,
        questionContractVersion: binding.questionContractVersion,
        questionCopyKey: binding.questionCopyKey,
        questionSurface: binding.questionSurface,
        questionType: binding.questionType,
        required: binding.required,
        sourceField: binding.sourceField,
        validation: binding.validation,
      })),
      minimumSubmittedObjects: contract.minimumSubmittedObjects,
      objectClass: contract.objectClass,
      primitiveRoute: contract.primitiveRoute,
      requiredBeforeInstantiation: contract.requiredBeforeInstantiation,
      sourceKind: contract.sourceKind,
      temporalWorkflow: contract.temporalWorkflow,
    })),
    instantiationRequirements: plan.instantiationRequirements.map((requirement) => ({
      objectClass: requirement.objectClass,
      primitiveRoute: requirement.primitiveRoute,
      requiredBeforeInstantiation: requirement.requiredBeforeInstantiation,
      sourceEventRequired: requirement.sourceEventRequired,
      sourceKind: requirement.sourceKind,
      temporalWorkflow: requirement.temporalWorkflow,
      widgetIds: requirement.widgetIds,
    })),
    widgetDataRequirements: plan.widgetDataRequirements.map(canonicalWidgetRequirement),
  });
}

function canonicalRequestBlock(block: AcceleratorSolutionSourceIntakePlan["requestBlocks"][number]) {
  return {
    description: block.description,
    fields: block.fields.map((field) => ({
      helpText: field.helpText,
      label: field.label,
      metadata: {
        questionContract: field.metadata?.questionContract ?? null,
        sourceMapping: canonicalSourceMapping(field.metadata?.sourceMapping),
      },
      options: field.options,
      required: field.required,
      type: field.type,
      validation: field.validation,
    })),
    kind: block.kind,
    requestPurpose: block.requestPurpose,
    required: block.required,
    title: block.title,
  };
}

function canonicalWidgetRequirement(
  requirement: AcceleratorSolutionSourceIntakePlan["widgetDataRequirements"][number],
) {
  return {
    blockId: requirement.blockId,
    consumesObjectFields: requirement.consumesObjectFields,
    dataMappingPaths: requirement.dataMappingPaths,
    instanceId: requirement.instanceId,
    mappingMode: requirement.mappingMode,
    projectionPrimitiveId: requirement.projectionPrimitiveId,
    questionBlockContracts: requirement.questionBlockContracts.map((contract) => ({
      child: {
        contractHash: contract.child.contractHash,
        identity: contract.child.identity,
        runtimeQuestionType: contract.child.runtimeQuestionType,
        sourceField: contract.child.sourceField,
        surface: contract.child.surface,
        validation: contract.child.validation,
        version: contract.child.version,
      },
      parent: {
        instanceId: contract.parent.instanceId,
        widgetId: contract.parent.widgetId,
      },
    })),
    runtimeContractHash: requirement.runtimeContractHash,
    runtimeFieldPaths: requirement.runtimeFieldPaths,
    runtimeKind: requirement.runtimeKind,
    sourceKind: requirement.sourceKind,
    widgetId: requirement.widgetId,
  };
}

function canonicalSourceMapping(value: unknown) {
  const record = readRecord(value);
  return {
    objectClass: readNonEmptyString(record.objectClass),
    objectField: readNonEmptyString(record.objectField),
    primitiveRoute: readNonEmptyString(record.primitiveRoute),
    requiredBeforeInstantiation: record.requiredBeforeInstantiation === true,
    sourceField: readNonEmptyString(record.sourceField),
    sourceKind: readNonEmptyString(record.sourceKind),
    targetWidgets: Array.isArray(record.targetWidgets) ? record.targetWidgets : [],
    temporalWorkflow: readNonEmptyString(record.temporalWorkflow),
  };
}
