import type {
  ImmigrationWorkspaceQuestion,
  ImmigrationWorkspaceQuestionnaireTemplate,
  ImmigrationWorkspaceRequestStatus,
  ImmigrationWorkspaceStageKey,
} from "@/lib/immigration/workspace/types";

export type JsonRecord = Record<string, unknown>;

export type SmartIntakeStatus =
  | "draft"
  | "awaiting"
  | "progress"
  | "submitted"
  | "flagged"
  | "resolved";

export type SmartIntakeTranslationStatus =
  | "pending"
  | "ready"
  | "needs_review"
  | "failed";

export type SmartIntakeFormGenerationStatus =
  | "not_generated"
  | "ready_to_generate"
  | "generating"
  | "ready"
  | "ready_with_warnings"
  | "failed"
  | "stale";

export type SmartIntakeQuestionSource =
  | "catalog"
  | "supplemental"
  | "fallback";

export type SmartIntakeQuestionType = ImmigrationWorkspaceQuestion["type"];

export type SmartIntakeCanonicalAnswerSourceKind =
  | "questionnaire_submission"
  | "document_extraction"
  | "consultant_override"
  | "system_backfill";

export type SmartIntakeCanonicalAnswerConfirmationState =
  | "unconfirmed"
  | "confirmed_by_client"
  | "confirmed_by_rcic";

export type SmartIntakeBankInputType =
  | "boolean"
  | "date"
  | "file"
  | "longtext"
  | "multi_select"
  | "number"
  | "repeating"
  | "select"
  | "structured"
  | "text";

export type SmartIntakeCanonicalFieldDefinition = {
  path: string;
  label: string;
  type: SmartIntakeQuestionType;
  helpText?: string | null;
  required?: boolean;
  options?: readonly { id: string; label: string }[];
  aliases?: readonly string[];
  sortOrder?: number;
  formatterHint?: string | null;
};

export type SmartIntakeBankQuestionOption = {
  id: string;
  label: string;
};

export type SmartIntakeBankQuestion = {
  id: string;
  tenantId: string;
  canonicalIdentifier: string;
  domainKey: string | null;
  metadata: JsonRecord;
};

export type SmartIntakeBankQuestionVersion = {
  id: string;
  tenantId: string;
  questionId: string;
  versionNumber: number;
  status: "draft" | "proposed" | "published" | "archived";
  prompt: string;
  helpText: string | null;
  inputType: SmartIntakeBankInputType;
  validationJson: JsonRecord;
  options: readonly SmartIntakeBankQuestionOption[];
  visibilityRuleJson: JsonRecord;
  requirementRuleJson: JsonRecord;
  aiProvenanceJson: JsonRecord;
  changeSummary: string | null;
  publishedAt: string | null;
};

export type SmartIntakeBankPublishedQuestion = SmartIntakeBankQuestion & {
  publishedVersion: SmartIntakeBankQuestionVersion;
};

export type SmartIntakeBankFormRequirementResolved = {
  id: string;
  formTemplateVersionId: string;
  questionId: string;
  questionVersionId: string;
  canonicalIdentifier: string;
  prompt: string;
  helpText: string | null;
  inputType: SmartIntakeBankInputType;
  validationJson: JsonRecord;
  options: readonly SmartIntakeBankQuestionOption[];
  visibilityRuleJson: JsonRecord;
  requirementRuleJson: JsonRecord;
  sortOrder: number;
  metadata: JsonRecord;
};

export type SmartIntakeBankFormFieldMappingResolved = {
  id: string;
  formTemplateVersionId: string;
  questionId: string;
  canonicalIdentifier: string;
  formatterKey: string | null;
  mappingJson: JsonRecord;
  metadata: JsonRecord;
};

export type SmartIntakeFormXfaPath = {
  id: string;
  formTemplateVersionId: string;
  xfaPathTemplate: string;
  xfaDatasetPath: string | null;
  fieldType: string;
  repeatMode: string;
  isRequired: boolean;
  irccValidationJson: JsonRecord;
  verificationStatus: string;
};

export type SmartIntakeFormTemplateVersion = {
  id: string;
  formTemplateId: string;
  slug: string;
  title: string;
  officialFormCode: string;
  jurisdiction?: string | null;
  description?: string | null;
  scopeLabel?: string | null;
  metadata?: JsonRecord;
  workflowClass?: SmartIntakeBankFormWorkflowClass | null;
  normalizedFrom?: readonly string[];
  normalizedTo?: readonly string[];
  legacyAliases?: readonly string[];
  currentIrccUrl?: string | null;
  versionLabel: string;
  locale: string;
  activationStatus: string;
  assetStoragePath?: string | null;
  assetFileName?: string | null;
  assetChecksum?: string | null;
  fieldMappingJson: JsonRecord;
  formatterBindingsJson: JsonRecord;
  ruleJson: JsonRecord;
  samplePayloadJson: JsonRecord;
  bankRequirements?: readonly SmartIntakeBankFormRequirementResolved[];
  bankFieldMappings?: readonly SmartIntakeBankFormFieldMappingResolved[];
  xfaPaths?: readonly SmartIntakeFormXfaPath[];
};

export type SmartIntakeSupplementalQuestion = ImmigrationWorkspaceQuestion & {
  canonicalPath?: string | null;
  metadata?: JsonRecord | null;
};

export type SmartIntakeCompiledQuestion = ImmigrationWorkspaceQuestion & {
  canonicalPath: string;
  source: SmartIntakeQuestionSource;
  neededByFormVersionIds: readonly string[];
  neededByCount: number;
  metadata?: JsonRecord | null;
};

export type SmartIntakeCompiledQuestionnaire = ImmigrationWorkspaceQuestionnaireTemplate & {
  questions: readonly SmartIntakeCompiledQuestion[];
  metadata: {
    smartIntake: {
      compilerVersion: string;
      fieldCatalogVersion: string;
      questionVersionIds?: readonly string[];
      templateId?: string | null;
      templateSlug?: string | null;
      stageKey: ImmigrationWorkspaceStageKey;
      formTemplateVersionIds: readonly string[];
      canonicalPaths: readonly string[];
      supplementalQuestionCount: number;
      compiledAt: string;
    };
  };
};

export type SmartIntakeMetadata = {
  isSmartIntake: true;
  status: SmartIntakeStatus;
  templateId?: string | null;
  templateSlug?: string | null;
  stageKey?: ImmigrationWorkspaceStageKey | null;
  compilerVersion?: string | null;
  fieldCatalogVersion?: string | null;
  formTemplateVersionIds?: string[];
  questionCount?: number | null;
  latestSubmissionId?: string | null;
  latestSubmissionLanguage?: string | null;
  latestSubmittedAt?: string | null;
  latestNormalizedAt?: string | null;
  translationStatus?: SmartIntakeTranslationStatus | null;
  flaggedCount?: number | null;
  approvedCount?: number | null;
  latestProfileVersionId?: string | null;
  formGenerationStatus?: SmartIntakeFormGenerationStatus | null;
  currentGenerationRunId?: string | null;
  latestGenerationRunId?: string | null;
  latestGenerationWarningCount?: number | null;
  latestRenderRunId?: string | null;
  latestRenderStatus?: string | null;
  sentAt?: string | null;
  resolvedAt?: string | null;
  committedAt?: string | null;
  lastResharedAt?: string | null;
  reviewThreadCount?: number | null;
  lastActivityAt?: string | null;
  activeQuestionIds?: string[];
};

export type SmartIntakeRequestSummary = {
  requestId: string;
  requestGroupId: string | null;
  title: string;
  description: string | null;
  stageKey: ImmigrationWorkspaceStageKey;
  requestStatus: ImmigrationWorkspaceRequestStatus;
  smartIntakeStatus: SmartIntakeStatus;
  personId: string | null;
  dueAt: string | null;
  sentAt: string | null;
  latestSubmittedAt: string | null;
  latestSubmissionId: string | null;
  latestSubmissionLanguage: string | null;
  flaggedCount: number;
  approvedCount: number;
  questionCount: number;
  formTemplateVersionIds: readonly string[];
  templateId: string | null;
  templateSlug: string | null;
  formGenerationStatus: SmartIntakeFormGenerationStatus;
  currentGenerationRunId: string | null;
  latestGenerationRunId: string | null;
  latestGenerationWarningCount: number;
};

export type SmartIntakeReviewThreadSummary = {
  id: string;
  requestId: string;
  submissionId: string;
  questionId: string;
  canonicalPath: string | null;
  threadStatus: string;
  resolutionNote: string | null;
  flaggedAt: string | null;
  resolvedAt: string | null;
  reshareCount: number;
};

export type SmartIntakeCanonicalAnswerRecord = {
  id: string;
  personId: string | null;
  requestId: string | null;
  sourceSubmissionId: string | null;
  sourceDocumentId: string | null;
  sourceKey: string;
  sourceKind: SmartIntakeCanonicalAnswerSourceKind;
  questionId: string | null;
  canonicalPath: string;
  answer: unknown;
  confirmationState: SmartIntakeCanonicalAnswerConfirmationState;
  extractedConfidence: number | null;
  metadata: JsonRecord;
  createdAt: string;
  updatedAt: string;
};

export type SmartIntakeCanonicalAnswerConflict = {
  canonicalPath: string;
  values: readonly {
    answer: unknown;
    sourceKeys: readonly string[];
    sourceKinds: readonly SmartIntakeCanonicalAnswerSourceKind[];
    confirmationStates: readonly SmartIntakeCanonicalAnswerConfirmationState[];
  }[];
};

export type SmartIntakeResolvedCanonicalAnswer = {
  canonicalPath: string;
  answer: unknown;
  confirmationState: SmartIntakeCanonicalAnswerConfirmationState;
  sourceKind: SmartIntakeCanonicalAnswerSourceKind;
  questionId: string | null;
  sourceSubmissionId: string | null;
  sourceDocumentId: string | null;
  extractedConfidence: number | null;
  metadata: JsonRecord;
  supportingAnswers: readonly SmartIntakeCanonicalAnswerRecord[];
  hasConflict: boolean;
};

export type SmartIntakeCanonicalAnswerState = {
  records: readonly SmartIntakeCanonicalAnswerRecord[];
  resolved: readonly SmartIntakeResolvedCanonicalAnswer[];
  conflicts: readonly SmartIntakeCanonicalAnswerConflict[];
};

export type SmartIntakeGenerationFieldWrite = {
  canonicalPath: string;
  xfaPathTemplate: string;
  datasetPath: string | null;
  formatter: string | null;
  repeatIndexStrategy: string | null;
  value: string;
  rawValueJson?: unknown;
};

export type SmartIntakeGenerationValidationResult = {
  formTemplateVersionId: string;
  formCode: string;
  canonicalPath: string;
  datasetPath: string | null;
  validationRuleRef: string | null;
  severity: "warning";
  status: "passed" | "failed" | "skipped";
  message: string;
  value: string | null;
};

export type SmartIntakeGenerationWarning = {
  code:
    | "unmapped_field"
    | "missing_required_answer"
    | "missing_xfa_asset"
    | "missing_xfa_catalog"
    | "invalid_form_version"
    | "legacy_pdf_target"
    | "unsupported_generation_target"
    | "requires_validation_workflow"
    | "missing_barcode_support"
    | "validation_failed";
  blocking: boolean;
  formTemplateVersionId: string;
  formCode: string;
  message: string;
  canonicalPath?: string | null;
  datasetPath?: string | null;
};

export type SmartIntakeRenderArtifact = {
  formTemplateVersionId: string;
  formCode: string;
  title: string;
  outputType:
    | "field_write_preview"
    | "manifest"
    | "warning_report"
    | "xfa_dataset_preview"
    | "form_fill_manifest"
    | "validation_results";
  label: string;
  outputJson: JsonRecord;
};

export type SmartIntakeMatterFormSourceRequest = {
  requestId: string;
  requestGroupId: string | null;
  personId: string | null;
  title: string;
  stageKey: ImmigrationWorkspaceStageKey;
  formTemplateVersionIds: readonly string[];
};

export type SmartIntakeMatterGeneratedArtifactSummary = {
  renderRunId: string;
  requestId: string | null;
  formTemplateVersionId: string;
  status: "not_generated" | "generating" | "ready" | "ready_with_warnings" | "failed" | "stale";
  warningCount: number;
  queuedAt: string | null;
  completedAt: string | null;
  pdfOutputId: string | null;
  pdfFileName: string | null;
  pdfStoragePath: string | null;
  pdfSignedUrl: string | null;
  pdfContentSha256: string | null;
  previewPdfOutputId: string | null;
  previewPdfFileName: string | null;
  previewPdfStoragePath: string | null;
  previewPdfSignedUrl: string | null;
  previewPdfContentSha256: string | null;
  previewPageImages: readonly SmartIntakeMatterGeneratedPreviewPageImage[];
  extensionConnection?: SmartIntakeMatterGeneratedArtifactExtensionConnection | null;
};

export type SmartIntakeMatterGeneratedPreviewPageImage = {
  outputId: string;
  fileName: string | null;
  storagePath: string | null;
  signedUrl: string | null;
  pageNumber: number;
  width: number | null;
  height: number | null;
};

export type SmartIntakeMatterGeneratedArtifactExtensionConnection = {
  target: "browser_extension";
  connectedAt: string;
  connectedByUserId: string | null;
  connectedByLabel: string | null;
};

export type SmartIntakeMatterFormReadinessSummary = {
  formTemplateId: string;
  formTemplateVersionId: string;
  officialFormCode: string;
  title: string;
  versionLabel: string;
  sourceRequests: readonly SmartIntakeMatterFormSourceRequest[];
  mappedCount: number;
  resolvedCount: number;
  missingCount: number;
  conflictCount: number;
  unmappedCount: number;
  readyToGenerate: boolean;
  blockingReasons: readonly string[];
  latestArtifact: SmartIntakeMatterGeneratedArtifactSummary | null;
};

export type SmartIntakeMatterFormConflictOption = {
  answerKey: string;
  inputValue: string | null;
  displayValue: string | null;
  sourceLabel: string | null;
  sourceLabels: readonly string[];
  sourceKind: SmartIntakeCanonicalAnswerSourceKind;
  confirmationState: SmartIntakeCanonicalAnswerConfirmationState;
  sourceSubmissionId: string | null;
  sourceDocumentId: string | null;
  extractedConfidence: number | null;
  sourceCount: number;
};

export type SmartIntakeMatterFormFieldReadiness = {
  canonicalPath: string;
  questionId: string;
  label: string;
  helpText: string | null;
  inputType: SmartIntakeBankInputType;
  options: readonly SmartIntakeBankQuestionOption[];
  required: boolean;
  mappingStatus: "mapped" | "legacy" | "unmapped";
  currentValue: string | null;
  rawValueJson: unknown;
  sourceKind: SmartIntakeCanonicalAnswerSourceKind | null;
  confirmationState: SmartIntakeCanonicalAnswerConfirmationState | null;
  sourceLabel: string | null;
  sourceSubmissionId: string | null;
  sourceDocumentId: string | null;
  extractedConfidence: number | null;
  hasConflict: boolean;
  conflictOptions: readonly SmartIntakeMatterFormConflictOption[];
  editable: boolean;
  readinessState: "ready" | "needs_review" | "missing" | "unmapped";
  blockingReasons: readonly string[];
};

export type SmartIntakeMatterFormGenerationDetail = {
  summary: SmartIntakeMatterFormReadinessSummary;
  sourceRequests: readonly SmartIntakeMatterFormSourceRequest[];
  readyFields: readonly SmartIntakeMatterFormFieldReadiness[];
  reviewFields: readonly SmartIntakeMatterFormFieldReadiness[];
  missingFields: readonly SmartIntakeMatterFormFieldReadiness[];
  unmappedFields: readonly SmartIntakeMatterFormFieldReadiness[];
  allFields: readonly SmartIntakeMatterFormFieldReadiness[];
  generationHistory: readonly SmartIntakeMatterGeneratedArtifactSummary[];
};

export type SmartIntakeBankFormCatalogReadinessState =
  | "ready_now"
  | "candidate_gap"
  | "manual_supporting"
  | "exception_only"
  | "needs_correction";

export type SmartIntakeBankFormWorkflowClass =
  | "current_pdf_target"
  | "normalized_target"
  | "manual_supporting"
  | "exception_only";

export type SmartIntakeBankFormSufficiencyStatus =
  | "sufficient"
  | "partial"
  | "insufficient"
  | "normalized_target"
  | "manual_supporting"
  | "exception_only";

export type SmartIntakeBankFormSufficiencyAudit = {
  status: SmartIntakeBankFormSufficiencyStatus;
  majorSectionGaps: readonly string[];
  canonicalQuestionCount: number;
  pdfFieldCount: number | null;
  normalizedTarget: string | null;
};

export type SmartIntakeBankFormCoverageItem = {
  description: string | null;
  formTemplateId: string;
  formTemplateVersionId: string;
  officialFormCode: string;
  questionCount: number;
  rawFieldCount: number;
  scopeLabel: string | null;
  slug: string;
  title: string;
  workflowClass: SmartIntakeBankFormWorkflowClass;
  normalizedFrom: readonly string[];
  normalizedTo: readonly string[];
  legacyAliases: readonly string[];
  currentIrccTitle: string | null;
  currentIrccUrl: string | null;
  deliveryModeLabel: string;
  readinessState: SmartIntakeBankFormCatalogReadinessState;
  readinessLabel: string;
  readinessReasons: readonly string[];
  mappedRequirementCount: number;
  hasOfficialPackage: boolean;
  hasPinnedAsset: boolean;
  hasXfaCatalog: boolean;
  sufficiencyAudit: SmartIntakeBankFormSufficiencyAudit;
  usedByQuestionIds: readonly string[];
};

export type SmartIntakeBankQuestionSummary = {
  canonicalIdentifier: string;
  formIds: readonly string[];
  formVersionIds: readonly string[];
  helpText: string | null;
  id: string;
  inputType: SmartIntakeBankInputType;
  neededBy: number;
  options: readonly SmartIntakeBankQuestionOption[];
  prompt: string;
  questionVersionId: string;
  validationJson: JsonRecord;
};

export type SmartIntakeBankQuestionDetail = SmartIntakeBankQuestionSummary & {
  usedInForms: readonly SmartIntakeBankFormCoverageItem[];
  mappings: readonly {
    formTemplateVersionId: string;
    formatterKey: string | null;
    mappingJson: JsonRecord;
  }[];
};

export type SmartIntakeBankWorkspaceData = {
  bankVersionLabel: string;
  forms: readonly SmartIntakeBankFormCoverageItem[];
  questions: readonly SmartIntakeBankQuestionSummary[];
};

export type SmartIntakeProfileUpdateProposal = {
  id: string;
  matterId: string;
  proposalStatus: "draft" | "proposed" | "approved" | "rejected" | "committed";
  proposedPatchJson: JsonRecord;
  proposedFieldMetaJson: JsonRecord;
  rationale: string | null;
  aiProvenanceJson: JsonRecord;
  requestId: string | null;
  sourceSubmissionId: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  approvedProfileVersionId: string | null;
  createdAt: string;
};
