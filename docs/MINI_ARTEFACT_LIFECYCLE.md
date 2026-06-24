# Mini Artefact Lifecycle

This document defines how Artefact should support work before an engagement is formally won.

The purpose is not to turn Artefact into a generic CRM.
The purpose is to let consulting work begin at first serious interest, then carry that context forward into delivery.

## Core idea

Artefact should support two related operating objects:

- `mini artefact`
- `main artefact`

The mini artefact exists during:

- intake
- discovery
- qualification
- proposal shaping
- early stakeholder alignment

The main artefact exists during:

- signed engagement setup
- active delivery
- reporting
- completion
- archive / reusable proof mode

The important design rule is:

- the main artefact should not start from zero

Consulting context usually begins before the contract is signed.
If the system only initializes after the deal closes, the user loses:

- discovery context
- early stakeholder mapping
- scope assumptions
- proposal rationale
- risks surfaced during sales
- proof assembled to win the work

That creates unnecessary re-entry work and weakens the continuity of the product.

## What a mini artefact is

A mini artefact is a pre-engagement context object.

It is lighter, less certain, and more hypothesis-heavy than a main artefact.

It should help the consultant:

- capture opportunity context
- shape scope
- organize meetings and notes
- generate branded outputs during sales
- build continuity into delivery if the work proceeds

It should not try to become a full CRM, forecasting tool, or sales management suite.

## Product framing

Artefact is a white-label consulting operating system.

That means the mini artefact should support the early consulting motion, not just the delivery motion.

The product story becomes:

```text
interest appears
  -> consultant opens a mini artefact
  -> context accumulates during discovery and proposal shaping
  -> branded outputs help win and shape the work
  -> selected truth is promoted into a main artefact
  -> delivery continues in the same system
```

This lets Artefact help with sales without becoming "CRM software."

## Why this matters strategically

This extension is strong because it creates continuity across the full consulting lifecycle:

- sales
- scope formation
- proposal
- delivery
- proof reuse

That produces three benefits:

### 1. Less restart friction

The consultant does not need to reconstruct the engagement after signing.

### 2. Better scope memory

Proposal assumptions and early risks stay visible and challengeable later.

### 3. Stronger white-label surface

The consultant can start using branded outputs and branded context handling earlier in the relationship, which makes the product visible before delivery even begins.

## Truth authority implications

Mini artefacts should not be treated as fully authoritative delivery truth.

They contain:

- hypotheses
- proposals
- tentative scope
- partial stakeholder maps
- early inferences
- political ambiguity

So the system should treat mini artefact state as a distinct truth class:

- `pre_engagement_truth`

This class sits between:

- declared foundation framing
- reviewed canonical delivery truth

It is stronger than raw notes alone, but weaker than signed engagement truth.

## Recommended truth ranking

For pre-sales and intake, the practical order should be:

```text
declared opportunity framing
  -> observed discovery evidence
  -> normalized pre-engagement interactions
  -> inferred opportunity signals
  -> proposed scope / stakeholder / risk state
  -> reviewed proposal-stage truth
  -> promoted delivery foundation
  -> reviewed delivery truth
```

The key rule:

- not everything in a mini artefact should automatically become delivery foundation

Promotion must be explicit.

## What belongs in a mini artefact

The mini artefact should hold:

- client / opportunity summary
- problem framing
- proposed workstreams
- proposed deliverables
- discovery meeting notes
- stakeholder map
- assumptions
- known constraints
- open questions
- proposal risks
- evidence and source material
- proof blocks from prior work
- next-step commitments

These should all be treated with pre-engagement authority semantics.

## What a mini artefact should produce

It should support white-label outputs such as:

- discovery recap email
- intake memo
- scoping summary
- proposal deck
- statement-of-work draft support
- decision recap from discovery calls
- follow-up note after stakeholder meetings

Important rule:

- these outputs are helpful for winning and shaping work
- they do not automatically convert speculative statements into delivery truth

## Relationship to the FDE

The FDE is one output surface, not the whole product.

Within the mini artefact stage, the FDE can help produce:

- lightweight opportunity presentations
- branded discovery recaps
- proposal-style artifacts

Within the main artefact stage, the FDE can help produce:

- board updates
- client summaries
- handovers
- case-study-safe demo outputs

So the FDE should operate across both stages, but with different authority inputs.

## Suggested mini artefact structure

A default mini artefact might include:

- `Opportunity`
- `Context`
- `Stakeholders`
- `Discovery Notes`
- `Scope Hypotheses`
- `Proposed Deliverables`
- `Risks / Constraints`
- `Proof / Prior Work`
- `Next Steps`

Visibility defaults may differ from the main artefact.

Likely starting point:

- almost everything is consultant-only
- some outputs become client-shareable renders

## Promotion to main artefact

Promotion should be a governed step, not a copy operation.

When an opportunity becomes a real engagement, the system should support:

- `promote_to_main_artefact`

This flow should let the consultant choose what carries forward.

Recommended promotable objects:

- accepted problem framing
- selected workstreams
- agreed deliverables
- confirmed stakeholders
- approved scope statements
- reviewed decisions from discovery
- relevant source evidence
- active risks worth carrying into delivery foundation

Recommended non-automatic carryover:

- speculative assumptions
- tentative asks
- low-confidence stakeholder inferences
- politically sensitive internal notes
- unreviewed scope ideas

## Promotion semantics

Promotion should create:

- delivery foundation objects
- optional initial canonical blocks
- linked evidence lineage back to the mini artefact

Promotion should not:

- flatten uncertainty into certainty
- overwrite delivery truth later without review
- erase proposal-stage history

The system should preserve lineage such as:

- "this delivery scope statement originated from proposal-stage assumption X"
- "this stakeholder record was first created during discovery call Y"
- "this risk was observed pre-signature and remained active after kickoff"

## State transition model

The lifecycle should look like this:

```text
lead
  -> mini artefact created
  -> discovery context accumulates
  -> proposal and intake outputs generated
  -> opportunity either archived, lost, or advanced
  -> if advanced, selected truth is promoted
  -> main artefact initialized
  -> delivery continues with inherited context
```

Terminal mini artefact outcomes:

- `won`
- `lost`
- `paused`
- `archived`

Main artefact creation should typically happen only for:

- `won`
- sometimes `pilot`

## What this is not

This should not turn into:

- broad CRM pipeline management
- revenue forecasting
- rep coaching
- generalized account intelligence
- generic prospect database software

Those expand the product in the wrong direction.

The focus should remain:

- consulting context accumulation
- scope shaping
- branded client-facing outputs
- continuity into delivery

## PMF implication

This extension helps PMF if it reinforces the white-label consulting OS thesis.

It hurts PMF if it turns Artefact into a weak CRM clone.

The winning interpretation is:

- Artefact starts at first serious client interest
- helps the consultant run discovery and shape the work
- then becomes the delivery system without resetting context

That is much stronger than starting only after the deal is closed.

## Required invariants

- Mini artefact truth must be distinguishable from delivery truth.
- Pre-engagement assumptions must not silently become delivery facts.
- Promotion into a main artefact must be explicit and selective.
- Evidence lineage must survive promotion.
- White-label outputs from mini artefacts must respect visibility and audience rules.
- Lost or archived opportunities must remain reusable as internal proof without polluting delivery truth.
- The product must not require full CRM complexity to make mini artefacts valuable.

## Best product interpretation

The best interpretation is:

- mini artefacts are pre-engagement consulting workspaces
- main artefacts are delivery workspaces
- both belong to the same white-label consulting operating system

That gives the consultant one continuous system from first call to final handover.
