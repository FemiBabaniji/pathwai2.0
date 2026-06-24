# Fleet 2-Day Plan

## Goal

Turn Fleet from a scan-only table into a real operating surface for client rooms.

This pass should make Fleet feel like:

- one portfolio surface
- one primary action per room
- fast triage without opening full engagement pages first

It should not try to solve the entire long-term room system in two days.

## Product Shape

Fleet should answer:

- which rooms are blocked
- which rooms need updates
- which rooms are ready to publish
- what the client is experiencing
- what the operator should do next

The MVP architecture for this pass is:

- top metrics strip
- saved views + filter bar
- stronger room table
- right-side quick drawer

## Non-Negotiable Rules

- Keep one primary action per row.
- Keep `At Risk`, `Needs Update`, `Ready`, `Live` as the main room states.
- Treat source health and client activity as supporting dimensions, not competing primary states.
- Do not turn Fleet into a second engagement workspace.
- The drawer explains context and offers next actions. It does not become a full editor.

## Day 1

### Objective

Make Fleet legible as a room operating surface.

### Changes

1. Add a stronger top metrics strip
- `At Risk`
- `Needs Update`
- `Ready`
- `Live`
- `CRM Issues`
- `Published This Week`

2. Add room-oriented metadata to the read model
- `roomType`
  - `Sales`
  - `Transition`
  - `Engagement`
  - `Renewal`
- `objective`
  - concise next client-facing goal
- `clientActivitySummary`
- `sourceHealthSummary`

3. Add saved views / opinionated presets
- `All Rooms`
- `At-Risk Sales Rooms`
- `Rooms Ready to Publish`
- `CRM Issues`
- `Unviewed by Client`
- `My Rooms`

4. Expand table columns
- `Client`
- `Room Type`
- `Objective`
- `Status`
- `Client View`
- `Source Health`
- `Last Updated`
- `Action`

5. Keep the current one-primary-action model
- `Fix`
- `Review`
- `Publish`
- `Monitor`

### Likely Files

- `src/lib/control-plane/fleet.ts`
- `src/lib/control-plane/types.ts`
- `src/app/dashboard/fleet/page.tsx`

### Done Criteria

- Fleet reads as a room system, not a generic ops table.
- Room type and objective are visible without opening a row.
- Metrics at the top are more prominent than the table header.
- Saved views exist and are clearly opinionated.
- The page still fits the current dashboard style.

## Day 2

### Objective

Add quick context and fast triage without forcing a full route change.

### Changes

1. Add row quick drawer
- opens from row click or explicit details affordance
- right-side drawer on desktop
- sheet / overlay on mobile

2. Drawer content
- room title
- room type
- objective
- current state
- why the room is in this state
- client activity
- source health
- primary action
- secondary links:
  - `Preview`
  - `Open room`

3. Add lightweight supporting filters
- room type
- source health
- client activity

4. Improve copy
- header:
  - `Operate every client room from one place.`
- subtext:
  - `See which sales, engagement, and renewal rooms are blocked, outdated, or ready to publish.`

5. Keep Fleet operational
- drawer should not contain editing chrome
- action buttons should hand off into the existing operating loop

### Likely Files

- `src/app/dashboard/fleet/page.tsx`
- new local Fleet drawer component if needed
- optionally one new UI primitive if the current dashboard shell is too limited

### Done Criteria

- Clicking a row gives enough context to act without leaving Fleet immediately.
- The drawer clearly explains `why`.
- The primary action still matches `recommendedAction`.
- Mobile still works without requiring the full desktop table.
- Fleet now feels like an operator surface, not only a scanner.

## Data Model Additions For This Pass

Add only lightweight derived fields first.

```ts
type FleetRoomType = "sales" | "transition" | "engagement" | "renewal";

type FleetActivityFlags = {
  viewedRecently: boolean;
  hasRecentCtaActivity: boolean;
  unviewed: boolean;
};

type FleetSourceHealth =
  | "healthy"
  | "missing_crm_data"
  | "sync_delayed"
  | "no_source";
```

Extend the Fleet row with:

- `roomType`
- `objective`
- `clientActivitySummary`
- `sourceHealthSummary`
- `activityFlags`
- `sourceHealth`
- `savedViewMatches`

Do not add deep backend dependencies in this pass if they are not already available.
Use deterministic derived heuristics where necessary.

## UI Hierarchy

Desktop:

- top: headline + metrics
- below: saved views + filters
- below: main table
- right: row drawer

Mobile:

- top: metrics chips
- below: saved views
- below: stacked room cards
- tap: bottom sheet / full-height drawer

## Anti-Goals

Do not do these in the 2-day pass:

- full CRM integration redesign
- full bulk action system
- full room analytics system
- rebuilding engagement pages
- introducing a second full navigation model inside Fleet

## Validation

Before calling this done, verify:

1. Fleet still loads cleanly on desktop and mobile.
2. Saved views and filters compose without breaking table state.
3. The drawer does not interfere with the existing route flow.
4. `Fix`, `Review`, `Publish`, and `Monitor` still route correctly.
5. The page still matches the dashboard visual system.

## Best Outcome

At the end of two days, Fleet should feel like:

`the place where an operator runs many client rooms`

not:

`a table that forwards you somewhere else for all real work`
