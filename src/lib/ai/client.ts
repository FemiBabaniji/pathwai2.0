import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { recordAiInteraction } from "./audit";
import { calculateAiUsageCost, evaluateAiBudget, loadTenantAiPolicy, loadTenantMonthToDateAiSpend } from "./cost-tracker";
import { buildGuardedSystemPrompt, extractFirstJsonObject, guardAiMessages } from "./guardrails";
import type {
  AiBudgetState,
  AiCompletionRequest,
  AiCompletionResult,
  AiJsonCompletionResult,
  AiProvider,
  AiToolCompletionResult,
  AiUsage,
} from "./types";

type ProviderAttemptResult = {
  provider: AiProvider;
  model: string;
  text: string;
  usage: AiUsage;
};

class AiPolicyError extends Error {
  readonly budget: AiBudgetState;

  constructor(message: string, budget: AiBudgetState) {
    super(message);
    this.name = "AiPolicyError";
    this.budget = budget;
  }
}

let openAiClient: OpenAI | null = null;
let anthropicClient: Anthropic | null = null;

export function isAiAbortError(error: unknown) {
  return error instanceof Error
    && (error.name === "AbortError" || error.name === "APIUserAbortError");
}

export function getOpenAiClient() {
  if (!process.env.OPENAI_API_KEY) return null;
  if (!openAiClient) {
    openAiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openAiClient;
}

function getAnthropicClient() {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  if (!anthropicClient) {
    anthropicClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return anthropicClient;
}

function extractAnthropicText(response: {
  content?: Array<{ type?: string; text?: string }>;
}) {
  return (response.content ?? [])
    .filter((block): block is { type: string; text: string } => block.type === "text" && typeof block.text === "string")
    .map((block) => block.text)
    .join("")
    .trim();
}

function resolveOpenAiText(response: {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  usage?: {
    prompt_tokens?: number | null;
    completion_tokens?: number | null;
  };
}, model: string) {
  const text = response.choices?.[0]?.message?.content?.trim() ?? "";
  const usage = calculateAiUsageCost({
    provider: "openai",
    model,
    tokensIn: response.usage?.prompt_tokens ?? 0,
    tokensOut: response.usage?.completion_tokens ?? 0,
  });

  return {
    text,
    usage,
  };
}

function resolveAnthropicUsage(response: {
  usage?: {
    input_tokens?: number | null;
    output_tokens?: number | null;
  };
}, model: string) {
  return calculateAiUsageCost({
    provider: "anthropic",
    model,
    tokensIn: response.usage?.input_tokens ?? 0,
    tokensOut: response.usage?.output_tokens ?? 0,
  });
}

function defaultModelForProvider(provider: AiProvider) {
  if (provider === "openai") {
    return process.env.OPENAI_DEFAULT_MODEL || "gpt-4o-mini";
  }
  return process.env.ANTHROPIC_DEFAULT_MODEL || "claude-sonnet-4-20250514";
}

function resolveProviderOrder(request: AiCompletionRequest) {
  const requestedOrder: AiProvider[] = request.preferredProviders?.length
    ? request.preferredProviders
    : ["openai", "anthropic"];

  return requestedOrder.filter((provider, index, values) => values.indexOf(provider) === index);
}

async function enforcePolicy(request: AiCompletionRequest) {
  const [policy, currentSpendUsd] = await Promise.all([
    loadTenantAiPolicy(request.tenantId),
    loadTenantMonthToDateAiSpend(request.tenantId),
  ]);
  const budget = evaluateAiBudget({
    policy,
    currentSpendUsd,
  });

  if (budget.allowed) {
    return budget;
  }

  await recordAiInteraction({
    tenantId: request.tenantId,
    provider: null,
    model: null,
    purpose: request.purpose,
    status: budget.reason === "opt_out" ? "blocked_opt_out" : "blocked_budget",
    tokensIn: 0,
    tokensOut: 0,
    costUsd: 0,
    budgetLimitUsd: budget.monthlyBudgetUsd,
    budgetSpendBeforeUsd: budget.currentSpendUsd,
    budgetSpendAfterUsd: budget.projectedSpendUsd,
    softAlertTriggered: false,
    errorMessage: budget.reason === "opt_out"
      ? "Tenant AI features are disabled."
      : "Tenant monthly AI budget has been exhausted.",
    metadata: request.metadata ?? null,
  });

  if (budget.reason === "opt_out") {
    throw new AiPolicyError("AI features are disabled for this tenant.", budget);
  }
  throw new AiPolicyError("Tenant monthly AI budget has been exhausted.", budget);
}

async function attemptOpenAi(request: AiCompletionRequest, model: string): Promise<ProviderAttemptResult> {
  const client = getOpenAiClient();
  if (!client) {
    throw new Error("OpenAI API key is not configured.");
  }

  const messages = guardAiMessages(request.messages);
  const response = await client.chat.completions.create({
    model,
    temperature: request.temperature,
    response_format: request.responseFormat === "json_object" ? { type: "json_object" } : undefined,
    messages: [
      {
        role: "system",
        content: buildGuardedSystemPrompt(request.systemPrompt),
      },
      ...messages.map((message) => ({
        role: message.role,
        content: message.content,
      })),
    ],
    tools: request.tool
      ? [{
          type: "function",
          function: {
            name: request.tool.name,
            description: request.tool.description,
            parameters: request.tool.parameters,
          },
        }]
      : undefined,
    tool_choice: request.tool
      ? {
          type: "function",
          function: { name: request.tool.name },
        }
      : undefined,
  }, {
    signal: request.signal,
  });

  if (request.tool) {
    const toolCall = response.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall || toolCall.type !== "function") {
      throw new Error("OpenAI tool call did not return arguments.");
    }

    return {
      provider: "openai",
      model,
      text: toolCall.function.arguments,
      usage: calculateAiUsageCost({
        provider: "openai",
        model,
        tokensIn: response.usage?.prompt_tokens ?? 0,
        tokensOut: response.usage?.completion_tokens ?? 0,
      }),
    };
  }

  const resolved = resolveOpenAiText(response, model);
  return {
    provider: "openai",
    model,
    text: resolved.text,
    usage: resolved.usage,
  };
}

async function attemptAnthropic(request: AiCompletionRequest, model: string): Promise<ProviderAttemptResult> {
  if (request.tool) {
    throw new Error("Anthropic tool execution is not configured for this request.");
  }

  const client = getAnthropicClient();
  if (!client) {
    throw new Error("Anthropic API key is not configured.");
  }

  const messages = guardAiMessages(request.messages);
  const response = await client.messages.create({
    model,
    max_tokens: request.maxTokens ?? 2048,
    temperature: request.temperature,
    system: buildGuardedSystemPrompt(request.systemPrompt),
    messages: messages.map((message) => ({
      role: message.role,
      content: message.content,
    })),
  }, {
    signal: request.signal,
  });

  return {
    provider: "anthropic",
    model,
    text: extractAnthropicText(response),
    usage: resolveAnthropicUsage(response, model),
  };
}

async function runProviderAttempt(request: AiCompletionRequest, provider: AiProvider) {
  const model = request.modelByProvider?.[provider] || defaultModelForProvider(provider);
  if (provider === "openai") {
    return attemptOpenAi(request, model);
  }
  return attemptAnthropic(request, model);
}

async function finalizeAttempt(args: {
  request: AiCompletionRequest;
  result: ProviderAttemptResult;
  preflightBudget: AiBudgetState;
}): Promise<AiCompletionResult> {
  const budget = {
    ...args.preflightBudget,
    projectedSpendUsd: Math.round((args.preflightBudget.currentSpendUsd + args.result.usage.costUsd) * 1_000_000) / 1_000_000,
  };
  budget.softAlertTriggered = budget.softLimitUsd !== null
    && budget.projectedSpendUsd >= budget.softLimitUsd
    && budget.currentSpendUsd < budget.softLimitUsd;
  budget.hardLimitReached = budget.monthlyBudgetUsd !== null && budget.projectedSpendUsd >= budget.monthlyBudgetUsd;

  const auditId = await recordAiInteraction({
    tenantId: args.request.tenantId,
    provider: args.result.provider,
    model: args.result.model,
    purpose: args.request.purpose,
    status: "succeeded",
    tokensIn: args.result.usage.tokensIn,
    tokensOut: args.result.usage.tokensOut,
    costUsd: args.result.usage.costUsd,
    budgetLimitUsd: budget.monthlyBudgetUsd,
    budgetSpendBeforeUsd: budget.currentSpendUsd,
    budgetSpendAfterUsd: budget.projectedSpendUsd,
    softAlertTriggered: budget.softAlertTriggered,
    metadata: args.request.metadata ?? null,
  });

  return {
    auditId,
    provider: args.result.provider,
    model: args.result.model,
    text: args.result.text,
    usage: args.result.usage,
    budget,
  };
}

export async function generateTextCompletion(request: AiCompletionRequest): Promise<AiCompletionResult> {
  const preflightBudget = await enforcePolicy(request);
  const providers = resolveProviderOrder(request);
  if (providers.length === 0) {
    throw new Error("No AI provider is configured.");
  }

  let lastError: unknown = null;

  for (const provider of providers) {
    try {
      const result = await runProviderAttempt(request, provider);
      return finalizeAttempt({
        request,
        result,
        preflightBudget,
      });
    } catch (error) {
      if (isAiAbortError(error)) {
        throw error;
      }
      lastError = error;
      const model = request.modelByProvider?.[provider] || defaultModelForProvider(provider);
      await recordAiInteraction({
        tenantId: request.tenantId,
        provider,
        model,
        purpose: request.purpose,
        status: "failed",
        tokensIn: 0,
        tokensOut: 0,
        costUsd: 0,
        budgetLimitUsd: preflightBudget.monthlyBudgetUsd,
        budgetSpendBeforeUsd: preflightBudget.currentSpendUsd,
        budgetSpendAfterUsd: preflightBudget.currentSpendUsd,
        softAlertTriggered: false,
        errorMessage: error instanceof Error ? error.message : "Unknown AI provider failure",
        metadata: request.metadata ?? null,
      });
    }
  }

  if (lastError instanceof AiPolicyError) {
    throw lastError;
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("All configured AI providers failed.");
}

export async function generateJsonCompletion<TValue>(request: AiCompletionRequest): Promise<AiJsonCompletionResult<TValue>> {
  const result = await generateTextCompletion({
    ...request,
    responseFormat: request.responseFormat ?? "json_object",
  });

  return {
    ...result,
    value: extractFirstJsonObject(result.text) as TValue,
  };
}

export async function generateToolCompletion<TValue>(request: AiCompletionRequest): Promise<AiToolCompletionResult<TValue>> {
  if (!request.tool) {
    throw new Error("Tool definition is required for generateToolCompletion.");
  }

  const result = await generateTextCompletion(request);
  return {
    ...result,
    value: extractFirstJsonObject(result.text) as TValue,
  };
}
