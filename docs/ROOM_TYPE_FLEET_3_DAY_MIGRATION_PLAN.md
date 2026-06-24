# Room-Type Fleet 3-Day Migration Plan

## Goal

Shift from:

- one mixed Fleet
- one dashboard that still acts partly like a mini fleet

to:

- `/dashboard` as the room-type selector
- typed fleets as the real operator surfaces
- room-level fix/review/publish loop unchanged underneath

This plan should preserve the current operating loop while changing the information architecture cleanly.

## Target Model

### Dashboard

Purpose:

- show overall portfolio health
- let the operator choose a room type
- surface one clear next move

It should not be the main working table anymore.

### Typed Fleets

Purpose:

- operate one class of room at a time

Examples:

- `/dashboard/fleet/sales`
- `/dashboard/fleet/onboarding`
- `/dashboard/fleet/engagement`
- `/dashboard/fleet/renewal`

Each typed fleet should have:

- its own top metrics
- its own row emphasis
- its own filters
- its own action logic

### Room-Level Flow

Keep the existing loop:

- Fleet
- room `fix`
- room `review`
- portal preview
- publish
- return

## Migration Principles

- Do not rebuild the entire system at once.
- Keep existing room-level routes stable.
- Split IA first, then specialize typed fleet behavior.
- Preserve current dashboard styling and shell.
- Make room type selection meaningful, not decorative.

## Day 1

### Objective

Make room type a first-class concept in the control-plane model.

### Changes

1. Define canonical room type buckets
- `sales`
- `onboarding`
- `engagement`
- `renewal`

2. Add room-type derivation to the read model
- derive from phase / lifecycle heuristics first
- keep it deterministic and explainable

3. Add route scaffolding for typed fleets
- keep current mixed fleet route intact
- add a typed fleet route:
  - `/dashboard/fleet/[type]`

4. Add typed filtering utilities
- `filterFleetRowsByRoomType(...)`
- `buildFleetMetricsForType(...)`

5. Keep the current mixed fleet as fallback while typed fleets come online

### Likely Files

- `src/lib/control-plane/types.ts`
- `src/lib/control-plane/fleet.ts`
- `src/app/dashboard/fleet/[type]/page.tsx`
- shared fleet UI extraction if needed

### Done Criteria

- room type is explicit in the model
- typed fleet route exists
- typed route can render a filtered fleet slice
- current fleet route still works

## Day 2

### Objective

Turn `/dashboard` into a room-type selector instead of a mini fleet.

### Changes

1. Keep top global health strip
- `At Risk`
- `Needs Update`
- `Ready`
- `Live`

2. Replace the current engagement-heavy middle section with room-type cards
- `Sales Rooms`
- `Onboarding Rooms`
- `Engagement Rooms`
- `Renewal Rooms`

3. Each room-type card should show:
- active count
- at risk count
- ready count
- one type-specific signal
- CTA:
  - `Open sales fleet`
  - `Open onboarding fleet`
  - `Open engagement fleet`
  - `Open renewal fleet`

4. Keep one `What to fix next` block
- make it point into a typed fleet

5. Demote direct room browsing
- move current engagement gallery lower
- relabel it as direct browsing, not the primary workflow

### Likely Files

- `src/app/dashboard/page.tsx`
- `src/lib/control-plane/home.ts`

### Done Criteria

- dashboard reads as a selector into typed fleets
- room-type cards are above direct browsing
- best-next-move points into the right typed fleet
- page no longer feels like a second fleet

## Day 3

### Objective

Make typed fleets meaningfully different instead of cosmetically filtered copies.

### Changes

1. Specialize typed fleet metrics

Sales:
- at risk
- ready
- CRM issues
- pipeline value at risk

Onboarding:
- blocked kickoff
- missing setup
- ready for first publish

Engagement:
- stale rooms
- ready updates
- client drift risk

Renewal:
- renewal risk
- no recent activity
- ready renewal updates

2. Specialize row emphasis by type

Sales:
- objective
- buyer/client activity
- source health

Engagement:
- objective
- update state
- client view

Renewal:
- objective
- recent activity
- renewal timing signal

3. Keep shared table shell, but allow per-type columns and metric labels

4. Keep the quick drawer, but let copy and “why” adapt by type

### Likely Files

- `src/app/dashboard/fleet/[type]/page.tsx`
- shared fleet layout component if extracted
- `src/lib/control-plane/fleet.ts`

### Done Criteria

- each typed fleet has distinct metrics
- each typed fleet has distinct row emphasis
- type selection feels real, not decorative
- mixed fleet can remain for fallback or admin use, but typed fleets are now the intended operator flow

## Route Plan

### Keep

- `/dashboard`
- `/dashboard/fleet`
- `/dashboard?engagementId=...&mode=fix`
- `/dashboard?engagementId=...&mode=review`
- `/dashboard/portal-preview/[engagementId]`

### Add

- `/dashboard/fleet/[type]`

Where `[type]` is:

- `sales`
- `onboarding`
- `engagement`
- `renewal`

## Copy Direction

### Dashboard header

`Client room operations`

`Operate sales, onboarding, engagement, and renewal rooms from one system.`

### Room type section

`Room types`

`Choose the type of room you want to operate.`

### Card CTAs

- `Open sales fleet`
- `Open onboarding fleet`
- `Open engagement fleet`
- `Open renewal fleet`

## Anti-Goals

Do not do these during the 3-day migration:

- full backend remodel of engagement types
- major room-level workflow rewrite
- rebuild of the portal preview flow
- analytics system rebuild
- bulk actions redesign

## Success Condition

At the end of this migration:

- the dashboard feels like the portfolio selector
- fleet feels like the type-specific operating surface
- room pages still handle the object-level work

That gives the product a cleaner hierarchy:

`portfolio -> room type -> room -> publish`
