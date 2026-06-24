export type AiProvider = "openai" | "anthropic";

export type AiAuditStatus =
  | "succeeded"
  | "failed"
  | "blocked_opt_out"
  | "blocked_budget";

export type AiMessage = {
  role: "user" | "assistant";
  content: string;
  trust?: "trusted" | "untrusted";
};

export type AiToolDefinition = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
};

export type AiTenantPolicy = {
  enabled: boolean;
  monthlyBudgetUsd: number | null;
  softAlertThreshold: number;
};

export type AiBudgetState = {
  enabled: boolean;
  allowed: boolean;
  reason: "opt_out" | "budget_exceeded" | null;
  monthlyBudgetUsd: number | null;
  softLimitUsd: number | null;
  currentSpendUsd: number;
  projectedSpendUsd: number;
  softAlertTriggered: boolean;
  hardLimitReached: boolean;
};

export type AiUsage = {
  tokensIn: number;
  tokensOut: number;
  totalTokens: number;
  costUsd: number;
};

export type AiInteractionRecordInput = {
  tenantId: string | null;
  provider: AiProvider | null;
  model: string | null;
  purpose: string;
  status: AiAuditStatus;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  budgetLimitUsd: number | null;
  budgetSpendBeforeUsd: number;
  budgetSpendAfterUsd: number;
  softAlertTriggered: boolean;
  errorMessage?: string | null;
  metadata?: Record<string, unknown> | null;
};

export type AiCompletionRequest = {
  tenantId: string | null;
  purpose: string;
  systemPrompt?: string;
  messages: AiMessage[];
  preferredProviders?: AiProvider[];
  modelByProvider?: Partial<Record<AiProvider, string>>;
  temperature?: number;
  maxTokens?: number;
  responseFormat?: "text" | "json_object";
  tool?: AiToolDefinition | null;
  metadata?: Record<string, unknown>;
  signal?: AbortSignal;
};

export type AiCompletionResult = {
  auditId: string | null;
  provider: AiProvider;
  model: string;
  text: string;
  usage: AiUsage;
  budget: AiBudgetState;
};

export type AiJsonCompletionResult<TValue> = AiCompletionResult & {
  value: TValue;
};

export type AiToolCompletionResult<TValue> = AiCompletionResult & {
  value: TValue;
};
