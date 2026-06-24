import {
  buildFounderQuestionnaireBlockTokenPacket,
  mergeFounderQuestionnaireBlockTokenMetadata,
} from "@/lib/accelerator/questionnaires/block-token-stream";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import { readQuestionnaireSourceMappingMetadata } from "@/lib/accelerator/questionnaire-block-metadata";
import type { PortalBuilderQuestionCopyOverrides } from "@/lib/accelerator/portal-builder/question-copy-overrides";
import {
  buildSourceIntakeContract,
  buildSourceIntakeRequestBlock,
} from "./request-blocks";
import {
  buildSourceIntakeWidgetRequirements,
} from "./widget-contracts";
import { hashCanonicalSolutionSourceIntakePlan } from "./plan-hash";
import {
  ACCELERATOR_SOLUTION_SOURCE_INTAKE_BLOCK_STRING_METADATA_KEY,
  ACCELERATOR_SOLUTION_SOURCE_INTAKE_PLAN_METADATA_KEY,
  ACCELERATOR_SOLUTION_SOURCE_INTAKE_PLAN_SCHEMA,
  ACCELERATOR_SOLUTION_SOURCE_INTAKE_PLAN_VERSION,
  type AcceleratorSolutionSourceIntakePlan,
  type AcceleratorSolutionSourceIntakeWidgetContractInput,
  type AcceleratorSolutionSourceInstantiationRequirement,
  type SourceIntakeMapping,
} from "./types";
import {
  readNonEmptyString,
  readRecord,
  slugify,
  titleFromSlug,
} from "./utils";

export function buildSolutionSourceIntakePlan(args: {
  generatedAt?: string | null;
  objectClass: string;
  portalId?: string | null;
  questionCopyOverrides?: PortalBuilderQuestionCopyOverrides;
  solutionSlug: string;
  sourceMappings: readonly SourceIntakeMapping[];
  tenantId: string;
  title?: string | null;
  widgetContracts?: readonly AcceleratorSolutionSourceIntakeWidgetContractInput[];
}): AcceleratorSolutionSourceIntakePlan {
  const questionCopyOverrides = args.questionCopyOverrides ?? {};
  const widgetDataRequirements = buildSourceIntakeWidgetRequirements({
    sourceMappings: args.sourceMappings,
    widgetContracts: args.widgetContracts ?? [],
  });
  const requestBlocks = args.sourceMappings.map((mapping, index) => buildSourceIntakeRequestBlock({
    mapping,
    objectClass: readNonEmptyString(mapping.objectClass) ?? args.objectClass,
    order: index + 1,
    questionCopyOverrides,
    widgetRequirements: widgetDataRequirements.filter((requirement) => requirement.mappingId === mapping.mappingId),
  }));
  const { questionnaire, questionnaireId, questionnaireSlug } = buildQuestionnaire({
    requestBlocks,
    solutionSlug: args.solutionSlug,
    tenantId: args.tenantId,
    title: args.title,
  });
  const blockTokenPacket = buildFounderQuestionnaireBlockTokenPacket({
    generatedAt: args.generatedAt ?? null,
    questionnaire,
    status: "definition",
  });
  const contracts = buildContracts({ objectClass: args.objectClass, requestBlocks, sourceMappings: args.sourceMappings });
  const instantiationRequirements = buildInstantiationRequirements({
    objectClass: args.objectClass,
    sourceMappings: args.sourceMappings,
    widgetRequirements: widgetDataRequirements,
  });
  const blockStringHash = hashAcceleratorPrimitiveValue(blockTokenPacket.blockString);
  return {
    schema: ACCELERATOR_SOLUTION_SOURCE_INTAKE_PLAN_SCHEMA,
    version: ACCELERATOR_SOLUTION_SOURCE_INTAKE_PLAN_VERSION,
    intakePlanId: `source_intake_plan_${blockStringHash.slice(0, 24)}`,
    tenantId: args.tenantId,
    solutionSlug: args.solutionSlug,
    portalId: args.portalId ?? null,
    questionnaireId,
    questionnaireSlug,
    questionnaire,
    requestBlocks,
    blockTokenPacket,
    blockString: blockTokenPacket.blockString,
    blockStringHash,
    contracts,
    instantiationRequirements,
    widgetDataRequirements,
  };
}

function buildQuestionnaire(args: {
  requestBlocks: AcceleratorSolutionSourceIntakePlan["requestBlocks"];
  solutionSlug: string;
  tenantId: string;
  title?: string | null;
}) {
  const questionnaireId = `source_intake_questionnaire_${hashAcceleratorPrimitiveValue({
    requestBlocks: args.requestBlocks.map((block) => ({
      fields: block.fields.map((field) => ({
        id: field.id,
        label: field.label,
        questionContract: field.metadata?.questionContract,
        type: field.type,
        validation: field.validation,
      })),
      id: block.id,
      title: block.title,
    })),
    solutionSlug: args.solutionSlug,
    tenantId: args.tenantId,
  }).slice(0, 24)}`;
  return {
    questionnaireId,
    questionnaireSlug: `${slugify(args.solutionSlug) || "solution"}-source-intake`,
    questionnaire: {
      id: questionnaireId,
      title: `${readNonEmptyString(args.title) ?? titleFromSlug(args.solutionSlug)} source intake`,
      description: "Portal source intake uses request blocks so submitted answers become source events before canonical object writes.",
      portalOnly: true,
      questions: [],
      sections: [{
        id: "source-intake",
        title: "Source intake",
        description: "Each request block maps submitted answers into one source mapping.",
        blocks: args.requestBlocks,
      }],
    },
  };
}

function buildContracts(args: {
  objectClass: string;
  requestBlocks: AcceleratorSolutionSourceIntakePlan["requestBlocks"];
  sourceMappings: readonly SourceIntakeMapping[];
}) {
  return args.sourceMappings.map((mapping, index) => {
    const requestBlock = args.requestBlocks[index];
    if (!requestBlock) throw new Error(`Missing source intake request block for ${mapping.mappingId}.`);
    return buildSourceIntakeContract({
      mapping,
      objectClass: readNonEmptyString(mapping.objectClass) ?? args.objectClass,
      requestBlock,
    });
  });
}

export function withSolutionSourceIntakePlanMetadata(
  metadata: Record<string, unknown>,
  plan: AcceleratorSolutionSourceIntakePlan,
) {
  return mergeFounderQuestionnaireBlockTokenMetadata({
    ...metadata,
    [ACCELERATOR_SOLUTION_SOURCE_INTAKE_PLAN_METADATA_KEY]: plan,
    [ACCELERATOR_SOLUTION_SOURCE_INTAKE_BLOCK_STRING_METADATA_KEY]: plan.blockString,
  }, plan.blockTokenPacket);
}

export function readSolutionSourceIntakePlanFromMetadata(metadata: unknown) {
  const record = readRecord(metadata);
  const plan = readRecord(record[ACCELERATOR_SOLUTION_SOURCE_INTAKE_PLAN_METADATA_KEY]);
  if (plan.schema !== ACCELERATOR_SOLUTION_SOURCE_INTAKE_PLAN_SCHEMA) return null;
  if (plan.version !== ACCELERATOR_SOLUTION_SOURCE_INTAKE_PLAN_VERSION) return null;
  if (!Array.isArray(plan.contracts) || typeof plan.blockString !== "string") return null;
  if (!Array.isArray(plan.instantiationRequirements) || !Array.isArray(plan.widgetDataRequirements)) return null;
  return plan as AcceleratorSolutionSourceIntakePlan;
}

export { hashCanonicalSolutionSourceIntakePlan };

export function evaluateSolutionSourceIntakePlan(args: {
  objectClass: string;
  plan: AcceleratorSolutionSourceIntakePlan | null;
  sourceMappings: readonly SourceIntakeMapping[];
}) {
  const plan = args.plan ?? buildSolutionSourceIntakePlan({
    objectClass: args.objectClass,
    solutionSlug: "unpersisted-solution",
    sourceMappings: args.sourceMappings,
    tenantId: "unpersisted-tenant",
  });
  const contractByMappingId = new Map(plan.contracts.map((contract) => [contract.mappingId, contract]));
  const failures: string[] = [];
  let coveredCount = 0;
  let requiredFieldCount = 0;

  if (hashAcceleratorPrimitiveValue(plan.blockString) !== plan.blockStringHash) {
    failures.push("source intake block string hash is stale");
  }

  for (const mapping of args.sourceMappings) {
    const contract = contractByMappingId.get(mapping.mappingId);
    if (!contract) {
      failures.push(`${mapping.sourceKind}: no request-block intake contract`);
      continue;
    }
    const requestBlock = plan.requestBlocks.find((block) => block.id === contract.requestBlockId);
    const blockMapping = readQuestionnaireSourceMappingMetadata(requestBlock?.metadata);
    if (!requestBlock?.metadata?.sourceMapping || blockMapping?.mappingId !== mapping.mappingId) {
      failures.push(`${mapping.sourceKind}: request block metadata is not bound to this source mapping`);
      continue;
    }
    const missingFields = missingContractFields({ contract, mapping });
    if (missingFields.length > 0) {
      failures.push(`${mapping.sourceKind}: missing request fields ${missingFields.join(",")}`);
      continue;
    }
    if (contract.fieldBindings.some((binding) => binding.questionContractHash === "missing")) {
      failures.push(`${mapping.sourceKind}: request fields lack question contract ownership`);
      continue;
    }
    const widgetLinkedFields = contract.fieldBindings.filter((binding) => {
      const field = requestBlock.fields.find((candidate) => candidate.id === binding.fieldId);
      return (readQuestionnaireSourceMappingMetadata(field?.metadata)?.targetWidgets.length ?? 0) > 0;
    });
    if (widgetLinkedFields.length === 0) {
      failures.push(`${mapping.sourceKind}: request fields are not linked to any widget contract`);
      continue;
    }
    coveredCount += 1;
    requiredFieldCount += contract.fieldBindings.filter((field) => field.required).length;
  }

  return {
    blockString: plan.blockString,
    blockStringHash: plan.blockStringHash,
    coveredCount,
    failures,
    ok: args.sourceMappings.length > 0 && coveredCount === args.sourceMappings.length && failures.length === 0,
    requestBlockCount: plan.requestBlocks.length,
    requiredFieldCount,
    summary: failures.length > 0
      ? `${coveredCount} of ${args.sourceMappings.length} sources have request-block intake; blocked by ${failures.join("; ")}`
      : `${plan.requestBlocks.length} request blocks, ${requiredFieldCount} required fields, block string sha256:${plan.blockStringHash.slice(0, 12)}`,
  };
}

export function findSourceIntakeContractForMapping(
  plan: AcceleratorSolutionSourceIntakePlan | null,
  mappingId: string,
) {
  return plan?.contracts.find((contract) => contract.mappingId === mappingId) ?? null;
}

function buildInstantiationRequirements(args: {
  objectClass: string;
  sourceMappings: readonly SourceIntakeMapping[];
  widgetRequirements: AcceleratorSolutionSourceIntakePlan["widgetDataRequirements"];
}) {
  return args.sourceMappings.map((mapping) => {
    const objectClass = readNonEmptyString(mapping.objectClass) ?? args.objectClass;
    const widgetIds = args.widgetRequirements
      .filter((requirement) => requirement.mappingId === mapping.mappingId)
      .map((requirement) => requirement.widgetId);
    return {
      objectClass,
      primitiveRoute: "accelerator.source.capture",
      requiredBeforeInstantiation: true,
      requirementId: `source_instantiation_requirement_${hashAcceleratorPrimitiveValue({
        mappingId: mapping.mappingId,
        objectClass,
        widgetIds,
      }).slice(0, 24)}`,
      sourceEventRequired: true,
      sourceKind: mapping.sourceKind,
      sourceMappingId: mapping.mappingId,
      temporalWorkflow: "accelerator.workflow.source_event_ingestion",
      widgetIds: [...new Set(widgetIds)],
    } satisfies AcceleratorSolutionSourceInstantiationRequirement;
  });
}

function missingContractFields(args: {
  contract: AcceleratorSolutionSourceIntakePlan["contracts"][number];
  mapping: SourceIntakeMapping;
}) {
  const fieldIds = new Set(args.contract.fieldBindings.map((field) => field.objectField));
  return args.mapping.fieldMappings
    .filter((field) => !fieldIds.has(field.objectField))
    .map((field) => field.objectField);
}
