# Artefact Evidence And Truth UI Spec

This document defines the next UI iteration for Artefact.

It is not a backend schema doc.
It is not a visual design file.

Its purpose is to make one product decision concrete:

- Artefact should use a single shell with two explicitly different surface classes:
  - `Evidence`
  - `Truth`

The system should keep the room navigation model.
It should stop pretending that evidence and truth are the same kind of object.

---

## Core UI principle

Artefact should feel like one product with one navigation language.

It should not feel like:

- an inbox product bolted onto an editor
- a room editor pretending to be a source reader
- a truth system that cannot distinguish proof from narrative

The correct principle is:

```text
one shell
one navigation model
two authority classes
two visibly different surface behaviors
```

Consistency should live in:

- layout rhythm
- navigation
- state transitions
- promotion flow

Consistency should not require:

- identical cards
- identical detail views
- identical editing controls
- identical room semantics

---

## Information architecture

The artefact shell should expose these primary sections:

- `Truth`
- `Evidence`
- `Integrations`
- `Participants`
- `Settings`

The current room model remains, but rooms are now grouped into two families.

### Truth family

Truth rooms contain reviewed or actively authored working state.

Recommended default truth rooms:

- `Scope`
- `Decisions`
- `Risks`
- `Outcomes`
- `Deliverables`

These rooms remain:

- editor-forward
- canonical or near-canonical
- render-relevant
- suitable for refinement, curation, and publication

### Evidence family

Evidence rooms contain source-native observed material.

Recommended default evidence rooms:

- `Emails`
- `Meetings`
- `Discord`
- `Docs`

These rooms are:

- denser
- source-shaped
- triage-oriented
- low-editability by default

They are not canonical truth rooms.

---

## Shell layout

Use the same three-part shell across both families:

1. Left rail
- Artefact family switch
- room list for the active family

2. Middle pane
- room contents list

3. Right pane
- selected item detail
- actions related to that item

This preserves the room-navigation principle while allowing item behavior to differ.

---

## Surface class behavior

## Evidence surfaces

Evidence surfaces should feel like observed source material inside the Artefact shell.

They should communicate:

- this happened
- this was captured
- this may matter
- this is not yet accepted truth

### Evidence room interaction rules

- The list should be denser than truth rooms.
- Metadata should be visible before long-form content.
- Items should open into source-native reading views.
- Editing should be minimal and secondary.
- Primary actions should be about promotion, linking, and triage.

### Evidence item actions

Each evidence item should support:

- `Create truth block`
- `Use AI to draft`
- `Link to existing truth`
- `Mark irrelevant`
- `View lineage`

Optional advanced actions:

- `Create risk`
- `Create decision`
- `Create action item`
- `Challenge existing truth`

The important rule:

- evidence actions create transitions into truth
- they do not silently mutate truth

### Evidence list behavior

Evidence lists should prioritize scanability and status.

Suggested list badges:

- `new`
- `reviewed`
- `promoted`
- `linked`
- `dismissed`
- `needs review`

Suggested controls:

- filter by source subtype
- filter by promoted state
- filter by participant/date
- group by thread/session/channel where appropriate

## Truth surfaces

Truth surfaces should feel like curated working state.

They should communicate:

- this is what we currently believe matters
- this can be edited
- this may be reviewed, rendered, and published

### Truth room interaction rules

- Use the current editor-forward room logic.
- Preserve blocks as editable narrative/semantic objects.
- Support ordering, refinement, visibility, and render inclusion.
- Show evidence lineage without collapsing back into source-reader mode.

### Truth room primary actions

- `Edit`
- `Review`
- `Feature for render`
- `Attach evidence`
- `Inspect supporting evidence`

Truth rooms should never feel like source feeds.

---

## Item anatomy

Evidence and truth should not share identical card anatomy.

## Evidence card anatomy

Evidence cards must stay source-native.

### Email evidence card

- subject
- from
- to
- sent time
- body preview
- status badge
- linked truth count

### Meeting evidence card

- meeting title
- participants
- date/time
- transcript preview
- status badge
- linked truth count

### Discord evidence card

- channel or thread name
- sender
- timestamp
- excerpt
- status badge
- linked truth count

### Document evidence card

- title
- document type
- last updated
- preview excerpt
- status badge
- linked truth count

## Truth block anatomy

Truth blocks remain closer to the current block system.

Each truth block should show:

- title
- block type
- room
- short preview
- visibility
- render state
- source lineage count

Truth blocks should not render like inbox items.

---

## Detail pane behavior

The detail pane should preserve the shell pattern but differ by surface class.

## Evidence detail pane

The evidence detail pane is for reading and deciding.

It should include:

- source metadata header
- source-native body/transcript/messages
- linked truth objects
- AI suggestions
- promotion actions

Examples:

### Email detail view

- subject
- from / to / cc
- sent date
- thread context if available
- exact email body
- linked blocks or proposals
- actions:
  - `Create truth block`
  - `Use AI to draft`
  - `Link to existing truth`

### Meeting detail view

- meeting title
- participants
- time
- transcript
- extracted moments or decisions
- actions to promote

## Truth detail pane

The truth detail pane is for refinement and control.

It should include:

- editable block title/content
- visibility and render controls
- evidence references
- revision state
- related truth objects

The truth detail pane should not open as a source-reader first.

---

## Promotion flows

Promotion is the key interaction boundary between evidence and truth.

It must be explicit.

## Manual promotion

Flow:

1. User opens an evidence item
2. User clicks `Create truth block`
3. Drawer or modal opens
4. User chooses:
- target truth room
- block type
- initial title/content
5. User confirms creation

Result:

- a draft truth block is created
- lineage back to the evidence item is stored

## AI-assisted promotion

Flow:

1. User opens an evidence item
2. User clicks `Use AI to draft`
3. System proposes:
- candidate room
- candidate block type
- candidate title/content
- extracted decisions, risks, or actions
4. User reviews and edits
5. User confirms creation or dismisses

Result:

- AI accelerates drafting
- AI does not silently define truth

## Link-only flow

Flow:

1. User opens evidence item
2. User clicks `Link to existing truth`
3. User selects an existing truth block
4. System stores lineage

Result:

- no new truth block is created
- existing truth gains supporting evidence

---

## Visual distinction rules

The system should feel coherent but not symmetrical.

## Evidence surfaces should be

- denser
- metadata-first
- source-labeled
- lower edit affordance
- triage-oriented

## Truth surfaces should be

- more spacious
- editor-forward
- canonical in tone
- structured for refinement
- render-aware

The user should be able to tell within seconds:

- this is observed source
- this is working truth

without needing to inspect small labels.

---

## Naming guidance

The UI should keep the room-navigation pattern, but user-facing labels must remain precise.

Recommended nav labels:

- top level:
  - `Truth`
  - `Evidence`
- inside `Evidence`:
  - `Emails`
  - `Meetings`
  - `Discord`
  - `Docs`

Recommended language:

- `evidence item`
- `truth block`
- `promote to truth`
- `linked evidence`

Avoid language that collapses the two:

- do not call evidence items “blocks”
- do not imply that synced source is already accepted state

---

## Lineage requirements

Every truth object created from evidence must retain lineage.

Minimum lineage fields in the UI model:

- source type
- source id
- interaction or thread id where applicable
- created manually vs AI-assisted
- promoted by
- promoted at

The UI should expose:

- `View source`
- `View related truth`
- source count on each truth block

Lineage is not optional metadata.
It is part of trust.

---

## State model

The UI must represent evidence and truth states separately.

## Evidence item states

- `synced`
- `reviewed`
- `promoted`
- `linked`
- `dismissed`

## Truth block states

- `draft`
- `reviewed`
- `featured`
- `published-derived`

These must not be collapsed into one generic status model.

---

## UX anti-patterns to avoid

- Do not render raw email as a generic truth block first.
- Do not mix evidence items directly into truth room lists.
- Do not make evidence surfaces feel equally editable as truth surfaces.
- Do not make promotion a silent background side effect.
- Do not hide supporting evidence behind deep metadata panels.
- Do not use AI output as if it were already reviewed truth.

---

## Minimum viable rollout

The first implementation should be staged.

### Phase 1

- Add top-level `Evidence` beside `Truth`
- Add `Emails` evidence room first
- Keep current truth rooms intact
- Support exact email reading in evidence detail
- Add `Create truth block`
- Add `Use AI to draft`
- Add lineage from created truth block back to email evidence

### Phase 2

- Add `Meetings`
- Add `Discord`
- Add `Docs`
- Add link-only flow
- Add evidence status badges and filtering

### Phase 3

- Add richer promotion targets beyond generic blocks
- support risk/register/decision object creation where appropriate
- add challenge and supersession flows
- improve AI prioritization and grouping

---

## Final product test

The design is correct if:

- the user can read source evidence without feeling they are already editing canonical truth
- the user can promote evidence into truth without losing lineage
- truth rooms still feel like Artefact
- evidence surfaces still feel clearly different from truth surfaces
- the shell feels unified even though the object behaviors differ

That is the target.
