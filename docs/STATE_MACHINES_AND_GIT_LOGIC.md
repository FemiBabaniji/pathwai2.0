# State Machines and Git Logic for Artefact

## Thesis

Artefact should not choose between state machines and git logic.
It needs both.

State machines govern **authority and truth transitions**.
Git logic governs **revision, branching, merge, and rollback**.

These solve different problems:

- state machines answer whether a change is legally allowed
- git logic answers how change accumulates over time

If Artefact uses only state machines, it becomes rigid and loses editing nuance.
If it uses only git logic, it becomes versioned chaos without strong truth boundaries.

The stronger model is:

> Artefact is a governed workflow state system built on top of a git-like revision model.

---

## Why Both Are Necessary

## What state machines are good at

State machines are good for:

- legal states
- legal transitions
- authority and review
- trust boundaries
- lifecycle control
- operational predictability

They answer questions like:

- Can this candidate become canonical?
- Can this decision be published yet?
- Can this render move from stale to fresh?
- Can this obligation be marked complete without acknowledgement?
- Can this engagement move from proposal to signed without a contract object?

These are not versioning questions.
They are authority questions.

---

## What git logic is good at

Git logic is good for:

- revisions
- drafts
- branches
- merges
- divergence
- restore
- rollback
- pinning a stable version

It answers questions like:

- What changed between two versions?
- Which revision is currently published?
- What was the previous accepted state?
- Did two edits diverge?
- How should a manual edit and a synced source update merge?
- Can we restore the pre-publish version?

These are not lifecycle questions.
They are change-management questions.

---

## The Core Distinction

Artefact needs to distinguish:

- **state**: what status an object is in
- **revision**: what content version an object currently points to

Those are not the same thing.

A block can be:

- in `draft` state while pointing to revision `r7`
- in `published` state while the published output is pinned to revision `r5`
- in `archived` state while still retaining its full revision lineage

A candidate can be:

- `under_review`
- `approved_merge`
- `rejected`

while also having:

- a source payload
- a generated proposal
- a merge target
- a revision diff

So the rule is:

> state machines govern object status, while git logic governs object history.

---

## The Canonical Model

Artefact should have four layers:

### 1. Event log

Every mutation is recorded as an event.

This is the deepest historical record.

Examples:

```ts
{ type: "candidate.created", candidateId, sourceId, timestamp, actor }
{ type: "candidate.approved", candidateId, resolution: "merge", timestamp, actor }
{ type: "block.revision.created", blockId, revisionId, parentRevisionId, timestamp, actor }
{ type: "render.published", renderId, revisionSetId, timestamp, actor }
```

### 2. State machines

Every critical object has a lifecycle with explicit transitions.

Examples:

- candidates
- blocks
- renders
- engagement phases
- obligations
- integrations

### 3. Revision graph

Canonical content is not overwritten blindly.
It evolves through revisions with parentage and merge semantics.

Examples:

- block revisions
- room snapshots
- render builds
- published revision sets

### 4. Projections

The system exposes usable views:

- editable draft workspace
- accepted canonical state
- client-visible state
- published render
- historical reconstruction

---

## Object Classes in Artefact

The easiest way to reason about the system is to define what kinds of things exist.

At minimum, Artefact needs these object classes:

- `evidence`
- `candidate`
- `canonical object`
- `revision`
- `render build`
- `published render`
- `engagement`
- `integration source`

### Evidence

Raw or semi-processed input from the world.

Examples:

- transcript
- email thread
- Slack thread
- uploaded file
- CRM sync payload
- consultant note

Evidence is not automatically canonical truth.

### Candidate

A proposed addition, mutation, merge, or interpretation derived from evidence.

Examples:

- extracted decision
- proposed risk
- recommended action item
- proposed room update
- suggested merge to an existing block

Candidate objects sit at the trust boundary.

### Canonical object

A durable object that is part of the accepted system state.

Examples:

- decision
- risk
- action
- deliverable
- scope item
- outcome
- room block

### Revision

A version of a canonical object's content or structure.

### Render build

A generated representation of one or more canonical revisions.

### Published render

A stable outward-facing output pinned to a revision set.

### Engagement

The container object for workflow phase, participants, policy, and room structure.

### Integration source

A configured external source with sync and trust policy.

---

## The State Machine Layer

State machines should only exist where trust, authority, and lifecycle matter.

They should not be sprayed across every field in the system.

## 1. Candidate state machine

This is the most important one.

```ts
type CandidateState =
  | "proposed"
  | "under_review"
  | "approved_new"
  | "approved_merge"
  | "rejected"
  | "superseded"
  | "reverted";
```

### Meaning

- `proposed`: created from evidence or manual suggestion
- `under_review`: currently being evaluated
- `approved_new`: accepted as a new canonical object
- `approved_merge`: accepted as a merge into an existing canonical object
- `rejected`: explicitly declined
- `superseded`: replaced by a newer candidate or better interpretation
- `reverted`: approval was undone after acceptance

### Why this matters

Without this machine:

- ingestion becomes fuzzy
- review is not auditable
- merge logic is improvised
- lineage between source and canonical state weakens

---

## 2. Canonical object lifecycle

Canonical objects need a small but explicit lifecycle.

```ts
type CanonicalObjectState =
  | "draft"
  | "stable"
  | "published"
  | "archived";
```

### Meaning

- `draft`: mutable working state, not externally relied on
- `stable`: accepted internal truth
- `published`: part of an external output or committed outward-facing state
- `archived`: removed from active view but retained for lineage and restore

### Why this matters

This separates:

- internal mutable work
- accepted truth
- externally relied-on truth
- inactive but recoverable truth

---

## 3. Render build state machine

Renders are operational objects, not just files.

```ts
type RenderBuildState =
  | "queued"
  | "building"
  | "fresh"
  | "stale"
  | "failed"
  | "archived";
```

### Meaning

- `queued`: waiting to build
- `building`: generation in progress
- `fresh`: reflects the latest required revision set
- `stale`: underlying canonical state changed
- `failed`: build did not complete successfully
- `archived`: no longer active

This matters because client trust drops fast if stale and failed states are hidden.

---

## 4. Published render state machine

Publishing needs stronger semantics than "exists."

```ts
type PublishedRenderState =
  | "draft"
  | "ready"
  | "published"
  | "withdrawn";
```

### Meaning

- `draft`: internal only
- `ready`: reviewed and eligible for publishing
- `published`: externally shareable and pinned
- `withdrawn`: previously published but no longer valid for sharing

---

## 5. Engagement phase machine

This should remain explicit, but separate from content and render lifecycles.

```ts
type EngagementPhase =
  | "intake"
  | "proposal"
  | "signed"
  | "delivery"
  | "completed"
  | "archived";
```

This machine should not absorb:

- candidate review logic
- block lifecycle logic
- render lifecycle logic

Those are parallel concerns.

---

## 6. Action / obligation machine

Consultation systems usually need explicit obligation tracking.

```ts
type ObligationState =
  | "proposed"
  | "acknowledged"
  | "committed"
  | "completed"
  | "cancelled";
```

This matters because many action items are not real commitments.

---

## Git Logic Layer

State machines alone are not enough because objects change.
Artefact needs git-like rules for how accepted content evolves.

## The working model

### Drafts are the working tree

Current mutable content lives in a draft layer.

This is where:

- typing happens
- edits accumulate
- AI suggestions are staged
- merges are previewed

### Canonical accepted state is the main branch

Accepted internal truth should behave like the default branch.

It is:

- stable
- reviewable
- versioned
- the source for future renders and diffs

### Alternate edits are branches

Any significant divergence should be branch-like.

Examples:

- AI proposes rewrite of an existing block
- synced source update conflicts with manual edits
- consultant wants to explore alternate framing
- a risky merge needs review before replacing accepted content

### Approval is merge

Review resolves whether a branch-like change becomes canonical.

Possible outcomes:

- merge cleanly
- merge with edit
- reject
- supersede
- keep as sibling instead of merge

### Publish is tag or release

Publishing should pin a stable revision set.

That means:

- the client-visible render points to an explicit set of revisions
- later edits do not silently mutate already-published outputs

### Restore is revert, not overwrite

If something needs to be undone:

- create a reverting revision
- preserve lineage
- preserve auditability

Do not hard-overwrite accepted history.

---

## Revision Graph Model

Artefact should not think only in linear version history.
It needs a revision graph.

Example:

```text
r1 -> r2 -> r3
       \
        r2b -> r2c
```

This allows:

- alternate drafts
- source/manual divergence
- conflict review
- merge decisions
- explicit ancestry

For many objects, the graph may remain linear most of the time.
That is fine.
The important part is that divergence is supported when reality requires it.

---

## What Gets Versioned

Not everything needs heavy revision semantics.
But some things absolutely do.

## Must be versioned

- block content
- structured block nodes
- room composition if room structure matters
- render configurations
- published render sets
- prompt playbooks or policy configurations

## Probably should be versioned

- visibility policies
- merge policy settings
- extraction rules
- template configurations

## Usually does not need deep git logic

- ephemeral sync job metadata
- transient UI state
- cache material

---

## The Relationship Between State Machines and Revisions

These two layers should interact cleanly.

## Example: candidate approval

1. Evidence arrives
2. System creates `candidate c1`
3. `c1` moves from `proposed` to `under_review`
4. Reviewer chooses `approved_merge`
5. System creates new revision `r8` for target object
6. Target object remains `stable` or moves to `published` later
7. Event log records both transition and revision creation

The important point:

- the **state machine** decides whether approval is legal
- the **revision system** records how content changed

---

## Example: manual edit after publish

1. Block is currently `published`, pinned at revision `r5`
2. Consultant edits block in draft workspace
3. System creates draft revision `r6`
4. Object may remain `published`, while new draft exists
5. New render build uses `r6` internally
6. Publishing again creates a new published revision set pointing to `r6`

This prevents live edits from silently mutating published outputs.

---

## Example: source sync collides with manual edit

1. Existing canonical block points to `r10`
2. Manual draft branch produces `r10a`
3. New source ingestion suggests `r10b`
4. System creates candidate with proposed merge
5. Reviewer chooses:
   - merge source into draft
   - merge manual into source
   - create sibling object
   - reject source update
6. Result becomes new revision `r11`

Without git logic, this becomes silent overwrite or messy duplication.

---

## The Main Architectural Principle

Use state machines for **truth transitions**.
Use git logic for **change management**.

Do not collapse them into one abstraction.

The product gets stronger when:

- truth transitions are explicit
- revisions are explainable
- merges are reviewable
- publishing pins stable revision sets
- restoring preserves lineage

---

## How This Applies to the Current Artefact Direction

Based on the current system direction, the most important applications are:

### 1. Candidate review as a hard trust boundary

All ingestion proposals should enter through a candidate state machine before mutating canonical state.

### 2. Drafts as real working state

Draft content should be the mutable layer.
Canonical accepted content should not be the live scratchpad.

### 3. One canonical revision model

Version history should unify under one revision graph.
Do not keep multiple competing history systems.

### 4. Publishing pins revision sets

Client-visible outputs should point to explicit accepted revisions, not floating mutable content.

### 5. Delete becomes archive plus lineage

Canonical objects should archive, not disappear.
Restoration should operate through revision history.

---

## Required Invariants

These rules must hold if the system is going to be trustworthy.

### Truth and authority

- No canonical mutation without an authority path.
- Candidate approval must be explicit and attributable.
- Source evidence must remain linked to accepted outcomes.

### Revision safety

- Canonical content is never silently overwritten.
- Published outputs always point to stable revision sets.
- Restore is implemented as lineage-preserving reversal, not destructive overwrite.

### Trust boundaries

- Draft, stable, and published states must remain distinct.
- Client-visible state must not accidentally read from internal draft state.
- Internal notes must not leak through render defaults.

### Operational behavior

- Failed builds and stale renders must be visible states.
- Conflicts between source updates and manual edits must become explicit review cases.
- Ambiguity must be representable without forcing false certainty.

---

## Minimal First Implementation

If implementing this incrementally, start with the smallest useful set.

## Phase 1

- candidate state machine
- real draft vs canonical separation
- single revision table for block content
- published render pinned to revision set

## Phase 2

- merge policy for source updates vs manual edits
- archive instead of delete
- render build lifecycle states

## Phase 3

- prompt and policy versioning
- branch-like alternate drafts
- room-level or artefact-level revision sets

---

## Recommended Data Model Direction

At a high level, the schema should evolve toward:

```ts
Evidence {
  id
  sourceType
  payload
  sourceMeta
  createdAt
}

Candidate {
  id
  evidenceId
  targetObjectId?
  proposedType
  proposedPayload
  state
  confidence
  createdAt
  resolvedAt?
  resolutionMeta?
}

CanonicalObject {
  id
  type
  state
  currentRevisionId
  createdAt
  archivedAt?
}

Revision {
  id
  objectId
  parentRevisionId?
  branchKey?
  content
  createdAt
  actor
}

PublishedRender {
  id
  intent
  state
  revisionSetId
  createdAt
  publishedAt?
}
```

This is conceptual, not final schema.
But the separation is the important part.

---

## The Deep Product Framing

Artefact should behave like:

- a workflow-state system for authority
- a git-like system for revision control
- an event log for full history
- a render system for context-specific outputs

So the deeper product framing is:

> Artefact is a canonical workflow system where state machines govern what becomes true, and git logic governs how truth evolves over time.

That is a much stronger architecture than:

- "AI writes into rooms"
- "everything is just blocks"
- "history is whatever the latest save produced"

---

## Final Rule

If a change affects truth, it needs a state transition.

If a change affects history, it needs a revision.

If a change affects what outsiders rely on, it needs a published pin.
