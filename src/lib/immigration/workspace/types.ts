import type { PortalPublishedTemplateSnapshot } from "@/lib/portal-system/published-snapshot";
import type { PortalImmigrationWidgetId } from "@/lib/portal-system/workspace-schema";

export type ImmigrationPortalWidgetId = PortalImmigrationWidgetId;

export type ImmigrationWorkspaceMacroStageKey =
  | "assessment"
  | "documents"
  | "submission"
  | "aftercare";

export type ImmigrationWorkspaceStageKey =
  | "eligibility_assessment"
  | "profile_preparation"
  | "pool_active"
  | "ita_received"
  | "eapr_preparation"
  | "submitted_to_ircc"
  | "aor_received"
  | "medicals_and_biometrics"
  | "background_processing"
  | "decision_received"
  | "copr_and_landing"
  | "closed";

export type ImmigrationWorkspaceRequestKind =
  | "document_upload"
  | "questionnaire"
  | "booking"
  | "payment"
  | "confirmation"
  | "clarification";

export type ImmigrationWorkspaceRequestStatus =
  | "draft"
  | "requested"
  | "viewed"
  | "in_progress"
  | "submitted"
  | "processing"
  | "review_needed"
  | "done"
  | "rejected"
  | "expired";

export type ImmigrationWorkspaceRequestSurfaceType =
  | "form"
  | "documents"
  | "info";

export type ImmigrationWorkspaceDocumentOutcome =
  | "accepted"
  | "needs_review"
  | "needs_clarification"
  | "missing_attachment"
  | "mismatch_detected"
  | "duplicate_submission"
  | "expired_document"
  | "unsupported_document";

export type ImmigrationWorkspaceQuestion = {
  id: string;
  label: string;
  type: "text" | "textarea" | "date" | "single_select";
  required: boolean;
  helpText?: string | null;
  options?: readonly { id: string; label: string }[];
  canonicalPath?: string | null;
  smartIntakePrefill?: {
    renderState: "unanswered" | "suggested" | "confirmed";
    canonicalPath: string;
    inputValue: string | null;
    displayValue: string | null;
    sourceKind: "questionnaire_submission" | "document_extraction" | "consultant_override" | "system_backfill";
    confirmationState: "unconfirmed" | "confirmed_by_client" | "confirmed_by_rcic";
    sourceSubmissionId: string | null;
    sourceDocumentId: string | null;
    sourceLabel: string | null;
    extractedConfidence: number | null;
    hasConflict: boolean;
    conflictOptions?: readonly {
      answerKey: string;
      inputValue: string | null;
      displayValue: string | null;
      sourceLabel: string | null;
      sourceLabels: readonly string[];
      sourceKind: "questionnaire_submission" | "document_extraction" | "consultant_override" | "system_backfill";
      confirmationState: "unconfirmed" | "confirmed_by_client" | "confirmed_by_rcic";
      sourceSubmissionId: string | null;
      sourceDocumentId: string | null;
      extractedConfidence: number | null;
      sourceCount: number;
    }[];
  } | null;
  metadata?: Record<string, unknown> | null;
};

export type ImmigrationWorkspaceQuestionnaireTemplate = {
  id: string;
  title: string;
  description: string | null;
  questions: readonly ImmigrationWorkspaceQuestion[];
};

export type ImmigrationWorkspaceRequestAttachment = {
  id: string;
  label: string;
  href: string | null;
  meta?: string | null;
};

export type ImmigrationWorkspaceInfoRequestSummary = {
  body: string | null;
  acknowledgementLabel: string | null;
  acknowledgeRequired: boolean;
  attachments: readonly ImmigrationWorkspaceRequestAttachment[];
};

export type ImmigrationWorkspaceDocumentRequirementSummary = {
  label: string | null;
  acceptedTypes: readonly string[];
  maxFiles: number | null;
};

export type ImmigrationWorkspaceCardMetric = {
  label: string;
  value: string;
  tone?: "neutral" | "success" | "warning" | "accent";
};

export type ImmigrationWorkspaceCardItem = {
  id: string;
  label: string;
  detail?: string | null;
  badge?: string | null;
  tone?: "neutral" | "success" | "warning" | "accent";
  drillTargetId?: string | null;
};

export type ImmigrationWorkspaceCard = {
  id: string;
  widgetType: PortalImmigrationWidgetId;
  eyebrow: string;
  title: string;
  summary: string;
  span: 2 | 3 | 4 | 6;
  tone: "neutral" | "success" | "warning" | "accent";
  metrics: readonly ImmigrationWorkspaceCardMetric[];
  items: readonly ImmigrationWorkspaceCardItem[];
  drillTargetId: string;
  primaryActionLabel?: string | null;
};

export type ImmigrationWorkspaceDrillChild = {
  id: string;
  label: string;
  meta?: string | null;
  nextTargetId: string;
};

export type ImmigrationWorkspaceDrillRow = {
  label: string;
  value: string;
  tone?: "neutral" | "success" | "warning" | "accent";
};

export type ImmigrationWorkspaceDrillTarget = {
  id: string;
  layer: 1 | 2 | 3;
  kind: string;
  title: string;
  subtitle?: string | null;
  summary?: string | null;
  stats: readonly ImmigrationWorkspaceCardMetric[];
  rows: readonly ImmigrationWorkspaceDrillRow[];
  children: readonly ImmigrationWorkspaceDrillChild[];
};

export type ImmigrationWorkspacePersonSummary = {
  id: string;
  roleKey: string;
  displayName: string;
  relationshipLabel: string | null;
  email: string | null;
  citizenship: string | null;
  residenceCountry: string | null;
  accompanying: boolean;
  checklistProgress: {
    uploadedCount: number;
    requiredCount: number;
    openRequestCount: number;
  };
};

export type ImmigrationWorkspaceRequirementSummary = {
  id: string;
  title: string;
  description: string | null;
  stageKey: ImmigrationWorkspaceStageKey;
  status: string;
  requestIds: readonly string[];
  personIds: readonly string[];
  completion: {
    totalCount: number;
    doneCount: number;
    openCount: number;
    blockingCount: number;
  };
};

export type ImmigrationWorkspaceRequestSummary = {
  id: string;
  personId: string | null;
  requestGroupId?: string | null;
  stageKey: ImmigrationWorkspaceStageKey;
  kind: ImmigrationWorkspaceRequestKind;
  surfaceType?: ImmigrationWorkspaceRequestSurfaceType;
  title: string;
  description: string | null;
  priority: string;
  blocking: boolean;
  status: ImmigrationWorkspaceRequestStatus;
  dueAt: string | null;
  questionnaireTemplate: ImmigrationWorkspaceQuestionnaireTemplate | null;
  documentClass: string | null;
  infoRequest?: ImmigrationWorkspaceInfoRequestSummary | null;
  documentRequirement?: ImmigrationWorkspaceDocumentRequirementSummary | null;
  smartIntake?: {
    status: "draft" | "awaiting" | "progress" | "submitted" | "flagged" | "resolved";
    formGenerationStatus?: "not_generated" | "ready_to_generate" | "generating" | "ready" | "ready_with_warnings" | "failed" | "stale";
    templateId: string | null;
    templateSlug: string | null;
    formTemplateVersionIds: readonly string[];
    questionCount: number;
    latestSubmissionId: string | null;
    latestSubmissionLanguage: string | null;
    latestSubmittedAt: string | null;
    flaggedCount: number;
    approvedCount: number;
    prefillSummary?: {
      unansweredCount: number;
      suggestedCount: number;
      confirmedCount: number;
      conflictCount: number;
    };
    currentGenerationRunId?: string | null;
    latestGenerationRunId?: string | null;
    latestGenerationWarningCount?: number;
  } | null;
};

export type ImmigrationWorkspaceDocumentSummary = {
  id: string;
  personId: string | null;
  requestId: string | null;
  personLabel?: string | null;
  requestTitle?: string | null;
  label: string;
  classification: string;
  uploadStatus: string;
  reviewStatus: string;
  verificationStatus: string;
  processingOutcome: ImmigrationWorkspaceDocumentOutcome | null;
  fileName: string | null;
  storagePath: string | null;
  expiresAt: string | null;
  confidence?: number | null;
  uploadedVia?: string | null;
  updatedAt?: string | null;
  extractedFieldCount?: number;
  canonicalAnswerPreview?: readonly {
    canonicalPath: string;
    displayValue: string;
    extractedConfidence: number | null;
    confirmationState: "unconfirmed" | "confirmed_by_client" | "confirmed_by_rcic";
    editedByConsultant?: boolean;
  }[];
};

export type ImmigrationWorkspaceAppointmentSummary = {
  id: string;
  requestId?: string | null;
  title: string;
  appointmentType: string;
  status: string;
  scheduledAt: string | null;
  locationLabel: string | null;
  bookingUrl: string | null;
  bookingConfig?: {
    provider: "calendly" | "google_calendar" | "outlook_calendar" | "custom";
    embedUrl: string | null;
    eventTypeId: string | null;
    hostName: string | null;
    helperText: string | null;
  } | null;
};

export type ImmigrationWorkspaceReviewTaskSummary = {
  id: string;
  title: string;
  summary: string;
  priority: string;
  status: string;
  requestId: string | null;
  documentId: string | null;
};

export type ImmigrationWorkspaceActivitySummary = {
  id: string;
  eventType: string;
  summary: string;
  actorType: string;
  createdAt: string;
};

export type ImmigrationWorkspaceNoteSummary = {
  id: string;
  body: string;
  actorType: string;
  authorLabel: string | null;
  createdAt: string;
  pinned: boolean;
};

export type ImmigrationWorkspacePublicData = {
  matter: {
    id: string;
    displayName: string;
    clientName: string | null;
    matterType: string | null;
    pathway: string | null;
    stream: string | null;
    fileNumber: string | null;
    jurisdiction: string | null;
    currentMacroStage: ImmigrationWorkspaceMacroStageKey;
    currentStage: ImmigrationWorkspaceStageKey;
    riskStatus: string;
    verificationStatus: string;
    deadlineAt: string | null;
    summary: string | null;
  };
  currentFamilyMemberId: string | null;
  people: readonly ImmigrationWorkspacePersonSummary[];
  requestGroups?: readonly ImmigrationWorkspaceRequirementSummary[];
  requests: readonly ImmigrationWorkspaceRequestSummary[];
  documents: readonly ImmigrationWorkspaceDocumentSummary[];
  appointments: readonly ImmigrationWorkspaceAppointmentSummary[];
  reviewTasks: readonly ImmigrationWorkspaceReviewTaskSummary[];
  activity: readonly ImmigrationWorkspaceActivitySummary[];
  notes?: readonly ImmigrationWorkspaceNoteSummary[];
  instantiation?: ImmigrationCaseInstantiationSummary | null;
  cards: readonly ImmigrationWorkspaceCard[];
  drillTargets: Readonly<Record<string, ImmigrationWorkspaceDrillTarget>>;
  stageCatalog: readonly {
    key: ImmigrationWorkspaceStageKey;
    macroStageKey: ImmigrationWorkspaceMacroStageKey;
    label: string;
    status: string;
    sortOrder: number;
    targetDate: string | null;
  }[];
  stageSummary: {
    completedCount: number;
    totalCount: number;
    activeLabel: string;
  };
};

export type ImmigrationWorkspacePublishedDescriptor = {
  runtimeFamily: "immigration";
  vertical: "immigration_workspace";
  snapshotKind: "immigration_workspace_v2";
  workspaceVersion: 2;
  publishedAt: string | null;
  claimEmail: string | null;
  portalSummary: {
    portalName: string | null;
    clientName: string | null;
    ownerName: string | null;
  };
  template: PortalPublishedTemplateSnapshot;
};

export type ImmigrationWorkspacePublicSnapshot =
  ImmigrationWorkspacePublishedDescriptor & {
    workspace: ImmigrationWorkspacePublicData;
  };

export type ImmigrationCaseBlueprintRequestPackPersonScope =
  | "principal_applicant"
  | "accompanying_family"
  | "all_declared_family"
  | "matter_wide";

export type ImmigrationCaseBlueprintStageOverlay = {
  stageKey: ImmigrationWorkspaceStageKey;
  enabled: boolean;
  labelOverride?: string | null;
  ownerSummaryOverride?: string | null;
};

export type ImmigrationCaseBlueprintRequestPack = {
  id: string;
  slug: string;
  groupKey: string;
  groupTitle: string;
  groupDescription: string | null;
  stageKey: ImmigrationWorkspaceStageKey;
  title: string;
  description: string | null;
  surfaceType: ImmigrationWorkspaceRequestSurfaceType;
  kind: ImmigrationWorkspaceRequestKind;
  priority: string;
  blocking: boolean;
  dueOffsetDays: number | null;
  personScope: ImmigrationCaseBlueprintRequestPackPersonScope;
  enabledByDefault: boolean;
  materializeOnInstantiation: boolean;
  rationale: string | null;
  documentClass?: string | null;
  questionnaireTemplate?: ImmigrationWorkspaceQuestionnaireTemplate | null;
  documentRequirement?: ImmigrationWorkspaceDocumentRequirementSummary | null;
  infoRequest?: ImmigrationWorkspaceInfoRequestSummary | null;
  canonicalPaths?: readonly string[];
};

export type ImmigrationCaseBlueprintWidgetProfile = {
  widgetType: PortalImmigrationWidgetId;
  widgetKey: string;
  stageKey: ImmigrationWorkspaceStageKey | null;
  placement: string;
  visibilityScope: string;
  status: string;
  priority: number;
  drillSurface: "none" | "sidebar" | "page";
  summary: string | null;
  metadata?: Record<string, unknown> | null;
};

export type ImmigrationCaseBlueprintAiProfile = {
  profileKey: string;
  assistantScope: string | null;
  escalationMessage: string | null;
  bookingEscalationPreferred: boolean;
  metadata?: Record<string, unknown> | null;
};

export type ImmigrationCaseBlueprintSummary = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  version: number;
  tenantId: string | null;
  defaults: {
    matterType: string | null;
    pathway: string | null;
    stream: string | null;
    jurisdiction: string | null;
    currentStageKey: ImmigrationWorkspaceStageKey;
    riskStatus: "watching" | "needs_attention" | "blocked" | "healthy";
    verificationStatus: "pending" | "in_review" | "verified";
  };
  requestPackCount: number;
  widgetCount: number;
  starterPacks: ReadonlyArray<{
    slug: string;
    title: string;
    stageKey: ImmigrationWorkspaceStageKey;
    surfaceType: ImmigrationWorkspaceRequestSurfaceType;
    blocking: boolean;
  }>;
  widgetPreview: ReadonlyArray<{
    widgetType: PortalImmigrationWidgetId;
    widgetKey: string;
    drillSurface: "none" | "sidebar" | "page";
  }>;
};

export type ImmigrationCaseBlueprint = ImmigrationCaseBlueprintSummary & {
  stageOverlays: readonly ImmigrationCaseBlueprintStageOverlay[];
  requestPacks: readonly ImmigrationCaseBlueprintRequestPack[];
  widgetProfiles: readonly ImmigrationCaseBlueprintWidgetProfile[];
  aiProfile: ImmigrationCaseBlueprintAiProfile | null;
};

export type ImmigrationCaseResolvedContract = {
  blueprintId: string;
  blueprintSlug: string;
  blueprintTitle: string;
  blueprintVersion: number;
  caseKernel: {
    matterType: string | null;
    pathway: string | null;
    stream: string | null;
    jurisdiction: string | null;
    currentStageKey: ImmigrationWorkspaceStageKey;
    currentMacroStageKey: ImmigrationWorkspaceMacroStageKey;
    riskStatus: "watching" | "needs_attention" | "blocked" | "healthy";
    verificationStatus: "pending" | "in_review" | "verified";
    deadlineAt: string | null;
    summary: string | null;
  };
  participantScope: {
    primaryPersonRoleKey: "principal_applicant";
    people: ReadonlyArray<{
      roleKey: string;
      displayName: string;
      relationshipLabel: string | null;
      email: string | null;
      citizenship: string | null;
      residenceCountry: string | null;
      dateOfBirth: string | null;
      accompanying: boolean;
      isPrimaryContact: boolean;
      caseRoleKey: string;
    }>;
  };
  stagePolicy: {
    activeStageKey: ImmigrationWorkspaceStageKey;
    enabledStages: ReadonlyArray<{
      key: ImmigrationWorkspaceStageKey;
      macroStageKey: ImmigrationWorkspaceMacroStageKey;
      label: string;
      ownerSummary: string;
      status: "complete" | "active" | "pending";
      scaffold: boolean;
    }>;
    suppressedStageKeys: readonly ImmigrationWorkspaceStageKey[];
  };
  obligationPolicy: {
    requestGroups: ReadonlyArray<{
      groupKey: string;
      title: string;
      description: string | null;
      stageKey: ImmigrationWorkspaceStageKey;
      packs: readonly ImmigrationCaseBlueprintRequestPack[];
    }>;
    requestCount: number;
    blockingCount: number;
  };
  experiencePolicy: {
    widgets: readonly ImmigrationCaseBlueprintWidgetProfile[];
    bookingEnabled: boolean;
    consultantNoteEnabled: boolean;
    aiProfileKey: string | null;
  };
};

export type ImmigrationCaseInstantiationSummary = {
  instantiationId: string;
  blueprintId: string;
  blueprintSlug: string;
  blueprintTitle: string;
  blueprintVersion: number;
  instantiatedAt: string;
  caseKernel: ImmigrationCaseResolvedContract["caseKernel"];
  stagePolicy: ImmigrationCaseResolvedContract["stagePolicy"];
  obligationPolicy: ImmigrationCaseResolvedContract["obligationPolicy"];
  experiencePolicy: ImmigrationCaseResolvedContract["experiencePolicy"];
};
