import type { AcceleratorQuestionnaireSection } from "./questionnaire-templates-shared";
import { createQuestion, createSection } from "./questionnaire-templates-default-builders";

export function buildBfnCohortIntakeSections() {
  return [
    createSection({
      id: "founder",
      title: "Founder & venture",
      blocks: [
        createQuestion({ id: "founder_name", label: "What's your name?", helpText: "Both founders if you have a co-founder, comma separated.", required: true, saveTarget: { kind: "intake_field", fieldKey: "founderName" }, validation: { required: true, minLength: 2, maxLength: 80, format: "name" } }),
        createQuestion({ id: "founder_email", label: "Email address", type: "text", required: true, saveTarget: { kind: "intake_field", fieldKey: "email" }, validation: { required: true, format: "email" } }),
        createQuestion({ id: "venture_name", label: "Venture name", required: true, saveTarget: { kind: "intake_field", fieldKey: "startupName" }, validation: { required: true, minLength: 2, maxLength: 120 } }),
        createQuestion({ id: "venture_stage", label: "What stage is your venture at?", helpText: "Tags your profile and feeds cohort filtering.", type: "single_select", required: true, options: ["Idea", "Pre-seed", "Pilot", "Seed", "Post-seed"], saveTarget: { kind: "intake_field", fieldKey: "startupStage" }, validation: { required: true, format: "enum", optionSet: "startup_stage" } }),
        createQuestion({ id: "venture_summary", label: "What does your venture do?", helpText: "One paragraph. Pretend you're explaining at a dinner party.", type: "textarea", required: true, saveTarget: { kind: "intake_field", fieldKey: "companyBioElevatorPitch" }, validation: { required: true, minLength: 24, maxLength: 500 } }),
      ],
    }),
    createSection({
      id: "goals",
      title: "Goals & support",
      blocks: [
        createQuestion({ id: "cohort_goals", label: "Top 3 goals for this cohort", type: "textarea", required: true, saveTarget: { kind: "intake_field", fieldKey: "topGoals" }, validation: { required: true, minLength: 24 } }),
        createQuestion({ id: "support_areas", label: "What support are you looking for? (multi-select)", type: "multi_select", options: ["Mentorship", "Investor introductions", "Peer cohort community", "Pilot partner introductions", "Co-founder match"], required: true, saveTarget: { kind: "intake_field", fieldKey: "supportRanking" }, validation: { required: true, format: "array" } }),
        createQuestion({ id: "current_hurdle", label: "What's the biggest hurdle you need help with right now?", type: "textarea", required: true, saveTarget: { kind: "intake_field", fieldKey: "biggestHurdle" }, validation: { required: true, minLength: 16 } }),
        createQuestion({ id: "mentor_expertise", label: "Which mentor expertise would be most useful?", type: "textarea", required: true, saveTarget: { kind: "intake_field", fieldKey: "mentorExpertiseNeeded" }, validation: { required: true, minLength: 12 } }),
      ],
    }),
    createSection({
      id: "peer",
      title: "Peer fit",
      blocks: [
        createQuestion({ id: "open_to", label: "What are you open to from the network?", type: "multi_select", options: ["Mentor intros", "Investor intros", "Pilot customers", "Peer accountability", "Co-founder conversations"], required: true, saveTarget: { kind: "intake_field", fieldKey: "openToSelections" }, validation: { required: true, format: "array" } }),
        createQuestion({ id: "qualities_sought", label: "What kind of founder collaborators are you looking for?", type: "textarea", required: true, saveTarget: { kind: "intake_field", fieldKey: "founderQualitiesSought" }, validation: { required: true, minLength: 12 } }),
      ],
    }),
    createSection({
      id: "logistics",
      title: "Logistics",
      blocks: [
        createQuestion({ id: "hours_per_week", label: "How many hours per week can you commit to the cohort?", required: true, saveTarget: { kind: "intake_field", fieldKey: "hoursPerWeek" }, validation: { required: true } }),
        createQuestion({ id: "program_expectations", label: "What does a successful program experience look like to you?", type: "textarea", required: true, saveTarget: { kind: "intake_field", fieldKey: "successfulProgramExperience" }, validation: { required: true, minLength: 20 } }),
        createQuestion({ id: "program_expectations_detail", label: "What are your expectations for the program team?", type: "textarea", required: true, saveTarget: { kind: "intake_field", fieldKey: "programExpectations" }, validation: { required: true, minLength: 20 } }),
      ],
    }),
  ] satisfies readonly AcceleratorQuestionnaireSection[];
}
