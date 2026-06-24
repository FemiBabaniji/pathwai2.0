import type {
  DiscordActionRowComponent,
  DiscordModalInteractionResponsePayload,
  DiscordTextInputComponent,
} from "@/lib/accelerator/discord-agent/format";
import { buildDiscordModalInteractionResponsePayload } from "@/lib/accelerator/discord-agent/format";
import type {
  FounderQuestionnaireDefinition,
  FounderQuestionnaireQuestion,
} from "@/lib/accelerator/portfolio/schema";

const QUESTIONNAIRE_BUTTON_PREFIX = "founder_questionnaire_open";
const QUESTIONNAIRE_MODAL_PREFIX = "founder_questionnaire_submit";
const DISCORD_MODAL_SUPPORTED_TYPES = new Set([
  "text",
  "textarea",
  "number",
  "date",
]);

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function truncate(value: string | null | undefined, max = 45) {
  if (!value) return null;
  if (value.length <= max) return value;
  return `${value.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

function buildQuestionPlaceholder(question: FounderQuestionnaireQuestion) {
  switch (question.type) {
    case "number":
      return "123";
    case "date":
      return "YYYY-MM-DD";
    default:
      return question.helpText ?? "Answer here";
  }
}

function buildTextInput(question: FounderQuestionnaireQuestion): DiscordTextInputComponent {
  return {
    type: 4,
    custom_id: question.id,
    label: truncate(question.label, 45) ?? "Question",
    style: question.type === "textarea" ? 2 : 1,
    required: question.required,
    placeholder: truncate(buildQuestionPlaceholder(question), 100) ?? undefined,
    max_length: question.type === "textarea" ? 4000 : 512,
  };
}

export function supportsDiscordQuestionnaireModal(questionnaire: FounderQuestionnaireDefinition | null | undefined) {
  if (!questionnaire) return false;
  if (questionnaire.portalOnly) return false;
  if (questionnaire.questions.length === 0 || questionnaire.questions.length > 5) {
    return false;
  }

  return questionnaire.questions.every((question) => DISCORD_MODAL_SUPPORTED_TYPES.has(question.type));
}

export function buildDiscordQuestionnaireOpenCustomId(deliveryId: string) {
  return `${QUESTIONNAIRE_BUTTON_PREFIX}:${deliveryId}`;
}

export function buildDiscordQuestionnaireSubmitCustomId(deliveryId: string) {
  return `${QUESTIONNAIRE_MODAL_PREFIX}:${deliveryId}`;
}

export function parseDiscordQuestionnaireCustomId(customId: string | null | undefined) {
  const value = readString(customId);
  if (!value) return null;

  if (value.startsWith(`${QUESTIONNAIRE_BUTTON_PREFIX}:`)) {
    return {
      kind: "open" as const,
      deliveryId: value.slice(QUESTIONNAIRE_BUTTON_PREFIX.length + 1),
    };
  }

  if (value.startsWith(`${QUESTIONNAIRE_MODAL_PREFIX}:`)) {
    return {
      kind: "submit" as const,
      deliveryId: value.slice(QUESTIONNAIRE_MODAL_PREFIX.length + 1),
    };
  }

  return null;
}

export function buildDiscordQuestionnaireMessageComponents(args: {
  actionUrl: string;
  deliveryId: string;
  questionnaire: FounderQuestionnaireDefinition | null;
}): DiscordActionRowComponent[] {
  const buttons: DiscordActionRowComponent["components"] = [
    {
      type: 2,
      style: 5,
      label: "Open portal",
      url: args.actionUrl,
    },
  ];

  if (supportsDiscordQuestionnaireModal(args.questionnaire)) {
    buttons.unshift({
      type: 2,
      style: 1,
      label: "Answer in Discord",
      custom_id: buildDiscordQuestionnaireOpenCustomId(args.deliveryId),
    });
  }

  return [{
    type: 1,
    components: buttons,
  }];
}

export function buildDiscordQuestionnaireModal(args: {
  deliveryId: string;
  questionnaire: FounderQuestionnaireDefinition;
}): DiscordModalInteractionResponsePayload {
  return buildDiscordModalInteractionResponsePayload({
    customId: buildDiscordQuestionnaireSubmitCustomId(args.deliveryId),
    title: truncate(args.questionnaire.title, 45) ?? "Founder update",
    components: args.questionnaire.questions.slice(0, 5).map((question) => ({
      type: 1 as const,
      components: [buildTextInput(question)],
    })),
  });
}

export function extractDiscordModalAnswers(value: unknown) {
  if (!Array.isArray(value)) return {};

  return Object.fromEntries(
    value
      .map((row) => {
        if (!row || typeof row !== "object" || Array.isArray(row)) return null;
        const record = row as Record<string, unknown>;
        const components = Array.isArray(record.components) ? record.components : [];
        const input = components[0];
        if (!input || typeof input !== "object" || Array.isArray(input)) return null;
        const inputRecord = input as Record<string, unknown>;
        const questionId = readString(inputRecord.custom_id);
        const answer = readString(inputRecord.value);
        if (!questionId) return null;
        return [questionId, answer ?? ""] as const;
      })
      .filter((entry): entry is readonly [string, string] => Boolean(entry)),
  );
}
