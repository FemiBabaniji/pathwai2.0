# Accelerator Portal Builder Questionnaire UI Rules

## Purpose

This document captures the accepted direction for the Portal Builder
questionnaire screen. Incoming HTML references are source material for behavior,
hierarchy, and interaction, but implementation must stay inside the existing
Accelerator Solutions table visual system.

The screen is not a portal preview canvas. It is the operator surface for
building the member instantiation intake: the questionnaire a signed-in member
answers after login so the runtime can create and populate that member's portal
object.

## Hard Rules

- Retain the Solutions table header system, breadcrumbs, status pill, and action
  placement.
- Use the same background, max-width, text scale, row density, tab discipline,
  border color, and quiet neutral palette as the Solutions table area.
- Keep the builder body one column. The main page is for questionnaire authoring.
- Do not show a persistent widget preview, inspector rail, contract sidebar, or
  portal mock beside the questionnaire.
- Widgets appear only through preview mode or through the widget library add
  action that creates questionnaire groups.
- Remove subway diagrams, oversized cards, raw token dumps, and decorative
  explanation panels from the primary authoring path.
- A group row must be compact, table-like, and expandable.
- An expanded group must show the questions inside that group immediately.
- A question row must be clickable and reveal the member-facing question block
  attached to that field.
- Member-facing preview comes first in the question detail. Wiring, source, and
  contract metadata are secondary and collapsed by default.
- Source configuration belongs in the Sources tab. It must describe answer
  sources used to instantiate a member object, not operator setup of the whole
  system.
- Minimize belongs in its own tab. It proposes ways to reduce initial member
  friction without hiding required contract blockers.

## Primary Screen Structure

The page uses the existing Solutions detail header, then a compact tab row:

- Questions: default tab, shows group count and total question count.
- Sources: lists answer sources and connector health.
- Minimize: lists reductions that can defer or prefill questions.
- Search: right-aligned input for group name, question label, or object path.

The Questions tab contains:

- A small eyebrow, title, and one-sentence description.
- A single meta row with group count, question count, and widget contract
  readiness.
- A list of questionnaire groups.
- Add widget questions and new custom group affordances after the groups.
- A quiet saved/schema summary only when real persisted evidence exists.

## Group Row Contract

Each group row represents one questionnaire group created from a widget contract,
source template, or custom operator group.

It must show:

- caret / expand affordance
- group title
- one short subtitle describing what member answers populate
- question count
- source badge such as `Airtable`, `Portal form`, `Upload`, or `Manual`
- readiness status such as `Ready`, `Needs intake`, or `Contract pending`

When open, the group shows a table-like question list with columns:

- index
- question label
- type
- maps to
- required/optional

## Question Detail Contract

Clicking a question opens only that question detail inside the group.

The detail starts with a member-facing preview:

- "Member sees this" eyebrow
- editable prompt text when persistence exists; otherwise read-through copy
- optional helper text
- an answer mock matching the field type
- required/type/validation summary

Wiring is secondary:

- collapsed by default
- reveals object path, widget, primitive/runtime, source type, validation, and
  surfaces when opened
- never appears as raw JSON or unformatted contract strings

## Field Type Presentation

The builder may infer a provisional member input from the widget field path until
the durable questionnaire schema stores an explicit type:

- `bio`, `summary`, `description`, `openTo`: long text
- `avatar`, `headshot`, `image`, `photo`: image upload
- `deck`, `document`, `file`, `upload`: file upload
- `links`, `url`, `website`: URL list
- `stage`, `status`, `cohort`, `label`: select
- `score`, `count`, `revenue`, `mrr`, `users`, `rate`: number
- `series`, `history`, `trend`: time series
- `experience`, `education`, `milestones`: repeating block
- `tags`, `strengths`, `growth`, `expertise`, `industries`, `supportAreas`:
  tag picker or multi-select

This inference must be labeled as presentation logic. Durable publish and
Temporal instantiation must still rely on persisted data contracts.

## Widget Library Rule

Adding a widget from the library creates its required questionnaire group(s) and
question fields. It must not open a separate portal preview in the questionnaire
page. The button label in this context is `Add widget questions`.

The library row should preview:

- widget name
- category
- surfaces
- number of question groups
- required fields
- first few suggested question labels

## Production Boundary

This page may visualize inferred questions from widget contract fields, but it
must not pretend that inferred fields are fully persisted custom questionnaire
blocks unless the backend saves them. If a control is not wired to persistence,
it must be disabled, hidden, or explicitly framed as a preview-only affordance.

