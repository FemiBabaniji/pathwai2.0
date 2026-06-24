import type { SuggestedBlock, IntegrationSettings as StoredIntegrationSettings } from "@/types/integration";
import type {
  CanonicalObjectType,
  PolicyEvaluationResult,
  PublicationScope,
  ReviewPolicy,
  RoomKey,
  SourcePolicy,
  SourceRule,
  StateEffect,
  StoredSourcePolicy,
} from "@/types/source-policy";

type SourceType = "email" | "meeting" | "slack" | "discord" | "document";

export type SourcePolicyItem = {
  sourceType: SourceType;
  sourceId: string;
  sourceData: Record<string, unknown>;
  content: string;
};

export type SourcePolicyInput = {
  item: SourcePolicyItem;
  settings?: StoredIntegrationSettings | Record<string, unknown> | null;
  autoIngest?: boolean;
  summary?: string | null;
  suggestedRoom?: string | null;
  suggestedBlock?: SuggestedBlock | null;
};

export type SourcePolicyResolved = PolicyEvaluationResult & {
  summary: string | null;
  suggestedRoom: string | null;
  suggestedBlock: SuggestedBlock | null;
  shouldAutoIngest: boolean;
  sourcePolicy: SourcePolicy;
};

type RuleStageState = {
  accepted: boolean;
  reviewRequired: boolean;
  finalRoom: RoomKey | null;
  publicationScope: PublicationScope;
  allowedObjectTypes: CanonicalObjectType[];
  blockedObjectTypes: CanonicalObjectType[];
  preferredObjectTypes: CanonicalObjectType[];
  explanation: string[];
  matchedRules: string[];
};

const RISKY_OBJECT_TYPES = new Set<CanonicalObjectType>([
  "decision",
  "approval",
  "scope_change",
  "recommendation",
]);

export function resolveSourcePolicy(input: SourcePolicyInput): SourcePolicyResolved {
  const sourcePolicy = buildSourcePolicyFromSettings(input.settings || {});
  const state: RuleStageState = {
    accepted: true,
    reviewRequired: policyRequiresReview(sourcePolicy.reviewPolicy),
    finalRoom: sourcePolicy.preferredRoom ?? normalizeRoomKey(input.suggestedRoom),
    publicationScope: sourcePolicy.publicationScope,
    allowedObjectTypes: [...sourcePolicy.allowedObjectTypes],
    blockedObjectTypes: [...sourcePolicy.blockedObjectTypes],
    preferredObjectTypes: [...sourcePolicy.preferredObjectTypes],
    explanation: [],
    matchedRules: [],
  };

  applyRules(sourcePolicy.preAiRules, input.item, state);

  const fallbackSummary = input.summary || input.item.content.slice(0, 500);
  let nextBlock = normalizeSuggestedBlock(input.suggestedBlock, fallbackSummary);
  let nextType = normalizeObjectType(nextBlock.type);

  if (sourcePolicy.allowedObjectTypes.length > 0 && !sourcePolicy.allowedObjectTypes.includes(nextType)) {
    const overrideType = sourcePolicy.preferredObjectTypes[0] || sourcePolicy.allowedObjectTypes[0];
    state.explanation.push(`object type ${nextType} not allowed, constrained to ${overrideType}`);
    nextType = overrideType;
  }

  if (sourcePolicy.blockedObjectTypes.includes(nextType)) {
    const overrideType =
      sourcePolicy.preferredObjectTypes[0] ||
      sourcePolicy.allowedObjectTypes.find((type) => !sourcePolicy.blockedObjectTypes.includes(type)) ||
      "note";
    state.explanation.push(`object type ${nextType} blocked, constrained to ${overrideType}`);
    nextType = overrideType;
  }

  nextBlock = {
    ...nextBlock,
    type: nextType,
    metadata: {
      ...(nextBlock.metadata || {}),
      sourcePolicyName: sourcePolicy.name,
      sourcePolicyVersion: sourcePolicy.version,
      sourceRole: sourcePolicy.sourceRole,
      trustLevel: sourcePolicy.trustLevel,
    },
  };

  applyRules(sourcePolicy.postAiRules, input.item, state, nextType);

  if (sourcePolicy.allowedRooms?.length && state.finalRoom && !sourcePolicy.allowedRooms.includes(state.finalRoom)) {
    state.explanation.push(`room ${state.finalRoom} not allowed by policy`);
    state.finalRoom = sourcePolicy.preferredRoom ?? sourcePolicy.allowedRooms[0] ?? state.finalRoom;
  }

  if (sourcePolicy.blockedRooms?.length && state.finalRoom && sourcePolicy.blockedRooms.includes(state.finalRoom)) {
    state.explanation.push(`room ${state.finalRoom} blocked by policy`);
    state.finalRoom = sourcePolicy.preferredRoom ?? null;
  }

  if (sourcePolicy.reviewPolicy === "auto_ingest_notes_only" && nextType !== "note") {
    state.reviewRequired = true;
    state.explanation.push("non-note object forced to review");
  }

  if (sourcePolicy.reviewPolicy === "review_decisions_and_scope_changes" && RISKY_OBJECT_TYPES.has(nextType)) {
    state.reviewRequired = true;
    state.explanation.push("high-risk object type requires review");
  }

  if (sourcePolicy.trustLevel === "low" && RISKY_OBJECT_TYPES.has(nextType)) {
    state.reviewRequired = true;
    state.explanation.push("low-trust source cannot auto-ingest high-risk objects");
  }

  nextBlock.metadata = {
    ...(nextBlock.metadata || {}),
    policyExplanation: state.explanation,
    matchedPolicyRules: state.matchedRules,
    reviewRequired: state.reviewRequired,
    publicationScope: state.publicationScope,
    sourceRole: sourcePolicy.sourceRole,
    trustLevel: sourcePolicy.trustLevel,
  };

  return {
    accepted: state.accepted,
    stateEffects: deriveStateEffects(sourcePolicy),
    finalRoom: state.finalRoom,
    allowedObjectTypes: state.allowedObjectTypes,
    blockedObjectTypes: state.blockedObjectTypes,
    preferredObjectTypes: state.preferredObjectTypes,
    reviewRequired: state.reviewRequired,
    reviewPolicy: sourcePolicy.reviewPolicy,
    publicationScope: state.publicationScope,
    explanation: state.explanation,
    matchedRules: state.matchedRules,
    policyVersion: sourcePolicy.version,
    summary: fallbackSummary,
    suggestedRoom: state.finalRoom,
    suggestedBlock: nextBlock,
    shouldAutoIngest: Boolean(input.autoIngest) && state.accepted && !state.reviewRequired,
    sourcePolicy,
  };
}

export function buildSourcePolicyFromSettings(settings: Record<string, unknown>): SourcePolicy {
  const typedSettings = settings as StoredIntegrationSettings;
  const stored = (typedSettings.sourcePolicy || {}) as StoredSourcePolicy;
  const ingestionConfig = typedSettings.ingestionConfig;
  const now = new Date().toISOString();

  const preferredRoom = normalizeRoomKey(
    (stored.preferredRoom as string | undefined) || ingestionConfig?.suggestedRoom,
  );
  const preferredType = normalizeObjectType(
    (stored.preferredObjectTypes?.[0] as string | undefined) || ingestionConfig?.suggestedBlockType || "note",
  );

  const preAiRules: SourceRule[] = [
    ...normalizeRules(stored.preAiRules),
    ...topicsToRules("focus", ingestionConfig?.focusTopics, "contains", "accept"),
    ...topicsToRules("ignore", ingestionConfig?.ignoreTopics, "contains", "reject"),
    ...topicsToRules("sender", ingestionConfig?.allowedSenders, "matches_sender", "accept"),
    ...(typeof ingestionConfig?.minimumContentLength === "number"
      ? [{
          id: "minimum-length",
          stage: "pre_ai" as const,
          field: "content",
          operator: "min_length" as const,
          value: ingestionConfig.minimumContentLength,
          effect: "accept" as const,
          priority: 100,
        }]
      : []),
  ];

  const postAiRules: SourceRule[] = [
    ...normalizeRules(stored.postAiRules),
    ...(preferredRoom
      ? [{
          id: "preferred-room",
          stage: "post_ai" as const,
          field: "suggestedRoom",
          operator: "equals" as const,
          value: preferredRoom,
          effect: "route_room" as const,
          priority: 100,
        }]
      : []),
    ...(preferredType
      ? [{
          id: "preferred-type",
          stage: "post_ai" as const,
          field: "suggestedBlock.type",
          operator: "equals" as const,
          value: preferredType,
          effect: "prefer_type" as const,
          priority: 100,
        }]
      : []),
    ...(ingestionConfig?.requireReview
      ? [{
          id: "force-review",
          stage: "post_ai" as const,
          field: "review",
          operator: "equals" as const,
          value: true,
          effect: "force_review" as const,
          priority: 100,
        }]
      : []),
  ];

  return {
    id: (stored.name || "source-policy").toLowerCase().replace(/\s+/g, "-"),
    engagementId: "runtime",
    integrationId: null,
    name: stored.name || "Default source policy",
    version: stored.version || 1,
    isActive: stored.isActive ?? true,
    sourceRole: stored.sourceRole || "evidence",
    trustLevel: stored.trustLevel || "medium",
    reviewPolicy: stored.reviewPolicy || (ingestionConfig?.requireReview ? "always_review" : "auto_ingest_low_risk"),
    publicationScope: stored.publicationScope || "internal_only",
    allowedObjectTypes: normalizeObjectTypeList(stored.allowedObjectTypes, preferredType ? [preferredType] : []),
    blockedObjectTypes: normalizeObjectTypeList(stored.blockedObjectTypes, []),
    preferredObjectTypes: normalizeObjectTypeList(stored.preferredObjectTypes, preferredType ? [preferredType] : []),
    preferredRoom,
    allowedRooms: normalizeRoomList(stored.allowedRooms),
    blockedRooms: normalizeRoomList(stored.blockedRooms),
    preAiRules,
    postAiRules,
    createdAt: now,
    updatedAt: now,
  };
}

function normalizeRules(rules?: SourceRule[]) {
  return (rules || []).slice().sort((a, b) => b.priority - a.priority);
}

function topicsToRules(
  prefix: string,
  values: string[] | undefined,
  operator: SourceRule["operator"],
  effect: SourceRule["effect"],
): SourceRule[] {
  return (values || [])
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value, index) => ({
      id: `${prefix}-${index + 1}`,
      stage: "pre_ai" as const,
      field: "content",
      operator,
      value,
      effect,
      priority: 50 - index,
    }));
}

function normalizeRoomKey(value?: string | null): RoomKey | null {
  if (!value) return null;
  if (["scope", "meetings", "research", "outcomes", "deliverables"].includes(value)) {
    return value as RoomKey;
  }
  return null;
}

function normalizeRoomList(values?: RoomKey[]) {
  return (values || []).map((value) => normalizeRoomKey(value)).filter(Boolean) as RoomKey[];
}

function normalizeObjectType(value?: string | null): CanonicalObjectType {
  if (!value) return "note";
  const valid: CanonicalObjectType[] = [
    "decision", "outcome", "deliverable", "status", "milestone", "note", "metric",
    "risk", "approval", "scope_change", "action_item", "assumption",
    "objection", "question", "recommendation", "dependency",
  ];
  return valid.includes(value as CanonicalObjectType) ? (value as CanonicalObjectType) : "note";
}

function normalizeObjectTypeList(values: string[] | undefined, fallback: CanonicalObjectType[]) {
  const normalized = (values || []).map((value) => normalizeObjectType(value)).filter(Boolean);
  return normalized.length > 0 ? normalized : fallback;
}

function normalizeSuggestedBlock(suggestedBlock: SuggestedBlock | null | undefined, fallbackSummary: string): SuggestedBlock {
  return {
    type: normalizeObjectType(suggestedBlock?.type),
    content: suggestedBlock?.content || fallbackSummary,
    metadata: { ...(suggestedBlock?.metadata || {}) },
  };
}

function applyRules(
  rules: SourceRule[],
  item: SourcePolicyItem,
  state: RuleStageState,
  objectType?: CanonicalObjectType,
) {
  for (const rule of rules) {
    const matched = ruleMatches(rule, item, objectType);
    if (!matched) continue;
    state.matchedRules.push(rule.id);
    switch (rule.effect) {
      case "reject":
        state.accepted = false;
        state.explanation.push(`rejected by rule ${rule.id}`);
        break;
      case "accept":
        state.explanation.push(`accepted by rule ${rule.id}`);
        break;
      case "route_room": {
        const room = normalizeRoomKey(String(rule.value));
        if (room) {
          state.finalRoom = room;
          state.explanation.push(`routed to ${room} by rule ${rule.id}`);
        }
        break;
      }
      case "allow_type":
        state.allowedObjectTypes = normalizeObjectTypeList(
          Array.isArray(rule.value) ? rule.value.map(String) : [String(rule.value)],
          state.allowedObjectTypes,
        );
        state.explanation.push(`allowed object types constrained by ${rule.id}`);
        break;
      case "block_type":
        state.blockedObjectTypes = normalizeObjectTypeList(
          Array.isArray(rule.value) ? rule.value.map(String) : [String(rule.value)],
          state.blockedObjectTypes,
        );
        state.explanation.push(`blocked object types extended by ${rule.id}`);
        break;
      case "prefer_type":
        state.preferredObjectTypes = normalizeObjectTypeList(
          Array.isArray(rule.value) ? rule.value.map(String) : [String(rule.value)],
          state.preferredObjectTypes,
        );
        state.explanation.push(`preferred object types updated by ${rule.id}`);
        break;
      case "force_review":
        state.reviewRequired = true;
        state.explanation.push(`review required by ${rule.id}`);
        break;
      case "restrict_publication":
        state.publicationScope = String(rule.value) as PublicationScope;
        state.explanation.push(`publication restricted by ${rule.id}`);
        break;
    }
  }
}

function ruleMatches(rule: SourceRule, item: SourcePolicyItem, objectType?: CanonicalObjectType) {
  const content = item.content.toLowerCase();
  const sender = typeof item.sourceData.from === "string"
    ? item.sourceData.from.toLowerCase()
    : typeof item.sourceData.author === "string"
      ? item.sourceData.author.toLowerCase()
      : "";
  const value = String(rule.value).toLowerCase();

  switch (rule.operator) {
    case "contains":
      return content.includes(value);
    case "not_contains":
      return !content.includes(value);
    case "equals":
      if (rule.field === "suggestedBlock.type") return objectType === normalizeObjectType(value);
      return String(rule.value) === String(value);
    case "in":
      return Array.isArray(rule.value) && rule.value.map(String).includes(content);
    case "not_in":
      return Array.isArray(rule.value) && !rule.value.map(String).includes(content);
    case "matches_domain":
    case "matches_sender":
      return sender.includes(value);
    case "min_length":
      return item.content.trim().length >= Number(rule.value);
    case "max_length":
      return item.content.trim().length <= Number(rule.value);
    case "has_metadata":
      return Object.prototype.hasOwnProperty.call(item.sourceData, String(rule.value));
    case "confidence_gte":
      return true;
    default:
      return false;
  }
}

function deriveStateEffects(policy: SourcePolicy): StateEffect[] {
  switch (policy.sourceRole) {
    case "authority":
      return ["create_candidate", "verify_existing_state"];
    case "instruction":
      return ["create_candidate", "update_candidate"];
    case "commentary":
      return ["create_candidate", "challenge_existing_state"];
    case "working_note":
      return ["create_candidate"];
    case "evidence":
    default:
      return ["create_candidate", "attach_evidence_only"];
  }
}

function policyRequiresReview(reviewPolicy: ReviewPolicy) {
  return reviewPolicy === "always_review" || reviewPolicy === "manual_only";
}
