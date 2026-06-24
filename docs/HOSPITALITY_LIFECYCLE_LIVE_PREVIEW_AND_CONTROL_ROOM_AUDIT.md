# Hospitality Lifecycle, Live Preview, and Control Room Audit

## Purpose

This document audits the current hospitality system against the target architecture in:

- `/Users/femiade/Downloads/lifecycle_rendering_engine_architecture.docx`

It focuses on the first production-critical slice:

1. live portal preview
2. real persistence of customer uploads and context
3. a meaningful control room
4. visible live portal slug/share link
5. template rendering that responds to lifecycle instead of mock widget state

The goal is to answer one practical question:

> How close are we to a production system where the template renderer, lifecycle record, customer portal, and control room all operate on the same truth?

---

## Executive Summary

The hospitality system is now materially better than the earlier snapshot-driven version, but it is still a hybrid architecture.

What is true today:

- the public portal can read from `portal_instances`
- the public portal overlays a lifecycle projection at read time
- customer uploads and context submissions save real room data
- owner-facing rendering is more lifecycle-first than before
- template versions now live in the database

What is still not true:

- the editor preview is not live; it is still synthetic
- `lifecycle_events` are not the real event writeback path yet
- lifecycle definition JSON is stored, but not actually driving state transitions
- control room is not yet reading the same lifecycle record as the customer portal
- listener/automation config is mostly metadata, not runtime behavior
- the live portal/share URL exists, but is not surfaced in the template editor/preview workflow

Overall production readiness against the target memo is roughly:

- public customer portal: `75%`
- template/version storage: `70%`
- uploads/context persistence: `65%`
- lifecycle-driven runtime: `45%`
- live preview: `30%`
- lifecycle event ledger: `25%`
- control room convergence: `20%`
- listener/automation execution from lifecycle: `25%`
- overall architecture completion: `55%–60%`

## Priority Findings

### High

1. Portal preview is still synthetic, not live.
   - Preview still builds mock portal state through:
     - `src/app/api/hospitality/templates/[slug]/preview/route.ts:82`
     - `src/app/api/hospitality/templates/[slug]/preview/route.ts:84`
   - The editor then overlays selected stage state on top:
     - `src/lib/hospitality/editor-preview.ts:43`
     - `src/app/dashboard/portal-editor/page.tsx:1599`
   - This is the biggest reason preview does not feel production-real.

2. Customer writes still flow through legacy engagement events first.
   - Upload and context routes append `engagement_events` before lifecycle sync:
     - `src/app/api/portal/[slug]/upload/route.ts:154`
     - `src/app/api/portal/[slug]/context/route.ts:121`
   - Sync then backfills lifecycle state:
     - `src/lib/hospitality/projector/portal-writeback.ts:69`
   - So the system is durable, but not architecturally event-native.

3. `lifecycle_events` exists but is not the active runtime ledger.
   - Append helper exists:
     - `src/lib/hospitality/repositories/lifecycle-event-repository.ts:72`
   - No live hospitality callers were found during this audit.

4. Control room is still not the internal view over the same lifecycle record.
   - It reads ledger/observation/readiness concepts here:
     - `src/app/api/engagements/[id]/control-room/route.ts:31`
     - `src/app/api/engagements/[id]/control-room/route.ts:58`
   - It does not yet read `lifecycle_records`, `lifecycle_events`, or `portal_instances`.

### Medium

5. Lifecycle definition JSON is stored in the database but not interpreted at runtime.
   - Definition version is loaded:
     - `src/lib/hospitality/projector/instance-sync.ts:101`
   - Real transition and readiness logic still lives in projector code:
     - `src/lib/hospitality/projector/lifecycle-projector.ts:569`
     - `src/lib/hospitality/projector/lifecycle-projector.ts:620`
     - `src/lib/hospitality/projector/lifecycle-projector.ts:755`

6. Preview still carries old widget-registry DNA.
   - `buildHospitalityPortalState(...)` still synthesizes stage widget config:
     - `src/lib/hospitality/automation-room.ts:3028`
     - `src/lib/hospitality/automation-room.ts:3261`
     - `src/lib/hospitality/automation-room.ts:3276`
   - That keeps preview tied to synthetic widget state instead of lifecycle-bound blocks.

7. The live slug/share link exists in backend flows but is not surfaced in the editor.
   - Portal/share URL generation exists:
     - `src/lib/live-deal-room/commands/create-room.ts:260`
     - `src/app/api/engagements/[id]/share-token/route.ts:38`
   - The editor preview flow still only fetches preview state:
     - `src/app/dashboard/portal-editor/page.tsx:1587`

8. Templates are more DB-owned, but runtime is still hybrid.
   - Versioned templates are loaded from the database:
     - `src/lib/hospitality/repositories/template-repository.ts:427`
   - Built-in fallback and normalization still remain active:
     - `src/lib/hospitality/repositories/template-repository.ts:80`
     - `src/lib/hospitality/repositories/template-repository.ts:156`
     - `src/lib/hospitality/repositories/template-repository.ts:176`

---

## Target Architecture From the Memo

The architecture memo defines this chain:

```txt
intake packet
-> normalization + enrichment
-> lifecycle record
-> state engine
-> template renderer
-> customer portal
-> control room
-> events + ledger
-> automation layer
```

Core principles from the memo:

- state before screen
- tenant isolation
- templates render, actions write back
- operator and customer surfaces are asymmetric
- qualification must drive behavior

For production, this means:

- the lifecycle record is canonical
- the customer portal is a rendered surface over lifecycle state
- customer actions append events and update lifecycle state
- the control room reads the same lifecycle record with more detail
- templates and lifecycle definitions are tenant-owned and versioned in the database

---

## Current State Audit

## 1. Public Portal Runtime

### What is working

The public portal is no longer purely reading `engagement.portal_state`.

Relevant files:

- `src/app/api/portal/[slug]/route.ts`
- `src/lib/hospitality/projector/lifecycle-projector.ts`
- `src/lib/hospitality/repositories/portal-instance-repository.ts`

Current behavior:

- the route prefers `portal_instances` when present
- it falls back to `engagement.portal_state` if needed
- it then re-applies lifecycle projection at read time

Important code paths:

- `src/app/api/portal/[slug]/route.ts:83`
- `src/app/api/portal/[slug]/route.ts:119`
- `src/app/api/portal/[slug]/route.ts:301`

This is a meaningful improvement. It means the public portal can already behave like:

```txt
portal instance snapshot
-> lifecycle projection overlay
-> customer-safe response
```

### Remaining gap

This is still snapshot-first, not record-first.

The memo’s target is:

```txt
lifecycle record
-> template renderer
-> portal instance
```

The current system is still closer to:

```txt
snapshot
-> reproject lifecycle on top
-> return portal
```

So the public portal is improved, but not yet architecturally final.

---

## 2. Customer Uploads and Context Writeback

### What is working

Customer actions now save real data.

Uploads:

- `src/app/api/portal/[slug]/upload/route.ts`

Context submissions:

- `src/app/api/portal/[slug]/context/route.ts`

Current behavior:

- upload route writes a real `engagement_blocks` file block
- context route writes a real `engagement_blocks` text block
- both append legacy `engagement_events`
- both call `refreshHospitalityPortalStateFromRooms(...)`
- refresh path rebuilds portal state and syncs lifecycle projection into new tables

Important code paths:

- `src/app/api/portal/[slug]/upload/route.ts:97`
- `src/app/api/portal/[slug]/upload/route.ts:154`
- `src/app/api/portal/[slug]/upload/route.ts:167`
- `src/app/api/portal/[slug]/context/route.ts:78`
- `src/app/api/portal/[slug]/context/route.ts:121`
- `src/app/api/portal/[slug]/context/route.ts:134`
- `src/lib/hospitality/projector/portal-writeback.ts:69`
- `src/lib/hospitality/projector/instance-sync.ts:152`
- `src/lib/hospitality/projector/instance-sync.ts:173`

So the answer to “is uploaded information actually saved?” is:

- `yes`, in the engagement room/block layer
- `yes`, it is projected back into lifecycle/portal-instance tables
- `no`, it is not yet using the new lifecycle event ledger as the primary writeback mechanism

### Remaining gap

The write path is still:

```txt
customer action
-> engagement block
-> engagement event
-> rebuild portal state
-> sync lifecycle record + portal instance
```

The memo wants:

```txt
customer action
-> lifecycle event
-> state engine
-> lifecycle record
-> portal instance
```

That is a major difference. The current system is durable enough to use, but not yet aligned with the full architecture.

---

## 3. Lifecycle Record and State Engine

### What is working

The system now has real lifecycle record infrastructure:

- `src/lib/hospitality/domain/lifecycle-record.ts`
- `src/lib/hospitality/domain/transitions.ts`
- `src/lib/hospitality/repositories/lifecycle-record-repository.ts`
- `src/lib/hospitality/repositories/lifecycle-definition-repository.ts`
- `src/lib/hospitality/projector/lifecycle-projector.ts`

The projector now does more than it used to:

- detects uploads/context as customer submissions
- infers proposal readiness from real proposal artifacts
- infers agreement readiness from real contract/signature signals
- infers signature state from agreement/document signals
- infers owner-safe next action and blockers

Key code paths:

- `src/lib/hospitality/projector/lifecycle-projector.ts:396`
- `src/lib/hospitality/projector/lifecycle-projector.ts:449`
- `src/lib/hospitality/projector/lifecycle-projector.ts:517`
- `src/lib/hospitality/projector/lifecycle-projector.ts:530`
- `src/lib/hospitality/projector/lifecycle-projector.ts:569`
- `src/lib/hospitality/projector/lifecycle-projector.ts:620`
- `src/lib/hospitality/projector/lifecycle-projector.ts:755`

This means the system is no longer faking everything off stage position alone.

### Remaining gap

The lifecycle definition stored in the database is not yet what actually drives transitions.

Current behavior:

- active lifecycle definition is loaded in `instance-sync.ts`
- its IDs are written into `state_json`
- but transition logic still lives in hardcoded TypeScript functions in the projector

Key code path:

- `src/lib/hospitality/projector/instance-sync.ts:101`

But there is no runtime interpreter of:

- `definition_json`
- transition rules
- next-action rules
- blocker rules
- visibility rules

That means:

- DB-owned lifecycle contract exists
- code still owns the real decision logic

This is one of the biggest remaining production gaps.

---

## 4. Lifecycle Event Ledger

### What exists

The new event table and repository exist:

- `supabase/migrations/071_lifecycle_events.sql`
- `src/lib/hospitality/repositories/lifecycle-event-repository.ts`

There is a real append helper:

- `appendHospitalityLifecycleEvent(...)`

### What is not happening

It is not used by the hospitality runtime.

Search result:

- no live callers of `appendHospitalityLifecycleEvent(...)`

So today:

- `lifecycle_events` exists
- `lifecycle_events` is not the active write path
- hospitality still depends on legacy `engagement_events`

This is a `high` severity architecture gap because the memo explicitly requires append-only event writeback as the basis of progression.

---

## 5. Template System and DB Ownership

### What is working

The template system is now more DB-backed than before.

Relevant files:

- `src/lib/hospitality/repositories/template-repository.ts`
- `src/app/api/hospitality/templates/[slug]/preview/route.ts`

Current improvements:

- loads `portal_template_versions`
- supports active published/draft version pointers
- builds loaded templates with `versionId`

Key code paths:

- `src/lib/hospitality/repositories/template-repository.ts:427`
- `src/lib/hospitality/repositories/template-repository.ts:343`
- `src/lib/hospitality/repositories/template-repository.ts:221`

### Remaining gap

The template system still has built-in fallback and normalization that can override tenant-owned content.

Important code paths:

- `src/lib/hospitality/repositories/template-repository.ts:80`
- `src/lib/hospitality/repositories/template-repository.ts:156`
- `src/lib/hospitality/repositories/template-repository.ts:176`

That means production behavior is still hybrid:

- DB-owned template versions exist
- built-in template fallback still exists
- built-in presentation fallback can still normalize stale drafts

This is acceptable during migration, but not the final architecture.

---

## 6. Portal Preview

### What is working

The portal editor preview can render stage-specific content and does not get stuck on one stage anymore.

Relevant files:

- `src/app/dashboard/portal-editor/page.tsx`
- `src/lib/hospitality/editor-preview.ts`
- `src/app/api/hospitality/templates/[slug]/preview/route.ts`

Current behavior:

- preview route loads the current template
- preview route builds a hospitality portal state
- editor overlays selected stage
- preview renders the hospitality portal view

Important code paths:

- `src/app/api/hospitality/templates/[slug]/preview/route.ts:82`
- `src/app/api/hospitality/templates/[slug]/preview/route.ts:84`
- `src/lib/hospitality/editor-preview.ts:43`
- `src/app/dashboard/portal-editor/page.tsx:1587`
- `src/app/dashboard/portal-editor/page.tsx:1599`

### Remaining gap

Preview is still synthetic and mock-seeded.

The preview route still injects data like:

- `[property address]`
- `[customer name]`
- `[target yield]`

This is not a live preview.

It is still:

```txt
template
-> mock portal state
-> stage override
-> render
```

instead of:

```txt
template version
-> lifecycle fixture or real record
-> renderer
-> preview/live portal
```

This is the single biggest blocker to making “portal-preview live.”

### Related problem: old widget registry DNA

Even though blocks are now present, preview/runtime still relies heavily on `buildHospitalityPortalState(...)` and generated `stageConfigs.widgets`.

Key code paths:

- `src/lib/hospitality/automation-room.ts:3028`
- `src/lib/hospitality/automation-room.ts:3261`
- `src/lib/hospitality/automation-room.ts:3276`

This means the editor preview still inherits:

- synthetic widget configs
- synthetic widget states
- mock-driven stage scaffolding

So the preview is still partly powered by the old widget-registry model rather than a clean lifecycle-bound block renderer.

In practical terms, this means the editor preview is still shaped like:

```txt
template
-> synthetic hospitality portal state
-> generated stage widgets
-> selected-stage override
-> render
```

instead of:

```txt
template version
-> lifecycle fixture or real engagement record
-> block binding
-> render
```

---

## 7. Listener and Automation Config

### What is working

The template system supports:

- `listenerConfig`
- `automationConfig`

The editor can create, update, and render these configs:

- `src/app/dashboard/portal-editor/page.tsx:441`
- `src/app/dashboard/portal-editor/page.tsx:451`
- `src/app/dashboard/portal-editor/page.tsx:3245`

The system can also derive context-loader summaries:

- `src/lib/hospitality/context-loaders.ts:59`

### What is not yet true

These configs are mostly descriptive, not operational.

Current runtime usage is thin:

- `automation-room.ts` includes automation metadata in stage config
- `buildHospitalityContextLoaders(...)` builds display metadata
- transcript support is provisioned via `provisionMeetingTranscriptSupport(...)`

Key code paths:

- `src/lib/hospitality/automation-room.ts:3045`
- `src/lib/hospitality/automation-room.ts:3518`
- `src/lib/hospitality/context-loaders.ts:59`

But there is no evidence of:

- listener config driving lifecycle state transitions
- automation rules reading lifecycle record and emitting next actions
- template-level rules changing visibility or progression at runtime

So the template system is not yet “listening according to lifecycle” in the architecture-doc sense.

---

## 8. Control Room

### What is working

The control room route is real and returns:

- ledger state
- observations
- template readiness
- references

Relevant file:

- `src/app/api/engagements/[id]/control-room/route.ts`

This means operators do have an internal data surface.

### Remaining gap

It is not yet a lifecycle-native control room.

Current behavior:

- reads `getReadableState(...)` from the ledger
- reads `raw_observations`
- reads `engagement_document_templates`
- reads saved references

Key code paths:

- `src/app/api/engagements/[id]/control-room/route.ts:31`
- `src/app/api/engagements/[id]/control-room/route.ts:58`

It does not appear to read:

- `lifecycle_records`
- `lifecycle_events`
- `portal_instances`

So the control room is still not the internal surface over the same lifecycle case file the portal uses.

That means “control room actually means something” is still not true in the memo’s sense.

---

## 9. Live Portal Slug / Share Link

### What is working

The live portal URL absolutely exists in the backend.

Relevant files:

- `src/lib/live-deal-room/commands/create-room.ts`
- `src/app/api/engagements/[id]/share-token/route.ts`

Key code paths:

- `src/lib/live-deal-room/commands/create-room.ts:260`
- `src/app/api/engagements/[id]/share-token/route.ts:38`
- `src/app/api/engagements/[id]/share-token/route.ts:121`
- `src/app/api/engagements/[id]/share-token/route.ts:232`

So the system can generate:

- `/portal/{slug}`
- `/portal/{slug}?token=...`

### Remaining gap

The portal editor/preview does not appear to surface that live portal link.

The editor currently fetches preview state only:

- `src/app/dashboard/portal-editor/page.tsx:1587`

I did not find it showing:

- live slug
- share token
- live portal URL
- “Open live portal”
- “Open control room”

This is a product gap, not a backend gap.

---

## Production Readiness by Requirement

## Requirement 1: Portal preview is live

Status: `Not ready`

Why:

- preview route still uses mock seed data
- preview still depends on `buildHospitalityPortalState(...)`
- preview still overlays stage selection over synthetic portal state

Needed:

- engagement-backed live preview source
- lifecycle-backed preview fixtures for draft mode
- explicit `Draft` vs `Live` preview separation

Estimated readiness: `30%`

---

## Requirement 2: Uploaded information is actually saved

Status: `Partially ready`

Why:

- uploads and context are persisted as real room blocks
- projection sync updates lifecycle record and portal instance
- but the write path still begins with legacy engagement blocks/events

Needed:

- append `lifecycle_events`
- use lifecycle event processing as the primary writeback path

Estimated readiness: `65%`

---

## Requirement 3: Control room means something

Status: `Not ready`

Why:

- it is still ledger/observation/template-readiness oriented
- it is not yet reading the canonical lifecycle record
- it is not yet using lifecycle events as its operator timeline

Needed:

- control room must read `lifecycle_records`
- control room must read `lifecycle_events`
- control room should explain blockers, next action, document state, automation state from one record

Estimated readiness: `20%`

---

## Requirement 4: Slug link is presented

Status: `Backend ready, UX missing`

Why:

- share token route exists
- portal URL generation exists
- editor/preview surface does not expose it

Needed:

- add `Open live portal`
- add `Copy share link`
- add `Open control room`
- show draft/live state beside the slug

Estimated readiness: `50%`

---

## Requirement 5: Template system correctly renders intake and listens according to lifecycle

Status: `Partially ready`

Why:

- intake/owner/proposal/agreement stages render credibly
- lifecycle projection improves owner status and gating
- but preview is still synthetic
- lifecycle definitions are not actually interpreted
- listener/automation config is mostly descriptive

Needed:

- lifecycle-definition interpreter
- lifecycle-event write path
- listener/automation execution from lifecycle state
- preview from real record or lifecycle fixture

Estimated readiness: `45%`

---

## What Is Already Strong Enough to Keep

- `portal_instances` as the preferred read surface
- lifecycle projection overlay on portal reads
- owner-facing lifecycle-based stage summary rendering
- proposal/agreement artifact gating in the projector
- DB-backed template versions
- projection sync bridge into `lifecycle_records` and `portal_instances`

These are real gains and should be preserved.

---

## What Is Still Legacy or Transitional

- preview built from `buildHospitalityPortalState(...)`
- mock placeholder seed data in preview
- stage widget synthesis as the preview backbone
- `engagement_events` as the effective hospitality event ledger
- lifecycle definition loaded but not interpreted
- control room still built from older ledger/readiness concepts
- built-in template fallback still active in runtime/editor flows

---

## Immediate Production Sequence

## Phase 1: Make Preview Live

Goal:

- remove mock-seeded template preview as the primary path

Build:

1. Add a real engagement-backed preview API
2. Distinguish `Draft` vs `Live`
3. Use `portal_instances` + `lifecycle_records` for live preview
4. Use lifecycle fixtures, not synthetic widget snapshots, for draft preview
5. Surface live slug and share link in the editor

Definition of done:

- the editor can preview a real engagement
- the editor can open the live portal
- the preview is not seeded from `[property address]` placeholders

## Phase 2: Make Customer Actions Lifecycle-Event Native

Goal:

- stop treating `engagement_events` as the real writeback path

Build:

1. Append `lifecycle_events` on upload/context/book/signature
2. Recalculate lifecycle record from those events
3. Rebuild portal instance from lifecycle record
4. Keep legacy engagement events only as compatibility shadow events if needed

Definition of done:

- one customer action can be traced as:

```txt
action -> lifecycle_event -> lifecycle_record -> portal_instance
```

## Phase 3: Make Control Room Lifecycle-Native

Goal:

- operator and customer surfaces become asymmetric views over one record

Build:

1. control room route reads `lifecycle_records`
2. control room route reads `lifecycle_events`
3. control room route reads `portal_instances`
4. operator blockers, transitions, and automation runs are lifecycle-based

Definition of done:

- customer and operator disagree only in visibility, not in truth

## Phase 4: Make Template Listeners and Automation Real

Goal:

- listener config and automation config actually influence runtime behavior

Build:

1. interpret lifecycle definition rules
2. connect listener sources to state updates
3. execute automation rules off lifecycle state/event conditions
4. let templates control visibility and next action through declarative config

Definition of done:

- a template can change behavior, not just copy/layout

---

## Production Acceptance Bar

The system should be considered production-aligned only when all of the following are true:

1. preview can render a real engagement-backed portal instance
2. uploads/context append `lifecycle_events`
3. `lifecycle_records` are the canonical state source
4. `portal_instances` are rendered from lifecycle record + template version
5. control room reads lifecycle record and lifecycle events
6. the editor shows live slug/share link/control-room link
7. lifecycle definitions in DB actually drive transitions, blockers, and next action
8. template listeners and automations are runtime behavior, not just metadata

---

## Current Bottom Line

Today’s hospitality system is no longer a toy preview or pure snapshot renderer.

It is good enough to:

- render a believable owner portal
- save uploads and context
- compute a more realistic lifecycle summary
- persist template versions

It is not yet good enough to satisfy the full architecture memo because:

- preview is still synthetic
- preview still inherits old widget-registry scaffolding
- lifecycle events are not yet the live writeback path
- control room is not yet lifecycle-native
- template listeners/automations do not actually govern progression

In short:

> Rendering is mostly working. Lifecycle listening is not.

That is the real production boundary.

---

## Verification Snapshot

Current verification cross-section that passed during this audit:

```bash
npx vitest run \
  tests/unit/hospitality-lifecycle-projector.test.ts \
  tests/unit/hospitality-editor-preview.test.ts \
  tests/api/portal-public.route.test.ts
```

Result:

- `3` test files passed
- `13` tests passed

These tests confirm:

- lifecycle projector behavior
- editor preview stage switching
- public portal lifecycle projection response

They do not prove:

- live engagement-backed preview
- lifecycle-event-native writeback
- control room convergence

Those are still the next production slices.
