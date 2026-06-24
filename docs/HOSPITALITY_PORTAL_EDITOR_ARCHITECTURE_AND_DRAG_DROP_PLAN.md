# Hospitality Portal Editor Architecture And Drag-Drop Plan

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-19

Primary references:

- [HB_PORTAL_WIDGET_CATALOG_V1.md](./HB_PORTAL_WIDGET_CATALOG_V1.md)
- [HB_PORTAL_TEMPLATE_SPECS_V1.md](./HB_PORTAL_TEMPLATE_SPECS_V1.md)
- [HB_PERSONAL_MCP_STATE_SYSTEM.md](./HB_PERSONAL_MCP_STATE_SYSTEM.md)
- [HOSPITALITY_PORTAL_3_HOUR_EXECUTION_PLAN.md](./HOSPITALITY_PORTAL_3_HOUR_EXECUTION_PLAN.md)
- [HOSPITALITY_PORTAL_EDITOR_5_WEEK_PLAN.md](./HOSPITALITY_PORTAL_EDITOR_5_WEEK_PLAN.md)
- [HOSPITALITY_ACQUISITION_ENGINE_PORTAL_REDESIGN_SPEC.md](./HOSPITALITY_ACQUISITION_ENGINE_PORTAL_REDESIGN_SPEC.md)
- [HOSPITALITY_PORTAL_GAP_CLOSURE_AND_WIDGET_SPEC.md](./HOSPITALITY_PORTAL_GAP_CLOSURE_AND_WIDGET_SPEC.md)
- [PORTAL_EDITOR_COMPONENT_TOOLING_MAP.md](./PORTAL_EDITOR_COMPONENT_TOOLING_MAP.md)
- [WIDGET_REGISTRY_BLOCK_LIBRARY_ENACTMENT_PLAN.md](./WIDGET_REGISTRY_BLOCK_LIBRARY_ENACTMENT_PLAN.md)
- [src/app/dashboard/portal-preview/[engagementId]/page.tsx](../src/app/dashboard/portal-preview/[engagementId]/page.tsx)
- [src/components/dashboard/RevenueRoomClientPortal.tsx](../src/components/dashboard/RevenueRoomClientPortal.tsx)
- [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
- [src/lib/workspace/widget-registry.ts](../src/lib/workspace/widget-registry.ts)
- [src/lib/workspace/use-case-config.ts](../src/lib/workspace/use-case-config.ts)

External reference model:

- Dock sales portal behavior: package-led, one-link, progressive reveal
- Apple widget behavior: glanceable, quiet, useful, never filler
- Atlassian Pragmatic Drag and Drop: handles, drop indicators, keyboard-safe movement
- Builder-style block library: recommended presets before raw implementation types

## 1. Purpose

This document turns the Dock + Apple direction into a concrete architecture and interaction plan for this repo.

It answers four questions:

1. what the canonical authoring model should be
2. how drag and drop should behave
3. how widget editing should behave
4. how the published portal should render smoothly from the Hospitality data pack

This is not a greenfield rewrite.

It is a migration plan from the current `RevenueRoomClientPortal` runtime toward a stronger Hospitality authoring and rendering model without breaking the live room system.

## 2. Product target

The target experience is:

- keep the current header shell
- make the body feel like a Dock sales room with Apple-like calmness
- make authoring feel like adding meaningful blocks, not configuring raw widget types
- make customer rendering come from the canonical Hospitality data pack, not ad hoc placeholder copy

That means:

- one dominant object per band
- only a few visible surfaces at once
- progressive reveal by stage and truth state
- no fake calendar chrome
- no fake gallery surface without images
- no duplicate metadata repeated below cards
- no CMS-like wall of equal-weight modules

## 3. Current system grounding

The current implementation already gives us a usable runtime base:

- engagement-scoped editor route: [src/app/dashboard/portal-preview/[engagementId]/page.tsx](../src/app/dashboard/portal-preview/[engagementId]/page.tsx)
- main editor/runtime component: [src/components/dashboard/RevenueRoomClientPortal.tsx](../src/components/dashboard/RevenueRoomClientPortal.tsx)
- existing Hospitality projection layer: [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
- existing product-level widget registry: [src/lib/workspace/widget-registry.ts](../src/lib/workspace/widget-registry.ts)

The current mismatch is structural:

- authoring still starts from low-level implementation kinds
- the room body still behaves like a stage widget array
- drag and drop is local list mutation, not slot-aware composition
- many rendered widgets are schematic placeholders instead of truth-backed surfaces
- published body composition is too flat and repetitive for a premium client-facing room

## 4. Architecture principle

The portal is a rendered projection of a living Hospitality data pack.

That means the system should flow in this order:

1. canonical Hospitality data pack
2. projection compiler
3. authoring block model
4. published rendering model

Operator and customer views should come from the same truth, with different projection rules.

## 5. Target architecture

## 5.1 Layer 1: Canonical Hospitality data pack

Source of truth should live in the Hospitality layer, not in JSX and not in raw widget text.

The data pack should own structured fields for:

- `template`
- `stage`
- `primaryDeliverable`
- `supportingDeliverables`
- `inventoryCards`
- `pricingOptions`
- `bookingSurface`
- `uploadRequests`
- `proofItems`
- `customerActions`
- `accessFlags`
- `stageNarrative`

Rules:

- these fields must be business truth, not presentation chrome
- absent data stays absent
- projection is allowed to hide or soften missing surfaces
- projection is not allowed to invent fake interfaces

## 5.2 Layer 2: Projection compiler

Projection turns canonical data into room-safe blocks.

There should be two projection modes:

- `operatorProjection`
- `customerProjection`

For Hospitality, the `customerProjection` is the critical path.

It should:

- preserve the existing header shell
- choose a body hierarchy from canonical truth
- select which blocks should render now
- decide which blocks should defer or hide
- map structured data to preset-backed block instances

## 5.3 Layer 3: Authoring block model

The authoring model should move from:

- `WidgetKind -> registryTemplate(kind) -> RoomWidget`

to:

- `WorkspaceWidgetPresetDefinition -> block preset instance -> compiled room widget`

The editor should think in blocks such as:

- `Proposal package`
- `Unit gallery`
- `Pricing card`
- `Booking request`
- `Client uploads`

not in raw runtime kinds such as:

- `summary`
- `documents`
- `action_registry`

## 5.4 Layer 4: Published rendering model

The published body should be composed from a small number of slots.

For Hospitality, the first version should use:

- `primary`
- `secondary_left`
- `secondary_right`
- `visual`
- `utility`

The body should not render as one long generic stage widget stack when the room is in a branded acquisition flow.

## 6. Target editor object model

The runtime can continue to render `RoomWidget` for now.

But the editor should move toward a richer intermediate model.

## 6.1 `PortalBlockInstance`

Minimum useful shape:

- `id`
- `presetId`
- `family`
- `slot`
- `priority`
- `bindingSource`
- `visibilityRule`
- `emptyStateMode`
- `presentationOverrides`
- `compiledWidgetKind`

Purpose:

- preserve preset identity
- keep slot placement explicit
- separate data binding from local text overrides
- make drag/drop operate on meaningful blocks, not anonymous widget JSON

## 6.2 `PortalSlot`

Minimum useful shape:

- `id`
- `label`
- `allowedFamilies`
- `capacity`
- `reorderable`
- `emptyBehavior`

For Hospitality v1:

- `primary`: one dominant block only
- `secondary_left`: one card
- `secondary_right`: one card
- `visual`: zero or one gallery/media strip
- `utility`: one or more lower-emphasis blocks

## 6.3 `ProjectionBundle`

Minimum useful shape:

- `headerState`
- `slots`
- `blockInstances`
- `compiledWidgets`
- `visibilitySummary`

This bundle is the handoff from Hospitality data truth to both:

- the editor preview
- the published room

## 7. Drag and drop behavior

The correct reference here is not freeform canvas movement.

It is slot-aware list movement with strong constraints.

## 7.1 Drag rules

- drag starts only from an explicit handle
- cards do not drag from any click target
- drop indicators should show line or slot highlight before commit
- keyboard reorder must exist for accessibility
- drag should be optimistic and lightweight
- drop should never allow illegal placements

## 7.2 Allowed movement

Allowed:

- reorder within a slot
- move a block between compatible slots
- replace a dominant slot occupant with another compatible block

Not allowed:

- arbitrary free-position placement
- dropping any block into any column
- multiple competing primary cards
- moving a utility block into `primary` unless the preset family allows it

## 7.3 Suggested interaction model

Use this sequence:

1. hover reveals drag handle
2. drag begins with compact lift preview
3. eligible slots highlight
4. in-slot drop line appears
5. on drop, the block snaps into slot hierarchy
6. inspector stays focused on the moved block

This should feel closer to:

- Apple rearranging stable surfaces

than to:

- a generic page-builder canvas

## 7.4 Empty-slot behavior

Empty slots should not show giant dashed builder boxes in customer preview.

Editor mode:

- subtle add affordance
- slot label only when needed

Published mode:

- hidden if empty
- or replaced by calm empty state if the experience requires it

## 7.5 Block insertion

Insertion should happen from a library sheet or drawer, not from a raw widget-type dropdown.

Insertion flow:

1. click `Add block`
2. choose from `Recommended`, `Templates`, `Library`, `Basic`
3. choose placement slot
4. run a lightweight setup flow if the preset requires binding
5. compile to block instance
6. render immediately in preview

This is the right path for smooth authoring.

## 8. Editing behavior

Editing should be preset-first and context-aware.

The user should not have to fill out a giant generic schema form for every block.

## 8.1 Editing tiers

Use three editing tiers:

- `quick edit`
  - headline
  - CTA labels
  - bound record selection
- `content edit`
  - proof items
  - pricing rows
  - gallery items
  - upload requests
- `advanced`
  - visibility rules
  - empty-state behavior
  - access rules
  - low-level presentation overrides

## 8.2 Editing rules

- keep default projection values unless the operator intentionally overrides them
- make common edits inline
- move complex edits into a side inspector
- do not expose runtime implementation names
- do not force operators to choose fake placeholder states

## 8.3 Data binding model

Each block should declare where its truth comes from:

- Hospitality data pack
- room artifacts
- uploaded assets
- manual override

If a block has no credible data source:

- it should not render as if it were real

## 9. Widget rendering rules

The renderer should optimize for trust and calmness.

## 9.1 Core rules

- render only credible surfaces
- prefer hide or defer over schematic fake UI
- keep metadata secondary
- dedupe facts across cards
- ensure each visible block has one clear job

## 9.2 Hospitality body hierarchy

For `corporate`, the preferred order is:

1. existing header shell
2. `primary` slot:
   - request brief or proposal package
3. `secondary` pair:
   - pricing card
   - booking card
4. `visual` slot:
   - real unit gallery only if real image-backed items exist
5. `utility` slot:
   - uploads
   - package shelf
   - low-emphasis supporting proof

## 9.3 Widget-specific rules

### `inventory_gallery`

- render only with real image-backed inventory cards
- if there are no real images, do not pretend it is a gallery
- fallback should be a calm `shortlist in preparation` state, not fake thumbnails

### `pricing_summary`

- render from structured pricing objects
- keep it compact and commercial
- avoid repeating the same pricing facts elsewhere on the page

### `booking_embed`

- render a true embed only when `embedUrl` or `formUrl` exists
- otherwise render a real booking-action card, not a fake calendar frame
- never show loading-skeleton-like fake booking UI as the default state

### `action_registry` or uploads surface

- consolidate uploads and booking context into one calm utility surface
- do not scatter three disconnected workflow cards unless each one is truly active
- prioritize file request clarity over workflow theatrics

## 10. Editor information architecture

The editor should be organized into five practical areas.

## 10.1 Left rail: stage and room context

Show:

- persona
- stage
- room status
- preview mode
- current body hierarchy

## 10.2 Main canvas: slot-based preview

Show:

- real preview using the same projection bundle as the published room
- slot-aware drop targets
- visible card hierarchy

Do not show:

- freeform grid tooling
- builder-only chrome in published preview mode

## 10.3 Right panel: inspector

Modes:

- block details
- data binding
- visibility and empty state
- CTA editing
- stage settings

## 10.4 Library drawer

Sections:

- `Recommended`
- `Templates`
- `Library`
- `Basic`

This should come from the preset registry, not a hardcoded local widget-kind list.

## 10.5 Preview toggle

The operator should be able to switch between:

- `customer`
- `operator`
- `published`

without leaving the editor context.

## 11. File-by-file implementation order

## 11.1 Immediate architecture extraction

Keep runtime behavior, but start separating responsibilities:

- [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
  - own canonical Hospitality data and customer projection
- [src/lib/workspace/widget-registry.ts](../src/lib/workspace/widget-registry.ts)
  - own preset families and insertable blocks
- [src/lib/workspace/use-case-config.ts](../src/lib/workspace/use-case-config.ts)
  - own stage-aware recommendations
- [src/components/dashboard/RevenueRoomClientPortal.tsx](../src/components/dashboard/RevenueRoomClientPortal.tsx)
  - move toward render shell + editor shell, not all-in-one business logic

## 11.2 Next extraction target

Split `RevenueRoomClientPortal` into smaller concerns:

- `PortalBodySlots`
- `PortalBlockCard`
- `PortalBlockLibraryDrawer`
- `PortalBlockInspector`
- `PortalDragDropLayer`
- `HospitalityCustomerBodyRenderer`

This can happen incrementally.

## 11.3 Compiler boundary

Introduce a compiler boundary where:

- block preset instance
- plus Hospitality data bindings
- compile into `RoomWidget`

That lets the runtime stay stable while the authoring model improves.

## 12. Phased implementation plan

## Phase 1: Make the current system slot-aware

- keep current widget runtime
- add slot metadata to Hospitality customer projection
- stop emitting equal-weight long stacks for branded Hospitality rooms
- make the renderer honor slot hierarchy

## Phase 2: Replace local registry with preset-derived library

- derive the insertable library from `workspace/widget-registry`
- add `Recommended / Templates / Library / Basic`
- compile preset selection into current runtime widgets

## Phase 3: Improve drag/drop behavior

- introduce handle-only drag
- constrain movement by slot compatibility
- add keyboard reorder and clear drop indicators
- keep local optimistic interaction

## Phase 4: Improve truth-backed renderers

- give Hospitality widgets real data contracts
- stop using schematic gallery and booking placeholders
- add calm empty states instead of fake interfaces

## Phase 5: Move more logic out of `RevenueRoomClientPortal`

- extract body renderer
- extract editor library/inspector
- keep page shell thin

## 13. Acceptance checklist

The architecture is moving in the right direction when all of these are true:

- operators add meaningful blocks, not raw widget kinds
- drag/drop respects slot hierarchy
- editing is mostly preset-first and inline
- published body shows one dominant story, not a widget dump
- missing data produces calm defer states, not fake chrome
- the same Hospitality data pack can power both operator and customer projection
- the current header shell remains intact while the body improves

## 14. What not to do

- do not build a freeform Webflow clone
- do not introduce a second parallel widget registry
- do not make drag/drop fully unconstrained
- do not make every block manually configurable from scratch
- do not let presentation logic drift away from the Hospitality data pack
- do not ship fake booking/gallery surfaces as if they were real tools

## 15. Immediate next step for implementation

The next concrete code step should be:

1. add slot metadata and truth-state flags to the Hospitality customer projection
2. update the body renderer to respect `primary`, `secondary`, `visual`, and `utility`
3. stop rendering fake `booking_embed` shells when no real embed exists
4. stop calling a surface a gallery when there are no real image-backed inventory cards

That is the shortest path from the current system to a calmer Dock + Apple body without waiting for a full editor rewrite.
