# Block Editor UX Audit

## Purpose

This document defines the design principles the block editor should follow, audits the current `/create` block editing UX against those principles, and sets the standard for the next implementation pass.

The goal is not to make the editor feel "richer." The goal is to make writing, structuring, and publishing blocks feel obvious, calm, and trustworthy.

## Product Context

The block editor is not a generic notes tool. It sits inside a system with a specific model:

- sources ingest evidence
- candidates are reviewed
- approved content becomes canonical blocks
- consultants refine blocks in the editor
- renders derive from blocks

That means the editor has two jobs:

1. let a consultant write and structure content naturally
2. make publishing and render inclusion legible without exposing internal machinery

## Principles

### 1. Writing comes before structure

The first thing a user should feel is "I can write here," not "I need to manage node types."

Implications:

- the title and primary text cursor should dominate the page
- structure controls should appear only when relevant
- the interface should default to document flow, not control chrome

### 2. Progressive disclosure beats persistent control density

Advanced controls should not be visible all the time. Show them on focus, hover, or explicit expansion.

Implications:

- reorder, indent, outdent, transform, and remove controls should be secondary
- metadata should live in a side rail or collapsed section
- the default state should show content, not editor mechanics

### 3. Direct manipulation should happen where the user is typing

If a user types `/`, the block menu should appear at the cursor. If they press Enter, the next block should appear below. Commands must happen in context.

Implications:

- no separate slash-command form
- no detached "insert" utility below the document
- typing behavior should map to expected document behavior

### 4. The document should look like a document

A block-based editor still needs visual rhythm and hierarchy. Nested content should feel like authored structure, not cards nested inside cards.

Implications:

- reduce full bordered shells around every node
- use spacing, indentation, typography, and subtle handles for hierarchy
- reserve strong chrome for selected or special node types only

### 5. Publishing language must be user-legible

Users do not think in "featured" if the product promise is "approve a block, every render updates."

Implications:

- `featured` is implementation language
- the UX should say `Include in renders` or equivalent
- ideally, the user can see which outputs a block affects

### 6. Evidence and attachments belong to the content flow first

Images, files, and links should feel insertable into the document, not bolted on as a form at the bottom.

Implications:

- upload/paste/drop should create inline content blocks
- a separate asset list can still exist, but it should be secondary

### 7. Save semantics should match the editing model

A document-style editor should not feel like a long form with a submit button.

Implications:

- drafts should autosave
- the explicit button should represent a stronger action such as `Checkpoint revision`
- save state should be ambient and trustworthy, not a large isolated CTA

## External Design Guidance

These principles align with established interaction guidance:

- Nielsen Norman Group on progressive disclosure and reducing visible complexity:
  - https://www.nngroup.com/articles/progressive-disclosure/
- Nielsen Norman Group on recognition over recall:
  - https://www.nngroup.com/articles/recognition-and-recall/
- Material Design guidance for text fields and content emphasis:
  - https://m3.material.io/components/text-fields/overview

These are not being applied literally. They are being used as constraints:

- reduce visible complexity
- keep actions near the object being edited
- make the primary content path visually dominant

## Audit of Current UI

Code references below point to the current block editor in:

- [EngagementComposer.tsx](/Users/femiade/my-next-app/src/components/create/EngagementComposer.tsx)

### 1. The editor foregrounds mechanics over writing

Current issue:

- each node begins with a visible control row for type switching and structure operations
- see [EngagementComposer.tsx#L689](/Users/femiade/my-next-app/src/components/create/EngagementComposer.tsx#L689)

Why it is wrong:

- the first interaction is managing structure
- the user sees schema before they see language

Design principle violated:

- writing comes before structure

### 2. Slash commands are detached from the cursor

Current issue:

- slash insertion exists as a separate section with its own input and `Insert` button
- see [EngagementComposer.tsx#L1306](/Users/femiade/my-next-app/src/components/create/EngagementComposer.tsx#L1306)

Why it is wrong:

- slash is supposed to be a writing behavior
- the current implementation reads like a utility panel

Design principle violated:

- direct manipulation should happen where the user is typing

### 3. The content area looks like nested cards, not a document

Current issue:

- every node gets a bordered container
- nesting is expressed by repeated card shells and left margin
- see [EngagementComposer.tsx#L678](/Users/femiade/my-next-app/src/components/create/EngagementComposer.tsx#L678)

Why it is wrong:

- the page feels like a UI builder
- nested ideas do not feel document-like

Design principle violated:

- the document should look like a document

### 4. Render inclusion is hidden behind internal wording

Current issue:

- the publishing control is a star toggle labeled `featured` / `feature this block`
- see [EngagementComposer.tsx#L1272](/Users/femiade/my-next-app/src/components/create/EngagementComposer.tsx#L1272)

Why it is wrong:

- this does not map to the user mental model
- it is unclear whether this affects board summaries, portal views, handover, or all outputs

Design principle violated:

- publishing language must be user-legible

### 5. Assets are handled as a detached form

Current issue:

- the block editing surface has a separate assets section with upload and manual link entry
- see [EngagementComposer.tsx#L1374](/Users/femiade/my-next-app/src/components/create/EngagementComposer.tsx#L1374)

Why it is wrong:

- assets do not feel like part of the authored content
- the editor behaves more like a record editor than a writing environment

Design principle violated:

- evidence and attachments belong to the content flow first

### 6. Save behavior still feels form-like

Current issue:

- `Save block` is still a large explicit action
- visible in the current screen and tied to the detail surface

Why it is wrong:

- the user is editing continuously
- the interface suggests data entry followed by submission

Design principle violated:

- save semantics should match the editing model

### 7. Metadata is overexposed during writing

Current issue:

- visibility, type, source, mode, assets, and created are all shown prominently in the main flow

Why it is wrong:

- these are not the primary task during authoring
- they compete with the act of writing

Design principle violated:

- progressive disclosure beats persistent control density

## Screenshots-Based Assessment

From the current screenshots:

1. the block page is sparse but still cognitively noisy
2. the strongest visual element near the top is still the control row, not the writing field
3. the slash system clearly reads as a separate admin widget
4. the assets panel reads like a database form, not an editorial workspace
5. the render inclusion control is effectively missing in user language

The screens confirm that the issue is not missing capability. The issue is emphasis.

## What the Editor Should Become

### Main canvas

- editable title
- immediate body block below
- Enter creates the next block
- `/` opens inline type menu
- images/files/links can be inserted inline
- node chrome appears only on hover/focus

### Right rail

- `Include in renders` toggle
- affected outputs summary
- visibility
- source lineage
- attachments/evidence library
- save state and revision checkpoint

### Save model

- drafts autosave
- button becomes `Checkpoint revision`
- render state appears as:
  - `Saved`
  - `Checkpointed`
  - `Used in 3 renders`
  - `Board summary stale`

## Immediate Changes Required

### High priority

1. Replace `featured` language with `Include in renders`
2. Remove the detached slash insert box
3. Hide most per-node controls until hover/focus
4. Move metadata into a side rail or collapsed section
5. Replace `Save block` with draft autosave plus `Checkpoint revision`

### Medium priority

1. Make Enter create a sibling block
2. Support inline image/file insertion
3. Show `Used in` render surfaces near the inclusion control
4. Reduce border density on node shells

### Lower priority

1. Drag handles for reorder
2. Inline floating slash menu
3. Per-render inclusion rules instead of one global inclusion toggle

## Standard for the Next Pass

The next pass should be considered successful only if:

1. a new user can click into a block and immediately start writing
2. they do not need to understand `block tree`, `featured`, or node hierarchy controls to get value
3. render inclusion is obvious in plain language
4. media insertion feels native to the document flow
5. save state feels ambient and trustworthy

## Summary

The current editor is no longer data-model naive, but it still exposes too much of the system’s internal structure. The next design pass should not add more power. It should hide the machinery and make authoring feel direct.
