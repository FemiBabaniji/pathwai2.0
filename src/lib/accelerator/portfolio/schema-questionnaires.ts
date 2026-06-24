import type {
  FounderEditableWidgetId,
  FounderProfileDraft,
} from "@/lib/accelerator/founder-profile-draft";

export type PortfolioContextSubmissionKind = "text" | "document" | "context" | "update" | "summary";
export type PortfolioContextSubmissionActorType = "founder" | "operator" | "system";
export type PortfolioContextVisibilityScope =
  | "private_to_pathwai"
  | "ai_only"
  | "publishable_to_portal";

export type FounderQuestionnaireQuestionType =
  | "text"
  | "textarea"
  | "number"
  | "date"
  | "single_select"
  | "multi_select";

export type FounderQuestionnaireBlockQuestionType =
  | "question"
  | "image"
  | "request";

export type FounderQuestionnaireBlockAnswerType =
  | "text"
  | "long-text"
  | "select"
  | "multi"
  | "yesno"
  | "metric"
  | "scale"
  | "date";

export type FounderQuestionnaireFieldFormat =
  | "text"
  | "email"
  | "phone"
  | "url"
  | "name"
  | "enum"
  | "array"
  | "datetime";

export type FounderQuestionnairePrimitiveAnswerValue = string | number | readonly string[] | null;
export type FounderQuestionnaireSubmissionChannel = "portal" | "discord";

export type FounderQuestionnaireUploadRef = {
  fileRef: string;
  fileName: string | null;
  contentType: string | null;
  sizeBytes: number | null;
  storagePath: string | null;
  thumbnailUrl?: string | null;
  thumbnailStoragePath?: string | null;
  documentClassification?: string | null;
  documentClassificationLabel?: string | null;
  savedBucket?: "deck" | "documents" | null;
  savedToDocuments?: boolean;
};

export type FounderQuestionnaireSaveTarget =
  | {
      kind: "mapped_field";
      draftKey: keyof FounderProfileDraft;
      widgetId?: FounderEditableWidgetId | null;
    }
  | {
      kind: "custom_questionnaire_field";
      fieldKey?: string | null;
    }
  | {
      kind: "intake_field";
      fieldKey: string;
    };

export type FounderQuestionnaireOption = {
  id: string;
  label: string;
};

export type FounderQuestionnaireWidgetMappingTarget = {
  widgetId: string;
  blockId: string | null;
  instanceId: string | null;
  projectionPrimitiveId: string | null;
  runtimeKind: string | null;
  consumesObjectFields: readonly string[];
  dataMappingPaths: readonly string[];
  questionBlockIdentities?: readonly string[];
  renderSurfaces?: readonly string[];
  runtimeFieldPaths: readonly string[];
};

export type FounderQuestionnaireSourceMappingMetadata = {
  mappingId: string | null;
  sourceKind: string | null;
  sourceField: string | null;
  objectClass: string | null;
  objectField: string | null;
  primitiveRoute: string | null;
  temporalWorkflow: string | null;
  requiredBeforeInstantiation: boolean;
  targetWidgets: readonly FounderQuestionnaireWidgetMappingTarget[];
};

export type FounderQuestionnaireBlockMetadata = {
  questionType?: FounderQuestionnaireBlockQuestionType | null;
  answerType?: FounderQuestionnaireBlockAnswerType | null;
  sourceMapping?: FounderQuestionnaireSourceMappingMetadata | null;
};

export type FounderQuestionnaireFieldMetadata = {
  questionContract?: {
    childIdentity?: string | null;
    contractHash: string | null;
    copyHash?: string | null;
    copyMode?: "contract_copy" | "missing_contract" | "runtime_display_override" | null;
    copyKey: string | null;
    missingReason?: string | null;
    parentInstanceId?: string | null;
    parentWidgetId?: string | null;
    questionType?: string | null;
    surface?: string | null;
    version: number | null;
  } | null;
  sourceMapping?: FounderQuestionnaireSourceMappingMetadata | null;
};

export type FounderQuestionnaireValidation = {
  required?: boolean;
  minLength?: number | null;
  maxLength?: number | null;
  format?: FounderQuestionnaireFieldFormat | null;
  optionSet?: string | null;
};

export type FounderQuestionnaireFieldTemplate = {
  id: string;
  label: string;
  helpText: string | null;
  type: FounderQuestionnaireQuestionType;
  required: boolean;
  options: readonly FounderQuestionnaireOption[];
  validation?: FounderQuestionnaireValidation | null;
  metadata?: FounderQuestionnaireFieldMetadata | null;
};

export type FounderQuestionnaireQuestion = FounderQuestionnaireFieldTemplate & {
  saveTarget: FounderQuestionnaireSaveTarget;
};

export type FounderQuestionnaireQuestionBlock = {
  id: string;
  kind: "question";
  field: FounderQuestionnaireQuestion;
  metadata?: FounderQuestionnaireBlockMetadata | null;
};

export type FounderQuestionnaireUploadBlock = {
  id: string;
  kind: "upload";
  label: string;
  helpText: string | null;
  required: boolean;
  acceptedFileTypes: readonly string[];
  maxFiles: number;
  metadata?: FounderQuestionnaireBlockMetadata | null;
};

export type FounderQuestionnaireRequestBlock = {
  id: string;
  kind: "request";
  title: string;
  description: string | null;
  requestPurpose: "founder_help_request";
  required: boolean;
  fields: readonly FounderQuestionnaireFieldTemplate[];
  metadata?: FounderQuestionnaireBlockMetadata | null;
};

export type FounderQuestionnaireBlock =
  | FounderQuestionnaireQuestionBlock
  | FounderQuestionnaireUploadBlock
  | FounderQuestionnaireRequestBlock;

export type FounderQuestionnaireSection = {
  id: string;
  title: string;
  description: string | null;
  blocks: readonly FounderQuestionnaireBlock[];
};

export type FounderQuestionnaireRequestAnswerValue = {
  requestPurpose: "founder_help_request";
  requestTitle: string;
  requestDescription: string | null;
  answers: Record<string, FounderQuestionnairePrimitiveAnswerValue>;
  linkedRequestId?: string | null;
  linkedRequestEventId?: string | null;
  status?: "submitted" | "review_needed" | "done" | null;
};

export type FounderQuestionnaireAnswerValue =
  | FounderQuestionnairePrimitiveAnswerValue
  | readonly FounderQuestionnaireUploadRef[]
  | FounderQuestionnaireRequestAnswerValue;

export type FounderQuestionnaireQuestionCollection = {
  questions: readonly FounderQuestionnaireQuestion[];
  sections: readonly FounderQuestionnaireSection[];
};

export type FounderQuestionnaireDefinition = FounderQuestionnaireQuestionCollection & {
  id: string;
  title: string | null;
  description: string | null;
  portalOnly?: boolean;
};

export type FounderQuestionnaireDraft = {
  requestId: string;
  campaignId: string | null;
  questionnaireId: string;
  updatedAt: string;
  answers: Record<string, FounderQuestionnaireAnswerValue>;
  metadata?: Record<string, unknown>;
};

export type FounderQuestionnaireResponse = {
  id: string;
  campaignId: string | null;
  requestId: string;
  questionnaireId: string;
  submissionChannel: FounderQuestionnaireSubmissionChannel;
  submittedAt: string;
  answers: Record<string, FounderQuestionnaireAnswerValue>;
  customFieldAnswers: Record<string, FounderQuestionnaireAnswerValue>;
  submittedByActorId: string | null;
  submittedByActorType: PortfolioContextSubmissionActorType | "system";
  metadata?: Record<string, unknown>;
};

export type FounderQuestionnaireSubmissionLogAnswer = {
  questionId: string | null;
  questionLabel: string;
  answerLabel: string;
};

export type FounderQuestionnaireSubmissionLogEntry = {
  id: string;
  eventId: string;
  requestId: string | null;
  campaignId: string | null;
  questionnaireId: string | null;
  requestTitle: string;
  questionnaireTitle: string | null;
  submittedAt: string;
  submittedByLabel: string;
  answers: readonly FounderQuestionnaireSubmissionLogAnswer[];
  isCurrentQuarter: boolean;
};

export function isPortfolioContextVisibilityScope(value: unknown): value is PortfolioContextVisibilityScope {
  return value === "private_to_pathwai"
    || value === "ai_only"
    || value === "publishable_to_portal";
}

export function readPortfolioContextVisibilityScope(
  value: unknown,
  fallback: PortfolioContextVisibilityScope = "publishable_to_portal",
) : PortfolioContextVisibilityScope {
  return isPortfolioContextVisibilityScope(value) ? value : fallback;
}

export function isPortfolioContextScopePublishable(value: unknown) {
  return readPortfolioContextVisibilityScope(value) === "publishable_to_portal";
}
