import type { FounderEditableWidgetId } from "@/lib/accelerator/founder-profile-draft";

export type FounderUpdateTemplateKey =
  | "fundraising_update"
  | "customer_traction"
  | "product_launch"
  | "hiring"
  | "intro_ask"
  | "mentor_ask";

export type FounderUpdateTemplate = {
  key: FounderUpdateTemplateKey;
  label: string;
  description: string;
  scaffold: string;
  prompts: readonly string[];
  aiInstructions: string;
  suggestedWidgetId: FounderEditableWidgetId | null;
};

export const FOUNDER_UPDATE_TEMPLATES: readonly FounderUpdateTemplate[] = [
  {
    key: "fundraising_update",
    label: "Fundraising update",
    description: "Round momentum, proof points, investor narrative, and current ask.",
    scaffold: [
      "Round stage:",
      "New investor signal or momentum:",
      "Recent traction or proof point:",
      "What changed in the story:",
      "Current fundraising ask:",
      "Who I want to meet:",
    ].join("\n"),
    prompts: [
      "What changed in your round, investor pipeline, or timeline?",
      "What proof point would make the strongest case right now?",
      "Who do you want Pathwai to introduce you to next?",
    ],
    aiInstructions: "Prioritize concrete fundraising momentum, proof points, and current asks. Consider open-to, support areas, support questions, growth areas, and venture summary copy when clearly supported.",
    suggestedWidgetId: null,
  },
  {
    key: "customer_traction",
    label: "Customer traction",
    description: "Pilots, revenue, users, retention, and what the signal means.",
    scaffold: [
      "New traction signal:",
      "Customer, revenue, or usage milestone:",
      "Why this matters:",
      "What changed in the market story:",
      "Support I need now:",
    ].join("\n"),
    prompts: [
      "What customer or revenue signal is new?",
      "What makes this traction meaningful instead of just busy activity?",
      "What support or introductions would help you compound it?",
    ],
    aiInstructions: "Prioritize traction, customer proof, and crisp venture-summary updates. Consider support areas or questions only when the founder names a concrete ask.",
    suggestedWidgetId: "venture_summary",
  },
  {
    key: "product_launch",
    label: "Product launch",
    description: "New launch, release, wedge, and what it unlocks next.",
    scaffold: [
      "What launched:",
      "Who it is for:",
      "What changed for users or customers:",
      "Early signal from the launch:",
      "What I need next:",
    ].join("\n"),
    prompts: [
      "What shipped or launched?",
      "What problem or user segment is now clearer?",
      "What follow-up support would make the launch more useful?",
    ],
    aiInstructions: "Prioritize founder-facing description of the launch, clearer venture positioning, and any new support asks created by the release.",
    suggestedWidgetId: "venture_summary",
  },
  {
    key: "hiring",
    label: "Hiring",
    description: "Open roles, ideal profiles, and who could help you hire faster.",
    scaffold: [
      "Role I am hiring for:",
      "What this person needs to own:",
      "What kind of person is a fit:",
      "What timing or urgency changed:",
      "Who I want to meet:",
    ].join("\n"),
    prompts: [
      "What role or capability are you hiring for?",
      "What traits or background matter most?",
      "Who could help you hire or refer the right person?",
    ],
    aiInstructions: "Prioritize networking intent, qualities sought, and concrete hiring asks. Focus on open-to, support areas, support questions, and qualities context.",
    suggestedWidgetId: "open_to",
  },
  {
    key: "intro_ask",
    label: "Intro ask",
    description: "A warm introduction request for customers, partners, or investors.",
    scaffold: [
      "Who I want to meet:",
      "Why this introduction matters now:",
      "Ideal profile or company type:",
      "What context someone should know before the intro:",
      "What I can offer back or why this is timely:",
    ].join("\n"),
    prompts: [
      "Who exactly do you want to meet?",
      "Why is this introduction timely right now?",
      "What context should Pathwai include when making the intro?",
    ],
    aiInstructions: "Prioritize concrete introduction asks and matchable networking intent. Focus on open-to, support areas, support questions, and qualities sought.",
    suggestedWidgetId: "open_to",
  },
  {
    key: "mentor_ask",
    label: "Mentor ask",
    description: "The expertise, operating lens, or support style you need right now.",
    scaffold: [
      "What I need mentorship on:",
      "What changed that makes this timely:",
      "The type of operator or mentor I want:",
      "Questions I want help with:",
      "What a strong match looks like:",
    ].join("\n"),
    prompts: [
      "What expertise or operating experience do you need right now?",
      "What questions do you want that person to help you answer?",
      "What type of mentor would feel like a strong fit?",
    ],
    aiInstructions: "Prioritize mentor fit, expertise needed, support questions, and qualities sought. Focus on open-to, mentor expertise, support areas, support questions, and personal development goals when supported.",
    suggestedWidgetId: "open_to",
  },
];

const FOUNDER_UPDATE_TEMPLATE_MAP = new Map(
  FOUNDER_UPDATE_TEMPLATES.map((template) => [template.key, template] as const),
);

export function readFounderUpdateTemplateKey(value: unknown): FounderUpdateTemplateKey | null {
  return typeof value === "string" && FOUNDER_UPDATE_TEMPLATE_MAP.has(value as FounderUpdateTemplateKey)
    ? value as FounderUpdateTemplateKey
    : null;
}

export function getFounderUpdateTemplate(key: FounderUpdateTemplateKey | null | undefined) {
  if (!key) return null;
  return FOUNDER_UPDATE_TEMPLATE_MAP.get(key) ?? null;
}
