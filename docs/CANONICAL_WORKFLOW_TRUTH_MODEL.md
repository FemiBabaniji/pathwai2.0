# Canonical Workflow Truth Model

This document defines the small set of first-class workflow objects Artefact governs across client implementations.

It exists to prevent the product from expanding its FDE setup story before the underlying truth model is explicit.

The goal is not to model every client nuance.
The goal is to define the stable system objects and transitions that recur across implementations.

## Purpose

Artefact should govern a small number of durable truth transitions:

- from raw evidence to extracted candidate
- from candidate to reviewed canonical state
- from canonical state to render-eligible state
- from render-eligible state to published audience-facing truth

If this layer stays fuzzy:

- FDE setup becomes generic configuration theater
- ingestion behaves inconsistently
- review becomes arbitrary
- renders become hard to trust

## Core principle

The product does not primarily store documents.
It governs the lifecycle of consultation truth.

That truth should move through explicit legitimacy stages:

```text
evidence
  -> candidate
  -> canonical object
  -> revisioned canonical state
  -> render-eligible state
  -> published render
```

Each stage has:

- a different authority level
- a different review threshold
- a different audience safety level

## First-class objects

Artefact should treat these as the canonical workflow objects.

### 1. Evidence

Definition:

- append-only source material
- external or manually attached
- never canonical truth on its own

Examples:

- Gmail thread
- Zoom transcript
- Notion page
- Slack conversation
- uploaded PDF
- consultant note excerpt

What evidence is for:

- support
- attribution
- verification
- challenge
- traceability

What evidence is not:

- a decision
- an approval
- a scope change
- a client-safe summary

Authority:

- low by default
- may be high only when the source policy declares the source authoritative for a narrow class of claims

Review rule:

- evidence itself does not require approval to exist
- evidence must be reviewed before promotion into canonical workflow objects

### 2. Candidate

Definition:

- a proposed workflow object extracted or authored before canonical promotion

A candidate may be created by:

- AI extraction from evidence
- manual consultant creation
- merge proposal against an existing object
- conflict/challenge against existing state

Candidate sub-modes:

- `new`
- `merge`
- `challenge`
- `verify`

Authority:

- suggestion only

Review rule:

- every candidate must have an explicit resolution:
  - approve new
  - approve merge
  - reject
  - supersede
  - revert

### 3. Decision

Definition:

- a durable statement that a choice has been made or direction has been set

Examples:

- selected approach
- agreed operating model
- approved workstream direction
- chosen launch sequence

Authority:

- requires explicit support from an authoritative or reviewed source

Review rule:

- never becomes canonical from weak evidence alone
- usually requires human review

### 4. Approval

Definition:

- an explicit authorization, consent, signoff, or go-ahead tied to a specific object or scope boundary

Examples:

- budget approval
- board signoff
- scope approval
- deliverable approval

Authority:

- very high

Review rule:

- should always require review
- must preserve evidence and attribution
- should not be inferred from vague supportive language

### 5. Risk

Definition:

- a material threat, dependency, uncertainty, or issue that may affect delivery, trust, timing, scope, or outcome

Authority:

- may originate from lower-trust sources than decisions
- still requires explicit review if it becomes client-visible or executive-visible

Review rule:

- suggestion-first is acceptable
- canonical promotion should preserve evidence and confidence

### 6. Action

Definition:

- a follow-up, task, owner-bound next step, or explicit requested move

Examples:

- follow-up with stakeholder
- revise proposal
- confirm budget assumption
- send board summary

Authority:

- medium

Review rule:

- may be partially automated
- should require explicit review when ownership, external commitment, or client-visible consequences are involved

### 7. Deliverable

Definition:

- a concrete output, artifact, committed work product, or scoped item of delivery

Examples:

- proposal
- board summary
- operating model deck
- handoff pack
- implementation plan

Authority:

- medium to high

Review rule:

- source-derived candidates are acceptable
- canonical deliverable state should be reviewed before publication

### 8. Published Render

Definition:

- a client-facing or audience-facing output built from canonical revisioned state

Examples:

- client portal
- board summary
- pitch deck
- proposal render
- handover
- prospect mode link

Authority:

- highest audience-facing truth level

Review rule:

- must be tied to revisioned canonical state
- may be live or pinned
- must obey publication scope and masking rules

## Optional canonical object set

Different client workflows may add other canonical objects:

- stakeholder
- commitment
- dependency
- milestone
- scope boundary
- approval chain

These should only become first-class when the product needs them across many implementations.

## Applying this model more deeply to the backend

The current product direction is correct, but the backend still risks collapsing too much truth into:

- AI summaries
- candidate payload blobs
- approved blocks

That is not enough if Artefact is meant to become the system of record for live engagements.

The deeper model is:

```text
foundation configuration
  -> source item
  -> canonical interaction
  -> extracted signals
  -> projected engagement state
  -> reviewable candidate
  -> canonical block / register entry
  -> revisioned render input
  -> published output
```

The important shift is this:

- foundation is partially declared by the user before ingestion begins
- blocks are not the first place truth exists
- blocks are one reviewed expression of deeper truth
- renders should depend on revisioned truth, not raw summaries

This is the main difference between a useful ingestion workflow and a durable operating system for client work.

## Foundation must exist outside ingestion

The system should not rely on ingestion alone to discover what matters.

Before source sync begins, the user should be able to define engagement foundation explicitly.

That foundation may include:

- engagement goals
- workstreams or room model
- expected deliverables
- known stakeholders
- scope boundaries
- approval thresholds
- risk categories
- reporting cadence
- preferred render outputs
- source authority rules

Why this matters:

- not all important truth appears in transcripts, threads, or documents
- some truths are prior constraints, not extracted observations
- the system needs a baseline to interpret relevance correctly
- ingestion should enrich and challenge the foundation, not invent it from scratch

Important rule:

- foundation is declared truth with explicit ownership
- ingestion-derived truth is observed or inferred truth with evidence

These are different authority classes and should not be conflated.

## Foundation as a first-class backend object

Artefact should model foundation separately from evidence.

Recommended foundation object families:

- `engagement_foundations`
- `foundation_workstreams`
- `foundation_deliverables`
- `foundation_stakeholders`
- `foundation_constraints`
- `foundation_reporting_rules`
- `foundation_source_policies`

These objects should be editable by the consultant or operator without requiring any ingestion event.

They should act as:

- the initial frame for routing and classification
- the baseline for relevance scoring
- the reference model for risk and scope detection
- the seed for render structure before the engagement has much evidence

Examples:

- if the user declares three workstreams, ingestion should route signals against those workstreams before inventing new categories
- if the user defines "board summary every Friday", the system can project missing proof or unresolved decisions against that reporting cadence
- if the user defines scope exclusions, a source signal can be classified as scope pressure rather than a normal task request

## Updated system invariant

The system should follow this rule:

```text
foundation is declared
evidence is observed
interactions are normalized
signals are inferred
state is projected
canonical truth is reviewed
renders are derived
```

If the product skips the foundation layer, it will overfit to whatever happened to be ingested first.

## The missing backend distinction

Artefact currently models truth well at the approval and render layers.
What is still under-modeled is the layer between raw evidence and canonical review.

That missing layer contains:

- normalized interactions
- extracted signals
- projected current state

Without that layer:

- every new source item has to become a candidate too early
- cross-source reasoning is weak
- repeated facts are hard to deduplicate
- "current engagement state" becomes a UI convenience instead of a stable backend object
- historical learning across engagements stays shallow

## Layer 1: Source items are append-only evidence

Source items should remain the immutable external ledger.

Examples:

- a Zoom cloud recording transcript
- a Slack thread snapshot
- an email thread sync revision
- a Notion page snapshot
- an uploaded workshop note

Important rule:

- source items are not yet interaction truth

Raw provider payloads are messy:

- they differ by connector
- they are not normalized around people or timeline
- they do not naturally align with engagement state
- they often arrive in partial or revised form

The system should preserve them in full, but not reason over them directly in downstream product logic.

## Layer 2: Canonical interactions

Before candidate generation, evidence should be normalized into canonical interactions.

Examples:

- one meeting
- one message thread
- one document snapshot
- one consultant note session

Why this matters:

- multiple provider events may describe the same underlying interaction
- reprocessing should not duplicate business meaning
- the product needs stable references for evidence, attribution, and replay

Recommended canonical interaction fields:

- `interaction_id`
- `engagement_id`
- `source_type`
- `source_id`
- `source_revision_id`
- `interaction_kind`
- `title`
- `occurred_at`
- `started_at`
- `ended_at`
- `content_hash`
- `normalized_text`
- `provider_payload`
- `ingestion_status`

Recommended companion records:

- `interaction_participants`
- `interaction_segments`
- `interaction_links`

`interaction_participants` should map:

- person identity
- organization
- role in engagement
- whether they are internal, client, prospect, or external partner

`interaction_segments` should preserve evidence spans:

- speaker or author
- timestamp or sequence range
- normalized text
- provenance back to the provider payload

This is critical because the system will later need to say not just "we believe a risk exists" but "this risk came from these exact transcript lines or thread messages."

## Layer 3: Signals, not summaries

The current summary model is useful for preview, but it is too coarse to be the intelligence layer.

The backend should extract signals with explicit type, evidence, and confidence.

Examples of signal families:

- `decision_made`
- `approval_granted`
- `risk_raised`
- `scope_change_requested`
- `scope_change_rejected`
- `deliverable_requested`
- `commitment_made`
- `deadline_mentioned`
- `stakeholder_support`
- `stakeholder_resistance`
- `dependency_blocked`
- `metric_reported`
- `follow_up_required`

Each signal should carry:

- `signal_type`
- `engagement_id`
- `interaction_id`
- `subject_type`
- `subject_key`
- `payload`
- `confidence`
- `evidence_span`
- `detected_by`
- `detected_at`
- `status`

Important rule:

- summaries are for humans
- signals are for system reasoning

The AI output should therefore be split into two products:

- a readable summary for review UX
- a structured signal set for machine state

## Layer 4: State projections

Signals alone are still too granular.
The product also needs continuously updated state projections.

This is where the system answers questions like:

- what has actually been decided
- what is blocked
- what is still unresolved
- which commitments are open
- where scope pressure is rising
- which stakeholders are active, supportive, or risky
- whether the engagement has enough proof to support a proposal, board update, or demo render

Recommended projection families:

- `decision_register`
- `risk_register`
- `open_commitments`
- `stakeholder_map`
- `scope_pressure_state`
- `delivery_health_state`
- `publishable_proof_inventory`

These are not merely reports.
They should be treated as backend truth objects derived from signals over time.

Why projections matter:

- one interaction rarely determines the whole truth
- multiple weak signals may jointly create a strong operational conclusion
- old conclusions need to be superseded as new evidence arrives
- live portal and board views should not depend on manual reconstruction every time

## Layer 5: Candidates should propose changes to truth, not just text blocks

The existing candidate model is valuable, but it should sit later in the pipeline.

A candidate should ideally represent:

- a proposed canonical block
- a proposed merge into an existing block
- a proposed update to a register or state object
- a challenge against current projected truth

Examples:

- several interactions indicate the same scope issue, so propose one guardrail block
- a new explicit approval supersedes an older pending risk
- repeated milestone signals justify updating a board summary candidate
- a cluster of decisions justifies a client-visible decision log update

This reduces noise and makes review more meaningful.

The review boundary then becomes:

- should this extracted truth update canonical state
- should this canonical state update be publishable

That is stronger than:

- should this piece of AI-generated text become a block

## Layer 6: Blocks become reviewed expressions of truth

Canonical blocks still matter.
They remain the core reviewed semantic objects for authoring and publication.

But they should be treated as:

- human-readable expressions of approved truth
- curated narrative containers
- publication-safe bundles

They should not be the only place the system stores:

- decisions
- approvals
- risks
- open loops
- stakeholder state

If those facts exist only inside block prose, the system cannot reason cleanly or automate reliably.

## Layer 7: Renders should consume both canonical blocks and state projections

Not every output should depend on exactly the same substrate.

Good default split:

- narrative or client-facing explanation comes from approved blocks
- structured current-state sections come from projection tables
- publishable proof sections come from approved blocks plus evidence lineage

Examples:

- a board summary may read risks and milestones from projections, but commentary from blocks
- a client portal may show approved narrative blocks plus a live task or decision register
- a demo render may rely only on masked, approved blocks and selected proof inventory

This keeps the product honest:

- live state can stay current
- narrative remains reviewed
- publication still obeys masking and revision rules

## Why this matters strategically

If Artefact stops at:

- ingest
- summarize
- approve block
- render

then it becomes a good artefact builder with source-assisted drafting.

If Artefact adds:

- canonical interactions
- signal extraction
- state projections
- projection-aware candidates

then it becomes an engagement intelligence system with a render layer.

That second model is materially stronger because it enables:

- durable cross-source truth
- deduplicated reasoning
- operational dashboards with real backend authority
- better agent behavior
- safe replay when prompts or extraction logic change
- historical pattern learning across engagements

## Recommended system invariant

The system should follow this rule:

```text
evidence is observed
interactions are normalized
signals are inferred
state is projected
canonical truth is reviewed
renders are derived
```

If any major feature skips too many of those steps, trust will weaken.

## Concrete implication for implementation

The most important backend upgrade is not a better summary prompt.

It is introducing a first-class intelligence layer between evidence and blocks.

That intelligence layer also needs a declared foundation layer above ingestion so the system knows:

- what the engagement is trying to achieve
- what structures already exist
- what counts as in-scope or out-of-scope
- what outputs the engagement is expected to produce

That layer should make it possible to:

- configure an engagement before evidence arrives
- re-run extraction without rewriting reviewed content
- compare conflicting signals over time
- preserve exact evidence for every major claim
- generate fewer, better candidates
- power live views from stable state instead of UI-only aggregation

This is the backend shape Artefact needs if it wants Gong-like depth while remaining centered on delivery, client work, and publishable outputs instead of pure revenue intelligence.

- `outcome`
- `assumption`
- `recommendation`
- `scope_change`
- `question`
- `dependency`
- `milestone`
- `status`

But the system should still anchor around the smaller recurring core:

- evidence
- candidate
- decision
- approval
- risk
- action
- deliverable
- published render

## Authority ladder

Each object exists at a different authority level.

```text
Evidence
  low legitimacy

Candidate
  proposed legitimacy

Decision / Risk / Action / Deliverable
  canonical internal legitimacy after approval

Approval
  high canonical legitimacy with strong evidence requirements

Published Render
  audience-facing legitimacy pinned to revisioned canonical state
```

This ladder must not be collapsed.

## Transition model

The system should support only a small number of explicit transitions.

### 1. `evidence -> candidate`

Who can perform it:

- AI extraction
- manual consultant creation
- source-aware policy logic

Requirements:

- evidence exists
- source policy evaluated
- candidate stores evidence linkage
- candidate stores applied policy version

### 2. `candidate -> canonical object`

Who can perform it:

- consultant
- approved operator
- safe auto-ingest path only when policy explicitly permits it

Requirements:

- explicit resolution event
- canonical object type allowed by source policy
- review threshold satisfied
- source lineage preserved

### 3. `canonical object -> updated canonical object`

Who can perform it:

- consultant
- FDE
- approved merge path

Requirements:

- no silent overwrite from fresh evidence
- new evidence creates a candidate, not an implicit rewrite
- update path produces revisioned state

### 4. `canonical object -> render-eligible state`

Who can perform it:

- workflow rules
- publication-scope logic
- explicit inclusion controls

Requirements:

- object is approved canonical state
- publication scope allows downstream audience
- object is not blocked by masking/trust rules

### 5. `render-eligible state -> published render`

Who can perform it:

- render generation system
- explicit publish/share action

Requirements:

- revision set pinned
- render dependencies recorded
- masking rules applied
- audience and trust rules satisfied

## Review rules by object

The system should enforce default review thresholds by object type.

### Evidence

- no approval to store
- cannot be treated as canonical on its own

### Candidate

- must be resolved explicitly

### Decision

- review required by default
- auto-promotion only if the source is authoritative and the policy explicitly allows it

### Approval

- review always required
- evidence must be explicit
- no inference from weak language

### Risk

- may be auto-suggested
- promotion may be lighter internally
- client-facing use still requires review

### Action

- may be low-risk auto-created internally
- external commitments require review

### Deliverable

- publication requires review
- render generation alone is not approval

### Published Render

- never built from raw evidence
- never built from uncheckpointed draft state

## Conflict rules

The truth model must handle contradiction.

Examples:

- new evidence conflicts with an approved decision
- a document revision changes scope
- two stakeholders express incompatible direction

Correct behavior:

- create a candidate challenge or verification candidate
- do not silently mutate existing canonical truth
- preserve both evidence and prior state
- require explicit resolution

## Canonical invariants

These rules must remain true across all client implementations.

1. Evidence is not canonical truth.
2. Candidates are proposals, not truth.
3. Canonical objects require explicit authority and review thresholds.
4. Approvals are stricter than decisions.
5. Fresh evidence never silently overwrites canonical state.
6. Published renders depend on revisioned canonical state, not drafts or raw evidence.
7. Every canonical object must remain attributable to evidence, review action, or explicit manual authorship.
8. Publication eligibility is distinct from internal approval.

## Minimal state machine

```text
Evidence
  -> Candidate
    -> Approved New Canonical Object
    -> Approved Merge Into Canonical Object
    -> Rejected
    -> Superseded
    -> Reverted

Canonical Object
  -> Revised Canonical State
  -> Archived
  -> Marked Render-Eligible

Render-Eligible State
  -> Live Render
  -> Published Render
  -> Masked / Audience-Limited Render
```

## Mapping to current product vocabulary

Current system concepts should map like this:

- `source item` = evidence
- `extraction_candidate` / `ingestion_queue` item = candidate
- `engagement_block` = canonical object
- `engagement_block_revision` = revisioned canonical state
- `engagement_render` / `render_build` = live or published render

This mapping should become more explicit in code and UI over time.

## Why this matters for FDE

An FDE does not primarily configure integrations.
They configure:

- what counts as evidence
- what may become a candidate
- what may become canonical truth
- what may reach client-facing surfaces

That is only possible if the truth model is explicit and stable.

Without this, FDE setup will keep drifting into:

- provider forms
- prompt tweaks
- room decoration

instead of governing the actual logic of consultation truth.

## Best next implementation consequence

Before expanding the FDE setup story further, the product should:

1. make these object types explicit in the system vocabulary
2. map source policy and review policy against these objects
3. show the current object type and authority level on every candidate
4. distinguish internal canonical approval from render publication
5. stop using generic “block” language when the stronger object concept is known
