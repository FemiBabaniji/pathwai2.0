# Truth Authority Model

This document captures the deeper theory behind the planned backend changes.

It is not a schema doc.
It is not an implementation checklist.

Its purpose is to answer a harder question:

- what kind of truth system is this product actually trying to be

If that question stays fuzzy, the backend will drift into a pile of:

- source sync
- AI summaries
- candidate blobs
- blocks that carry too much semantic weight

That may demo well.
It will not become trustworthy software.

## Core claim

Artefact should not be modeled as:

- an artefact builder with ingestion helpers

It should be modeled as:

- a trust-ranked consultation truth engine with a render layer

That is the deeper abstraction.

The system is not valuable because it stores documents.
It is valuable because it governs how consultation truth is declared, observed, inferred, reviewed, revised, and published.

## The real problem

The current shallow framing is:

```text
source -> summary -> candidate -> block -> render
```

That framing breaks down because it compresses too many different authority classes together.

It treats these as if they are roughly the same thing:

- what the consultant says matters
- what the sources show
- what the model infers
- what the system believes is currently true
- what has been explicitly reviewed
- what is safe to publish

Those are not the same.

They must be separated or trust fails.

## The correct framing

The system should be understood as a ranked truth pipeline:

```text
foundation is declared
evidence is observed
interactions are normalized
signals are inferred
state is projected
canonical truth is reviewed
renders are derived
published truth is pinned
```

Each layer has:

- a different authority class
- a different failure mode
- a different review threshold
- a different audience scope

## Truth classes

### 1. Foundation truth

Definition:

- user-declared setup that exists before evidence arrives

Examples:

- goals
- workstreams
- deliverables
- stakeholder map
- scope boundaries
- reporting cadence
- source authority rules

Why it exists:

- the system needs a declared frame before it starts interpreting evidence

Authority:

- explicit but not infallible

Important note:

- foundation is not inferred truth
- it is operator-owned framing

Main failure mode:

- bad configuration biases downstream routing and relevance logic

### 2. Evidence truth

Definition:

- append-only observed source material

Examples:

- transcripts
- threads
- documents
- uploaded notes

Authority:

- low by default
- potentially high for narrow cases if source policy allows it

Important note:

- evidence is proof material, not canonical meaning

Main failure mode:

- people overread raw evidence as settled truth

### 3. Interaction truth

Definition:

- normalized unit of observed activity derived from one or more evidence items

Examples:

- a meeting
- a thread
- a document revision
- a note-taking session

Why it exists:

- downstream logic needs stable units of reasoning

Authority:

- structural, not semantic

Main failure mode:

- duplicate or fragmented interaction identity

### 4. Signal truth

Definition:

- inferred claim extracted from interactions with evidence and confidence

Examples:

- decision made
- risk raised
- approval granted
- scope change requested
- commitment made

Authority:

- inferential, not final

Important note:

- signals are for machine reasoning, not direct publication

Main failure mode:

- false precision from messy language

### 5. Projected operational truth

Definition:

- current system belief derived from many signals over time

Examples:

- active risks
- open commitments
- current decisions
- stakeholder tension
- scope pressure

Authority:

- operationally useful but revisable

Important note:

- this is the system's best current model
- it is not automatically publishable

Main failure mode:

- projections feel authoritative without being explainable

### 6. Canonical reviewed truth

Definition:

- semantic objects a human has reviewed and accepted into the consultancy's official state

Examples:

- approved decision block
- accepted risk register item
- approved deliverable state

Authority:

- high

Important note:

- review is the legitimacy boundary

Main failure mode:

- silent mutation after review

### 7. Published truth

Definition:

- externally visible output pinned to a stable reviewed input set

Examples:

- client portal
- board summary
- proposal render
- handover doc
- masked demo render

Authority:

- highest audience-facing class

Important note:

- publication is not just display
- it is a safety boundary

Main failure mode:

- unreviewed or stale truth leaking externally

## The important distinction

The product should not ask only:

- what content can we ingest

It should ask:

- what class of truth is this
- who owns it
- how strong is it
- what can challenge it
- who can see it
- what must happen before it becomes publishable

That is the correct systems question.

## Why blocks cannot remain the main semantic substrate

Blocks still matter.
They are the main reviewed narrative objects in the product.

But if blocks remain the only real semantic layer, the system will stay weak.

Why:

- multiple sources will repeatedly express the same fact
- the system will need to reason across time, not just per source item
- live operational views need state, not just prose
- reprocessing needs to update inferred understanding without rewriting approved narrative
- future agent behavior needs structured truth, not only text containers

So blocks should be treated as:

- reviewed expressions of truth
- not the first location where truth exists

## Why foundation must exist outside ingestion

Ingestion should not be the first place the system learns what matters.

If the system waits for source sync to establish structure, it becomes reactive to whatever happened to be captured first.

That is weak for consulting work because many important truths are prior constraints:

- agreed workstreams
- promised deliverables
- excluded scope
- reporting cadence
- client stakeholders
- internal operating assumptions

Those must be configurable before evidence arrives.

The correct relationship is:

- foundation frames interpretation
- evidence challenges or enriches foundation

Not:

- ingestion invents the engagement model from scratch

## The hidden problem: multiple truths

The backend plan is only valid if it admits that the system will contain multiple kinds of truth at once.

For example:

- the foundation may say the engagement has three workstreams
- evidence may suggest a fourth pattern is emerging
- signals may infer scope pressure
- projections may believe the risk is active
- a reviewer may decline to promote that risk into canonical client-facing narrative

All of those can be true at once.

So the product needs explicit truth coexistence, not a fantasy of one perfectly unified truth object.

## The real missing abstraction

The missing abstraction is not "better ingestion."

It is:

- an authority model for consultation truth

That authority model must answer:

- which layer outranks which
- how disagreement is represented
- how one layer challenges another
- what requires review
- what can remain provisional
- what can be published

Without that model, more tables will not fix the architecture.

## Conflict is normal, not exceptional

The system should assume conflicts will happen between:

- foundation and evidence
- signals and prior projections
- projections and reviewed canonical blocks
- internal truth and publishable truth

These should not be treated as edge cases.
They are normal operating behavior in consultation work.

The system therefore needs:

- supersession rules
- challenge flows
- downgrade flows
- freshness semantics
- explanation traces

## Explanation is part of the architecture

If the system says:

- this is an active risk
- this is a likely scope issue
- this deliverable is under-supported

the operator must be able to inspect:

- which interactions contributed
- which evidence spans mattered
- which rules or prompts fired
- whether the result is inferred, reviewed, or published

This is not a UI nicety.
It is a trust requirement.

## Trust-ranked design principles

The system should be designed around these principles:

1. Declared truth and observed truth are not the same.
2. Observed truth and inferred truth are not the same.
3. Inferred truth and reviewed truth are not the same.
4. Reviewed truth and published truth are not the same.
5. Reprocessing may change inferences but must not silently rewrite reviewed history.
6. Publication requires stronger guarantees than internal operation.
7. Every important claim needs lineage.
8. Conflicts must be modeled, not hidden.

## What this means for the backend

The backend should evolve toward:

```text
foundation
  -> evidence ledger
  -> canonical interactions
  -> signal extraction
  -> state projections
  -> candidate proposals
  -> reviewed canonical blocks and registers
  -> revisioned render inputs
  -> published outputs
```

This is not architecture for its own sake.
It is the minimum structure required if the product wants to support:

- trustworthy live engagement state
- explainable AI extraction
- durable review boundaries
- render safety
- replay and reprocessing
- cross-engagement learning

## Required invariants

- Foundation must be explicitly declared and versioned outside ingestion.
- Evidence must be append-only and retain source lineage.
- Interactions must have stable identity independent of summaries.
- Signals must cite evidence and carry confidence.
- Projections must be derivable and explainable.
- Reviewed canonical truth must be immutable except through explicit revision flows.
- Published outputs must pin to stable reviewed inputs.
- Conflicts between truth classes must be representable.
- No reprocessing step may silently rewrite reviewed or published truth.

## Best interpretation of the product

The best interpretation is not:

- "software that turns calls, email, and docs into blocks"

It is:

- "software that governs the lifecycle of consultation truth from declared foundation to published evidence-backed outputs"

That is the theory the implementation should now follow.
