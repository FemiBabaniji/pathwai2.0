import type { AcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/types";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import {
  DIRECTORY_KEYWORDS,
  STARTUP_ADVICE_KEYWORDS,
  SUMMARY_KEYWORDS,
  escapeRegExp,
  includesKeyword,
  normalizePromptText,
} from "@/lib/accelerator/discord-agent/prompt-helpers";

export type DiscordAgentScope =
  | "self_profile_summary"
  | "general_directory_question"
  | "startup_advice";

export type DiscordAgentIntent = {
  handled: boolean;
  scope: DiscordAgentScope | null;
  normalizedPrompt: string;
  supported: boolean;
};

type MentionLike = {
  id: string;
};

export function supportsDiscordMentionReplies(config: AcceleratorDiscordAgentConfig) {
  return config.replyMode === "mention" || config.replyMode === "mention_and_slash";
}

export function supportsDiscordSlashReplies(config: AcceleratorDiscordAgentConfig) {
  return config.replyMode === "slash_command" || config.replyMode === "mention_and_slash";
}

export function stripDiscordAgentInvocation(args: {
  content: string;
  botId?: string | null;
  mentionTriggers: readonly string[];
}) {
  let stripped = args.content.trim();

  if (args.botId) {
    const mentionPattern = new RegExp(`<@!?${escapeRegExp(args.botId)}>`, "gi");
    stripped = stripped.replace(mentionPattern, " ");
  }

  for (const trigger of args.mentionTriggers) {
    const normalizedTrigger = trigger.trim();
    if (!normalizedTrigger) continue;

    const triggerPattern = new RegExp(`^@?${escapeRegExp(normalizedTrigger)}(?:\\s*[:,-])?\\s+`, "i");
    if (triggerPattern.test(stripped)) {
      stripped = stripped.replace(triggerPattern, "");
      break;
    }
  }

  return normalizePromptText(stripped);
}

export function shouldHandleDiscordMessage(args: {
  content: string;
  mentions: MentionLike[];
  botId?: string | null;
  config: AcceleratorDiscordAgentConfig;
}) {
  if (!supportsDiscordMentionReplies(args.config)) {
    return false;
  }

  const content = args.content.trim();
  if (content.length === 0) {
    return false;
  }

  const mentionedBot = Boolean(
    args.botId
      && (
        args.mentions.some((mention) => mention.id === args.botId)
        || content.includes(`<@${args.botId}>`)
        || content.includes(`<@!${args.botId}>`)
      ),
  );

  const matchedTrigger = args.config.mentionTriggers.some((trigger) => {
    const normalizedTrigger = trigger.trim();
    if (!normalizedTrigger) return false;
    return new RegExp(`^@?${escapeRegExp(normalizedTrigger)}\\b`, "i").test(content);
  });

  return mentionedBot || matchedTrigger;
}

export function isSupportedDiscordCommand(args: {
  commandName: string;
  config: AcceleratorDiscordAgentConfig;
}) {
  if (!supportsDiscordSlashReplies(args.config)) {
    return false;
  }

  const commandName = args.commandName.trim().toLowerCase();
  if (commandName.length === 0) {
    return false;
  }

  return args.config.commandNames.some((entry) => entry.trim().toLowerCase() === commandName);
}

export function extractDiscordInteractionPrompt(args: {
  commandName: string;
  options?: Array<{ name?: string; value?: unknown }> | null;
}) {
  const preferredOption = (args.options ?? []).find((option) => {
    const name = typeof option.name === "string" ? option.name.trim().toLowerCase() : "";
    return name === "question" || name === "prompt" || name === "query";
  });

  if (typeof preferredOption?.value === "string" && preferredOption.value.trim().length > 0) {
    return normalizePromptText(preferredOption.value);
  }

  const firstStringOption = (args.options ?? []).find((option) => (
    typeof option.value === "string" && option.value.trim().length > 0
  ));
  if (typeof firstStringOption?.value === "string") {
    return normalizePromptText(firstStringOption.value);
  }

  if (args.commandName.trim().length > 0) {
    return `Give me a quick founder and startup summary for this portal.`;
  }

  return "";
}

export function classifyDiscordAgentIntent(args: {
  prompt: string;
  config: AcceleratorDiscordAgentConfig;
}): DiscordAgentIntent {
  const normalizedPrompt = normalizePromptText(args.prompt);
  if (normalizedPrompt.length === 0) {
    return {
      handled: true,
      scope: "self_profile_summary",
      normalizedPrompt: "Give me a quick founder and startup summary for this portal.",
      supported: args.config.capabilities.profileSummary,
    };
  }

  const lowerPrompt = normalizedPrompt.toLowerCase();

  if (includesKeyword(lowerPrompt, DIRECTORY_KEYWORDS)) {
    return {
      handled: true,
      scope: "general_directory_question",
      normalizedPrompt,
      supported: args.config.capabilities.networkingSearch
        || args.config.capabilities.founderMatching
        || args.config.capabilities.introRecommendations,
    };
  }

  if (includesKeyword(lowerPrompt, STARTUP_ADVICE_KEYWORDS)) {
    return {
      handled: true,
      scope: "startup_advice",
      normalizedPrompt,
      supported: args.config.capabilities.startupHelp,
    };
  }

  if (includesKeyword(lowerPrompt, SUMMARY_KEYWORDS)) {
    return {
      handled: true,
      scope: "self_profile_summary",
      normalizedPrompt,
      supported: args.config.capabilities.profileSummary,
    };
  }

  return {
    handled: true,
    scope: "self_profile_summary",
    normalizedPrompt,
    supported: args.config.capabilities.profileSummary,
  };
}

export function buildDiscordAgentSystemPrompt(args: {
  scope: DiscordAgentScope;
  dataPack: AcceleratorDataPack;
  packetContext: string;
  promptOverrides: AcceleratorDiscordAgentConfig["promptOverrides"];
}) {
  const founderName = args.dataPack.founder.name ?? "the founder";
  const startupName = args.dataPack.startup.name || "the startup";
  const scopeInstructions = args.scope === "startup_advice"
    ? [
        "Give practical startup advice grounded only in the current founder packet.",
        "Use evidence from the startup, traction, program, and networking sections.",
        "Prefer this pattern when useful: Focus, Why, Next move.",
      ]
    : args.scope === "general_directory_question"
      ? [
          "Do not invent directory results, intros, mentors, or recommendations that are not present in the current packet.",
          "If broader directory search is not yet available, say so plainly and pivot to what the current founder is building and what support they need.",
        ]
      : [
          "Give a compact founder and startup summary for the current portal-linked member.",
          "Prefer this pattern when useful: Founder, Startup, Proof, Support needed.",
        ];

  return [
    "You are the BFN Discord networking assistant.",
    "You answer inside Discord, so every answer should feel concise, useful, and human.",
    `The current portal context is for ${founderName} and ${startupName}.`,
    "Use only published founder portal truth from the supplied packet.",
    "Never mention draft edits, unpublished state, controller internals, or hidden operator workflows.",
    "Never share founder email, founder phone, or scheduling links.",
    "Do not invent facts, names, intros, or metrics.",
    "Keep the answer under 90 words unless the user explicitly asks for depth.",
    "Use short bullets or short labeled lines. Do not use markdown headings.",
    ...scopeInstructions,
    args.promptOverrides.persona ? `Persona override: ${args.promptOverrides.persona}` : null,
    args.promptOverrides.answerStyle ? `Answer style override: ${args.promptOverrides.answerStyle}` : null,
    "",
    "CURRENT PUBLISHED PORTAL PACKET",
    args.packetContext,
  ].filter(Boolean).join("\n");
}
