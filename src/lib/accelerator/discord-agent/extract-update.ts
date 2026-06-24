import { generateJsonCompletion } from "@/lib/ai/client";
import {
  FOUNDER_WIDGET_DRAFT_KEYS,
  summarizeFounderWidgetLabel,
  type FounderEditableWidgetId,
  type FounderProfileDraft,
} from "@/lib/accelerator/founder-profile-draft";
import type { PortfolioContextVisibilityScope } from "@/lib/accelerator/portfolio/schema";

type DraftKey = keyof FounderProfileDraft;
type StringDraftKey = Exclude<DraftKey, "founderExperience" | "founderEducation">;

const LIST_DRAFT_KEYS = new Set<StringDraftKey>([
  "startupIndustries",
  "strengths",
  "growthAreas",
  "openToSelections",
  "supportAreas",
  "supportQuestions",
  "mentorExpertise",
  "qualitiesSought",
  "personalDevelopmentGoals",
  "programGoals",
  "programMilestones",
]);

const SUPPORTED_DRAFT_KEYS: readonly StringDraftKey[] = [
  "founderRole",
  "founderLocation",
  "founderBio",
  "startupStage",
  "revenueStatus",
  "startupOneLiner",
  "startupBusinessModel",
  "startupIndustries",
  "strengths",
  "growthAreas",
  "openToSelections",
  "supportAreas",
  "supportQuestions",
  "mentorExpertise",
  "qualitiesSought",
  "qualitiesContext",
  "personalDevelopmentGoals",
  "programGoals",
  "programMilestones",
] as const;

const FORBIDDEN_DRAFT_KEYS = new Set<StringDraftKey>([
  "founderName",
  "founderImageUrl",
  "founderPhone",
  "founderLink",
  "founderEmail",
  "startupName",
  "startupWebsite",
  "startupLinkedin",
  "startupInstagram",
  "startupTwitter",
  "pitchSummary",
  "scheduleUrl",
]);

const ACKNOWLEDGEMENT_PATTERNS = [
  /^ok(?:ay)?[.!]*$/i,
  /^thanks?[.!]*$/i,
  /^got it[.!]*$/i,
  /^sounds good[.!]*$/i,
  /^will do[.!]*$/i,
  /^done[.!]*$/i,
  /^received[.!]*$/i,
  /^[\p{Emoji_Presentation}\p{Extended_Pictographic}\s]+$/u,
] as const;

const WIDGET_PRIORITY: readonly FounderEditableWidgetId[] = [
  "venture_summary",
  "open_to",
  "program_goals",
  "metric_strip",
  "founder_snapshot",
  "founder_identity",
  "contact",
] as const;

const DRAFT_KEY_LABELS: Record<StringDraftKey, string> = {
  founderName: "founder name",
  founderRole: "founder role",
  founderLocation: "founder location",
  founderImageUrl: "founder image",
  founderIdentityGradientKey: "identity fill",
  founderPhone: "founder phone",
  founderLink: "founder link",
  founderEmail: "founder email",
  founderBio: "founder bio",
  startupName: "startup name",
  startupLogoUrl: "startup logo",
  startupStage: "startup stage",
  revenueStatus: "revenue status",
  startupOneLiner: "startup one-liner",
  startupWebsite: "startup website",
  startupBusinessModel: "business model",
  startupIndustries: "industries",
  startupLinkedin: "startup LinkedIn",
  startupInstagram: "startup Instagram",
  startupTwitter: "startup Twitter",
  pitchSummary: "pitch summary",
  strengths: "strengths",
  growthAreas: "growth areas",
  openToSelections: "open to",
  supportAreas: "support areas",
  supportQuestions: "support questions",
  mentorExpertise: "mentor expertise",
  qualitiesSought: "qualities sought",
  qualitiesContext: "qualities context",
  personalDevelopmentGoals: "personal development goals",
  programGoals: "program goals",
  programMilestones: "program milestones",
  scheduleUrl: "schedule URL",
};

export type DiscordReplyExtractionContext = {
  campaignPurpose: string | null;
  targetWidgetId: FounderEditableWidgetId | null;
  subject: string | null;
  rationale: string | null;
  founderName: string | null;
  startupName: string | null;
};

export type DiscordCampaignReplyClassification = {
  outcome: "structured_update" | "clarification_required" | "unsupported";
  reason: string;
  suggestedWidgetId: FounderEditableWidgetId | null;
  visibilityScope: PortfolioContextVisibilityScope;
};

export type DiscordFounderUpdateExtraction = {
  summary: string;
  primaryWidgetId: FounderEditableWidgetId | null;
  widgetIds: readonly FounderEditableWidgetId[];
  visibilityScope: PortfolioContextVisibilityScope;
  updates: Partial<FounderProfileDraft>;
  blockedDraftKeys: readonly DraftKey[];
  clarificationPrompt: string | null;
};

type AiClassificationResult = {
  outcome?: unknown;
  reason?: unknown;
  suggestedWidgetId?: unknown;
  visibilityScope?: unknown;
};

type AiExtractionResult = {
  summary?: unknown;
  primaryWidgetId?: unknown;
  visibilityScope?: unknown;
  updates?: unknown;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function normalizeLabel(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function unique<T>(values: readonly T[]) {
  return [...new Set(values)];
}

function listToLines(value: string[]) {
  return unique(
    value
      .map((entry) => entry.trim())
      .filter(Boolean),
  ).join("\n");
}

function splitListValue(value: string) {
  return unique(
    value
      .split(/\r?\n|[,;]+/g)
      .map((entry) => entry.replace(/^[-*•]\s*/, "").trim())
      .filter(Boolean),
  );
}

function isFounderEditableWidgetId(value: unknown): value is FounderEditableWidgetId {
  return value === "founder_identity"
    || value === "metric_strip"
    || value === "founder_snapshot"
    || value === "venture_summary"
    || value === "program_goals"
    || value === "open_to"
    || value === "contact";
}

function hasAiProviderConfigured() {
  return Boolean(process.env.OPENAI_API_KEY || process.env.ANTHROPIC_API_KEY);
}

function defaultVisibilityScope(): PortfolioContextVisibilityScope {
  return "publishable_to_portal";
}

function buildClarificationPrompt(targetWidgetId: FounderEditableWidgetId | null) {
  const widgetLabel = targetWidgetId
    ? summarizeFounderWidgetLabel(targetWidgetId).toLowerCase()
    : "your founder profile";

  if (targetWidgetId === "open_to") {
    return "Reply with the introductions, support, or mentor help you want right now. A short format like `Who I want to meet:` or `Support I need now:` works well.";
  }

  if (targetWidgetId === "program_goals") {
    return "Reply with the concrete goal or milestone that changed. A short format like `Goal:` and `Milestone:` works well.";
  }

  if (targetWidgetId === "venture_summary") {
    return "Reply with the startup update you want captured. A short format like `What changed in the story:` or `New traction signal:` works well.";
  }

  return `Reply with the specific update you want captured for ${widgetLabel}. Labeled lines like \`Goal:\`, \`Milestone:\`, or \`Who I want to meet:\` work best.`;
}

function extractStructuredLines(text: string) {
  return text
    .split(/\r?\n/g)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((raw) => {
      const bulletless = raw.replace(/^[-*•]\s*/, "").trim();
      const separatorIndex = bulletless.indexOf(":");
      if (separatorIndex === -1) {
        return {
          raw: bulletless,
          label: null,
          value: bulletless,
        };
      }

      return {
        raw: bulletless,
        label: normalizeLabel(bulletless.slice(0, separatorIndex)),
        value: bulletless.slice(separatorIndex + 1).trim(),
      };
    });
}

function labelToDraftKey(label: string): StringDraftKey | null {
  if (label.includes("founder bio") || label === "bio" || label.includes("background")) return "founderBio";
  if (label === "role" || label === "title" || label.includes("founder role")) return "founderRole";
  if (label === "location" || label === "city" || label.includes("where are you based")) return "founderLocation";
  if (label === "round stage" || label === "stage" || label.includes("startup stage")) return "startupStage";
  if (label === "revenue" || label === "revenue status" || label === "mrr" || label === "arr") return "revenueStatus";
  if (label.includes("one liner") || label.includes("one liner") || label.includes("headline")) return "startupOneLiner";
  if (label.includes("what changed in the story") || label.includes("market story") || label === "what launched" || label === "positioning") return "startupOneLiner";
  if (label === "business model") return "startupBusinessModel";
  if (label === "industry" || label === "industries" || label === "market" || label === "customer segment") return "startupIndustries";
  if (label === "strengths") return "strengths";
  if (label === "growth areas" || label === "growth area" || label === "growing areas") return "growthAreas";
  if (label === "open to" || label === "current ask" || label === "current fundraising ask" || label === "who i want to meet" || label === "who should i meet") return "openToSelections";
  if (label === "support i need now" || label === "support areas" || label === "support needed" || label === "what i need help with" || label === "what i need") return "supportAreas";
  if (label === "questions" || label === "question" || label === "questions i want help with" || label === "what questions do you want help with") return "supportQuestions";
  if (label === "mentor expertise" || label === "expertise needed" || label === "what i need mentorship on") return "mentorExpertise";
  if (label === "ideal profile or company type" || label === "qualities sought" || label === "what kind of person is a fit" || label === "what a strong match looks like") return "qualitiesSought";
  if (label === "qualities context" || label === "what context someone should know before the intro" || label === "why this introduction matters now") return "qualitiesContext";
  if (label === "personal development goals" || label === "development goals" || label === "personal goals") return "personalDevelopmentGoals";
  if (label === "goal" || label === "goals" || label === "program goals") return "programGoals";
  if (label === "milestone" || label === "milestones" || label === "recent traction or proof point" || label === "customer revenue or usage milestone" || label === "new traction signal" || label === "early signal from the launch") return "programMilestones";
  if (label === "email") return "founderEmail";
  if (label === "phone") return "founderPhone";
  if (label === "schedule" || label === "calendar" || label === "schedule url") return "scheduleUrl";
  if (label === "website") return "startupWebsite";
  return null;
}

function inferNaturalLanguageUpdate(args: {
  text: string;
  targetWidgetId: FounderEditableWidgetId | null;
}) {
  const normalized = args.text.trim();
  if (!normalized) return {} as Partial<FounderProfileDraft>;

  if (args.targetWidgetId === "open_to") {
    if (/[?]/.test(normalized)) {
      return { supportQuestions: normalized };
    }

    if (/\b(help|support|feedback|advice)\b/i.test(normalized)) {
      return { supportAreas: normalized };
    }

    return { openToSelections: normalized };
  }

  if (args.targetWidgetId === "program_goals") {
    return { programGoals: normalized };
  }

  if (args.targetWidgetId === "venture_summary") {
    return { startupOneLiner: normalized };
  }

  if (args.targetWidgetId === "metric_strip") {
    if (/\b(pre[-\s]?seed|seed|series a|series b|pilot|beta)\b/i.test(normalized)) {
      return { startupStage: normalized };
    }

    if (/\$|\bmrr\b|\barr\b|\brevenue\b/i.test(normalized)) {
      return { revenueStatus: normalized };
    }
  }

  if (args.targetWidgetId === "founder_snapshot") {
    return { founderBio: normalized };
  }

  return {};
}

function normalizeDraftValue(key: StringDraftKey, value: unknown) {
  if (value == null) return null;

  if (LIST_DRAFT_KEYS.has(key)) {
    if (Array.isArray(value)) {
      const entries = value
        .map((entry) => readString(entry))
        .filter((entry): entry is string => Boolean(entry));
      return listToLines(entries);
    }

    if (typeof value === "string") {
      return listToLines(splitListValue(value));
    }

    return null;
  }

  return readString(value);
}

function normalizeExtractedUpdates(
  updates: Record<string, unknown>,
) {
  const normalized: Partial<Record<StringDraftKey, string>> = {};
  const blockedDraftKeys: DraftKey[] = [];

  for (const key of Object.keys(updates)) {
    if (!SUPPORTED_DRAFT_KEYS.includes(key as StringDraftKey) && !FORBIDDEN_DRAFT_KEYS.has(key as StringDraftKey)) {
      continue;
    }

    const typedKey = key as StringDraftKey;
    if (FORBIDDEN_DRAFT_KEYS.has(typedKey)) {
      blockedDraftKeys.push(typedKey);
      continue;
    }

    const normalizedValue = normalizeDraftValue(typedKey, updates[key]);
    if (normalizedValue === null) continue;
    if (normalizedValue.length === 0) continue;
    normalized[typedKey] = normalizedValue;
  }

  return {
    updates: normalized,
    blockedDraftKeys: unique(blockedDraftKeys),
  };
}

function resolveWidgetIdsFromDraftKeys(
  draftKeys: readonly DraftKey[],
) {
  const widgetIds = draftKeys.flatMap((draftKey) => (
    (Object.keys(FOUNDER_WIDGET_DRAFT_KEYS) as FounderEditableWidgetId[]).filter((widgetId) => (
      FOUNDER_WIDGET_DRAFT_KEYS[widgetId].includes(draftKey)
    ))
  ));

  const uniqueWidgetIds = unique(widgetIds);
  return WIDGET_PRIORITY.filter((widgetId) => uniqueWidgetIds.includes(widgetId));
}

function buildHeuristicClassification(args: {
  text: string;
  context: DiscordReplyExtractionContext;
}) : DiscordCampaignReplyClassification {
  const normalizedText = args.text.trim();
  const lower = normalizedText.toLowerCase();

  if (args.context.campaignPurpose === "portal_ready") {
    return {
      outcome: "unsupported",
      reason: "This reply is attached to a portal-ready notification, not an update request.",
      suggestedWidgetId: args.context.targetWidgetId,
      visibilityScope: defaultVisibilityScope(),
    };
  }

  if (normalizedText.length < 8 || ACKNOWLEDGEMENT_PATTERNS.some((pattern) => pattern.test(normalizedText))) {
    return {
      outcome: "clarification_required",
      reason: "The reply does not include enough update detail to create a structured proposal.",
      suggestedWidgetId: args.context.targetWidgetId,
      visibilityScope: defaultVisibilityScope(),
    };
  }

  const structuredLineCount = extractStructuredLines(normalizedText).filter((line) => line.label || line.raw.startsWith("-")).length;
  const looksLikeUpdate = structuredLineCount > 0
    || /\b(launched|hired|closed|pilot|customers?|revenue|fundraising|goal|milestone|need|looking for|intro|mentor|support|update)\b/i.test(lower);

  if (!looksLikeUpdate) {
    return {
      outcome: "clarification_required",
      reason: "The reply looks conversational, but it does not clearly describe a founder profile update yet.",
      suggestedWidgetId: args.context.targetWidgetId,
      visibilityScope: defaultVisibilityScope(),
    };
  }

  return {
    outcome: "structured_update",
    reason: "The reply contains enough founder-update detail to extract structured fields.",
    suggestedWidgetId: args.context.targetWidgetId,
    visibilityScope: defaultVisibilityScope(),
  };
}

async function maybeClassifyWithAi(args: {
  text: string;
  context: DiscordReplyExtractionContext;
}) {
  if (!hasAiProviderConfigured()) {
    return null;
  }

  try {
    const completion = await generateJsonCompletion<AiClassificationResult>({
      tenantId: null,
      purpose: "discord_agent_reply_classification",
      preferredProviders: ["openai", "anthropic"],
      modelByProvider: {
        openai: process.env.OPENAI_PORTAL_ASSISTANT_MODEL || "gpt-4o-mini",
      },
      maxTokens: 500,
      responseFormat: "json_object",
      systemPrompt: [
        "Classify whether a Discord founder reply should become a structured founder-profile update proposal.",
        "Return JSON only with keys: outcome, reason, suggestedWidgetId, visibilityScope.",
        "Allowed outcomes: structured_update, clarification_required, unsupported.",
        "Allowed visibilityScope values: publishable_to_portal, ai_only.",
        "Choose unsupported when the reply is not an update request response.",
        "Choose clarification_required when the reply is too vague to extract safely.",
      ].join(" "),
      messages: [
        {
          role: "user",
          content: JSON.stringify({
            campaignPurpose: args.context.campaignPurpose,
            targetWidgetId: args.context.targetWidgetId,
            subject: args.context.subject,
            rationale: args.context.rationale,
            text: args.text,
          }),
          trust: "untrusted",
        },
      ],
      metadata: {
        route: "/api/webhooks/discord",
        mode: "discord_reply_classification",
      },
    });

    const parsed = completion.value;
    if (!parsed) return null;

    const outcome = parsed.outcome === "structured_update"
      || parsed.outcome === "clarification_required"
      || parsed.outcome === "unsupported"
      ? parsed.outcome
      : null;
    if (!outcome) return null;

    return {
      outcome,
      reason: readString(parsed.reason) ?? "AI classified the Discord campaign reply.",
      suggestedWidgetId: isFounderEditableWidgetId(parsed.suggestedWidgetId)
        ? parsed.suggestedWidgetId
        : args.context.targetWidgetId,
      visibilityScope: parsed.visibilityScope === "ai_only"
        ? "ai_only"
        : defaultVisibilityScope(),
    } satisfies DiscordCampaignReplyClassification;
  } catch (error) {
    console.error("Discord reply classification failed:", error);
    return null;
  }
}

export async function classifyDiscordCampaignReply(args: {
  text: string;
  context: DiscordReplyExtractionContext;
}) : Promise<DiscordCampaignReplyClassification> {
  const aiClassification = await maybeClassifyWithAi(args);
  return aiClassification ?? buildHeuristicClassification(args);
}

function buildHeuristicExtraction(args: {
  text: string;
  context: DiscordReplyExtractionContext;
  classification: DiscordCampaignReplyClassification;
}) : DiscordFounderUpdateExtraction {
  const structuredLines = extractStructuredLines(args.text);
  const collected: Partial<Record<StringDraftKey, string[]>> = {};
  const blockedDraftKeys: DraftKey[] = [];

  for (const line of structuredLines) {
    if (!line.label) continue;
    const draftKey = labelToDraftKey(line.label);
    if (!draftKey) continue;

    if (FORBIDDEN_DRAFT_KEYS.has(draftKey)) {
      blockedDraftKeys.push(draftKey);
      continue;
    }

    if (!SUPPORTED_DRAFT_KEYS.includes(draftKey)) {
      continue;
    }

    const normalizedValue = normalizeDraftValue(draftKey, line.value);
    if (!normalizedValue) continue;

    const entries = LIST_DRAFT_KEYS.has(draftKey)
      ? splitListValue(normalizedValue)
      : [normalizedValue];
    collected[draftKey] = [...(collected[draftKey] ?? []), ...entries];
  }

  if (Object.keys(collected).length === 0) {
    const inferred = inferNaturalLanguageUpdate({
      text: args.text,
      targetWidgetId: args.classification.suggestedWidgetId ?? args.context.targetWidgetId,
    });
    const normalized = normalizeExtractedUpdates(inferred as Record<string, unknown>);
    const widgetIds = resolveWidgetIdsFromDraftKeys(
      Object.keys(normalized.updates) as DraftKey[],
    );

    return {
      summary: widgetIds.length > 0
        ? `${summarizeFounderWidgetLabel(widgetIds[0])} update extracted from Discord reply.`
        : "Founder update extracted from Discord reply.",
      primaryWidgetId: args.classification.suggestedWidgetId ?? widgetIds[0] ?? null,
      widgetIds,
      visibilityScope: args.classification.visibilityScope,
      updates: normalized.updates,
      blockedDraftKeys: normalized.blockedDraftKeys,
      clarificationPrompt: Object.keys(normalized.updates).length === 0
        ? buildClarificationPrompt(args.context.targetWidgetId)
        : null,
    };
  }

  const normalized = normalizeExtractedUpdates(
    Object.fromEntries(
      Object.entries(collected).map(([key, entries]) => [
        key,
        LIST_DRAFT_KEYS.has(key as DraftKey) ? listToLines(entries ?? []) : (entries ?? []).join("\n"),
      ]),
    ),
  );
  const widgetIds = resolveWidgetIdsFromDraftKeys(Object.keys(normalized.updates) as DraftKey[]);

  return {
    summary: widgetIds.length > 0
      ? `${summarizeFounderWidgetLabel(widgetIds[0])} update extracted from Discord reply.`
      : "Founder update extracted from Discord reply.",
    primaryWidgetId: args.classification.suggestedWidgetId ?? widgetIds[0] ?? null,
    widgetIds,
    visibilityScope: args.classification.visibilityScope,
    updates: normalized.updates,
    blockedDraftKeys: unique([...blockedDraftKeys, ...normalized.blockedDraftKeys]),
    clarificationPrompt: Object.keys(normalized.updates).length === 0
      ? buildClarificationPrompt(args.context.targetWidgetId)
      : null,
  };
}

async function maybeExtractWithAi(args: {
  text: string;
  context: DiscordReplyExtractionContext;
  classification: DiscordCampaignReplyClassification;
  currentDraft: FounderProfileDraft;
}) {
  if (!hasAiProviderConfigured()) {
    return null;
  }

  try {
    const completion = await generateJsonCompletion<AiExtractionResult>({
      tenantId: null,
      purpose: "discord_agent_reply_extraction",
      preferredProviders: ["openai", "anthropic"],
      modelByProvider: {
        openai: process.env.OPENAI_PORTAL_ASSISTANT_MODEL || "gpt-4o-mini",
      },
      maxTokens: 900,
      responseFormat: "json_object",
      systemPrompt: [
        "Extract structured founder-profile updates from a Discord reply.",
        "Return JSON only with keys: summary, primaryWidgetId, visibilityScope, updates.",
        "The updates object may only use these draft keys:",
        SUPPORTED_DRAFT_KEYS.map((key) => `${String(key)} (${DRAFT_KEY_LABELS[key]})`).join(", "),
        "Do not return private contact or social fields.",
        "Prefer the campaign target widget when the reply is ambiguous, but only extract fields the founder stated explicitly.",
      ].join(" "),
      messages: [
        {
          role: "user",
          content: JSON.stringify({
            campaignPurpose: args.context.campaignPurpose,
            targetWidgetId: args.context.targetWidgetId,
            subject: args.context.subject,
            rationale: args.context.rationale,
            founderName: args.context.founderName,
            startupName: args.context.startupName,
            currentDraft: Object.fromEntries(
              SUPPORTED_DRAFT_KEYS.map((key) => [key, args.currentDraft[key]]),
            ),
            replyText: args.text,
          }),
          trust: "untrusted",
        },
      ],
      metadata: {
        route: "/api/webhooks/discord",
        mode: "discord_reply_extraction",
      },
    });

    const parsed = completion.value;
    if (!parsed || !parsed.updates || typeof parsed.updates !== "object" || Array.isArray(parsed.updates)) {
      return null;
    }

    const normalized = normalizeExtractedUpdates(parsed.updates as Record<string, unknown>);
    const widgetIds = resolveWidgetIdsFromDraftKeys(Object.keys(normalized.updates) as DraftKey[]);

    return {
      summary: readString(parsed.summary)
        ?? (widgetIds.length > 0
          ? `${summarizeFounderWidgetLabel(widgetIds[0])} update extracted from Discord reply.`
          : "Founder update extracted from Discord reply."),
      primaryWidgetId: isFounderEditableWidgetId(parsed.primaryWidgetId)
        ? parsed.primaryWidgetId
        : args.classification.suggestedWidgetId ?? widgetIds[0] ?? null,
      widgetIds,
      visibilityScope: parsed.visibilityScope === "ai_only"
        ? "ai_only"
        : args.classification.visibilityScope,
      updates: normalized.updates,
      blockedDraftKeys: normalized.blockedDraftKeys,
      clarificationPrompt: Object.keys(normalized.updates).length === 0
        ? buildClarificationPrompt(args.context.targetWidgetId)
        : null,
    } satisfies DiscordFounderUpdateExtraction;
  } catch (error) {
    console.error("Discord reply extraction failed:", error);
    return null;
  }
}

export async function extractDiscordFounderUpdate(args: {
  text: string;
  context: DiscordReplyExtractionContext;
  classification: DiscordCampaignReplyClassification;
  currentDraft: FounderProfileDraft;
}) : Promise<DiscordFounderUpdateExtraction> {
  const aiExtraction = await maybeExtractWithAi(args);
  return aiExtraction ?? buildHeuristicExtraction(args);
}

export function describeDiscordExtractedDraftKeys(
  draftKeys: readonly DraftKey[],
) {
  return unique(draftKeys.map((draftKey) => DRAFT_KEY_LABELS[draftKey] ?? draftKey));
}
