# Portal Engine Platform-First Cutover Plan

Status: Draft  
Owner: Platform + Vertical Adapters  
Last Updated: 2026-04-25

## Purpose

This plan reframes the current lifecycle-rendering cutover as a platform problem, not a hospitality-only cleanup.

The repo already has the right tenant-scoped persistence primitives:

- `lifecycle_definitions`
- `lifecycle_definition_versions`
- `lifecycle_records`
- `lifecycle_events`
- `portal_template_versions`
- `portal_instances`
- `portal_instance_versions`

What is missing is the authority flip.

Today, hospitality is the first real adapter on top of those primitives, but too much of the runtime still behaves as if hospitality-specific portal synthesis and `engagements.portal_state` are the system of record.

This plan makes the boundary explicit:

- platform owns lifecycle and published portal authority
- vertical adapters supply facts, copy, block catalogs, and evidence mapping
- hospitality is adapter 1, not the engine itself

## Plain-English Explanation

The repo already contains most of the new engine:

- the lifecycle tables exist
- the portal instance tables exist
- the projector logic exists
- hospitality is already writing some real lifecycle data

The problem is that the system is still wired backwards.

Today, much of the app still behaves like this:

```txt
legacy portal_state
-> derive lifecycle state from it
-> write a portal_instance that mostly mirrors it
-> fall back to portal_state again when reading
```

That means the new system exists, but it is not actually in charge. It is shadowing the old one.

This is dangerous because split authority always creates the same production failure mode:

- reads come from one source
- writes land in another source
- fallback logic hides the mismatch
- bugs only show up under retries, legacy data, or partial failures

The cutover goal is therefore very specific:

- stop treating hospitality-specific `portal_state` synthesis as truth
- make platform tables the only real authority for lifecycle-rendered portals
- keep `engagements.portal_state` only as a temporary cache for compatibility

This is also why the plan is platform-first instead of hospitality-first.

The product is supposed to be multi-tenant and multi-vertical. Hospitality is simply the first adapter with enough real usage to force the architecture to become real. If hospitality remains the place where authority lives, every later vertical will either copy its code or leak hospitality assumptions into platform contracts.

So the sequence in this document is intentionally strict:

1. move published read authority to `portal_instances`
2. move progression authority to `lifecycle_records`
3. route customer and operator writes through lifecycle-native writeback
4. only then demote or delete legacy hospitality scaffolding

If the order changes, the team will add more bridge code instead of finishing the migration.

## Hard-Cut Preconditions

Before a hard read cutover can be considered production-safe, two conditions must be true:

1. every published engagement must already have a published `portal_instance`
2. the editor publish path must create or update that `portal_instance` as part of publish itself

This means a backfill is not optional. Any engagement that still has a published `engagements.portal_state` but no published `portal_instance` will 404 after the hard cut.

Until PR 2 lands, there is also one intentional transitional seam:

- `portal_instances` is the authority for whether a portal is published
- the main portal read path still re-projects hospitality lifecycle decoration from the stored snapshot on read

That seam is acceptable only as a temporary step between authority cutover and projector reversal.

---

## Core Invariant

For every tenant and every lifecycle-rendered vertical, the forward path must be:

```txt
lifecycle_event
-> lifecycle_record
-> portal_instance
-> customer portal / control room
```

And the compatibility rule must be:

```txt
engagements.portal_state = cache only
```

If a route or renderer cannot work without `engagements.portal_state`, the cutover is not complete.

---

## Engine Boundary

### Platform-owned layers

These must become generic, tenant-scoped platform concerns:

- lifecycle definition/version storage
- lifecycle record/event persistence
- portal template version storage
- portal instance persistence/versioning
- published portal access rules
- published portal reads
- control-room case file contract
- cache mirroring into `engagements.portal_state` during migration only

### Adapter-owned layers

These can remain vertical-specific:

- evidence extraction from rooms, observations, documents, and ledger facts
- vertical event mapping
- stage copy and customer-safe wording
- block catalog and renderer bindings
- intake normalization
- preview fixtures

### Immediate rule

Do not try to genericize all hospitality files before cutover.

The correct sequence is:

1. move authority to platform tables
2. keep hospitality as the first adapter on that authority
3. then extract shared interfaces cleanly

---

## Current Repo Reality

### Already platform-shaped

- tenant-scoped lifecycle definition model in [src/lib/lifecycle/tenant-lifecycle.ts](../src/lib/lifecycle/tenant-lifecycle.ts)
- tenant-scoped lifecycle and portal instance tables in migrations `068` through `072`
- public portal primary route already prefers `portal_instances` in [src/app/api/portal/[slug]/route.ts](../src/app/api/portal/%5Bslug%5D/route.ts)
- real lifecycle record/event/instance repositories under `src/lib/hospitality/repositories/*`

### Still adapter-coupled or legacy-authoritative

- publish/access fallback still depends on `engagements.portal_state` in:
  - [src/lib/portal/access.ts](../src/lib/portal/access.ts)
  - [src/app/api/portal/[slug]/access/route.ts](../src/app/api/portal/%5Bslug%5D/access/route.ts)
  - [src/app/api/engagements/[id]/portal-invites/route.ts](../src/app/api/engagements/%5Bid%5D/portal-invites/route.ts)
- published room reads still depend on `engagement.portal_state` in:
  - [src/app/api/portal/[slug]/rooms/[roomKey]/route.ts](../src/app/api/portal/%5Bslug%5D/rooms/%5BroomKey%5D/route.ts)
  - [src/app/api/portal/[slug]/assistant/route.ts](../src/app/api/portal/%5Bslug%5D/assistant/route.ts)
- draft and publish authority still lives in [src/app/api/engagements/[id]/portal-state/route.ts](../src/app/api/engagements/%5Bid%5D/portal-state/route.ts)
- hospitality projector still derives lifecycle from widget-shaped portal state in [src/lib/hospitality/projector/lifecycle-projector.ts](../src/lib/hospitality/projector/lifecycle-projector.ts)
- hospitality compatibility synthesis is still load-bearing in [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
- owner upload still bypasses lifecycle processing in [src/app/api/portal/owner/upload/route.ts](../src/app/api/portal/owner/upload/route.ts)

---

## Workstream A: Platform Authority Cutover

This workstream moves truth flow to platform tables without requiring every adapter to be rewritten up front.

### A1. Shared Published Read Authority

#### Add

- `src/lib/portal/load-published-portal-runtime.ts`
  - one shared loader for:
    - published `portal_instance`
    - linked `lifecycle_record`
    - engagement identity/access metadata
    - published room overlays where needed

#### Update

- `src/lib/portal/access.ts`
  - published-instance-first access resolution
  - `engagements.portal_state` fallback only when no published instance exists
- `src/app/api/portal/[slug]/access/route.ts`
  - resolve published status from shared runtime loader
- `src/app/api/portal/[slug]/rooms/[roomKey]/route.ts`
  - load room payload from published instance snapshot, not engagement snapshot
- `src/app/api/portal/[slug]/assistant/route.ts`
  - build assistant context from published instance snapshot
- `src/app/api/engagements/[id]/portal-invites/route.ts`
  - stop checking publish state from `engagement.portal_state`
- `src/app/api/portal/owner/[slug]/route.ts`
  - load owner-facing state from lifecycle record + portal instance

#### Acceptance

- no public lifecycle-rendered route requires `engagements.portal_state` to determine whether a portal is published
- all published portal reads can be served from shared runtime loader output

---

### A2. Shared Writeback Authority

#### Add

- `src/lib/lifecycle/process-lifecycle-writeback.ts`
  - generic orchestration contract:
    - append lifecycle event
    - recalculate lifecycle record
    - project portal instance
    - persist portal instance version
    - optionally mirror cache into `engagements.portal_state`
- `src/lib/portal/mirror-portal-state-cache.ts`
  - transitional compatibility cache writer only

#### Update

- `src/app/api/portal/[slug]/upload/route.ts`
- `src/app/api/portal/[slug]/context/route.ts`
- `src/app/api/portal/owner/upload/route.ts`
- future:
  - `src/app/api/portal/[slug]/booking/route.ts`
  - `src/app/api/portal/[slug]/signature/route.ts`

Each route should call the shared writeback orchestrator, not implement its own truth flow.

#### Acceptance

- every customer writeback produces:
  - engagement event
  - lifecycle event
  - lifecycle record update
  - portal instance version update
- `engagements.portal_state` writes are explicitly cache mirroring, not authority writes

---

### A3. Shared Control Room And Editor Authority

#### Add

- `src/app/api/records/[id]/route.ts`
  - canonical lifecycle record endpoint
- `src/app/api/control-room/[recordId]/route.ts`
  - case file endpoint over lifecycle record + lifecycle events + portal instance
- `src/lib/control-room/build-case-file.ts`
  - shared internal case-file contract

#### Update

- `src/app/api/engagements/[id]/control-room/route.ts`
  - delegate to lifecycle-native case file or remain compatibility wrapper
- `src/app/api/engagements/[id]/portal-state/route.ts`
  - stop being the authority path for lifecycle-rendered tenants
  - remain:
    - compatibility cache route
    - legacy non-lifecycle route
    - migration bridge only

#### Acceptance

- operator control room reads the same lifecycle truth as the customer portal
- lifecycle-rendered tenants do not depend on `portal-state` route for authoritative publish behavior

---

## Workstream B: Hospitality Adapter 1

Hospitality remains the first adapter and the most advanced one. Its job is to adapt real hospitality evidence and copy into the engine, not to redefine engine authority.

### B1. Reverse The Hospitality Projector

#### Update

- `src/lib/hospitality/projector/lifecycle-projector.ts`
  - stop treating widget-shaped `portalState` as the effective lifecycle source
- `src/lib/hospitality/projector/instance-sync.ts`
  - project from lifecycle record into portal instance, not from synthetic portal rebuilds
  - this now affects both editor publish and customer read flows, because publish writes the canonical `portal_instance` through this path
- `src/lib/hospitality/projector/portal-writeback.ts`
  - stop rebuild-first flow
- `src/lib/hospitality/intake-enrichments.ts`
  - stop depending on rebuilt compatibility portal state for truth
- `src/lib/hospitality/automation-room.ts`
  - reduce to:
    - seed helpers
    - migration shims
    - compatibility adapters

#### Acceptance

- hospitality can rebuild a published portal instance from lifecycle truth and evidence inputs without reading `engagements.portal_state`

---

### B2. Close Hospitality Write Gaps

#### Update

- `src/app/api/portal/owner/upload/route.ts`
  - move into shared lifecycle writeback flow
- `src/lib/live-deal-room/commands/create-document-run.ts`
  - emit lifecycle events for generated proposal/agreement artifacts
- `src/lib/live-deal-room/commands/approve-document-run.ts`
  - emit lifecycle events for approval/signature transitions
- add hospitality-backed:
  - `src/app/api/portal/[slug]/booking/route.ts`
  - `src/app/api/portal/[slug]/signature/route.ts`

#### Acceptance

- hospitality no longer has a customer action path that bypasses lifecycle events

---

### B3. Demote Hospitality-Specific Rendering Heuristics

#### Update

- `src/lib/hospitality/owner-portal-display.ts`
  - formatting only, not progression logic
- `src/components/dashboard/hospitality/CorporateBlockTree.tsx`
  - remove the giant switch renderer
- `src/components/dashboard/hospitality/CustomerPortalView.tsx`
  - orchestration only

This is not the first cutover step, but it should happen after platform authority is stable.

#### Acceptance

- hospitality renderer consumes lifecycle-backed view models
- hospitality renderer does not define lifecycle truth

---

### B4. Adapter Registry Follow-up

This is the post-cutover extraction step, not day one of the cutover.

#### Likely additions

- `src/lib/verticals/adapter-registry.ts`
- `src/lib/verticals/types.ts`

#### Candidate migrations away from hospitality-only entrypoints

- `src/lib/automation/bulk-rooms.ts`
  - today only recognizes `{ kind: "hospitality" }`
  - later becomes adapter-aware, not hospitality-hardcoded

#### Acceptance

- a second vertical can plug into the lifecycle engine without copying hospitality authority code

---

## PR Sequence

### PR 1: Platform Published Read Authority

Platform files:

- `src/lib/portal/load-published-portal-runtime.ts`
- `src/lib/portal/access.ts`
- `src/app/api/portal/[slug]/access/route.ts`
- `src/app/api/portal/[slug]/rooms/[roomKey]/route.ts`
- `src/app/api/portal/[slug]/assistant/route.ts`
- `src/app/api/engagements/[id]/portal-invites/route.ts`

Hospitality files:

- none required beyond compatibility assertions

Goal:

- all public reads become published-instance-first

---

### PR 2: Hospitality Adapter Reverse Projection

Platform files:

- none beyond any shared loader/orchestrator interfaces needed

Hospitality files:

- `src/lib/hospitality/projector/lifecycle-projector.ts`
- `src/lib/hospitality/projector/instance-sync.ts`
- `src/lib/hospitality/projector/portal-writeback.ts`
- `src/lib/hospitality/intake-enrichments.ts`
- `src/lib/hospitality/automation-room.ts`

Goal:

- hospitality stops feeding lifecycle from synthetic portal widget state
- editor publish and customer reads both trust the same forward projection path

---

### PR 3: Shared Writeback Pipeline

Platform files:

- `src/lib/lifecycle/process-lifecycle-writeback.ts`
- `src/lib/portal/mirror-portal-state-cache.ts`

Hospitality files:

- `src/app/api/portal/[slug]/upload/route.ts`
- `src/app/api/portal/[slug]/context/route.ts`
- `src/app/api/portal/owner/upload/route.ts`
- `src/lib/live-deal-room/commands/create-document-run.ts`
- `src/lib/live-deal-room/commands/approve-document-run.ts`

Goal:

- every customer-visible mutation uses the same event -> record -> instance flow

---

### PR 4: Control Room And Editor Authority Cutover

Platform files:

- `src/app/api/records/[id]/route.ts`
- `src/app/api/control-room/[recordId]/route.ts`
- `src/lib/control-room/build-case-file.ts`
- `src/app/api/engagements/[id]/control-room/route.ts`
- `src/app/api/engagements/[id]/portal-state/route.ts`

Hospitality files:

- `src/app/dashboard/portal-editor/page.tsx`
- `src/lib/hospitality/editor-preview.ts`

Goal:

- lifecycle-rendered tenants stop using `portal_state` as editor/publish authority

---

### PR 5: Hospitality Renderer Demotion And Adapter Prep

Platform files:

- optional adapter registry groundwork only if needed

Hospitality files:

- `src/lib/hospitality/owner-portal-display.ts`
- `src/components/dashboard/hospitality/CorporateBlockTree.tsx`
- `src/components/dashboard/hospitality/CustomerPortalView.tsx`
- `src/lib/automation/bulk-rooms.ts`

Goal:

- hospitality becomes a clean adapter instead of a second platform

---

## What Not To Do

- do not build more shared authority inside `src/lib/hospitality/*`
- do not add a third truth path during migration
- do not make `engagements.portal_state` smarter while trying to retire it
- do not genericize every hospitality file before the authority flip is done
- do not start vertical 2 before published read/write authority is on platform tables

---

## Completion Bar

This plan is complete only when all of these are true:

1. `portal_instances` is the read authority for lifecycle-rendered portals
2. `lifecycle_records` is the progression authority
3. `lifecycle_events` is the writeback ledger for customer-visible lifecycle changes
4. `engagements.portal_state` is compatibility cache only
5. hospitality can run entirely as adapter 1 on that platform authority
6. adding vertical 2 does not require copying hospitality authority code

The cutover is successful when hospitality becomes easier to delete around the edges because the platform is finally driving it.
