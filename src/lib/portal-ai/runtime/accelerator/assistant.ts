import { resolveAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/schema";
import {
  buildAcceleratorPortfolioPacketContext,
  readAcceleratorPortfolioAssistantMessages,
  runAcceleratorPortfolioAssistant,
  type AcceleratorPortfolioAssistantConnectionSuggestion,
  type AcceleratorPortfolioAssistantMessage,
  type AcceleratorPortfolioAssistantRequestBody,
  type AcceleratorPortfolioAssistantResult,
  type AcceleratorPortfolioAssistantSourceSummary,
} from "@/lib/accelerator/assistant/portfolio-assistant";
import { hasPortalAssistantProviderConfigured } from "@/lib/portal-ai/core/text-completion";
import { PortalRuntimeAssistantError } from "@/lib/portal-ai/runtime/errors";

export {
  buildAcceleratorPortfolioPacketContext,
  readAcceleratorPortfolioAssistantMessages,
  runAcceleratorPortfolioAssistant,
};

export type {
  AcceleratorPortfolioAssistantConnectionSuggestion,
  AcceleratorPortfolioAssistantMessage,
  AcceleratorPortfolioAssistantRequestBody,
  AcceleratorPortfolioAssistantResult,
  AcceleratorPortfolioAssistantSourceSummary,
};

export type AcceleratorPortalRuntimeAssistantArgs = Parameters<typeof runAcceleratorPortfolioAssistant>[0] & {
  publishedSnapshot?: unknown;
};

function buildAcceleratorRuntimeMetadata(args: AcceleratorPortalRuntimeAssistantArgs) {
  if (!args.publishedSnapshot) {
    return args.metadata;
  }

  const discordAgentConfig = resolveAcceleratorDiscordAgentConfig(args.publishedSnapshot);
  return {
    ...args.metadata,
    discordAgent: {
      enabled: discordAgentConfig.enabled,
      replyMode: discordAgentConfig.replyMode,
      allowedChannelCount: discordAgentConfig.channelIds.length,
      capabilities: discordAgentConfig.capabilities,
    },
  };
}

export async function runAcceleratorPortalRuntimeAssistant(args: AcceleratorPortalRuntimeAssistantArgs) {
  if (!hasPortalAssistantProviderConfigured()) {
    throw new PortalRuntimeAssistantError({
      code: "assistant_not_configured",
      message: "Portal assistant is not configured.",
      status: 503,
    });
  }

  return runAcceleratorPortfolioAssistant({
    ...args,
    metadata: buildAcceleratorRuntimeMetadata(args),
  });
}
