# Widget List Strategy

## Purpose

This document defines the canonical widget strategy for the relationship workspace engine.

Implementation note:

- The concrete editor-registry rollout plan for this strategy now lives in [WIDGET_REGISTRY_BLOCK_LIBRARY_ENACTMENT_PLAN.md](/Users/femiade/CoArray/docs/WIDGET_REGISTRY_BLOCK_LIBRARY_ENACTMENT_PLAN.md:1).

The objective is to ensure the product has enough renderable blocks to support all major consultant-led use cases without turning the system into a bloated widget marketplace.

The key rule is:

> Build a small number of durable widget families, then specialize them with presets and strict schemas.

Do not create a new bespoke widget for every industry phrase or every consultant preference.

---

## Product Principle

The system should not be managed as:

- a generic content board
- a pile of cards
- a flexible CMS with arbitrary formatting primitives

It should be managed as:

- a stage-aware room engine
- using widget families with clear jobs
- backed by structured state
- rendered into client-safe workspace blocks

That means widgets should be designed around room jobs, not around formatting options.

---

## The 6 Universal Room Jobs

Every consultant-led workspace eventually needs to do some version of these jobs:

1. orient the client
2. show what is being assessed or recommended
3. clarify what is needed next
4. expose the relevant assets
5. support decision and approval
6. continue into delivery and review

The widget inventory should be built to cover those jobs directly.

---

## Inventory Strategy

The right model is:

- **widget family**
  - the durable render pattern
- **widget preset**
  - use-case or stage-specific defaults
- **typed payload schema**
  - the exact fields the widget accepts

Example:

- family: `summary_header`
- presets:
  - `consultation_summary`
  - `executive_summary`
  - `recommendation_summary`
  - `delivery_summary`
  - `commercial_summary`

This avoids building five unrelated widgets that all do the same core job.

---

## Canonical Widget Families

These are the families the product should support first.

### 1. Summary Header Family

**Job**

Orient the client around the current situation.

**Use when**

- after an intake
- after a consultation
- after a discovery meeting
- when the room needs a top-level recap

**Canonical widget**

- `summary_header`

**Recommended presets**

- `consultation_summary`
- `client_summary_header`
- `executive_summary`
- `recommendation_summary`
- `delivery_summary`
- `commercial_summary`

**Typical fields**

- `eyebrow`
- `headline`
- `summary`
- `identityFields[]`
- `statusFields[]`
- `movementFields[]`
- `primaryCta`

**Covers**

- immigration lawyer
- family lawyer
- CFO
- management consultant
- operations consultant
- executive coach

---

### 2. Assessment / Diagnosis Family

**Job**

Show what is being reviewed, diagnosed, or considered.

**Use when**

- the consultant is evaluating options
- the room needs to explain what is under analysis
- there are decision criteria, findings, or options in play

**Canonical widget**

- `assessment_panel`

**Recommended presets**

- `pathway_under_review`
- `financial_snapshot`
- `priorities`
- `gap_analysis`
- `issue_map`
- `workstream_assessment`

**Typical fields**

- `headline`
- `summary`
- `focusAreas[]`
- `findings[]`
- `openQuestions[]`
- `currentRecommendation`
- `status`

**Covers**

- immigration law
- fractional CFO
- operations consulting
- RevOps consulting
- management consulting
- grant consulting

---

### 3. Action Plan Family

**Job**

Show what needs to happen next and who is responsible.

**Use when**

- the room needs a mutual action plan
- the client needs a checklist
- ownership and momentum must stay visible

**Canonical widget**

- `action_plan`

**Recommended presets**

- `next_steps`
- `mutual_action_plan`
- `required_documents`
- `onboarding_checklist`
- `approval_checklist`
- `submission_checklist`

**Typical fields**

- `leadSentence`
- `items[]`
  - `title`
  - `owner`
  - `dueLabel`
  - `status`
  - `waitingOn`
- `nextMilestone`
- `roomState`

**Covers**

- every consultant use case

**Priority**

- highest

---

### 4. Asset Shelf Family

**Job**

Show client-visible materials in a structured shelf.

**Use when**

- files matter
- resources matter
- proof matters
- the room needs a controlled content surface

**Canonical widget**

- `asset_shelf`

**Recommended presets**

- `documents`
- `matter_documents`
- `proof_library`
- `free_resource_shelf`
- `resource_library`
- `deliverables`

**Typical fields**

- `headline`
- `summary`
- `assets[]`
  - `title`
  - `type`
  - `description`
  - `status`
  - `url`
  - `isFree`
  - `featured`
- `bridgeCopy`
- `primaryCta`

**Covers**

- consultant pre-sale rooms
- legal matter rooms
- CFO proposal rooms
- coaching and resource-led rooms

---

### 5. Stakeholder Family

**Job**

Make the people involved and their roles visible.

**Use when**

- multiple client-side stakeholders are involved
- approvals depend on several people
- the consultant needs to show champion / approver / reviewer structure

**Canonical widget**

- `stakeholder_panel`

**Recommended presets**

- `stakeholder_map`
- `decision_team`
- `family_participants`
- `project_roles`
- `approvers`

**Typical fields**

- `headline`
- `summary`
- `people[]`
  - `name`
  - `role`
  - `relationship`
  - `status`
  - `contactPath`

**Covers**

- family/estate law
- CFO
- management consulting
- RevOps
- HR consulting

---

### 6. Proof / Confidence Family

**Job**

Reduce uncertainty and answer objections.

**Use when**

- the client needs reassurance
- the room is pre-sale or pre-approval
- the operator wants to de-risk stakeholder objections

**Canonical widget**

- `confidence_panel`

**Recommended presets**

- `faq`
- `proof_library`
- `objection_handler`
- `case_examples`
- `why_this_path`

**Typical fields**

- `headline`
- `summary`
- `entries[]`
  - `question`
  - `answer`
  - `proofType`
  - `supportingLink`

**Covers**

- immigration law
- CFO
- management consulting
- marketing / agency sales
- grant consulting

---

### 7. Commercial Family

**Job**

Move the room from recommendation into approval and start.

**Use when**

- a price or retainer exists
- contract and payment status matter
- the room needs a commercial decision step

**Canonical widget**

- `commercial_panel`

**Recommended presets**

- `payment`
- `retainer_start`
- `proposal_summary`
- `fee_summary`
- `agreement_status`

**Typical fields**

- `headline`
- `commercialSummary`
- `price`
- `planLabel`
- `invoiceStatus`
- `agreementStatus`
- `primaryCta`
- `secondaryCta`
- `whatHappensAfterApproval`

**Covers**

- law
- CFO
- management consulting
- agencies
- grant / proposal consultants

---

### 8. Timeline / Continuity Family

**Job**

Keep the room useful after the initial decision by showing sequence and ongoing progress.

**Use when**

- the room continues into delivery
- there are milestones, checkpoints, or review cycles
- continuity matters

**Canonical widget**

- `timeline_panel`

**Recommended presets**

- `timeline`
- `delivery_dashboard`
- `review_cycle`
- `milestones`
- `implementation_sequence`

**Typical fields**

- `headline`
- `summary`
- `entries[]`
  - `title`
  - `dateLabel`
  - `status`
  - `owner`
- `currentPhase`
- `nextCheckpoint`

**Covers**

- CFO
- operations consulting
- HR consulting
- coaching
- post-sale onboarding

---

## Canonical Widget List

This is the recommended first-class widget list for the product.

### Tier 1: Must-have widgets

These should exist early because they cover almost every consultant room:

- `summary_header`
- `action_plan`
- `asset_shelf`
- `commercial_panel`
- `timeline_panel`

### Tier 2: High-value structured widgets

These are the next layer needed to make the room engine truly stage-aware:

- `assessment_panel`
- `stakeholder_panel`
- `confidence_panel`

### Tier 3: Presets that should ship with the families

- `consultation_summary`
- `client_summary_header`
- `executive_summary`
- `recommendation_summary`
- `next_steps`
- `required_documents`
- `documents`
- `free_resource_shelf`
- `proof_library`
- `faq`
- `payment`
- `delivery_dashboard`
- `timeline`
- `financial_snapshot`
- `pathway_under_review`
- `priorities`
- `proposed_workstreams`
- `stakeholder_map`

---

## Strategy For Use-Case Coverage

The system should cover all consultant use cases by combining the same families differently.

### Immigration lawyer

- `summary_header`
  - preset: `consultation_summary`
- `assessment_panel`
  - preset: `pathway_under_review`
- `action_plan`
  - presets: `required_documents`, `next_steps`
- `asset_shelf`
  - presets: `documents`, `free_resource_shelf`
- `confidence_panel`
  - preset: `faq`
- `commercial_panel`
  - preset: `payment`

### Fractional CFO

- `summary_header`
  - preset: `executive_summary`
- `assessment_panel`
  - presets: `financial_snapshot`, `priorities`, `proposed_workstreams`
- `action_plan`
  - preset: `next_steps`
- `asset_shelf`
  - presets: `documents`, `proof_library`, `free_resource_shelf`
- `commercial_panel`
  - preset: `payment`
- `timeline_panel`
  - preset: `delivery_dashboard`

### General consultant

- `summary_header`
- `assessment_panel`
  - preset: `priorities`
- `action_plan`
  - preset: `next_steps`
- `asset_shelf`
  - presets: `documents`, `proof_library`
- `commercial_panel`
  - preset: `payment`

### Executive coach

- `summary_header`
- `action_plan`
- `asset_shelf`
  - presets: `documents`, `free_resource_shelf`
- `timeline_panel`
  - presets: `timeline`, `delivery_dashboard`
- `confidence_panel`
  - preset: `faq`

The pattern is stable:

- same families
- different presets
- different source bindings

---

## When To Create A New Widget

Create a new widget family only if all three are true:

1. the render grammar is meaningfully different
2. the data schema is meaningfully different
3. the room job is meaningfully different

If only the copy, labels, or default fields change, create a new preset, not a new widget.

### Example: create a preset, not a new family

- `consultation_summary`
- `executive_summary`
- `commercial_summary`

These should all be presets of `summary_header`, not separate family objects.

### Example: create a new family

- `action_plan` vs `asset_shelf`

These are different because:

- one manages actions and owners
- the other manages assets and content
- they have different schemas
- they have different public layouts

---

## Management Model Rule

Each widget family should have its own structured editor.

Avoid managing all widgets through the same generic controls like:

- title
- body
- bullets
- raw data field textarea
- buttons

Instead:

- `summary_header` should be edited as:
  - summary
  - facts
  - state
  - next move
- `action_plan` should be edited as:
  - actions
  - owners
  - due timing
  - blockers
- `asset_shelf` should be edited as:
  - asset cards
  - resource metadata
  - bridge CTA
- `commercial_panel` should be edited as:
  - fee
  - agreement status
  - invoice status
  - approval CTA

That is the right abstraction level for the room engine.

---

## Recommended Stage Composition

### Early stage room

- `summary_header`
- `action_plan`
- `asset_shelf`
  - preset: `free_resource_shelf`

### Assessment / recommendation room

- `summary_header`
- `assessment_panel`
- `action_plan`
- `asset_shelf`
  - preset: `documents`
- `confidence_panel`

### Decision room

- `summary_header`
- `asset_shelf`
  - preset: `documents`
- `commercial_panel`
- `confidence_panel`

### Active delivery room

- `summary_header`
- `timeline_panel`
- `action_plan`
- `asset_shelf`
  - preset: `deliverables` or `documents`

---

## Suggested Implementation Order

### Phase 1

- `summary_header`
- `action_plan`
- `asset_shelf`

### Phase 2

- `commercial_panel`
- `timeline_panel`
- `assessment_panel`

### Phase 3

- `confidence_panel`
- `stakeholder_panel`

This order gives the broadest use-case coverage fastest.

---

## Final Recommendation

The system should target:

- **8 canonical widget families**
- **15-20 presets**
- **strict typed schemas**
- **stage-aware composition**

That is enough to accommodate nearly every consultant-led room in the current strategy without collapsing into either:

- a rigid hardcoded portal
- or an unbounded widget builder

The right product shape is:

> a room engine composed from a compact set of durable block families, each with strong presets and structured payloads.
