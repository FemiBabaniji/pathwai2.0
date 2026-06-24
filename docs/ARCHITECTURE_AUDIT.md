# Architecture Audit

This is a blunt audit of the current system.

The goal is not to describe the intended architecture.
The goal is to identify where the product is still held together by incomplete decisions, transitional code paths, or architectural seams that will become production problems.

This document should be treated as a working checklist for removing "vibe-coded" behavior from the system.

## Standard

The software should meet this bar:

- canonical state is explicit
- mutable workspace state is explicit
- source lineage is preserved
- render outputs are explainable
- edits and sync do not silently corrupt each other
- publishable outputs are tied to stable revision sets
- delete/restore behavior is coherent
- provider failures are debuggable

If a feature does not clearly meet those conditions, it is not done.

## What Is Good

These decisions are directionally correct:

- source systems are treated as external evidence, not the canonical truth
- approval is intended to sit between ingestion and canonical state
- revisions are now modeled explicitly
- render builds and dependency tables exist
- `/create` is closer to one real workspace instead of multiple conflicting product surfaces

That foundation is good.
The problem is the distance between the foundation and the runtime implementation.

## Critical Gaps

### 1. Drafts Are Not Actually Drafts

Current reality:

- block editing still writes directly to `engagement_blocks`
- the system then snapshots that state into revisions

That means:

- canonical state is being mutated before checkpoint semantics apply
- drafts are not a protected mutable workspace
- revision checkpoints are documenting committed state after the fact

Why this is dangerous:

- you cannot cleanly separate "typing" from "approved product truth"
- render invalidation becomes noisy and conceptually muddy
- future collaboration or merge logic gets harder

What must be true:

- `engagement_block_drafts` and `engagement_block_nodes` become the primary mutable authoring layer
- `engagement_blocks` should hold stable semantic header data and pointers, not act as the live scratchpad
- revisions should be created from drafts, not from already-written canonical content

### 2. Candidate State Machine Is Still Not Runtime Truth

Current reality:

- the schema for `extraction_candidates` and `candidate_events` exists
- ingestion and approval behavior are still not fully migrated to this model

That means:

- the most important trust boundary in the product is still partly conceptual
- approval decisions are not yet consistently represented as explicit candidate resolution records

Why this is dangerous:

- you cannot reliably answer why a block exists
- undo/revert semantics stay weak
- source-to-canonical lineage is still softer than it should be

What must be true:

- all ingestion proposals land as candidates
- all candidate outcomes write state transitions
- approve-as-new, approve-as-merge, reject, supersede, and revert each have explicit event records

### 3. Two History Systems Still Exist

Current reality:

- old version history still exists through `engagement_block_versions`
- new revision architecture exists through `engagement_block_revisions`
- restore paths still depend on the old version table

Why this is dangerous:

- restore behavior is split across two incompatible models
- future bugs will come from "which history is real?"
- it blocks clean reasoning about revisions and published renders

What must be true:

- one revision system becomes canonical
- restore uses only the new revision model
- old version tables are migrated off and retired

### 4. Delete Semantics Are Wrong

Current reality:

- some new schema supports archival fields
- block delete still hard-deletes canonical blocks

Why this is dangerous:

- render provenance can be broken
- source lineage can disappear
- restore and audit logic weaken immediately

What must be true:

- canonical blocks are archived, not hard-deleted
- deletion should preserve lineage and revision history
- UI should distinguish archive from remove-from-view

### 5. Render Pipeline Is Better But Still Operationally Thin

Current reality:

- render builds and dependencies are now created
- renders can become stale
- public shares can pin to published builds

What is still thin:

- no robust async build system
- no retry model
- no render job visibility
- no clear operational distinction between transient failure and stale state

Why this matters:

- once usage grows, builds will fail for real reasons
- if failure handling is not explicit, trust collapses quickly

What must be true:

- render build lifecycle must have an execution model
- building/fresh/failed should correspond to real operational states
- failure reason, retry time, and last successful build should be visible

## Major But Not Yet Fatal Gaps

### 6. Editor Model Is Still Too Flat

Current reality:

- block documents are flat arrays of simple nodes
- no nesting
- no true block tree
- inline media is still weak

Why this matters:

- the product promise is closer to a Notion-like workspace
- the current editor is still a transitional structured textarea model

What must be true:

- content nodes support hierarchy
- uploads become in-flow nodes
- slash-command-like block insertion is possible
- the authoring model feels like document composition, not form editing

### 7. Source Merge Policy Is Underdefined

Current reality:

- provider content can be ingested
- consultant edits can happen in-system
- the merge boundary between new source changes and existing manual edits is still mostly product intent, not runtime policy

Why this matters:

- this is where trust breaks in knowledge products
- if new Gmail/Notion content appears after manual editing, the system must not silently overwrite meaning

What must be true:

- new source revisions create candidates, not silent block rewrites
- merge options must be explicit:
  - append
  - update existing block
  - create sibling block
  - reject

### 8. Asset Model Is Too Replace-Oriented

Current reality:

- block asset sync fully replaces assets on save

Why this matters:

- this is acceptable for early CRUD
- it is not strong enough for revision-aware, document-style authoring

What must be true:

- assets participate in revision snapshots cleanly
- uploads create identifiable document nodes or stable asset refs
- asset mutation is not just wholesale replacement forever

### 9. Internal Truth vs Publishable Truth Is Still Too Close

Current reality:

- the same block surfaces drive both consultant editing and client-facing outputs
- this is efficient, but still undergoverned

Why this matters:

- consultant workspace is allowed to be messy
- publishable renders need stronger trust boundaries

What must be true:

- published outputs must pin to stable revision sets
- "live" and "published" should remain explicit product states
- UI should make it obvious what is still draft-like vs what has been published externally

## Invariants

These are the rules the system must uphold.

If any route or UI path violates them, that path is wrong.

### Ingestion

- source revisions are append-only
- ingestion never silently mutates canonical blocks
- every candidate resolution is recorded

### Authoring

- drafts are mutable
- revisions are immutable
- canonical block headers remain stable semantic objects

### Rendering

- published renders depend on explicit revision sets
- live renders can be stale or fresh
- render dependency rows explain what a build used

### Deletion

- canonical blocks are archived, not destroyed
- audit history survives
- revision lineage survives

### Trust

- every client-facing output can be traced back to revisions
- every semantic block can be traced back to approvals and/or source lineage

## Migration Plan

This is the order to remove the biggest architectural seams.

### Phase 1: Make Drafts Real

Do:

- move editor writes to `engagement_block_drafts` and `engagement_block_nodes`
- stop using `engagement_blocks.content/editor_doc` as the live authoring store
- use explicit checkpoint actions to create revisions

After this phase:

- typing no longer mutates canonical truth directly

### Phase 2: Fully Migrate Candidate Workflows

Do:

- route all ingestion proposals into `extraction_candidates`
- implement candidate state transitions and events
- make queue UI consume the candidate model directly

After this phase:

- source -> candidate -> canonical is enforceable and debuggable

### Phase 3: Retire Old Version System

Do:

- move restore to `engagement_block_revisions`
- stop reading `engagement_block_versions`
- migrate old data if needed
- delete or deprecate old version paths

After this phase:

- only one revision/history model exists

### Phase 4: Fix Deletion and Archival

Do:

- replace hard delete with archive behavior
- update UI and API semantics accordingly
- ensure archived blocks still preserve revision and render lineage

After this phase:

- deletion no longer breaks provenance

### Phase 5: Harden Render Operations

Do:

- introduce real render job execution and retries
- add failure reasons and last successful build metadata
- expose build status in the UI

After this phase:

- render state reflects actual operational behavior

### Phase 6: Upgrade the Editor Model

Do:

- move from flat nodes to a true content tree
- support nested blocks, media blocks, and richer inline authoring

After this phase:

- the authoring experience and data model finally match

## Before Selling Harder

These should be true before the product is sold as a serious system rather than a founder-led pilot.

- drafts are real and separate from canonical truth
- candidate state machine is the real approval path
- old version history is retired
- hard delete is gone for canonical blocks
- render builds have retry/failure visibility
- provider sync behavior is observable and explainable
- published outputs pin to known revision sets

If those are not true, the software may still demo well, but it is not yet disciplined enough for stronger production claims.

## Decision Test

Before adding any new feature, ask:

1. Which layer does this belong to?
2. Is this mutable, immutable, or derived?
3. What is the failure mode?
4. What must be auditable?
5. Does this create a second path for canonical truth?
6. Does this weaken publishable trust?

If the answer is unclear, stop and model it first.

## Bottom Line

The system is no longer random.
But it still has transitional seams that will absolutely hurt later if they are left vague.

The biggest risks are:

- fake draft semantics
- incomplete candidate workflow migration
- dual history systems
- weak delete/archive behavior
- underpowered render operations

Those are the places where engineering discipline has to replace intuition next.
