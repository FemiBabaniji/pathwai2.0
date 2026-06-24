import { describe, expect, it } from "vitest";
import { buildDefaultAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/defaults";
import {
  classifyDiscordAgentIntent,
  extractDiscordInteractionPrompt,
  isSupportedDiscordCommand,
  shouldHandleDiscordMessage,
  stripDiscordAgentInvocation,
} from "@/lib/accelerator/discord-agent/prompt";

describe("discord agent prompt helpers", () => {
  it("detects and strips a configured mention trigger", () => {
    const config = buildDefaultAcceleratorDiscordAgentConfig();

    expect(shouldHandleDiscordMessage({
      content: "bfn summarize this founder",
      mentions: [],
      botId: null,
      config,
    })).toBe(true);

    expect(stripDiscordAgentInvocation({
      content: "bfn summarize this founder",
      botId: null,
      mentionTriggers: config.mentionTriggers,
    })).toBe("summarize this founder");
  });

  it("classifies founder summary requests", () => {
    const config = buildDefaultAcceleratorDiscordAgentConfig();

    expect(classifyDiscordAgentIntent({
      prompt: "Give me a quick summary of this founder",
      config,
    })).toMatchObject({
      handled: true,
      scope: "self_profile_summary",
      supported: true,
    });
  });

  it("classifies startup advice requests", () => {
    const config = buildDefaultAcceleratorDiscordAgentConfig();

    expect(classifyDiscordAgentIntent({
      prompt: "What should this startup focus on next?",
      config,
    })).toMatchObject({
      handled: true,
      scope: "startup_advice",
      supported: true,
    });
  });

  it("classifies directory-style questions separately", () => {
    const config = buildDefaultAcceleratorDiscordAgentConfig();

    expect(classifyDiscordAgentIntent({
      prompt: "Who should I meet next in the network?",
      config,
    })).toMatchObject({
      handled: true,
      scope: "general_directory_question",
      supported: true,
    });
  });

  it("marks disabled capabilities as unsupported", () => {
    const config = {
      ...buildDefaultAcceleratorDiscordAgentConfig(),
      capabilities: {
        ...buildDefaultAcceleratorDiscordAgentConfig().capabilities,
        startupHelp: false,
      },
    };

    expect(classifyDiscordAgentIntent({
      prompt: "How can this startup improve traction?",
      config,
    })).toMatchObject({
      handled: true,
      scope: "startup_advice",
      supported: false,
    });
  });

  it("accepts supported slash commands and extracts question text", () => {
    const config = {
      ...buildDefaultAcceleratorDiscordAgentConfig(),
      replyMode: "mention_and_slash" as const,
    };

    expect(isSupportedDiscordCommand({
      commandName: "bfn",
      config,
    })).toBe(true);

    expect(extractDiscordInteractionPrompt({
      commandName: "bfn",
      options: [{ name: "question", value: "What should this founder focus on next?" }],
    })).toBe("What should this founder focus on next?");
  });
});
