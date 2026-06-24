# Hospitality Production Fix Plan

## Purpose

This document turns the findings in:

- [HOSPITALITY_LIFECYCLE_LIVE_PREVIEW_AND_CONTROL_ROOM_AUDIT.md](/Users/femiade/CoArray/docs/HOSPITALITY_LIFECYCLE_LIVE_PREVIEW_AND_CONTROL_ROOM_AUDIT.md)

into a concrete build sequence for getting hospitality to a production-aligned lifecycle-rendering system.

It is specifically aimed at fixing the current gaps around:

1. live portal preview
2. real lifecycle-event writeback
3. lifecycle-native control room
4. surfaced live portal/share slug
5. template rendering that actually responds to lifecycle state
6. removal of synthetic widget-registry preview scaffolding

---

## Problem Statement

The current hospitality stack is functional, but still hybrid.

Today it behaves more like:

```txt
template
-> synthetic portal state
-> snapshot/widget scaffolding
-> render

customer action
-> engagement block/event
-> portal-state rebuild
-> lifecycle sync
```

Production needs it to behave like:

```txt
lifecycle definition
-> lifecycle event
-> lifecycle record
-> template renderer
-> portal instance

customer portal / control room
-> asymmetric views over the same record
```

---

## Goals

### Functional goals

- portal editor can preview a real engagement-backed portal
- customer actions append lifecycle events
- lifecycle records become the canonical state source
- control room reads the same lifecycle record as the customer portal
- editor surfaces live portal URL, share URL, and control room URL
- template behavior follows lifecycle state instead of mock widget state

### Product goals

- preview feels live, not fake
- uploads and context submissions are traceable end to end
- control room actually shows operational truth
- stage rendering changes because lifecycle changed, not because preview forced it

### Non-goals

- redesigning the owner UI again
- replacing the block system
- deleting all legacy paths in one step
- full tenant rule-builder UX in the first cut

---

## Current Gaps To Fix

### Gap 1: Preview is synthetic

Current files:

- `src/app/api/hospitality/templates/[slug]/preview/route.ts`
- `src/lib/hospitality/editor-preview.ts`
- `src/app/dashboard/portal-editor/page.tsx`
- `src/lib/hospitality/automation-room.ts`

Current issue:

- preview builds fake portal state with placeholders
- selected stage is overlaid after the fact
- preview still inherits old `stageConfigs.widgets` synthesis

Needed outcome:

- `Live preview` reads a real engagement-backed lifecycle record + portal instance
- `Draft preview` reads a lifecycle fixture, not a synthetic widget snapshot

### Gap 2: Write path is not lifecycle-event native

Current files:

- `src/app/api/portal/[slug]/upload/route.ts`
- `src/app/api/portal/[slug]/context/route.ts`
- `src/lib/hospitality/repositories/lifecycle-event-repository.ts`
- `src/lib/hospitality/projector/portal-writeback.ts`

Current issue:

- uploads and context save real data
- but progression still starts from `engagement_events`
- `lifecycle_events` exists but is effectively unused

Needed outcome:

- one customer action traces as:

```txt
action
-> lifecycle_event
-> lifecycle_record
-> portal_instance
```

### Gap 3: Control room is not lifecycle-native

Current files:

- `src/app/api/engagements/[id]/control-room/route.ts`

Current issue:

- control room reads ledger/readiness/observation bundles
- it does not yet read the same lifecycle record and timeline as the customer portal

Needed outcome:

- control room becomes the operator surface over the same lifecycle truth

### Gap 4: Live slug/share link is not presented

Current files:

- `src/lib/live-deal-room/commands/create-room.ts`
- `src/app/api/engagements/[id]/share-token/route.ts`
- `src/app/dashboard/portal-editor/page.tsx`

Current issue:

- backend can generate the portal URL and share URL
- editor does not surface them

Needed outcome:

- editor shows:
  - live portal URL
  - share URL
  - control room URL
  - draft/live mode

### Gap 5: Lifecycle definition JSON is not the real interpreter

Current files:

- `src/lib/hospitality/projector/lifecycle-projector.ts`
- `src/lib/hospitality/projector/instance-sync.ts`
- `src/lib/hospitality/repositories/lifecycle-definition-repository.ts`

Current issue:

- lifecycle definition version is stored
- but transitions, blockers, next action, and visibility still live in TypeScript heuristics

Needed outcome:

- DB-owned lifecycle definition controls runtime behavior through a safe interpreter

---

## Target Architecture

```txt
customer/operator/system action
-> lifecycle_event
-> lifecycle reducer / projector
-> lifecycle_record
-> template binding
-> portal_instance
-> customer portal / control room
```

### Runtime rules

- lifecycle record is canonical
- portal instance is a cached rendered projection
- customer portal is a customer-safe view
- control room is an operator-rich view
- template editor previews either:
  - live engagement state
  - draft lifecycle fixtures

---

## Workstreams

## Workstream 1: Live Preview

### Objective

Make preview real enough to trust.

### Deliverables

1. engagement-backed live preview endpoint
2. draft preview fixtures driven by lifecycle state, not widget snapshots
3. live/draft toggle in editor
4. surfaced portal/share/control-room links

### File plan

#### Create

- `src/lib/hospitality/preview/build-live-preview.ts`
  - load engagement
  - load lifecycle record
  - load portal instance
  - return preview payload for editor

- `src/lib/hospitality/preview/build-draft-preview.ts`
  - build preview from:
    - template draft
    - lifecycle fixture
    - fixture evidence/doc state

- `src/lib/hospitality/preview/lifecycle-fixtures.ts`
  - `review_in_progress`
  - `action_needed`
  - `proposal_ready`
  - `agreement_pending`
  - `onboarding_starting`

#### Update

- `src/app/api/hospitality/templates/[slug]/preview/route.ts`
  - accept `mode=live|draft`
  - accept `engagementId`
  - for `live`, use `build-live-preview`
  - for `draft`, use `build-draft-preview`
  - stop using placeholder seed data as the primary path

- `src/lib/hospitality/editor-preview.ts`
  - support preview mode metadata
  - stop force-overriding stage in a way that breaks real lifecycle preview
  - use fixture stage only when mode is `draft`

- `src/app/dashboard/portal-editor/page.tsx`
  - add preview mode selector
  - add engagement selector or bind current engagement when available
  - show:
    - `Open live portal`
    - `Copy share link`
    - `Open control room`
    - draft/live badge

### Acceptance criteria

- preview can render a real engagement-backed portal
- preview can render lifecycle fixtures without placeholders
- preview payload no longer depends on `[property address]` style mock content
- editor exposes live URLs

### Test plan

- `tests/unit/hospitality-editor-preview.test.ts`
- add `tests/api/hospitality-template-preview-live.route.test.ts`
- add `tests/unit/hospitality-preview-fixtures.test.ts`

---

## Workstream 2: Lifecycle-Event Native Writeback

### Objective

Make lifecycle events the real write path.

### Deliverables

1. upload/context routes append `lifecycle_events`
2. booking/signature/operator actions append `lifecycle_events`
3. projector rebuilds lifecycle record from lifecycle events
4. portal instance rebuild follows lifecycle record update

### File plan

#### Create

- `src/lib/hospitality/projector/process-lifecycle-event.ts`
  - append event
  - load current record
  - recalculate lifecycle record
  - rebuild portal instance

- `src/lib/hospitality/projector/event-payloads.ts`
  - normalized payload builders for:
    - upload
    - context submit
    - booking confirmed
    - booking rescheduled
    - proposal accepted
    - agreement sent
    - agreement signed

#### Update

- `src/app/api/portal/[slug]/upload/route.ts`
  - append `lifecycle_events`
  - keep legacy `engagement_events` only as compatibility shadow

- `src/app/api/portal/[slug]/context/route.ts`
  - same treatment

- `src/lib/hospitality/repositories/lifecycle-event-repository.ts`
  - add higher-level append helpers if needed

- `src/lib/hospitality/projector/portal-writeback.ts`
  - stop being the primary event processor
  - become compatibility bridge only

- `src/lib/live-deal-room/commands/create-document-run.ts`
- `src/lib/live-deal-room/commands/create-observation.ts`
- `src/lib/live-deal-room/commands/promote-stage-suggestion.ts`
  - emit lifecycle events where those operations materially affect progression

### Acceptance criteria

- one upload results in:

```txt
upload
-> lifecycle_event
-> lifecycle_record update
-> portal_instance update
```

- hospitality runtime can be debugged from lifecycle event history
- `lifecycle_events` is no longer empty in active use

### Test plan

- add `tests/unit/hospitality-lifecycle-event-processing.test.ts`
- extend `tests/api/portal-public.route.test.ts`
- extend upload/context route tests

---

## Workstream 3: Lifecycle Interpreter

### Objective

Move lifecycle decisions from hardcoded projector heuristics into the DB-owned lifecycle definition contract.

### Deliverables

1. safe interpreter for transition rules
2. next-action rules
3. blocker rules
4. visibility rules
5. owner-safe stage label mapping

### File plan

#### Create

- `src/lib/hospitality/lifecycle/interpreter/evaluate-rule.ts`
- `src/lib/hospitality/lifecycle/interpreter/evaluate-transition.ts`
- `src/lib/hospitality/lifecycle/interpreter/evaluate-next-action.ts`
- `src/lib/hospitality/lifecycle/interpreter/evaluate-visibility.ts`
- `src/lib/hospitality/lifecycle/interpreter/types.ts`

#### Update

- `src/lib/hospitality/projector/lifecycle-projector.ts`
  - reduce hardcoded stage heuristics
  - read `definition_json`
  - evaluate transitions and next actions through interpreter

- `src/lib/hospitality/projector/instance-sync.ts`
  - load active lifecycle definition version
  - pass definition into projector

- `src/lib/hospitality/domain/transitions.ts`
  - retain only defaults/fallbacks

### Acceptance criteria

- at least review -> proposal -> agreement progression uses definition-driven conditions
- blocker/next action can change through lifecycle definition version changes
- projector no longer owns the entire state machine in hardcoded condition trees

### Test plan

- add `tests/unit/hospitality-lifecycle-interpreter.test.ts`
- extend `tests/unit/hospitality-lifecycle-projector.test.ts`

---

## Workstream 4: Lifecycle-Native Control Room

### Objective

Make control room the operator surface over the same truth the customer portal uses.

### Deliverables

1. control room reads lifecycle record
2. control room reads lifecycle events
3. control room reads portal instance
4. operator summary explains:
   - current stage
   - blocker
   - next action
   - pending uploads
   - document status
   - booking status
   - signature status

### File plan

#### Create

- `src/lib/hospitality/control-room/build-control-room-view.ts`
  - assemble operator-facing lifecycle view model

- `src/lib/hospitality/control-room/serialize-lifecycle-timeline.ts`
  - shape lifecycle events into timeline entries

#### Update

- `src/app/api/engagements/[id]/control-room/route.ts`
  - load lifecycle record
  - load lifecycle events
  - load portal instance
  - include customer-facing and operator-facing divergence explicitly

- `src/lib/hospitality/repositories/lifecycle-record-repository.ts`
- `src/lib/hospitality/repositories/portal-instance-repository.ts`
  - add any missing read helpers

### Acceptance criteria

- control room and customer portal agree on current stage and next action
- operator sees more evidence and override context, not different truth
- control room can trace why the record is blocked

### Test plan

- add `tests/api/control-room.route.test.ts`
- add `tests/unit/hospitality-control-room-view.test.ts`

---

## Workstream 5: Surface Live Links In Editor

### Objective

Make the editor operational, not just visual.

### Deliverables

1. show live portal URL
2. show share URL
3. show control room URL
4. show live/draft status

### File plan

#### Create

- `src/lib/hospitality/preview/build-editor-links.ts`
  - centralize URL generation for:
    - portal
    - share link
    - control room

#### Update

- `src/app/dashboard/portal-editor/page.tsx`
  - render link bar
  - fetch share token when engagement is selected
  - show disabled states when no live engagement exists

- `src/app/api/hospitality/templates/[slug]/preview/route.ts`
  - optionally include resolved link metadata in response

### Acceptance criteria

- editor has a clear path from preview to live portal
- operators do not need to inspect backend data to find the slug/share URL

---

## Workstream 6: Remove Synthetic Widget-Preview Dependency

### Objective

Stop using `buildHospitalityPortalState(...)` as the primary preview engine.

### Deliverables

1. direct lifecycle-fixture preview for draft mode
2. direct engagement/lifecycle preview for live mode
3. `automation-room.ts` kept only as compatibility builder

### File plan

#### Update

- `src/lib/hospitality/automation-room.ts`
  - mark preview-only synthetic builders as legacy
  - stop using generated widget state in editor preview path

- `src/app/api/hospitality/templates/[slug]/preview/route.ts`
  - remove dependence on `buildHospitalityPortalState(...)` for primary preview flow

- `src/lib/hospitality/blocks.ts`
- `src/components/dashboard/hospitality/CorporateBlockTree.tsx`
  - ensure block binding can render from lifecycle-backed preview payloads cleanly

### Acceptance criteria

- preview does not need synthetic widget arrays to render
- changing lifecycle fixture changes rendered state directly
- preview/runtime block rendering uses the same binding model

---

## Recommended Build Order

## PR 1: Live Preview Foundation

- add lifecycle fixtures
- add draft/live preview builders
- update preview route
- expose live/share/control-room links in editor

Reason:

- this delivers the fastest visible product gain
- it removes the “preview is fake” problem first

## PR 2: Lifecycle Event Processing

- add event processor
- wire upload/context to lifecycle events
- keep legacy shadow writes temporarily

Reason:

- this changes truth flow, not just UI

## PR 3: Lifecycle-Native Control Room

- make control room read lifecycle record + events + portal instance

Reason:

- this gives operators a meaningful internal surface

## PR 4: Lifecycle Interpreter

- move transitions/next-action/visibility into definition interpreter

Reason:

- this is the real architecture unlock

## PR 5: Remove Preview Legacy Scaffolding

- remove `buildHospitalityPortalState(...)` as primary preview source
- reduce old widget-registry dependence

Reason:

- this is the cleanup/cutover step after the new path is stable

---

## Rollout Strategy

### Stage 1: Dual-path

- keep legacy preview fallback
- keep legacy `engagement_events`
- keep legacy portal-state rebuild bridge

### Stage 2: Prefer new path

- default editor to live/draft preview builders
- default action processing to lifecycle events
- default control room to lifecycle-native view

### Stage 3: Remove legacy primary path

- remove synthetic preview as default
- demote legacy widget-preview scaffolding to compatibility-only
- treat `engagement.portal_state` as cache, not source of truth

---

## Risks

### Risk 1: Preview/live divergence

If draft fixtures and live records diverge too much, preview trust will still be low.

Mitigation:

- use the same renderer payload contract for both live and draft preview

### Risk 2: Duplicate event processing during migration

If legacy and lifecycle write paths both mutate state independently, records can drift.

Mitigation:

- one canonical lifecycle processor
- legacy writes become shadow compatibility only

### Risk 3: Control room surprises operators

If the control room suddenly changes shape without keeping useful legacy context, operator workflows will break.

Mitigation:

- preserve legacy evidence panels while switching stage/blocker/next-action truth to lifecycle

### Risk 4: Definition interpreter becomes too flexible

If rule evaluation is too open-ended, the system becomes unsafe.

Mitigation:

- keep the interpreter declarative and schema-validated
- do not allow arbitrary code execution

---

## Acceptance Bar

This work is complete only when all of the following are true:

1. preview can render a real engagement-backed portal instance
2. preview can render lifecycle fixtures without mock placeholders
3. editor surfaces live portal URL, share URL, and control room URL
4. uploads/context append `lifecycle_events`
5. `lifecycle_records` are the canonical state source
6. `portal_instances` are rendered from lifecycle record + template version
7. control room reads lifecycle record and lifecycle events
8. lifecycle definition rules drive at least the main owner progression:
   - review
   - proposal
   - agreement
   - onboarding
9. preview no longer depends on synthetic widget-state scaffolding as the primary path

---

## Immediate Next Step

Start with `PR 1: Live Preview Foundation`.

That is the smallest slice that:

- makes the product feel real
- exposes the live slug/share path
- reduces dependence on fake preview data
- creates the payload contracts needed for the later lifecycle cutover

It is also the safest place to begin, because it improves trust without yet forcing a risky full write-path migration.
