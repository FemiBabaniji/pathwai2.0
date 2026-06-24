import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  FounderQuestionnaireBlock,
  FounderQuestionnaireBlockAnswerType,
  FounderQuestionnaireBlockMetadata,
  FounderQuestionnaireBlockQuestionType,
  FounderQuestionnaireDefinition,
  FounderQuestionnaireFieldTemplate,
  FounderQuestionnaireSaveTarget,
} from "@/lib/accelerator/portfolio/schema";
import type { FounderEditableWidgetId, FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import { FOUNDER_INTAKE_REQUIRED_KEYS } from "@/lib/accelerator/intake/mapping";
import type {
  AcceleratorRequestAutomationFlags,
  AcceleratorRequestLaunchMode,
  AcceleratorRequestReminder,
  AcceleratorRequestSchedule,
  AcceleratorRequestTargetMode,
  AcceleratorRequestType,
} from "@/lib/accelerator/request-config";

export type QueryableDb = SupabaseClient;
export type JsonRecord = Record<string, unknown>;

export const KNOWN_INTAKE_FIELD_KEYS = new Set<string>(FOUNDER_INTAKE_REQUIRED_KEYS);
export const KNOWN_FOUNDER_DRAFT_KEYS = new Set<keyof FounderProfileDraft>([
  "founderName", "founderRole", "founderLocation", "founderImageUrl", "founderIdentityGradientKey",
  "founderPhone", "founderLink", "founderEmail", "founderBio", "startupName", "startupLogoUrl",
  "startupStage", "revenueStatus", "startupOneLiner", "startupWebsite", "startupBusinessModel",
  "startupIndustries", "startupLinkedin", "startupInstagram", "startupTwitter", "pitchSummary",
  "strengths", "growthAreas", "openToSelections", "supportAreas", "supportQuestions",
  "mentorExpertise", "qualitiesSought", "qualitiesContext", "personalDevelopmentGoals",
  "programGoals", "programMilestones", "scheduleUrl",
]);
export const KNOWN_FOUNDER_WIDGET_IDS = new Set<FounderEditableWidgetId>([
  "founder_identity", "metric_strip", "founder_snapshot", "venture_summary", "program_goals", "open_to", "contact",
]);
export const QUESTIONNAIRE_TARGET_FIELD_TO_INTAKE_FIELD = {
  "founder.name": "founderName",
  "founder.email": "email",
  "founder.cohort": "cohortAcceptedInto",
  "founder.goals[]": "topGoals",
  "founder.joined_at": "submittedAt",
  "venture.name": "startupName",
  "venture.stage": "startupStage",
  "venture.summary": "companyBioElevatorPitch",
} as const satisfies Record<string, string>;

export type AcceleratorQuestionnaireTemplateKind = "public_intake" | "recurring_check_in" | "triggered_survey" | "goal_completion";
export type AcceleratorQuestionnaireDeliveryMode = "public_link" | "portal_request";
export type AcceleratorQuestionnaireTemplateStatus = "draft" | "live" | "archived";
export type AcceleratorQuestionnaireSyncDirection = "read_only" | "write_back" | "two_way";
export type AcceleratorQuestionnaireQuestionSaveTarget = FounderQuestionnaireSaveTarget;
export type AcceleratorQuestionnaireBlockMetadata = FounderQuestionnaireBlockMetadata;
export type AcceleratorQuestionnaireBlockAnswerType = FounderQuestionnaireBlockAnswerType;
export type AcceleratorQuestionnaireBlockQuestionType = FounderQuestionnaireBlockQuestionType;
export type AcceleratorFormFieldTemplate = FounderQuestionnaireFieldTemplate;
export type AcceleratorQuestionnaireQuestion = AcceleratorFormFieldTemplate & {
  saveTarget: AcceleratorQuestionnaireQuestionSaveTarget;
};
export type AcceleratorQuestionnaireQuestionBlock = {
  id: string;
  kind: "question";
  field: AcceleratorQuestionnaireQuestion;
  metadata?: AcceleratorQuestionnaireBlockMetadata | null;
};
export type AcceleratorQuestionnaireUploadBlock = Extract<FounderQuestionnaireBlock, { kind: "upload" }>;
export type AcceleratorQuestionnaireRequestBlock = Extract<FounderQuestionnaireBlock, { kind: "request" }>;
export type AcceleratorQuestionnaireBlock =
  | AcceleratorQuestionnaireQuestionBlock
  | AcceleratorQuestionnaireUploadBlock
  | AcceleratorQuestionnaireRequestBlock;
export type AcceleratorQuestionnaireSection = {
  id: string;
  title: string;
  description: string | null;
  blocks: readonly AcceleratorQuestionnaireBlock[];
};
export type AcceleratorQuestionnaireAirtableFieldMapping = {
  sourceField: string;
  targetField: string;
  valueType: string;
};
export type AcceleratorQuestionnaireAirtableConfig = {
  connected: boolean;
  workspaceName: string | null;
  baseName: string | null;
  sourceTable: string | null;
  sourceRecordCount: number | null;
  syncDirection: AcceleratorQuestionnaireSyncDirection;
  cadenceLabel: string | null;
  autoCreateProfiles: boolean;
  aiEnrichment: boolean;
  unmappedFields: readonly string[];
  fieldMappings: readonly AcceleratorQuestionnaireAirtableFieldMapping[];
  recentSyncs: readonly { id: string; status: "success" | "warning" | "live"; summary: string; detail: string | null; occurredAtLabel: string }[];
};
export type AcceleratorQuestionnaireDistributionConfig = {
  publicLink: string | null;
  reminderCadence: string | null;
  submissionDeadline: string | null;
  autoCreateProfile: boolean;
  notifyOperators: boolean;
  cadence: "manual" | "weekly" | "monthly" | "quarterly" | null;
  triggerType: "readiness_threshold" | "goal_completion" | null;
  readinessThreshold: number | null;
  goalEventType: string | null;
  requestType?: AcceleratorRequestType | null;
  launchMode?: AcceleratorRequestLaunchMode | null;
  targetMode?: AcceleratorRequestTargetMode | null;
  targetPortalIds?: readonly string[];
  schedule?: AcceleratorRequestSchedule | null;
  reminders?: readonly AcceleratorRequestReminder[];
  automationFlags?: AcceleratorRequestAutomationFlags | null;
};
export type AcceleratorQuestionnaireAutomationPreset = "weekly" | "quarterly" | "readiness_threshold" | "goal_completion";
export type AcceleratorQuestionnaireUiConfig = {
  eyebrow: string | null;
  cardDescription: string | null;
  featured: boolean;
  cardScheduleLabel: string | null;
  cardStatLabel: string | null;
  cardResponseRateLabel: string | null;
  highlightedResponseCount: number | null;
  builderVisibleSectionIds: readonly string[];
  builderVisibleQuestionCount: number | null;
  pipeline: {
    airtableCount: number | null;
    airtableLabel: string | null;
    intakeCount: number | null;
    intakeLabel: string | null;
    founderProfileCount: number | null;
    founderProfileLabel: string | null;
  } | null;
  latestActivity: { summary: string; detail: string | null; occurredAtLabel: string | null } | null;
};
export type AcceleratorQuestionnaireTemplateRecord = {
  id: string;
  tenantId: string;
  questionnaireSlug: string;
  kind: AcceleratorQuestionnaireTemplateKind;
  deliveryMode: AcceleratorQuestionnaireDeliveryMode;
  status: AcceleratorQuestionnaireTemplateStatus;
  title: string;
  description: string;
  sections: readonly AcceleratorQuestionnaireSection[];
  distribution: AcceleratorQuestionnaireDistributionConfig;
  integration: { airtable: AcceleratorQuestionnaireAirtableConfig | null };
  ui: AcceleratorQuestionnaireUiConfig;
  metadata: JsonRecord;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};
export type QuestionnaireTemplateRow = {
  id: string;
  tenant_id: string;
  questionnaire_slug: string;
  kind: string;
  delivery_mode: string;
  status: string;
  title: string;
  description: string | null;
  sections_json: unknown;
  distribution_json: unknown;
  integration_json: unknown;
  ui_json: unknown;
  metadata_json: unknown;
  created_by: string | null;
  updated_by: string | null;
  created_at: string | null;
  updated_at: string | null;
};

export type { FounderQuestionnaireDefinition };
