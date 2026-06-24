import {
  DEFAULT_ACCELERATOR_DISCORD_AGENT_ALLOWED_UPDATE_PURPOSES,
} from "./defaults";
import type {
  AcceleratorDiscordAgentConfig,
  AcceleratorDiscordAgentIdentityResolution,
  AcceleratorDiscordAgentPromptOverrides,
  AcceleratorDiscordAgentReplyMode,
  AcceleratorDiscordAgentTrustPolicy,
  AcceleratorDiscordAgentUpdateRequestSettings,
} from "./types";
import type { PortfolioFounderRequestPurpose } from "@/lib/accelerator/portfolio/schema";

type JsonRecord = Record<string, unknown>;

export function asRecord(value: unknown): JsonRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : null;
}

export function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function readBoolean(value: unknown, fallback: boolean) {
  return typeof value === "boolean" ? value : fallback;
}

export function readReplyMode(
  value: unknown,
  fallback: AcceleratorDiscordAgentReplyMode,
): AcceleratorDiscordAgentReplyMode {
  switch (value) {
    case "mention":
    case "slash_command":
    case "mention_and_slash":
      return value;
    default:
      return fallback;
  }
}

export function readVisibilityScope(
  value: unknown,
  fallback: AcceleratorDiscordAgentUpdateRequestSettings["defaultVisibilityScope"],
): AcceleratorDiscordAgentUpdateRequestSettings["defaultVisibilityScope"] {
  switch (value) {
    case "private_to_pathwai":
    case "ai_only":
    case "publishable_to_portal":
      return value;
    default:
      return fallback;
  }
}

export function readStringList(value: unknown, fallback: readonly string[]) {
  if (!Array.isArray(value)) return [...fallback];

  const deduped = value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry))
    .filter((entry, index, items) => items.indexOf(entry) === index);

  return deduped.length > 0 ? deduped : [...fallback];
}

function readStringMap(value: unknown) {
  const record = asRecord(value);
  if (!record) return {};

  return Object.fromEntries(
    Object.entries(record)
      .map(([key, entry]) => [readString(key), readString(entry)] as const)
      .filter((entry): entry is [string, string] => Boolean(entry[0] && entry[1])),
  );
}

function readAllowedPurposes(
  value: unknown,
  fallback: readonly AcceleratorDiscordAgentConfig["updateRequests"]["allowedPurposes"][number][],
): AcceleratorDiscordAgentConfig["updateRequests"]["allowedPurposes"] {
  if (!Array.isArray(value)) return [...fallback];

  const allowed = new Set<string>([
    ...DEFAULT_ACCELERATOR_DISCORD_AGENT_ALLOWED_UPDATE_PURPOSES,
    "proposal_review",
  ]);

  const purposes = value
    .map((entry) => readString(entry))
    .filter((entry): entry is PortfolioFounderRequestPurpose => Boolean(entry && allowed.has(entry)))
    .filter((entry, index, items) => items.indexOf(entry) === index);

  return purposes.length > 0 ? purposes : [...fallback];
}

export function normalizeIdentityResolution(
  value: unknown,
  defaults: AcceleratorDiscordAgentIdentityResolution,
): AcceleratorDiscordAgentIdentityResolution {
  const record = asRecord(value);
  return {
    allowPortalSlugLookup: readBoolean(record?.allowPortalSlugLookup, defaults.allowPortalSlugLookup),
    allowFounderNameMatch: readBoolean(record?.allowFounderNameMatch, defaults.allowFounderNameMatch),
    allowStartupNameMatch: readBoolean(record?.allowStartupNameMatch, defaults.allowStartupNameMatch),
    discordUserPortalMap: readStringMap(record?.discordUserPortalMap),
  };
}

export function normalizeTrustPolicy(
  value: unknown,
  defaults: AcceleratorDiscordAgentTrustPolicy,
): AcceleratorDiscordAgentTrustPolicy {
  const record = asRecord(value);
  return {
    audience: "tenant_member",
    usePublishedDataOnly: true,
    allowContactShare: false,
    allowScheduleShare: false,
    escalateAmbiguousIdentity: readBoolean(record?.escalateAmbiguousIdentity, defaults.escalateAmbiguousIdentity),
    escalateSensitiveRequests: readBoolean(record?.escalateSensitiveRequests, defaults.escalateSensitiveRequests),
  };
}

export function normalizeUpdateRequests(
  value: unknown,
  defaults: AcceleratorDiscordAgentUpdateRequestSettings,
): AcceleratorDiscordAgentUpdateRequestSettings {
  const record = asRecord(value);
  return {
    enabled: readBoolean(record?.enabled, defaults.enabled),
    allowedPurposes: readAllowedPurposes(record?.allowedPurposes, defaults.allowedPurposes),
    defaultVisibilityScope: readVisibilityScope(
      record?.defaultVisibilityScope,
      defaults.defaultVisibilityScope,
    ),
    requireFounderConfirmation: readBoolean(
      record?.requireFounderConfirmation,
      defaults.requireFounderConfirmation,
    ),
    requireOperatorReviewForSensitiveFields: readBoolean(
      record?.requireOperatorReviewForSensitiveFields,
      defaults.requireOperatorReviewForSensitiveFields,
    ),
  };
}

export function normalizePromptOverrides(
  value: unknown,
  defaults: AcceleratorDiscordAgentPromptOverrides,
): AcceleratorDiscordAgentPromptOverrides {
  const record = asRecord(value);
  return {
    persona: readString(record?.persona) ?? defaults.persona,
    answerStyle: readString(record?.answerStyle) ?? defaults.answerStyle,
    escalationCopy: readString(record?.escalationCopy) ?? defaults.escalationCopy,
  };
}
