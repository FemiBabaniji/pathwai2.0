import {
  buildDefaultAcceleratorDiscordAgentConfig,
} from "@/lib/accelerator/discord-agent/defaults";
import { readDiscordApplicationId } from "@/lib/accelerator/discord-agent/published-config";

const DISCORD_API_BASE = "https://discord.com/api/v10";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function uniqueStrings(values: readonly string[]) {
  return values.filter((value, index, items) => items.indexOf(value) === index);
}

export function buildDiscordGuildCommandDefinitions(commandNames: readonly string[]) {
  const fallback = buildDefaultAcceleratorDiscordAgentConfig().commandNames;
  return uniqueStrings(commandNames.length > 0 ? [...commandNames] : [...fallback])
    .map((commandName) => readString(commandName)?.toLowerCase())
    .filter((commandName): commandName is string => Boolean(commandName))
    .map((commandName) => ({
      name: commandName,
      description: "Ask the founder agent a short question about this portal.",
      type: 1,
      options: [
        {
          type: 3,
          name: "question",
          description: "What do you want to ask?",
          required: false,
          max_length: 250,
        },
      ],
    }));
}

export async function registerDiscordGuildCommands(args: {
  guildId: string;
  commandNames: readonly string[];
}) {
  const applicationId = readDiscordApplicationId();
  const botToken = readString(process.env.DISCORD_BOT_TOKEN);

  if (!applicationId || !botToken) {
    return {
      ok: false as const,
      error: "Discord application credentials are incomplete.",
    };
  }

  const response = await fetch(`${DISCORD_API_BASE}/applications/${applicationId}/guilds/${args.guildId}/commands`, {
    method: "PUT",
    headers: {
      Authorization: `Bot ${botToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(buildDiscordGuildCommandDefinitions(args.commandNames)),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => response.statusText);
    return {
      ok: false as const,
      error: errorText || "Failed to register Discord guild commands.",
    };
  }

  return {
    ok: true as const,
    registeredAt: new Date().toISOString(),
  };
}
