export type SourceRole =
  | "evidence"
  | "instruction"
  | "authority"
  | "commentary"
  | "working_note";

export type TrustLevel = "low" | "medium" | "high";

export type StateEffect =
  | "create_candidate"
  | "update_candidate"
  | "challenge_existing_state"
  | "verify_existing_state"
  | "attach_evidence_only";

export type CanonicalObjectType =
  | "decision"
  | "outcome"
  | "deliverable"
  | "status"
  | "milestone"
  | "note"
  | "metric"
  | "risk"
  | "approval"
  | "scope_change"
  | "action_item"
  | "assumption"
  | "objection"
  | "question"
  | "recommendation"
  | "dependency";

export type ReviewPolicy =
  | "always_review"
  | "auto_ingest_low_risk"
  | "auto_ingest_notes_only"
  | "review_decisions_and_scope_changes"
  | "manual_only";

export type PublicationScope =
  | "internal_only"
  | "client_safe_after_approval"
  | "executive_safe_after_approval"
  | "prospect_safe_after_masking"
  | "never_directly_renderable";

export type RoomKey =
  | "scope"
  | "meetings"
  | "research"
  | "outcomes"
  | "deliverables";

export type RuleOperator =
  | "contains"
  | "not_contains"
  | "equals"
  | "in"
  | "not_in"
  | "matches_domain"
  | "matches_sender"
  | "min_length"
  | "max_length"
  | "has_metadata"
  | "confidence_gte";

export type RuleEffect =
  | "accept"
  | "reject"
  | "route_room"
  | "allow_type"
  | "block_type"
  | "prefer_type"
  | "force_review"
  | "restrict_publication";

export type SourceRule = {
  id: string;
  stage: "pre_ai" | "post_ai";
  field: string;
  operator: RuleOperator;
  value: unknown;
  effect: RuleEffect;
  priority: number;
};

export type SourcePolicy = {
  id: string;
  engagementId: string;
  integrationId?: string | null;
  name: string;
  version: number;
  isActive: boolean;
  sourceRole: SourceRole;
  trustLevel: TrustLevel;
  reviewPolicy: ReviewPolicy;
  publicationScope: PublicationScope;
  allowedObjectTypes: CanonicalObjectType[];
  blockedObjectTypes: CanonicalObjectType[];
  preferredObjectTypes: CanonicalObjectType[];
  preferredRoom?: RoomKey | null;
  allowedRooms?: RoomKey[];
  blockedRooms?: RoomKey[];
  preAiRules: SourceRule[];
  postAiRules: SourceRule[];
  createdAt: string;
  updatedAt: string;
};

export type StoredSourcePolicy = Partial<
  Omit<SourcePolicy, "id" | "engagementId" | "createdAt" | "updatedAt">
>;

export type PolicyEvaluationResult = {
  accepted: boolean;
  stateEffects: StateEffect[];
  finalRoom?: RoomKey | null;
  allowedObjectTypes: CanonicalObjectType[];
  blockedObjectTypes: CanonicalObjectType[];
  preferredObjectTypes: CanonicalObjectType[];
  reviewRequired: boolean;
  reviewPolicy: ReviewPolicy;
  publicationScope: PublicationScope;
  explanation: string[];
  matchedRules: string[];
  policyVersion: number;
};

export type CandidatePolicyApplication = {
  candidateId: string;
  policyId: string;
  policyVersion: number;
  accepted: boolean;
  explanation: string[];
  matchedRules: string[];
  overrides: {
    room?: RoomKey | null;
    objectType?: CanonicalObjectType | null;
    reviewRequired?: boolean;
    publicationScope?: PublicationScope | null;
  };
  createdAt: string;
};
