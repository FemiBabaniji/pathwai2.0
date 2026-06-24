import type { FounderQuestionnaireFieldFormat, PortfolioWidgetId } from "@/lib/accelerator/portfolio/schema";
import type {
  PortalBuilderBlockInstantiationQuestionGroupDefinition,
  PortalBuilderInstantiationQuestionFieldDefinition,
  PortalBuilderInstantiationQuestionType,
} from "./question-contracts";

type QuestionInput = {
  copy: PortalBuilderInstantiationQuestionFieldDefinition["copy"];
  format: FounderQuestionnaireFieldFormat | null;
  label: string;
  objectField: string;
  questionType: PortalBuilderInstantiationQuestionType;
  required: boolean;
  sourceField: string;
};

const question = (input: QuestionInput): PortalBuilderInstantiationQuestionFieldDefinition => ({
  copy: input.copy,
  label: input.label,
  objectField: input.objectField,
  questionType: input.questionType,
  required: input.required,
  sourceField: input.sourceField,
  validation: {
    format: input.format,
    required: input.required,
  },
});

const group = (
  groupId: string,
  title: string,
  fields: readonly PortalBuilderInstantiationQuestionFieldDefinition[],
  surface: PortalBuilderBlockInstantiationQuestionGroupDefinition["surface"],
): PortalBuilderBlockInstantiationQuestionGroupDefinition => ({ fields, groupId, surface, title });

const text = (
  objectField: string,
  sourceField: string,
  label: string,
  prompt: string,
  helper: string,
  required = true,
) => question({ copy: { helper, prompt }, format: "text", label, objectField, questionType: "short_text", required, sourceField });

const longText = (
  objectField: string,
  sourceField: string,
  label: string,
  prompt: string,
  helper: string,
  required = true,
) => question({ copy: { helper, prompt }, format: "text", label, objectField, questionType: "long_text", required, sourceField });

const tagged = (
  objectField: string,
  sourceField: string,
  label: string,
  prompt: string,
  helper: string,
  required = true,
) => question({ copy: { helper, prompt }, format: "array", label, objectField, questionType: "tag_picker", required, sourceField });

const repeating = (
  objectField: string,
  sourceField: string,
  label: string,
  prompt: string,
  helper: string,
  required = true,
) => question({ copy: { helper, prompt }, format: "array", label, objectField, questionType: "repeating", required, sourceField });

const url = (
  objectField: string,
  sourceField: string,
  label: string,
  prompt: string,
  helper: string,
  required = true,
) => question({ copy: { helper, prompt }, format: "url", label, objectField, questionType: "url_list", required, sourceField });

const number = (
  objectField: string,
  sourceField: string,
  label: string,
  prompt: string,
  helper: string,
  required = true,
) => question({ copy: { helper, prompt }, format: "text", label, objectField, questionType: "number", required, sourceField });

const QUESTION_GROUPS: Partial<Record<PortfolioWidgetId, readonly PortalBuilderBlockInstantiationQuestionGroupDefinition[]>> = {
  founder_snapshot: [group("founder_snapshot.instantiation.primary", "Founder Snapshot essentials", [
    longText("founder.bio", "founder_bio", "Bio", "Tell us about yourself.", "Share the background and current work that should appear on your founder profile."),
    repeating("founder.experience", "founder_experience", "Experience", "Walk us through your work experience.", "Add roles, companies, dates, and short summaries. Most recent first."),
    repeating("founder.education", "founder_education", "Education", "Add your education.", "List degrees, certifications, or programs you want included.", false),
    tagged("networking.strengths", "networking_strengths", "Strengths", "What are your strengths?", "Choose the strengths a mentor or operator should know."),
    tagged("networking.growthAreas", "networking_growth_areas", "Growth areas", "Where are you looking to grow?", "Choose areas where coaching or support would help.", false),
  ], "workspace")],
  venture_summary: [group("venture_summary.instantiation.primary", "Venture Summary essentials", [
    text("startup.name", "startup_name", "Company name", "What is your company called?", "Use the public-facing startup or project name."),
    url("startup.logoUrl", "startup_logo_url", "Logo URL", "Add a logo URL.", "Optional public logo or image URL for the venture card.", false),
    longText("startup.oneLiner", "startup_one_liner", "One-liner", "Describe the venture in one sentence.", "This appears in summary surfaces and mentor-facing workspace views."),
    tagged("startup.industries", "startup_industries", "Industry tags", "Which industries describe the venture?", "Choose the closest sectors or markets."),
    text("startup.businessModel", "startup_business_model", "Business model", "What is the business model?", "Summarize how the company creates and captures value.", false),
    text("startup.stage", "startup_stage", "Stage", "What stage is the venture in?", "Use the current funding or product stage."),
    text("traction.revenueStatus", "traction_revenue_status", "Revenue status", "What is the current revenue status?", "Use the status that best describes current traction.", false),
  ], "workspace")],
  open_to: [group("open_to.instantiation.primary", "Open To essentials", [
    tagged("networking.openTo", "networking_open_to", "Open to", "What opportunities are you open to?", "Choose the connection types you want surfaced."),
    tagged("networking.supportAreas", "networking_support_areas", "Support areas", "Where would support help most?", "Rank or tag the support areas that matter right now."),
    longText("networking.supportQuestions", "networking_support_questions", "Support questions", "What questions should mentors help with?", "Write the questions you want the network to answer.", false),
    tagged("networking.mentorExpertise", "networking_mentor_expertise", "Mentor expertise", "What mentor expertise are you seeking?", "Choose the expertise you want matched against.", false),
    tagged("networking.qualitiesSought", "networking_qualities_sought", "Qualities sought", "What qualities are you looking for in collaborators?", "Choose the collaboration qualities that matter.", false),
  ], "workspace")],
  founder_identity: [group("founder_identity.instantiation.primary", "Founder Identity essentials", [
    text("founder.name", "founder_name", "Name", "What name should appear on your profile?", "Use the name members and operators should recognize."),
    text("founder.role", "founder_role", "Role", "What role or title should appear?", "Use your current founder or operator role."),
    url("founder.imageUrl", "founder_image_url", "Profile image URL", "Add a profile image URL.", "Optional public image for the profile header.", false),
    text("founder.location", "founder_location", "Location", "Where are you based?", "City, region, or primary operating location.", false),
    longText("pitch.summary", "pitch_summary", "Summary", "Add a short founder summary.", "This feeds identity and profile overview surfaces.", false),
    url("founder.link", "founder_link", "Primary link", "Add your primary public link.", "Website, LinkedIn, or portfolio URL.", false),
  ], "workspace")],
  metric_strip: [group("metric_strip.instantiation.primary", "Metric Strip essentials", [
    text("startup.stage", "startup_stage", "Stage", "What stage is the venture in?", "Used in the compact metric strip."),
    text("traction.revenueStatus", "traction_revenue_status", "Revenue status", "What is the current revenue status?", "Used to summarize traction.", false),
    text("program.cohort", "program_cohort", "Cohort", "Which cohort or program are you in?", "Used to group members by program.", false),
    number("acceleratorPresentation.readinessScore", "readiness_score", "Readiness score", "Add a readiness score.", "Operator-provided score shown in readiness surfaces.", false),
  ], "workspace")],
  documents: [group("documents.instantiation.primary", "Documents essentials", [
    url("documents.deck", "documents_deck", "Pitch deck", "Add your pitch deck link.", "A public or uploaded deck URL used in documents surfaces."),
    url("documents.resources", "documents_resources", "Additional resources", "Add useful resource links.", "Links to one-pagers, data rooms, or supporting documents.", false),
    longText("pitch.deckSummary", "pitch_deck_summary", "Deck summary", "Summarize the deck.", "Optional operator-facing summary of the uploaded deck.", false),
  ], "workspace")],
  latest_activity: [],
  contact: [group("contact.instantiation.primary", "Contact essentials", [
    question({ copy: { helper: "Primary contact email for profile and operator follow-up.", prompt: "What email should people use?" }, format: "email", label: "Email", objectField: "founder.email", questionType: "short_text", required: true, sourceField: "founder_email" }),
    question({ copy: { helper: "Optional phone number for approved operator follow-up.", prompt: "What phone number should operators use?" }, format: "phone", label: "Phone", objectField: "founder.phone", questionType: "short_text", required: false, sourceField: "founder_phone" }),
    url("startup.website", "startup_website", "Website", "Add the company website.", "Shown in contact and venture surfaces.", false),
    url("startup.demoUrl", "startup_demo_url", "Demo URL", "Add a demo or scheduling URL.", "Used by contact actions and video surfaces.", false),
  ], "workspace")],
  venture_website: [group("venture_website.instantiation.primary", "Venture Website essentials", [
    url("startup.website", "startup_website", "Website", "Add the company website.", "Primary URL for the website widget."),
    text("startup.name", "startup_name", "Company name", "What is your company called?", "Used as the website surface heading."),
    longText("startup.oneLiner", "startup_one_liner", "One-liner", "Describe the venture in one sentence.", "Used as website summary copy.", false),
    tagged("startup.industries", "startup_industries", "Industry tags", "Which industries describe the venture?", "Used to contextualize the website.", false),
  ], "workspace")],
  intro_video: [group("intro_video.instantiation.primary", "Intro Video essentials", [
    url("startup.demoUrl", "startup_demo_url", "Video URL", "Add an intro or demo video URL.", "Used by the intro video widget."),
    url("documents.resources", "documents_resources", "Supporting media", "Add supporting media links.", "Optional public resources tied to the video.", false),
    longText("pitch.summary", "pitch_summary", "Video summary", "Summarize the intro video.", "Short context shown near the video.", false),
  ], "workspace")],
  program_goals: [group("program_goals.instantiation.primary", "Program Goals essentials", [
    repeating("program.goals", "program_goals", "Goals", "What are your current goals?", "Add the main goals for this program period."),
    repeating("program.milestones", "program_milestones", "Milestones", "What milestones are you working toward?", "Add measurable checkpoints and dates.", false),
    longText("program.successDefinition", "program_success_definition", "Success definition", "What would make the program successful?", "Describe the outcome you want from the program.", false),
  ], "workspace")],
  readiness_scorecard: [group("readiness_scorecard.instantiation.primary", "Readiness Scorecard inputs", [
    number("readiness.score", "readiness_score", "Readiness score", "Add the readiness score.", "Operator-provided readiness score for the scorecard.", false),
    repeating("readiness.checks", "readiness_checks", "Readiness checks", "List the readiness checks.", "Checklist items used by the scorecard.", false),
    url("documents.deck", "documents_deck", "Pitch deck", "Add your pitch deck link.", "Used as evidence for readiness.", false),
  ], "workspace")],
  media_kit: [group("media_kit.instantiation.primary", "Media Kit assets", [
    url("workflow.media.assetVault.headshots", "media_headshots", "Headshots", "Add headshot asset links.", "Approved headshots for the media kit."),
    url("workflow.media.assetVault.logos", "media_logos", "Logos", "Add logo asset links.", "Approved logos for the media kit.", false),
    url("workflow.media.assetVault.bios", "media_bios", "Bios", "Add bio asset links.", "Approved bios or speaker descriptions.", false),
    url("workflow.media.assetVault.pressBlurbs", "media_press_blurbs", "Press blurbs", "Add press blurb links.", "Approved press language for the media kit.", false),
  ], "workspace")],
  tasks_list: [group("tasks_list.instantiation.primary", "Task List inputs", [
    repeating("workflow.tasks.items", "workflow_tasks_items", "Tasks", "Add member tasks.", "Task title, due date, priority, and related widget link."),
  ], "workspace")],
  announcements_feed: [group("announcements_feed.instantiation.primary", "Announcement Feed inputs", [
    repeating("workflow.announcements.items", "workflow_announcements_items", "Announcements", "Add announcements.", "Announcement title, body, audience, timing, and CTA."),
  ], "workspace")],
};

export function getPortalBuilderInstantiationQuestionGroupDefinitions(widgetId: PortfolioWidgetId) {
  return QUESTION_GROUPS[widgetId] ?? [];
}
