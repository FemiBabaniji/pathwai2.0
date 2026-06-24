import type {
  AcceleratorQuestionnaireDistributionConfig,
  AcceleratorQuestionnaireTemplateRecord,
} from "@/lib/accelerator/questionnaire-templates-shared";
import type { QuestionnaireAutomationCard, QuestionnaireAutomationPreset } from "./workspace-constants";

export function readQuestionnaireAutomationPreset(
  distribution: AcceleratorQuestionnaireDistributionConfig,
): QuestionnaireAutomationPreset | null {
  if (distribution.cadence === "weekly") return "weekly";
  if (distribution.cadence === "quarterly") return "quarterly";
  if (distribution.triggerType === "readiness_threshold") return "readiness_threshold";
  if (distribution.triggerType === "goal_completion") return "goal_completion";
  return null;
}

export function buildQuestionnaireCampaignHref(args: {
  automationPreset?: QuestionnaireAutomationPreset | null;
  campaignsHref: string | null;
  questionnaireSlug: string;
}) {
  if (!args.campaignsHref) {
    return null;
  }

  const url = new URL(args.campaignsHref, "https://coarray.local");
  url.searchParams.set("open", "1");
  url.searchParams.set("purpose", "update_request");
  url.searchParams.set("questionnaire", args.questionnaireSlug);
  if (args.automationPreset) {
    url.searchParams.set("automation", args.automationPreset);
  } else {
    url.searchParams.delete("automation");
  }
  return `${url.pathname}?${url.searchParams.toString()}`;
}

export function applyAutomationPresetToDistribution(args: {
  distribution: AcceleratorQuestionnaireDistributionConfig;
  preset: QuestionnaireAutomationPreset;
}) {
  switch (args.preset) {
    case "weekly":
      return { ...args.distribution, cadence: "weekly", triggerType: null, readinessThreshold: null, goalEventType: null } satisfies AcceleratorQuestionnaireDistributionConfig;
    case "quarterly":
      return { ...args.distribution, cadence: "quarterly", triggerType: null, readinessThreshold: null, goalEventType: null } satisfies AcceleratorQuestionnaireDistributionConfig;
    case "readiness_threshold":
      return { ...args.distribution, cadence: null, triggerType: "readiness_threshold", readinessThreshold: args.distribution.readinessThreshold ?? 80, goalEventType: null } satisfies AcceleratorQuestionnaireDistributionConfig;
    case "goal_completion":
      return { ...args.distribution, cadence: null, triggerType: "goal_completion", readinessThreshold: null, goalEventType: args.distribution.goalEventType ?? "founder_goal_completed" } satisfies AcceleratorQuestionnaireDistributionConfig;
    default:
      return args.distribution;
  }
}

export function buildQuestionnaireAutomationCards(args: {
  campaignsHref: string | null;
  template: AcceleratorQuestionnaireTemplateRecord;
}) {
  const currentPreset = readQuestionnaireAutomationPreset(args.template.distribution);
  const canAutomateViaCampaigns = args.template.deliveryMode === "portal_request";

  return ([
    { id: "weekly", eyebrow: "Recurring", title: "Weekly pulse", description: "Run this questionnaire every week for an always-on founder check-in.", meta: "Best for concise pulse updates and health checks." },
    { id: "quarterly", eyebrow: "Recurring", title: "Quarterly check-in", description: "Launch on a quarterly rhythm for structured progress reviews.", meta: "Best for milestone reviews, goals, and support asks." },
    { id: "readiness_threshold", eyebrow: "Triggered", title: "Readiness threshold", description: "Launch as soon as a founder crosses the readiness score threshold.", meta: "Best for mentor matching or investor-intro readiness." },
    { id: "goal_completion", eyebrow: "Triggered", title: "Goal completion", description: "Launch when a founder marks a goal complete in the operating workflow.", meta: "Best for collecting outcomes, lessons, and next steps." },
  ] as const).map((card) => ({
    ...card,
    active: currentPreset === card.id,
    href: canAutomateViaCampaigns
      ? buildQuestionnaireCampaignHref({
          campaignsHref: args.campaignsHref,
          questionnaireSlug: args.template.questionnaireSlug,
          automationPreset: card.id,
        })
      : null,
  })) satisfies QuestionnaireAutomationCard[];
}
