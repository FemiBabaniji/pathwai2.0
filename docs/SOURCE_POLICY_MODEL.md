# Source Policy Model

This document defines the formal model for how external sources are allowed to participate in Artefact.

It exists to prevent ingestion from behaving like a loose AI ETL step.

The purpose of Source Policy is to answer, explicitly:

- what a source is
- what role it plays
- what kinds of state it may influence
- what level of review it requires
- what kinds of outputs it may eventually affect
- why a candidate was accepted, rejected, routed, or constrained

Source Policy is not provider setup.
It is workflow governance for source-driven state change.

## Core principle

Source items do not become canonical truth directly.

They pass through changing legitimacy layers:

```text
raw source
  -> extracted claim
  -> reviewed candidate
  -> approved canonical state
  -> render-eligible state
  -> published audience-facing truth
```

Source Policy governs those transitions.

## Scope

Source Policy applies to:

- Gmail / Outlook
- Slack / Discord / chat systems
- Zoom / meeting transcripts
- Notion / Google Docs / Dropbox / documents
- manual paste or upload flows
- future webhook or connector inputs

It should be evaluated consistently across sync jobs, webhooks, and manual ingestion.

## Separation of concerns

Source Policy is separate from:

### Provider connection

Defines:

- OAuth credentials
- account identifiers
- channels / pages / databases / domains
- sync cursors
- provider health

### Source Policy

Defines:

- role
- trust
- relevance rules
- object permissions
- review policy
- publication scope
- explanation output

### Render configuration

Defines:

- audience
- template
- ordering
- tone
- masking
- publish rules

Source Policy may constrain render eligibility, but it is not a render template.

## Formal objects

### 1. Source Policy

The top-level rule set applied to a source stream for an engagement.

Suggested shape:

```ts
type SourcePolicy = {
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
```

### 2. Source Role

Defines what the source fundamentally is in the system.

```ts
type SourceRole =
  | "evidence"
  | "instruction"
  | "authority"
  | "commentary"
  | "working_note";
```

Interpretation:

- `evidence`: supports claims, does not automatically define truth
- `instruction`: may direct work, but is not necessarily canonical on its own
- `authority`: can originate high-trust claims within defined limits
- `commentary`: contextual signal, often noisy
- `working_note`: internal consultant thinking or provisional input

## 3. Trust Level

Defines how conservative the system must be with this source.

```ts
type TrustLevel = "low" | "medium" | "high";
```

This does not mean “true” or “false.”
It means how much automation the system may apply without explicit review.

## 4. State Effect

Defines what this source may do to the system.

```ts
type StateEffect =
  | "create_candidate"
  | "update_candidate"
  | "challenge_existing_state"
  | "verify_existing_state"
  | "attach_evidence_only";
```

A source should not implicitly have all effects.

Examples:

- Zoom transcript: `create_candidate`, `attach_evidence_only`
- signed SOW: `verify_existing_state`, `create_candidate`
- internal note: `create_candidate`
- Slack chatter: often `attach_evidence_only` or `challenge_existing_state`

## 5. Canonical Object Type

Defines what kinds of business objects the source may originate or influence.

```ts
type CanonicalObjectType =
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
```

Policies must support:

- allowed object types
- blocked object types
- preferred object types

This is stronger than a single default block type.

## 6. Review Policy

Defines what must be human-reviewed before becoming canonical state.

```ts
type ReviewPolicy =
  | "always_review"
  | "auto_ingest_low_risk"
  | "auto_ingest_notes_only"
  | "review_decisions_and_scope_changes"
  | "manual_only";
```

This should be evaluated alongside:

- source role
- trust level
- object type
- target room
- publication scope

## 7. Publication Scope

Defines what audience-facing states the source may ultimately influence after approval.

```ts
type PublicationScope =
  | "internal_only"
  | "client_safe_after_approval"
  | "executive_safe_after_approval"
  | "prospect_safe_after_masking"
  | "never_directly_renderable";
```

Approval into a block does not imply universal render eligibility.

## 8. Source Rule

Defines a specific test or override used during policy evaluation.

```ts
type SourceRule = {
  id: string;
  stage: "pre_ai" | "post_ai";
  field: string;
  operator: RuleOperator;
  value: unknown;
  effect: RuleEffect;
  priority: number;
};
```

Operators:

```ts
type RuleOperator =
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
```

Effects:

```ts
type RuleEffect =
  | "accept"
  | "reject"
  | "route_room"
  | "allow_type"
  | "block_type"
  | "prefer_type"
  | "force_review"
  | "restrict_publication";
```

## Evaluation stages

Source Policy is evaluated in two passes.

### Stage 1: pre-AI evaluation

Purpose:

- filter noise
- constrain model cost
- prevent irrelevant content from entering candidate generation

Inputs:

- source content
- provider metadata
- sender / domain / channel / page / doc identifiers
- policy rules

Outputs:

- accept / reject
- explanation
- routing hints
- object type constraints

### Stage 2: post-AI evaluation

Purpose:

- validate extracted claims
- constrain allowed object types
- determine review policy
- determine publication scope

Inputs:

- source item
- extraction result
- suggested room
- suggested object type
- confidence
- policy rules

Outputs:

- candidate action
- allowed / blocked type result
- final room
- review requirement
- publication scope
- explanation

## Evaluation contract

Every evaluation should return a structured result.

```ts
type PolicyEvaluationResult = {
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
```

This result should be persisted, not discarded.

## Candidate linkage

Every candidate should record the policy under which it was created.

Suggested shape:

```ts
type CandidatePolicyApplication = {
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
```

This is required for:

- auditability
- reviewer trust
- debugging
- policy version comparisons

## Invariants

The system must uphold these rules:

1. Source Policy must be evaluated before candidate creation.
2. Candidate creation must record the applied policy version.
3. A source may not create blocked object types.
4. Approval does not override publication scope automatically.
5. Policy changes do not retroactively rewrite past candidate evaluations.
6. Raw source items remain evidence, not canonical truth.
7. Render eligibility is a separate transition after approval.

## Examples

### Example 1: Board email source

```text
sourceRole: authority
trustLevel: medium
allowedObjectTypes: decision, risk, approval
blockedObjectTypes: deliverable
preferredRoom: meetings
reviewPolicy: review_decisions_and_scope_changes
publicationScope: executive_safe_after_approval
```

Meaning:

- can surface strong decision candidates
- cannot originate deliverables
- still requires human review for important state
- may eventually reach executive-facing renders after approval

### Example 2: Slack workstream chatter

```text
sourceRole: commentary
trustLevel: low
allowedObjectTypes: note, risk, question
blockedObjectTypes: approval, scope_change
reviewPolicy: always_review
publicationScope: internal_only
```

Meaning:

- useful for surfacing risks and confusion
- not allowed to create client-visible truth directly
- should not originate scope changes or approvals

### Example 3: Signed SOW or final proposal doc

```text
sourceRole: authority
trustLevel: high
allowedObjectTypes: deliverable, scope_change, milestone
blockedObjectTypes: internal_note
reviewPolicy: review_decisions_and_scope_changes
publicationScope: client_safe_after_approval
```

Meaning:

- high-trust boundary for scope and deliverables
- still reviewable before canonical promotion

## Recommended storage model

Short term:

- keep `SourcePolicy` in typed JSON under integration or engagement settings
- create a separate persisted `candidate_policy_applications` record

Long term:

- move to first-class tables:
  - `ingestion_policies`
  - `ingestion_policy_rules`
  - `candidate_policy_applications`

## Recommended runtime entry point

The evaluator should be centralized:

```ts
evaluateSourcePolicy(sourceItem, integrationContext, sourcePolicy)
```

This should be used by:

- scheduled sync
- webhook ingestion
- manual source ingest
- future preview / test harnesses

It should not live as scattered conditionals across provider adapters.

## UI implications

The configuration UI should not look like provider admin settings.

It should show:

- source role
- trust level
- allowed object types
- blocked object types
- review policy
- publication scope
- plain-English policy summary
- example outcome

The reviewer UI should show:

- why this item was accepted
- why it was routed here
- why review was required
- what policy version was applied

## Non-goals

Source Policy does not:

- replace render templates
- replace permissions / trust boundaries for users
- remove the candidate approval layer
- make AI authoritative by default

It exists to constrain and explain how sources may participate in the system.
