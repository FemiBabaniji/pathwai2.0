import type {
  AcceleratorQuestionnaireDeliveryMode,
  AcceleratorQuestionnaireQuestion,
  AcceleratorQuestionnaireTemplateKind,
  AcceleratorQuestionnaireTemplateStatus,
} from "@/lib/accelerator/questionnaire-templates-shared";
import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import type { AcceleratorQuestionnaireLibraryFilter } from "@/lib/accelerator/questionnaire-library-primitives";
import type { FounderEditableWidgetId, FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";

export type BuilderTab = "questions" | "airtable" | "distribution" | "responses";
export type LibraryFilter = AcceleratorQuestionnaireLibraryFilter;
export type QuestionnaireAutomationPreset =
  | "weekly"
  | "quarterly"
  | "readiness_threshold"
  | "goal_completion";
export type QuestionnaireAutomationCard = {
  id: QuestionnaireAutomationPreset;
  eyebrow: string;
  title: string;
  description: string;
  meta: string;
  active: boolean;
  href: string | null;
};
export type QuestionnaireEntryUpdater = (
  entry: AcceleratorQuestionnaireWorkspaceTemplate,
) => AcceleratorQuestionnaireWorkspaceTemplate;
export type UpdateActiveQuestionnaireTemplate = (updater: QuestionnaireEntryUpdater) => void;

export const QUESTION_TYPE_OPTIONS: readonly AcceleratorQuestionnaireQuestion["type"][] = [
  "text",
  "textarea",
  "number",
  "date",
  "single_select",
  "multi_select",
];
export const VALIDATION_FORMAT_OPTIONS = [
  "",
  "text",
  "email",
  "phone",
  "url",
  "name",
  "enum",
  "array",
  "datetime",
] as const;
export const FOUNDER_DRAFT_KEY_OPTIONS: readonly (keyof FounderProfileDraft)[] = [
  "founderName",
  "founderRole",
  "founderLocation",
  "founderImageUrl",
  "founderIdentityGradientKey",
  "founderPhone",
  "founderLink",
  "founderEmail",
  "founderBio",
  "startupName",
  "startupLogoUrl",
  "startupStage",
  "revenueStatus",
  "startupOneLiner",
  "startupWebsite",
  "startupBusinessModel",
  "startupIndustries",
  "startupLinkedin",
  "startupInstagram",
  "startupTwitter",
  "pitchSummary",
  "strengths",
  "growthAreas",
  "openToSelections",
  "supportAreas",
  "supportQuestions",
  "mentorExpertise",
  "qualitiesSought",
  "qualitiesContext",
  "personalDevelopmentGoals",
  "programGoals",
  "programMilestones",
  "scheduleUrl",
];
export const FOUNDER_WIDGET_OPTIONS: readonly FounderEditableWidgetId[] = [
  "founder_identity",
  "metric_strip",
  "founder_snapshot",
  "venture_summary",
  "program_goals",
  "open_to",
  "contact",
];
export const STATUS_OPTIONS: readonly AcceleratorQuestionnaireTemplateStatus[] = [
  "draft",
  "live",
  "archived",
];
export const BLANK_TEMPLATE_KIND: AcceleratorQuestionnaireTemplateKind = "recurring_check_in";
export const BLANK_DELIVERY_MODE: AcceleratorQuestionnaireDeliveryMode = "portal_request";
