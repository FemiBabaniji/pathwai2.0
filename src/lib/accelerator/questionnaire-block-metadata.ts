import type {
  FounderQuestionnaireBlockAnswerType,
  FounderQuestionnaireBlockMetadata,
  FounderQuestionnaireBlockQuestionType,
  FounderQuestionnaireFieldMetadata,
  FounderQuestionnaireQuestion,
  FounderQuestionnaireSourceMappingMetadata,
  FounderQuestionnaireWidgetMappingTarget,
} from "@/lib/accelerator/portfolio/schema";

type BlockLike = {
  kind: "question" | "upload" | "request";
  metadata?: FounderQuestionnaireBlockMetadata | null;
  field?: Pick<FounderQuestionnaireQuestion, "type" | "validation">;
};

type QuestionContractCopyMode = NonNullable<FounderQuestionnaireFieldMetadata["questionContract"]>["copyMode"];

function isQuestionnaireBlockQuestionType(value: unknown): value is FounderQuestionnaireBlockQuestionType {
  return value === "question" || value === "image" || value === "request";
}

function isQuestionnaireBlockAnswerType(value: unknown): value is FounderQuestionnaireBlockAnswerType {
  return value === "text"
    || value === "long-text"
    || value === "select"
    || value === "multi"
    || value === "yesno"
    || value === "metric"
    || value === "scale"
    || value === "date";
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [] as string[];
  return value.map((entry) => readString(entry)).filter((entry): entry is string => Boolean(entry));
}

function readQuestionContractCopyMode(value: unknown): QuestionContractCopyMode {
  if (
    value === "contract_copy"
    || value === "missing_contract"
    || value === "runtime_display_override"
  ) {
    return value;
  }
  return null;
}

function normalizeTargetWidget(value: unknown): FounderQuestionnaireWidgetMappingTarget | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const widgetId = readString(record.widgetId);
  if (!widgetId) return null;
  return {
    widgetId,
    blockId: readString(record.blockId),
    instanceId: readString(record.instanceId),
    projectionPrimitiveId: readString(record.projectionPrimitiveId),
    runtimeKind: readString(record.runtimeKind),
    consumesObjectFields: readStringArray(record.consumesObjectFields),
    dataMappingPaths: readStringArray(record.dataMappingPaths),
    questionBlockIdentities: readStringArray(record.questionBlockIdentities),
    renderSurfaces: readStringArray(record.renderSurfaces),
    runtimeFieldPaths: readStringArray(record.runtimeFieldPaths),
  };
}

export function readQuestionnaireQuestionContractMetadata(
  value: unknown,
): NonNullable<FounderQuestionnaireFieldMetadata["questionContract"]> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const metadata = {
    childIdentity: readString(record.childIdentity),
    contractHash: readString(record.contractHash),
    copyHash: readString(record.copyHash),
    copyKey: readString(record.copyKey),
    copyMode: readQuestionContractCopyMode(record.copyMode),
    missingReason: readString(record.missingReason),
    parentInstanceId: readString(record.parentInstanceId),
    parentWidgetId: readString(record.parentWidgetId),
    questionType: readString(record.questionType),
    surface: readString(record.surface),
    version: typeof record.version === "number" ? record.version : null,
  };
  if (
    !metadata.childIdentity
    && !metadata.contractHash
    && !metadata.copyHash
    && !metadata.copyKey
    && !metadata.copyMode
    && !metadata.missingReason
    && !metadata.parentInstanceId
    && !metadata.parentWidgetId
    && !metadata.questionType
    && !metadata.surface
    && metadata.version === null
  ) {
    return null;
  }
  return metadata;
}

export function normalizeQuestionnaireSourceMappingMetadata(value: unknown): FounderQuestionnaireSourceMappingMetadata | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const targetWidgets = Array.isArray(record.targetWidgets)
    ? record.targetWidgets
      .map(normalizeTargetWidget)
      .filter((entry): entry is FounderQuestionnaireWidgetMappingTarget => Boolean(entry))
    : [];
  const mappingId = readString(record.mappingId);
  const sourceKind = readString(record.sourceKind);
  const objectField = readString(record.objectField);
  const sourceField = readString(record.sourceField);

  if (!mappingId && !sourceKind && !objectField && !sourceField && targetWidgets.length === 0) {
    return null;
  }

  return {
    mappingId,
    sourceKind,
    sourceField,
    objectClass: readString(record.objectClass),
    objectField,
    primitiveRoute: readString(record.primitiveRoute),
    temporalWorkflow: readString(record.temporalWorkflow),
    requiredBeforeInstantiation: record.requiredBeforeInstantiation === true,
    targetWidgets,
  };
}

export function normalizeQuestionnaireBlockMetadata(value: unknown): FounderQuestionnaireBlockMetadata | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const questionType = isQuestionnaireBlockQuestionType(record.questionType)
    ? record.questionType
    : null;
  const answerType = isQuestionnaireBlockAnswerType(record.answerType)
    ? record.answerType
    : null;
  const sourceMapping = normalizeQuestionnaireSourceMappingMetadata(record.sourceMapping);

  if (!questionType && !answerType && !sourceMapping) {
    return null;
  }

  return {
    questionType,
    answerType,
    sourceMapping,
  };
}

export function normalizeQuestionnaireFieldMetadata(value: unknown): FounderQuestionnaireFieldMetadata | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const sourceMapping = normalizeQuestionnaireSourceMappingMetadata(record.sourceMapping);
  const questionContract = readQuestionnaireQuestionContractMetadata(record.questionContract);
  if (!sourceMapping && !questionContract) return null;
  return {
    questionContract,
    sourceMapping,
  };
}

export function readQuestionnaireSourceMappingMetadata(
  value: FounderQuestionnaireBlockMetadata | FounderQuestionnaireFieldMetadata | null | undefined,
) {
  return value?.sourceMapping ?? null;
}

export function readQuestionnaireBlockQuestionType(
  block: BlockLike,
): FounderQuestionnaireBlockQuestionType {
  if (isQuestionnaireBlockQuestionType(block.metadata?.questionType)) {
    return block.metadata.questionType;
  }

  if (block.kind === "upload") return "image";
  if (block.kind === "request") return "request";
  return "question";
}

export function readQuestionnaireBlockAnswerType(
  block: BlockLike,
): FounderQuestionnaireBlockAnswerType | null {
  if (isQuestionnaireBlockAnswerType(block.metadata?.answerType)) {
    return block.metadata.answerType;
  }

  if (block.kind !== "question" || !block.field) {
    return null;
  }

  if (block.field.type === "single_select") {
    return block.field.validation?.optionSet === "yes_no" ? "yesno" : "select";
  }
  if (block.field.type === "multi_select") return "multi";
  if (block.field.type === "number") {
    return block.field.validation?.optionSet === "scale_1_10" ? "scale" : "metric";
  }
  if (block.field.type === "date") return "date";
  if (block.field.type === "textarea") return "long-text";
  return "text";
}

export function formatQuestionnaireBlockQuestionType(
  value: FounderQuestionnaireBlockQuestionType,
) {
  switch (value) {
    case "image":
      return "Document";
    case "request":
      return "Request";
    default:
      return "Question";
  }
}

export function formatQuestionnaireBlockAnswerType(
  value: FounderQuestionnaireBlockAnswerType,
) {
  switch (value) {
    case "long-text":
      return "Long text";
    case "select":
      return "Single choice";
    case "multi":
      return "Multiple choice";
    case "yesno":
      return "Yes / No";
    case "metric":
      return "Metric";
    case "scale":
      return "Scale";
    case "date":
      return "Date";
    default:
      return "Short text";
  }
}
