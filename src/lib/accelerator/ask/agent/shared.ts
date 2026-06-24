import type { AiProvider } from "@/lib/ai/types";
import type {
  AskAnswerBlock,
  AskAnswerStatus,
  AskConfidenceLabel,
} from "../types";
export { buildAgentActions } from "./shared-actions";

export function askModelByProvider() {
  return {
    openai: process.env.OPENAI_ACCELERATOR_ASK_MODEL || process.env.OPENAI_DEFAULT_MODEL || "gpt-4o-mini",
    anthropic: process.env.ANTHROPIC_ACCELERATOR_ASK_MODEL || process.env.ANTHROPIC_DEFAULT_MODEL || "claude-sonnet-4-20250514",
  } as const;
}

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function uniqueById<T extends { id: string }>(items: readonly T[]) {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    if (!item || seen.has(item.id)) continue;
    seen.add(item.id);
    result.push(item);
  }
  return result;
}

export function normalizeStatus(value: unknown): AskAnswerStatus {
  return value === "supported" || value === "warning" || value === "unsupported"
    ? value
    : "unsupported";
}

export function normalizeConfidence(value: unknown, fallbackStatus: AskAnswerStatus): AskConfidenceLabel {
  if (value === "high" || value === "medium" || value === "low") {
    return value;
  }
  if (fallbackStatus === "supported") return "medium";
  return "low";
}

export function confidenceScore(label: AskConfidenceLabel) {
  switch (label) {
    case "high":
      return 0.88;
    case "medium":
      return 0.64;
    default:
      return 0.32;
  }
}

export function truncateQuestion(value: string) {
  return value.trim().slice(0, 96) || "Ask";
}

export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function buildFreshness(generatedAt: string | null) {
  if (!generatedAt) {
    return {
      generatedAt: null,
      label: "Freshness unknown",
      warning: "The operator snapshot does not expose a generated timestamp yet.",
    };
  }

  const generatedTime = Date.parse(generatedAt);
  if (!Number.isFinite(generatedTime)) {
    return {
      generatedAt,
      label: "Freshness unknown",
      warning: "The operator snapshot timestamp could not be parsed.",
    };
  }

  const ageHours = Math.max(0, Math.round((Date.now() - generatedTime) / (1000 * 60 * 60)));
  if (ageHours >= 72) {
    return {
      generatedAt,
      label: `Snapshot ${ageHours}h old`,
      warning: "Results are based on a stale operator snapshot and should be verified before actioning.",
    };
  }

  return {
    generatedAt,
    label: ageHours < 1 ? "Snapshot refreshed within the hour" : `Snapshot ${ageHours}h old`,
    warning: null,
  };
}

export function policyFailureReason(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (/disabled for this tenant/i.test(message)) {
    return "AI-assisted Ask is disabled for this tenant, so the reviewed agent cannot synthesize this question beyond the curated deterministic registry yet.";
  }
  if (/budget has been exhausted/i.test(message)) {
    return "AI-assisted Ask is temporarily unavailable because this tenant's monthly AI budget has been exhausted.";
  }
  return null;
}

export function ensureMinimumParagraphs(args: {
  blocks: AskAnswerBlock[];
  fallbackText: string;
}) {
  while (args.blocks.length < 2) {
    args.blocks.push({
      kind: "paragraph",
      text: args.fallbackText,
      citationIds: [],
    });
  }
  return args.blocks;
}

export function formatStepDetail(args: {
  provider?: AiProvider | null;
  model?: string | null;
  extra?: string | null;
}) {
  const parts = [
    args.provider && args.model ? `${args.provider}:${args.model}` : null,
    args.extra ?? null,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : null;
}
