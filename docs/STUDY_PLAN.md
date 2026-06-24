# Study Plan

This plan is for getting good enough to make strong product and architecture decisions for Artefact.

It is not a generic frontend roadmap.
It is aimed at this exact product shape:

- source ingestion from systems like Gmail, Notion, Drive, Dropbox
- canonical engagement blocks
- consultant editing inside the system
- revisions and auditability
- render outputs like portal, board summary, pitch, handover, proposal, prospect mode

## Goal

By the end of this plan, you should be able to answer these questions clearly:

- What is canonical state?
- What is derived state?
- What should be append-only?
- What should be mutable?
- When should a save create a revision?
- What should a render depend on?
- How should sync work without corrupting consultant edits?
- What must be visible for trust, debugging, and compliance?

## How To Study

For each topic:

1. Read the material.
2. Write a short note in your own words.
3. Apply it back to Artefact.
4. Answer:
   - what in our product maps to this?
   - what in our product is currently wrong or weak?
   - what schema/API/UI changes would follow?

Do not only consume material. Convert it into product decisions.

## Week 1: Data Modeling

Focus:

- relational modeling
- canonical vs derived data
- normalization vs denormalization
- immutable history vs mutable tables
- constraints and indexes

Study:

- PostgreSQL docs:
  - tables, constraints, indexes, transactions
  - JSONB
  - row-level security
- a serious SQL/Postgres course or reference

What to apply in Artefact:

- engagement blocks
- drafts
- revisions
- render dependencies
- source ledgers

Questions to answer:

- what belongs on `engagement_blocks` vs related tables?
- what should be a row vs a JSON blob?
- what should never be deleted?

## Week 2: Distributed Systems Basics

Focus:

- idempotency
- retries
- eventual consistency
- background jobs
- stale vs fresh state
- failure handling

Primary reading:

- `Designing Data-Intensive Applications`
  - start here if you only read one serious book

Key concepts to extract:

- logs vs state
- derived views
- stream-like processing
- consistency tradeoffs
- exactly-once myths

What to apply in Artefact:

- Gmail/Notion sync
- ingestion queue dedupe
- render invalidation
- async builds

Questions to answer:

- how do we avoid duplicate candidates?
- what happens if sync runs twice?
- what should be synchronous vs async?

## Week 3: Workflow and State Machines

Focus:

- explicit states
- allowed transitions
- reversible decisions
- audit trails

Study:

- state machine design articles and workflow systems
- approval/review workflow examples

What to apply in Artefact:

- extraction candidates
- approval queue
- reject / approve / merge / revert flows
- render lifecycle: fresh, stale, building, failed

Questions to answer:

- what are the legal transitions for a candidate?
- what event record do we write for every resolution?
- what can be undone and how?

## Week 4: Editor Systems

Focus:

- document models
- block trees
- drafts vs revisions
- autosave
- collaboration basics

Study:

- Notion block model docs
- ProseMirror or Tiptap architecture
- Lexical docs
- basic OT/CRDT concepts

What to apply in Artefact:

- room editing
- block content trees
- inline media and attachments
- save semantics

Questions to answer:

- should a room be one big document or a set of canonical business blocks?
- what is a draft save vs a revision checkpoint?
- how should image upload appear in-flow?

## Week 5: Rendering and Template Systems

Focus:

- dependency graphs
- compilation pipelines
- cached builds
- template versioning
- preview vs published outputs

Study:

- build systems at a conceptual level
- static site generation / pipeline concepts
- templating and compilation articles

What to apply in Artefact:

- board summary
- pitch deck
- proposal
- prospect mode
- portal / handover

Questions to answer:

- what exact revision set was used for this render?
- when should a render be marked stale?
- how do we support live preview and frozen published outputs at the same time?

## Week 6: Product Architecture and Trust

Focus:

- domain modeling
- user trust boundaries
- auditability
- permissions
- operational visibility

Study:

- domain-driven design concepts at a practical level
- engineering writeups from Notion, Linear, Figma, Dropbox, Google Workspace

What to apply in Artefact:

- consultant trust
- client trust
- integration health
- compliance posture
- support/debug tooling

Questions to answer:

- what can modify canonical state?
- what is only evidence?
- what must be visible in the UI to make sync trustworthy?
- what logs/admin tools are mandatory before broader rollout?

## Core Reading List

Highest priority:

1. `Designing Data-Intensive Applications` by Martin Kleppmann
2. PostgreSQL official documentation
3. Notion API block model docs
4. Gmail and Google Drive change/sync docs
5. Dropbox sync/performance/sharing docs

Useful engineering references:

- ProseMirror docs
- Tiptap docs
- Lexical docs
- Figma, Notion, Linear engineering blogs

## Product-Specific Exercises

Do these while studying.

### Exercise 1: Define Truth Layers

Write down the exact layers for Artefact:

- source truth
- candidate truth
- canonical truth
- draft truth
- revision truth
- render truth

If any object appears in more than one layer, explain why.

### Exercise 2: Draw One Full Flow

Draw:

`Gmail thread -> source revision -> extraction candidate -> approval -> block draft -> revision -> board summary render`

Then answer:

- what is mutable?
- what is immutable?
- what is recomputable?

### Exercise 3: Define Save Semantics

Write exact rules for:

- autosave
- checkpoint
- publish
- revert

For each one, say which tables change.

### Exercise 4: Define Render Semantics

Write exact rules for:

- preview render
- live render
- published render
- stale render

For each one, say what revision set it depends on.

## Good Decision Checklist

Before making a product/system decision, answer:

1. What is the canonical object?
2. What is derived from it?
3. What is the failure mode?
4. What is the audit trail?
5. What can be recomputed?
6. What must be preserved forever?
7. What makes the user trust this?
8. What will become painful six months from now?

## Recommended Order If Time Is Tight

If you only have limited time, do this order:

1. `Designing Data-Intensive Applications`
2. PostgreSQL deeply
3. Notion/editor architecture
4. Gmail/Drive/Dropbox sync models
5. workflow/state-machine design
6. render/dependency systems

## Outcome

You do not need to become an academic.

You need enough judgment to design systems where:

- sync does not corrupt truth
- editing does not destroy provenance
- renders are trustworthy
- the UI reflects the real data model
- your product promise matches the actual architecture

That is the bar.
