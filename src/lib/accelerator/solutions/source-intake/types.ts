import type {
  FounderQuestionnaireDefinition,
  FounderQuestionnaireFieldFormat,
  FounderQuestionnaireQuestionType,
} from "@/lib/accelerator/portfolio/schema";
import type { AcceleratorQuestionnaireRequestBlock } from "@/lib/accelerator/questionnaire-templates-shared";
import type { FounderQuestionnaireBlockTokenPacket } from "@/lib/accelerator/questionnaires/block-token-stream";
import type {
  PortalBuilderBlockInstantiationQuestionGroup,
  PortalBuilderInstantiationQuestionField,
} from "@/lib/accelerator/portal-builder/question-contracts";
import type {
  MemberInstantiationQuestionBlockContract,
  MemberInstantiationQuestionGroupContract,
  MemberInstantiationQuestionSurface,
} from "@/lib/accelerator/portal-builder/member-instantiation-question-block-contracts";

export const ACCELERATOR_SOLUTION_SOURCE_INTAKE_PLAN_SCHEMA = "accelerator.solution.source_intake_plan";
export const ACCELERATOR_SOLUTION_SOURCE_INTAKE_PLAN_VERSION = 1;
export const ACCELERATOR_SOLUTION_SOURCE_INTAKE_PLAN_METADATA_KEY = "solution_source_intake_plan";
export const ACCELERATOR_SOLUTION_SOURCE_INTAKE_BLOCK_STRING_METADATA_KEY = "solution_source_intake_block_string";

export type SourceIntakeFieldMapping = {
  identity?: boolean;
  objectField: string;
  parentInstanceId?: string;
  parentWidgetId?: string;
  questionBlockIdentity?: string;
  questionContractHash?: string;
  questionCopyKey?: string;
  questionSurface?: MemberInstantiationQuestionSurface;
  required?: boolean;
  sourceField?: string;
};

export type SourceIntakeMapping = {
  fieldMappings: readonly SourceIntakeFieldMapping[];
  mappingId: string;
  objectClass?: string | null;
  portalId?: string | null;
  sourceKind: string;
};

export type AcceleratorSolutionSourceIntakeMapping = SourceIntakeMapping;

export type AcceleratorSolutionSourceIntakeWidgetContractInput = {
  blockId: string;
  dataMappingPaths: readonly string[];
  instanceId: string;
  instantiationQuestionGroups?: readonly PortalBuilderBlockInstantiationQuestionGroup[];
  label?: string;
  mappingMode: string;
  projectionPrimitiveId: string;
  renderSurfaces?: readonly string[];
  runtimeContractHash?: string | null;
  runtimeFieldPaths: readonly string[];
  runtimeKind: string;
  runtimeSubblockIds?: readonly string[];
  runtimeSubblocks?: readonly {
    id: string;
    tokenRoot: string;
  }[];
  sourceBindingKind: string;
  widgetId: string;
};

export type AcceleratorSolutionSourceIntakeWidgetRequirement = {
  blockId: string;
  consumesObjectFields: readonly string[];
  dataMappingPaths: readonly string[];
  instanceId: string;
  mappingId: string;
  mappingMode: string;
  projectionPrimitiveId: string;
  questionBlockContracts: readonly MemberInstantiationQuestionBlockContract[];
  questionContracts: readonly PortalBuilderInstantiationQuestionField[];
  questionGroupContracts: readonly MemberInstantiationQuestionGroupContract[];
  runtimeContractHash: string | null;
  runtimeFieldPaths: readonly string[];
  runtimeKind: string;
  sourceKind: string;
  widgetId: string;
};

export type AcceleratorSolutionSourceInstantiationRequirement = {
  objectClass: string;
  primitiveRoute: "accelerator.source.capture";
  requiredBeforeInstantiation: true;
  requirementId: string;
  sourceEventRequired: true;
  sourceKind: string;
  sourceMappingId: string;
  temporalWorkflow: "accelerator.workflow.source_event_ingestion";
  widgetIds: readonly string[];
};

export type AcceleratorSolutionSourceIntakeSubmissionPrimitiveInput = {
  schema: "accelerator.solution.source_intake_submission";
  version: 1;
  externalId: string;
  normalizedPayload: {
    fields: Record<string, unknown>;
    objectClass: string;
    questionnaireId: string;
    requestBlockId: string;
    sourceIntakePlanId: string;
    sourceKind: string;
    sourceMappingId: string;
    submittedAt: string | null;
    widgetDataRequirements: readonly AcceleratorSolutionSourceIntakeWidgetRequirement[];
  };
  primitiveRoute: "accelerator.source.capture";
  sourceKind: string;
  sourceMappingId: string;
  temporalWorkflow: "accelerator.workflow.source_event_ingestion";
};

export type AcceleratorSolutionSourceIntakeFieldBinding = {
  answerRef: string;
  fieldId: string;
  identity: boolean;
  objectField: string;
  questionContractHash: string;
  questionContractVersion: number;
  questionBlockIdentity: string | null;
  questionCopyKey: string;
  questionSurface: MemberInstantiationQuestionSurface | null;
  questionType: FounderQuestionnaireQuestionType;
  required: boolean;
  requestBlockId: string;
  sourceField: string;
  validation: {
    format: FounderQuestionnaireFieldFormat | null;
    required: boolean;
  };
};

export type AcceleratorSolutionSourceIntakeContract = {
  schema: "accelerator.solution.source_intake_contract";
  version: 1;
  contractId: string;
  mappingId: string;
  objectClass: string;
  sourceKind: string;
  requestBlockId: string;
  requiredBeforeInstantiation: true;
  minimumSubmittedObjects: 1;
  primitiveRoute: "accelerator.source.capture";
  temporalWorkflow: "accelerator.workflow.source_event_ingestion";
  fieldBindings: readonly AcceleratorSolutionSourceIntakeFieldBinding[];
};

export type AcceleratorSolutionSourceIntakePlan = {
  schema: typeof ACCELERATOR_SOLUTION_SOURCE_INTAKE_PLAN_SCHEMA;
  version: typeof ACCELERATOR_SOLUTION_SOURCE_INTAKE_PLAN_VERSION;
  intakePlanId: string;
  tenantId: string;
  solutionSlug: string;
  portalId: string | null;
  questionnaireId: string;
  questionnaireSlug: string;
  questionnaire: FounderQuestionnaireDefinition;
  requestBlocks: readonly AcceleratorQuestionnaireRequestBlock[];
  blockTokenPacket: FounderQuestionnaireBlockTokenPacket;
  blockString: string;
  blockStringHash: string;
  contracts: readonly AcceleratorSolutionSourceIntakeContract[];
  instantiationRequirements: readonly AcceleratorSolutionSourceInstantiationRequirement[];
  widgetDataRequirements: readonly AcceleratorSolutionSourceIntakeWidgetRequirement[];
};
