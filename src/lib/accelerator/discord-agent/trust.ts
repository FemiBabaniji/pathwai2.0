import { resolvePortfolioCanonicalFieldPolicyRule } from "@/lib/accelerator/trust-policy/field-policy";
import type { AcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/types";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import type { DiscordMemberProfileResolution } from "@/lib/accelerator/discord-agent/resolve-member-profile";
import type { DiscordAgentScope } from "@/lib/accelerator/discord-agent/prompt";

export type DiscordTrustDecision = {
  allowed: boolean;
  fallbackReply: string | null;
  reasons: string[];
  blockedFields: string[];
};

export type DiscordDisclosureFilterResult = {
  answer: string;
  redactions: string[];
};

function normalizePrompt(value: string) {
  return value.toLowerCase();
}

function detectDisclosureRequestFields(prompt: string) {
  const normalized = normalizePrompt(prompt);
  const fields: string[] = [];

  const requestsEmail = /\b(email|e-mail|contact info|contact information|reach them)\b/.test(normalized);
  const requestsPhone = /\b(phone|number|text|call|whatsapp|cell)\b/.test(normalized);
  const requestsSchedule = /\b(schedule|calendar|calendly|booking link|book time|meeting link)\b/.test(normalized);

  if (requestsEmail) {
    fields.push("contact.email");
  }

  if (requestsPhone) {
    fields.push("contact.phone");
  }

  if (requestsSchedule) {
    fields.push("contact.scheduleUrl");
  }

  return fields.filter((field, index, items) => items.indexOf(field) === index);
}

function buildIdentityFallbackReply(args: {
  config: AcceleratorDiscordAgentConfig;
  startupName: string;
}) {
  const explicitPrompt = `Try asking: "What should ${args.startupName} focus on next?"`;
  return args.config.promptOverrides.escalationCopy
    ?? `I can help with the founder linked to this portal, but self-style questions need a clearer profile reference or a mapped Discord identity. ${explicitPrompt}`;
}

function buildSensitiveDisclosureReply() {
  return "I can't share private contact or scheduling details here. I can still summarize the founder or startup using published profile information.";
}

function buildOtherProfileFallbackReply(args: {
  startupName: string;
}) {
  return `I can only answer about ${args.startupName} in this Discord flow right now. Broader cross-founder lookups land in a later release.`;
}

export function evaluateDiscordReadTrust(args: {
  prompt: string;
  config: AcceleratorDiscordAgentConfig;
  resolution: DiscordMemberProfileResolution;
  scope: DiscordAgentScope;
}) : DiscordTrustDecision {
  const blockedFields = detectDisclosureRequestFields(args.prompt).filter((field) => {
    const rule = resolvePortfolioCanonicalFieldPolicyRule(field);
    return rule.containsSensitiveData || rule.tenantDiscoverySafety === "never_discoverable";
  });

  if (blockedFields.length > 0) {
    return {
      allowed: false,
      fallbackReply: buildSensitiveDisclosureReply(),
      reasons: ["sensitive_disclosure_requested"],
      blockedFields,
    };
  }

  if (args.resolution.referencesOtherProfile && args.scope !== "general_directory_question") {
    return {
      allowed: false,
      fallbackReply: buildOtherProfileFallbackReply({
        startupName: args.resolution.currentProfile.startupName ?? "the current founder",
      }),
      reasons: ["other_profile_reference_not_supported"],
      blockedFields: [],
    };
  }

  if (args.resolution.queryMode === "self_specific") {
    const hasStrongEnoughIdentity = args.resolution.confidence === "high"
      || args.resolution.explicitCurrentProfileReference
      || (
        !args.config.requireExplicitProfileForSelfQueries
        && args.resolution.confidence === "low"
      );

    if (!hasStrongEnoughIdentity) {
      return {
        allowed: false,
        fallbackReply: buildIdentityFallbackReply({
          config: args.config,
          startupName: args.resolution.currentProfile.startupName ?? "this startup",
        }),
        reasons: [
          args.resolution.ambiguous
            ? "self_query_identity_ambiguous"
            : "self_query_identity_too_weak",
        ],
        blockedFields: [],
      };
    }
  }

  return {
    allowed: true,
    fallbackReply: null,
    reasons: [],
    blockedFields: [],
  };
}

export function filterDiscordAnswerDisclosure(args: {
  answer: string;
  dataPack: AcceleratorDataPack;
}) : DiscordDisclosureFilterResult {
  let answer = args.answer;
  const redactions: string[] = [];

  const sensitiveValues = [
    {
      key: "contact.email",
      value: args.dataPack.founder.email,
    },
    {
      key: "contact.phone",
      value: args.dataPack.founder.phone,
    },
  ].filter((entry): entry is { key: string; value: string } => typeof entry.value === "string" && entry.value.trim().length > 0);

  for (const entry of sensitiveValues) {
    if (answer.includes(entry.value)) {
      answer = answer.split(entry.value).join("[redacted]");
      redactions.push(entry.key);
    }
  }

  const schedulePattern = /\bhttps?:\/\/(?:www\.)?(?:calendly\.com|cal\.com|savvycal\.com)\/\S+/gi;
  if (schedulePattern.test(answer)) {
    answer = answer.replace(schedulePattern, "[redacted]");
    redactions.push("contact.scheduleUrl");
  }

  return {
    answer,
    redactions: redactions.filter((value, index, items) => items.indexOf(value) === index),
  };
}
