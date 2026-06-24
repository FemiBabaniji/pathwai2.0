import type { AcceleratorQuestionnaireAutomationPreset } from "./questionnaire-templates-shared";

export function buildQuestionnaireAutomationCampaignCopy(args: {
  automationPreset: AcceleratorQuestionnaireAutomationPreset;
  title: string;
  description: string;
}) {
  switch (args.automationPreset) {
    case "weekly":
      return {
        subject: `Complete your weekly founder check-in: ${args.title}`,
        body: "A weekly founder questionnaire is waiting in your portal. Open the request and complete it so the BFN team has your latest momentum and support context.",
      };
    case "quarterly":
      return {
        subject: `Complete your quarterly founder check-in: ${args.title}`,
        body: "A quarterly founder questionnaire is waiting in your portal. Open the request and complete it so the BFN team has your latest milestones, asks, and support context.",
      };
    case "readiness_threshold":
      return {
        subject: `Complete your readiness follow-up: ${args.title}`,
        body: "A readiness follow-up questionnaire is waiting in your portal. Open the request and complete it so the BFN team can move you into the next support workflow with current context.",
      };
    case "goal_completion":
      return {
        subject: `Complete your goal follow-up: ${args.title}`,
        body: "A goal-completion questionnaire is waiting in your portal. Open the request and complete it so the BFN team can capture outcomes, lessons, and next steps.",
      };
    default:
      return {
        subject: args.title,
        body: args.description,
      };
  }
}
