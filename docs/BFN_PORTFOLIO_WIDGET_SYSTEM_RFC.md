# BFN Founder Portfolio v2 RFC

## Summary

The current BFN founder portfolio is split across three architectural styles:

1. A direct accelerator shell render path.
2. A packet and widget-runtime render path.
3. Founder-specific mutation routes that update `portal_state` directly.

This RFC introduces a single widget-system spine for the BFN portfolio so we can:

- separate `default`, `dropdown`, and `drilldown` surfaces cleanly
- align widget ownership with intake mapping, packet fields, and edit contracts
- move toward controller-first mutations instead of route-by-route patching
- preserve provenance for displayed founder and startup data

## Problems

### Render drift

The direct BFN shell and the packet runtime do not share one widget definition registry. Layout, prop contracts, and visible surfaces drift.

### Mutation drift

Client interactions go through the controller, but founder profile updates and AI note enrichment bypass it and write to `portal_state` directly.

### Provenance loss

The portfolio UI often renders values that are derived from multiple packet paths without preserving which field actually won and why.

### Intake coverage gaps

The founder intake form collects fields that are not explicitly classified as:

- portfolio-visible
- stored but operator-only
- automation-only
- intentionally unsupported

## Design Principles

### Apple-aligned surface separation

- `default`: glanceable, compact, single-story surface
- `dropdown`: lightweight progressive disclosure
- `drilldown`: full detail, provenance, editing, AI enrichment, and deeper actions

### Bento modularity

Each widget owns its content contract, slot, surface behavior, and edit policy. Reconfiguration should happen by changing widget definitions and layout presets, not by rewriting render trees.

### Controller-first state changes

All meaningful changes should become normalized portfolio events, even when they originate from intake, Airtable, AI notes, or founder edits.

### Canonical before presentational

The canonical portfolio domain model should be stable and reversible. Derived presentation should be a pure projection over canonical data.

## Proposed Flow

```text
intake / airtable / founder edits / ai notes / client interactions
-> normalized portfolio event
-> portfolio reducer
-> canonical portfolio domain state
-> accelerator data pack
-> derived presentation
-> widget render model
-> default / dropdown / drilldown surface renderers
```

## New Modules

### Library

```text
src/lib/accelerator/portfolio/
  schema.ts
  widget-definitions.ts
  render-model.ts
```

Future modules:

```text
src/lib/accelerator/portfolio/
  reducer.ts
  provenance.ts
  event-types.ts
  event-adapters.ts
  intake-coverage.ts
```

### Components

```text
src/components/accelerator/portfolio/
  PortfolioShell.tsx
  WidgetChrome.tsx
  WidgetSurfaceRenderer.tsx
  widgets/
    founder-snapshot/
      default.tsx
      dropdown.tsx
      drilldown.tsx
    venture-summary/
      default.tsx
      dropdown.tsx
      drilldown.tsx
    open-to/
      default.tsx
      dropdown.tsx
      drilldown.tsx
```

## Canonical Contracts

### Portfolio domain state

`schema.ts` introduces:

- `PortfolioDomainState`
- `SourcedValue<T>`
- `PortfolioWidgetDefinition`
- `PortfolioRenderModel`
- `PortfolioMutationSource`
- `PortfolioEventKind`

This is the contract between intake, controller events, packet projection, and widget renderers.

### Widget definitions

`widget-definitions.ts` becomes the single place where a widget declares:

- intake fields
- canonical domain paths
- current accelerator packet paths
- current published packet paths
- draft keys
- controller-editable paths
- slot and surface policy
- delivery phase and implementation status

## Phase 1

Phase 1 intentionally focuses on the three widgets that best expose today’s architectural problems:

1. `founder_snapshot`
2. `venture_summary`
3. `open_to`

These widgets already combine:

- founder-editable content
- derived display fallbacks
- networking and enrichment semantics
- inconsistent controller support

### Phase 1 deliverables

- additive portfolio schema and widget registry
- typed render model for the three pilot widgets
- typed default/dropdown/drilldown component stubs
- a portfolio shell that can render the phase-1 widgets by surface

### Phase 1 non-goals

- no live rewiring of the existing BFN shell yet
- no replacement of founder edit routes yet
- no full controller reducer yet

Those changes should happen after the types and component seams are proven.

## Migration Plan

### Step 1

Land the additive schema, widget definitions, render model, and phase-1 components.

### Step 2

Refactor the current BFN shell so the hard-coded interactive widget seeds are built from the shared render model.

### Step 3

Make founder profile routes thin adapters that dispatch normalized portfolio events through the controller.

### Step 4

Extend the packet runtime to use the same widget definitions and surface renderers.

### Step 5

Add intake coverage auditing so every required intake field is classified explicitly.

## Acceptance Criteria

- one shared widget definition registry exists
- one shared render model exists for phase-1 widgets
- `default`, `dropdown`, and `drilldown` are typed separately
- phase-1 widgets no longer bury layout and state semantics inside one design file
- the new files are concrete enough to begin incremental migration

## Reference Notes

This RFC follows Apple’s current widget guidance around:

- glanceability
- progressive disclosure
- constrained interactivity
- explicit configuration

Primary references:

- Widgets Human Interface Guidelines
- WidgetKit interactivity guidance
- AppIntent-backed configurable widgets

