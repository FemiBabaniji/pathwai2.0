import { generateTextCompletion } from "@/lib/ai/client";
import type { AiMessage, AiProvider } from "@/lib/ai/types";
import type { PortalAssistantMessage } from "@/lib/portal-ai/core/messages";

export type PortalTextAssistantCompletion = {
  answer: string;
  provider: AiProvider;
  model: string;
};

export function hasPortalAssistantProviderConfigured() {
  return Boolean(process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY);
}

export async function runPortalAssistantTextCompletion(args: {
  tenantId: string | null;
  purpose: string;
  systemPrompt: string;
  messages: ReadonlyArray<PortalAssistantMessage>;
  temperature?: number;
  maxTokens?: number;
  preferredProviders?: AiProvider[];
  modelByProvider?: Partial<Record<AiProvider, string>>;
  metadata?: Record<string, unknown>;
}) : Promise<PortalTextAssistantCompletion> {
  const completion = await generateTextCompletion({
    tenantId: args.tenantId,
    purpose: args.purpose,
    temperature: args.temperature ?? 0.2,
    maxTokens: args.maxTokens ?? 420,
    preferredProviders: args.preferredProviders ?? ["openai", "anthropic"],
    modelByProvider: args.modelByProvider,
    metadata: args.metadata,
    systemPrompt: args.systemPrompt,
    messages: args.messages.map((message) => ({
      role: message.role,
      content: message.content,
    })) satisfies AiMessage[],
  });

  return {
    answer: completion.text,
    provider: completion.provider,
    model: completion.model,
  };
}
