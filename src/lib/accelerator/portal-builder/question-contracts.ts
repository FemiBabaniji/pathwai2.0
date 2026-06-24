import type {
  FounderQuestionnaireFieldFormat,
  FounderQuestionnaireQuestionType,
  FounderQuestionnaireValidation,
} from "@/lib/accelerator/portfolio/schema";
import type { PortfolioWidgetId } from "@/lib/accelerator/portfolio/schema";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";

export const PORTAL_BUILDER_QUESTION_CONTRACT_VERSION = 1;

export type PortalBuilderInstantiationQuestionType =
  | "file_upload"
  | "image_upload"
  | "long_text"
  | "multi_select"
  | "number"
  | "repeating"
  | "select"
  | "short_text"
  | "tag_picker"
  | "time_series"
  | "url_list";

export type PortalBuilderInstantiationQuestionCopy = {
  helper: string;
  prompt: string;
};

export type PortalBuilderInstantiationQuestionFieldDefinition = {
  copy: PortalBuilderInstantiationQuestionCopy;
  label: string;
  objectField: string;
  questionType: PortalBuilderInstantiationQuestionType;
  required: boolean;
  sourceField: string;
  validation: FounderQuestionnaireValidation & {
    format: FounderQuestionnaireFieldFormat | null;
    required: boolean;
  };
};

export type PortalBuilderInstantiationQuestionField = {
  contractHash: string;
  copy: PortalBuilderInstantiationQuestionCopy;
  fieldId: string;
  label: string;
  objectField: string;
  questionType: PortalBuilderInstantiationQuestionType;
  required: boolean;
  runtimeQuestionType: FounderQuestionnaireQuestionType;
  sourceField: string;
  validation: FounderQuestionnaireValidation & {
    format: FounderQuestionnaireFieldFormat | null;
    required: boolean;
  };
  version: typeof PORTAL_BUILDER_QUESTION_CONTRACT_VERSION;
};

export type PortalBuilderBlockInstantiationQuestionGroup = {
  fields: readonly PortalBuilderInstantiationQuestionField[];
  groupId: string;
  surface: "compact" | "sidebar" | "workspace";
  title: string;
};

export type PortalBuilderBlockInstantiationQuestionGroupDefinition = {
  fields: readonly PortalBuilderInstantiationQuestionFieldDefinition[];
  groupId: string;
  surface: PortalBuilderBlockInstantiationQuestionGroup["surface"];
  title: string;
};

export function buildPortalBuilderInstantiationQuestionGroups(args: {
  groups: readonly PortalBuilderBlockInstantiationQuestionGroupDefinition[];
  widgetId: PortfolioWidgetId;
}): PortalBuilderBlockInstantiationQuestionGroup[] {
  return args.groups.map((group) => ({
    ...group,
    fields: group.fields.map((field) => buildPortalBuilderQuestionField({ field })),
  }));
}

export function portalBuilderQuestionTypeToRuntime(
  type: PortalBuilderInstantiationQuestionType,
): FounderQuestionnaireQuestionType {
  if (type === "long_text" || type === "repeating") return "textarea";
  if (type === "number" || type === "time_series") return "number";
  if (type === "select") return "single_select";
  if (type === "multi_select" || type === "tag_picker") return "multi_select";
  return "text";
}

export function buildPortalBuilderQuestionField(args: {
  field: PortalBuilderInstantiationQuestionFieldDefinition;
}): PortalBuilderInstantiationQuestionField {
  const field = args.field;
  const questionType = field.questionType;
  const runtimeQuestionType = portalBuilderQuestionTypeToRuntime(questionType);
  return {
    contractHash: hashAcceleratorPrimitiveValue({
      copy: field.copy,
      label: field.label,
      objectField: field.objectField,
      questionType,
      required: field.required,
      runtimeQuestionType,
      sourceField: field.sourceField,
      validation: field.validation,
      version: PORTAL_BUILDER_QUESTION_CONTRACT_VERSION,
    }).slice(0, 16),
    copy: field.copy,
    fieldId: field.sourceField,
    label: field.label,
    objectField: field.objectField,
    questionType,
    required: field.required,
    runtimeQuestionType,
    sourceField: field.sourceField,
    validation: field.validation,
    version: PORTAL_BUILDER_QUESTION_CONTRACT_VERSION,
  };
}
