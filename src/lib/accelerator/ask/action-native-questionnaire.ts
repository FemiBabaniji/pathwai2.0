import type { FounderQuestionnaireDefinition } from "@/lib/accelerator/portfolio/schema";

export function buildAskProfileRefreshQuestionnaire(): FounderQuestionnaireDefinition {
  const definition: Omit<FounderQuestionnaireDefinition, "sections"> = {
    id: "ask-profile-refresh",
    title: "Founder profile refresh",
    description: "Refresh your latest company context, current asks, and introduction priorities.",
    questions: [
      {
        id: "latest_update",
        label: "What is the most important update since your last profile refresh?",
        helpText: "Share the traction, milestone, or change the BFN team should know right now.",
        type: "textarea",
        required: true,
        options: [],
        saveTarget: {
          kind: "mapped_field",
          draftKey: "pitchSummary",
          widgetId: "venture_summary",
        },
        validation: {
          required: true,
          minLength: 24,
        },
      },
      {
        id: "current_one_liner",
        label: "What is the best one-line description of your company right now?",
        helpText: "Keep it short and current so search and matching stay accurate.",
        type: "text",
        required: true,
        options: [],
        saveTarget: {
          kind: "mapped_field",
          draftKey: "startupOneLiner",
          widgetId: "venture_summary",
        },
        validation: {
          required: true,
          minLength: 8,
          maxLength: 140,
        },
      },
      {
        id: "support_areas",
        label: "Which support areas would be most useful right now?",
        helpText: "Choose the themes where support or introductions would help most.",
        type: "multi_select",
        required: true,
        options: [
          { id: "fundraising", label: "Fundraising" },
          { id: "sales_gtm", label: "Sales / GTM" },
          { id: "customer_discovery", label: "Customer discovery" },
          { id: "product_strategy", label: "Product strategy" },
          { id: "partnerships", label: "Partnerships" },
          { id: "hiring", label: "Hiring" },
          { id: "operations", label: "Operations" },
          { id: "storytelling", label: "Storytelling / pitch" },
        ],
        saveTarget: {
          kind: "mapped_field",
          draftKey: "supportAreas",
          widgetId: "open_to",
        },
        validation: {
          required: true,
        },
      },
      {
        id: "support_questions",
        label: "What introductions or help would move you forward fastest?",
        helpText: "Be specific about the operators, peers, or partners you want to reach.",
        type: "textarea",
        required: true,
        options: [],
        saveTarget: {
          kind: "mapped_field",
          draftKey: "supportQuestions",
          widgetId: "open_to",
        },
        validation: {
          required: true,
          minLength: 20,
        },
      },
      {
        id: "open_to",
        label: "What are you open to right now?",
        helpText: "This helps Ask, search, and operator routing reflect your latest priorities.",
        type: "multi_select",
        required: false,
        options: [
          { id: "investor_intros", label: "Investor intros" },
          { id: "founder_peer_intros", label: "Founder peer intros" },
          { id: "mentor_support", label: "Mentor support" },
          { id: "pilot_customers", label: "Pilot customers" },
          { id: "strategic_partners", label: "Strategic partners" },
          { id: "talent_hiring", label: "Talent / hiring" },
        ],
        saveTarget: {
          kind: "mapped_field",
          draftKey: "openToSelections",
          widgetId: "open_to",
        },
        validation: null,
      },
    ],
  };

  return {
    ...definition,
    sections: [
      {
        id: "ask-profile-refresh-main",
        title: "Profile refresh",
        description: null,
        blocks: definition.questions.map((field) => ({
          id: `${field.id}_block`,
          kind: "question" as const,
          field,
        })),
      },
    ],
  };
}
