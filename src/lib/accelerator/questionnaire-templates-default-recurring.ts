import type { AcceleratorQuestionnaireTemplateRecord } from "./questionnaire-templates-shared";
import { createQuestion, createSection } from "./questionnaire-templates-default-builders";

export function buildBfnRecurringQuestionnaireTemplates(args: {
  tenantId: string;
  buildId: (slug: string) => string;
}): AcceleratorQuestionnaireTemplateRecord[] {
  return [
    {
      id: args.buildId("q3-founder-check-in"),
      tenantId: args.tenantId,
      questionnaireSlug: "q3-founder-check-in",
      kind: "recurring_check_in",
      deliveryMode: "portal_request",
      status: "draft",
      title: "Q3 founder check-in",
      description: "Three-month progress survey — goals, blockers, fundraising status, mentor feedback.",
      sections: [
        createSection({
          id: "progress",
          title: "Progress",
          blocks: [
            createQuestion({ id: "current_progress", label: "What changed since the last check-in?", type: "textarea", required: true, saveTarget: { kind: "custom_questionnaire_field", fieldKey: "progress_update" }, validation: { required: true, minLength: 24 } }),
            createQuestion({ id: "goal_progress", label: "Which cohort goals moved forward the most?", type: "textarea", required: true, saveTarget: { kind: "mapped_field", draftKey: "programGoals", widgetId: "program_goals" }, validation: { required: true, minLength: 20 } }),
            createQuestion({ id: "current_blockers", label: "What is blocking momentum right now?", type: "textarea", required: true, saveTarget: { kind: "custom_questionnaire_field", fieldKey: "current_blockers" }, validation: { required: true, minLength: 16 } }),
          ],
        }),
        createSection({
          id: "capital",
          title: "Fundraising",
          blocks: [
            createQuestion({ id: "fundraising_status", label: "What's your current fundraising status?", type: "single_select", required: true, options: ["Not raising", "Preparing", "Actively raising", "Closed recently"], saveTarget: { kind: "custom_questionnaire_field", fieldKey: "fundraising_status" }, validation: { required: true, format: "enum" } }),
            createQuestion({ id: "mentor_feedback", label: "What feedback would be most useful from mentors this quarter?", type: "textarea", required: true, saveTarget: { kind: "custom_questionnaire_field", fieldKey: "mentor_feedback_needs" }, validation: { required: true, minLength: 16 } }),
          ],
        }),
      ],
      distribution: { publicLink: null, reminderCadence: "Weekly", submissionDeadline: null, autoCreateProfile: false, notifyOperators: true, cadence: "quarterly", triggerType: null, readinessThreshold: null, goalEventType: null },
      integration: { airtable: null },
      ui: { eyebrow: "Recurring · quarterly", cardDescription: "Three-month progress survey — goals, blockers, fundraising status, mentor feedback.", featured: false, cardScheduleLabel: "Sends Jul 1", cardStatLabel: "8 questions", cardResponseRateLabel: null, highlightedResponseCount: null, builderVisibleSectionIds: [], builderVisibleQuestionCount: null, pipeline: null, latestActivity: null },
      metadata: {},
      createdBy: null,
      updatedBy: null,
      createdAt: null,
      updatedAt: null,
    },
    {
      id: args.buildId("weekly-pulse-all-cohorts"),
      tenantId: args.tenantId,
      questionnaireSlug: "weekly-pulse-all-cohorts",
      kind: "recurring_check_in",
      deliveryMode: "portal_request",
      status: "live",
      title: "Weekly pulse · all cohorts",
      description: "Three-question weekly check feeding the audit AI's \"stalling founders\" detection.",
      sections: [
        createSection({
          id: "pulse",
          title: "Weekly pulse",
          blocks: [
            createQuestion({ id: "weekly_momentum", label: "What moved forward this week?", type: "textarea", required: true, saveTarget: { kind: "custom_questionnaire_field", fieldKey: "weekly_momentum" }, validation: { required: true, minLength: 12 } }),
            createQuestion({ id: "weekly_blocker", label: "What is the biggest blocker next week?", type: "textarea", required: true, saveTarget: { kind: "custom_questionnaire_field", fieldKey: "weekly_blocker" }, validation: { required: true, minLength: 12 } }),
            createQuestion({ id: "weekly_need", label: "What support would unblock you fastest?", type: "textarea", required: true, saveTarget: { kind: "custom_questionnaire_field", fieldKey: "weekly_need" }, validation: { required: true, minLength: 12 } }),
          ],
        }),
      ],
      distribution: { publicLink: null, reminderCadence: "Weekly", submissionDeadline: null, autoCreateProfile: false, notifyOperators: true, cadence: "weekly", triggerType: null, readinessThreshold: null, goalEventType: null },
      integration: { airtable: null },
      ui: { eyebrow: "Live · weekly", cardDescription: "Three-question weekly check feeding the audit AI's \"stalling founders\" detection.", featured: false, cardScheduleLabel: "76 founders", cardStatLabel: "3 questions", cardResponseRateLabel: "68% response rate", highlightedResponseCount: null, builderVisibleSectionIds: [], builderVisibleQuestionCount: null, pipeline: null, latestActivity: null },
      metadata: {},
      createdBy: null,
      updatedBy: null,
      createdAt: null,
      updatedAt: null,
    },
  ];
}
