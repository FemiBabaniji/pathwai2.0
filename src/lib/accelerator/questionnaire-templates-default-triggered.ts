import type { AcceleratorQuestionnaireTemplateRecord } from "./questionnaire-templates-shared";
import { createQuestion, createSection } from "./questionnaire-templates-default-builders";

export function buildBfnTriggeredQuestionnaireTemplates(args: {
  tenantId: string;
  buildId: (slug: string) => string;
}): AcceleratorQuestionnaireTemplateRecord[] {
  return [
    {
      id: args.buildId("mentor-matching-survey"),
      tenantId: args.tenantId,
      questionnaireSlug: "mentor-matching-survey",
      kind: "triggered_survey",
      deliveryMode: "portal_request",
      status: "draft",
      title: "Mentor matching survey",
      description: "Sent when readiness score crosses 80. Captures specific expertise needs to feed the matcher.",
      sections: [
        createSection({
          id: "mentor-fit",
          title: "Mentor fit",
          blocks: [
            createQuestion({ id: "mentor_needs", label: "Which expertise areas would make the next mentor conversation most useful?", type: "textarea", required: true, saveTarget: { kind: "mapped_field", draftKey: "mentorExpertise", widgetId: "open_to" }, validation: { required: true, minLength: 16 } }),
            createQuestion({ id: "mentor_style", label: "What mentor style would be the best fit right now?", type: "multi_select", required: true, options: ["Hands-on operator", "Fundraising coach", "Technical advisor", "Sector insider"], saveTarget: { kind: "custom_questionnaire_field", fieldKey: "mentor_style" }, validation: { required: true, format: "array" } }),
          ],
        }),
      ],
      distribution: { publicLink: null, reminderCadence: "Weekly", submissionDeadline: null, autoCreateProfile: false, notifyOperators: true, cadence: null, triggerType: "readiness_threshold", readinessThreshold: 80, goalEventType: null },
      integration: { airtable: null },
      ui: { eyebrow: "Triggered · per founder", cardDescription: "Sent when readiness score crosses 80. Captures specific expertise needs to feed the matcher.", featured: false, cardScheduleLabel: "Auto-trigger", cardStatLabel: "5 questions", cardResponseRateLabel: null, highlightedResponseCount: null, builderVisibleSectionIds: [], builderVisibleQuestionCount: null, pipeline: null, latestActivity: null },
      metadata: {},
      createdBy: null,
      updatedBy: null,
      createdAt: null,
      updatedAt: null,
    },
    {
      id: args.buildId("pilot-results"),
      tenantId: args.tenantId,
      questionnaireSlug: "pilot-results",
      kind: "goal_completion",
      deliveryMode: "portal_request",
      status: "draft",
      title: "Pilot results",
      description: "Completed when a founder marks Goal 1 done. Captures lessons, attribution, and pilot retention data.",
      sections: [
        createSection({
          id: "pilot",
          title: "Pilot results",
          blocks: [
            createQuestion({ id: "pilot_outcome", label: "What outcome did the pilot produce?", type: "textarea", required: true, saveTarget: { kind: "custom_questionnaire_field", fieldKey: "pilot_outcome" }, validation: { required: true, minLength: 16 } }),
            createQuestion({ id: "pilot_retention", label: "What evidence of retention or repeat demand do you have?", type: "textarea", required: true, saveTarget: { kind: "custom_questionnaire_field", fieldKey: "pilot_retention" }, validation: { required: true, minLength: 16 } }),
          ],
        }),
      ],
      distribution: { publicLink: null, reminderCadence: "Weekly", submissionDeadline: null, autoCreateProfile: false, notifyOperators: true, cadence: null, triggerType: "goal_completion", readinessThreshold: null, goalEventType: "founder_goal_completed" },
      integration: { airtable: null },
      ui: { eyebrow: "On goal completion", cardDescription: "Completed when a founder marks Goal 1 done. Captures lessons, attribution, and pilot retention data.", featured: false, cardScheduleLabel: "Goal-triggered", cardStatLabel: "12 questions", cardResponseRateLabel: null, highlightedResponseCount: null, builderVisibleSectionIds: [], builderVisibleQuestionCount: null, pipeline: null, latestActivity: null },
      metadata: {},
      createdBy: null,
      updatedBy: null,
      createdAt: null,
      updatedAt: null,
    },
  ];
}
