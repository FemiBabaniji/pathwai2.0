# Hospitality Portal 3-Hour Execution Plan

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-19

Primary references:

- [HOSPITALITY_PORTAL_GAP_CLOSURE_AND_WIDGET_SPEC.md](./HOSPITALITY_PORTAL_GAP_CLOSURE_AND_WIDGET_SPEC.md)
- [HOSPITALITY_ACQUISITION_ENGINE_PORTAL_REDESIGN_SPEC.md](./HOSPITALITY_ACQUISITION_ENGINE_PORTAL_REDESIGN_SPEC.md)
- [HOSPITALITY_PORTAL_EDITOR_ARCHITECTURE_AND_DRAG_DROP_PLAN.md](./HOSPITALITY_PORTAL_EDITOR_ARCHITECTURE_AND_DRAG_DROP_PLAN.md)
- [HOSPITALITY_ACQUISITION_ENGINE_PORTAL_RESEARCH.md](./HOSPITALITY_ACQUISITION_ENGINE_PORTAL_RESEARCH.md)
- [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
- [src/components/dashboard/RevenueRoomClientPortal.tsx](../src/components/dashboard/RevenueRoomClientPortal.tsx)
- [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)

External product references:

- Apple widget guidance: https://developer.apple.com/design/human-interface-guidelines/widgets
- Apple widget behavior and Smart Stack interaction: https://support.apple.com/guide/iphone/add-edit-and-remove-widgets-iphb8f1bf206/ios
- Dock client portals: https://www.dock.us/solutions/client-portal
- Dock sales portals: https://www.dock.us/solutions/sales-portal
- Assembly client portal: https://assembly.com/client-portal

## 1. Purpose

This plan defines what can realistically be delivered in a focused 3-hour block to move the Hospitality portal toward the target acquisition-room product.

The goal is not to finish the whole redesign.

The goal is to complete the highest-leverage foundation work that changes the direction of the system immediately:

- move toward data-first room modeling
- make the portal reflect a canonical data pack
- replace the weakest generic first-screen patterns with package-led projections

This block now has an explicit product target:

- keep the current header shell
- redesign the body to feel like a Dock sales room with Apple-like calmness
- make widget adding and editing feel low-friction
- make customer rendering feel smooth, focused, and data-pack-driven

## 1.1 Dock + Apple target

The target body experience should combine:

- Dock's single-link sales-room behavior
- Dock's progressive reveal and package-led flow
- Apple's glanceable, focused, low-noise widget philosophy
- Apple's preference for useful interaction over decorative chrome

In practical terms, that means:

- one dominant thing to look at per band
- only a few visible cards at once
- strong containment and spacing
- no equal-weight widget dump
- no repeated metadata under cards that already communicate the same thing
- no fake calendars, fake embeds, or fake galleries when real data is absent

## 1.2 Header rule

The header should stay materially the same for this phase.

The work should focus on:

- the body composition
- widget behavior
- projection logic
- renderer smoothness
- builder and editing smoothness

Do not spend the 3-hour block redesigning the header.

## 2. Constraint

Three hours is enough for a meaningful directional change.

Three hours is not enough for:

- a full all-persona redesign
- full operator/customer projection parity
- a complete widget-system rewrite
- full investor NDA gating
- polished visual refinement across every stage

So the scope must be narrow and structural.

## 3. What This 3-Hour Block Should Accomplish

At the end of the block, the codebase should have:

1. a canonical Hospitality data-pack shape added to the room-generation layer
2. a customer-facing projection step derived from that data pack
3. a first-screen Hospitality widget stack that is package-led instead of workspace-led
4. a body layout direction that is calmer, smoother, and more client-friendly
5. at least one persona path that clearly reads as a client-facing acquisition room
6. a builder direction where widget add/edit behavior is low-friction and projection-aware

The best candidate for the first path is:

- `corporate`

Reason:

- it is already the strongest working intake flow
- it maps cleanly to the deck
- it is the easiest persona to benchmark against Dock-style sales-room behavior

## 4. Success Criteria For The 3-Hour Block

The block is successful if all of the following are true:

- the room no longer opens with `Discovery room` and internal-summary framing for the targeted Hospitality path
- the first meaningful block is tied to a package / deliverable
- the generated room state includes an explicit deliverable representation
- the first-screen widgets can be traced back to structured room data
- the body no longer feels like a stack of equal-weight CMS blocks
- the body has a clear primary card and a small number of secondary cards
- widget rendering hides or softens incomplete modules instead of faking them
- widget editing remains additive and low-friction instead of forcing operators through noisy configuration
- the portal still renders and existing tests still pass or only require small targeted updates

## 5. Out Of Scope

Do not attempt these in the first 3 hours:

- redesign all four generic lifecycle stages visually
- build every new widget family in final form
- implement investor-grade NDA logic end-to-end
- rewrite the full operator editor
- build full revision history UI
- add polished animations or visual-system cleanup

Those are follow-on tasks.

## 5.1 Non-negotiable UX rules for this phase

Even in a 3-hour block, these rules should be enforced:

- do not render fake booking interfaces when there is no real booking source
- do not label a surface `gallery` unless there are real image-backed items
- do not repeat the same facts in multiple cards
- do not dump every widget on the page just because the system can render it
- do not let fallback internal copy override customer-safe Hospitality projection
- do not make operators configure every tiny presentation detail to get a usable result

If a widget has no real data yet, the renderer should prefer:

- hide
- defer
- show a calm empty state

not:

- fake embed chrome
- loading-looking skeletons
- invented operational noise

## 6. Execution Strategy

The system principle is:

- data first
- projection second
- rendering third

So the sequence should be:

1. add canonical Hospitality room data
2. project that data into customer-facing room content
3. teach the renderer to respect those projections for the target path
4. keep widget authoring smooth by making projection defaults do the heavy lifting

Do not start with CSS.

Do not start by adding more widget kinds without a data contract.

For the concrete editor architecture, drag/drop behavior, and widget rendering target that should guide this block, use:

- [HOSPITALITY_PORTAL_EDITOR_ARCHITECTURE_AND_DRAG_DROP_PLAN.md](./HOSPITALITY_PORTAL_EDITOR_ARCHITECTURE_AND_DRAG_DROP_PLAN.md)

## 7. The 3-Hour Plan

## Hour 1: Canonical data-pack foundation

### Goal

Introduce an explicit Hospitality data-pack shape in the room-generation layer so the room is no longer composed only from generic stage widgets and ad hoc copy.

### Files

- [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
- optionally [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts) if a small type extension is required

### Work

- add a first-pass `HospitalityDataPack` type local to the Hospitality room-generation layer
- add a `deliverables` concept for the active room
- add a `primary deliverable` for the target persona
- add room-level proof / actions data in a normalized shape
- keep it minimal and additive so current portal state does not break

### Minimum required data

For the first pass, the data pack should include:

- template / persona
- lifecycle stage
- primary deliverable
- supporting deliverables
- proof items
- customer actions
- access / visibility flags

### Deliverable for Hour 1

`buildHospitalityPortalState()` should produce canonical Hospitality room data that can later feed both operator and customer projections.

For this phase, the data pack should begin to support the actual client surfaces the body needs:

- package artifacts
- inventory cards
- pricing blocks
- booking surface config
- upload request definitions

These can start minimal, but they must be explicit.

### Acceptance

- no UI break yet required
- new canonical Hospitality data is present in `portalState`
- current room render still works
- the data model is moving toward real surfaces, not just generic widget copy

## Hour 2: Customer projection + widget mapping

### Goal

Transform the canonical data pack into a client-facing first-screen projection for the target persona.

### Files

- [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)

### Work

- create a projection step that turns canonical Hospitality room data into first-screen room widgets
- stop generating generic copy for the target Hospitality path
- generate a package-led stack for `corporate`
- preserve the current header but redesign the body hierarchy
- make the body feel closer to:
  - Dock's package-first sales room
  - Apple's focused widget stack

### First-screen widget stack for Hour 2

For `corporate`, generate:

1. `hero_package`
2. `deliverable_spotlight`
3. `secondary action band`
4. `visual inventory or defer state`
5. `pricing / booking pair`
6. `upload request surface`
7. `package_shelf`
8. `decision_rail`

If full new widget kinds are too expensive in this block, use existing widget slots but make them semantically behave like those modules.

The important point is:

- the content and hierarchy must change now
- the body must stop feeling like equal-weight cards
- the system must only render modules that have enough real data to be credible

### Projection rules for smooth customer rendering

- one primary card per stage
- one or two secondary cards per stage
- optional visual surfaces only when backed by real data
- uploads and file requests grouped into one calm utility surface
- repeated metadata suppressed unless it adds new information
- if a widget lacks required data, render a quiet empty state or omit it

### Deliverable for Hour 2

The customer projection must make the corporate room read like:

- a matched proposal package

not:

- an internal discovery workspace

### Acceptance

- first-screen Hospitality content is package-first
- room content is generated from the data pack, not freehand copy
- `What this workspace already knows` is removed from the targeted path
- the body reads as a composed room, not a widget dump

## Hour 3: Renderer hookup and validation

### Goal

Make the renderer respect the new Hospitality projection cleanly and verify that the path still works.

### Files

- [src/components/dashboard/RevenueRoomClientPortal.tsx](../src/components/dashboard/RevenueRoomClientPortal.tsx)
- possibly [src/app/portal/[slug]/page.tsx](../src/app/portal/[slug]/page.tsx) only if state passing needs a small adjustment
- targeted tests in `tests/`

### Work

- make sure Hospitality-specific projected widgets render without falling back to generic room copy
- suppress the most harmful generic fallback copy for the targeted Hospitality path
- make the renderer smoother and less noisy when data is partial
- ensure widget rendering follows data-pack truth instead of generic placeholder shells
- keep widget add/edit behavior low-friction by using projection defaults and sensible empty states
- update or add small focused tests around Hospitality room-state generation if needed
- manually inspect the first screen in the running room if possible

### Acceptance

- the targeted room loads
- the first-screen widget order is correct
- the primary CTA and primary deliverable read clearly
- the body feels calmer and more intentional
- there is no obviously fake booking or gallery surface rendered as if it were live
- widget editing still feels simple for operators because defaults are generated from data-pack state
- there is no obvious regression in generic portal behavior outside the targeted Hospitality path

## 8. Detailed Task Breakdown

## 8.1 Hour 1 task list

1. Add `HospitalityDataPack` type.
2. Add deliverable construction helper.
3. Add proof-item construction helper.
4. Add action construction helper.
5. Add explicit structures for inventory, pricing, booking, and upload requests.
6. Save the data pack into `portalState.hospitalityTemplate` or a sibling key.

## 8.2 Hour 2 task list

1. Add a customer-projection builder.
2. Build the corporate primary deliverable.
3. Build the package-led first-screen projection.
4. Add Dock + Apple body hierarchy rules to the projection.
5. Map projection output into stage configs / overrides.
6. Remove internal-facing titles from the targeted path.
7. Group uploads and booking actions into smoother client-facing utility surfaces.

## 8.3 Hour 3 task list

1. Update renderer to honor projected Hospitality widgets.
2. Prevent generic fallback copy from overriding projected Hospitality content.
3. Suppress fake or low-truth surfaces when real data is absent.
4. Keep builder add/edit behavior smooth through projection defaults.
5. Run targeted tests.
6. Verify screenshot / portal output.
7. Document follow-on work left for the next block.

## 8.4 Smoothness requirements

### Smooth operator authoring

Adding and editing widgets should feel like:

- selecting a useful preset
- adjusting a few meaningful fields
- relying on projection defaults for everything else

It should not feel like:

- configuring dozens of raw properties
- manually reconstructing the same structure each time
- fighting fallback copy or renderer quirks

### Smooth customer rendering

Customer rendering should feel:

- calm
- fast to parse
- easy to share internally
- driven by current room truth

It should not feel:

- like a builder preview
- like a skeleton screen
- like a dashboard with every module visible at once
- like a sequence of disconnected sections

## 9. Risk Management

## 9.1 Definition of a Dock + Apple body

For this Hospitality portal, a Dock + Apple body means:

- Dock:
  - package-led
  - stage-aware
  - single-link
  - progressive reveal
  - embeds, files, forms, and actions in one room
- Apple:
  - focused cards
  - glanceable hierarchy
  - low-noise surfaces
  - useful interaction over decorative chrome
  - smooth empty states instead of fake complexity

The correct synthesis is:

- one strong primary object
- one small set of relevant supporting objects
- one quiet utility area
- all of it rendered from the canonical Hospitality data pack

## Risk 1: trying to redesign the whole renderer

Avoid:

- broad generic portal refactors in this first block

Use:

- Hospitality-specific projection injection for one path first

## Risk 2: inventing visual modules without data support

Avoid:

- hardcoded marketing copy blocks with no source relation

Use:

- canonical data pack fields
- projection helpers
- deliverable-linked widgets

## Risk 3: overcommitting to all personas

Avoid:

- owner + corporate + investor in one 3-hour block

Use:

- corporate first
- owner second block
- investor third block

## Risk 4: breaking generic portal behavior

Avoid:

- rewriting the whole room renderer

Use:

- additive Hospitality-specific logic

## 10. Recommended Exact Deliverable After 3 Hours

At the end of the 3-hour block, the repo should contain:

- a canonical Hospitality data-pack layer
- a corporate customer projection derived from it
- a package-led first screen for the corporate room
- a documented list of what remains for owner and investor

That is enough to materially improve the product and validate the new architecture.

## 11. What Comes Immediately After

If the first 3-hour block succeeds, the next block should be:

1. extend the same data-pack and projection model to `owner`
2. add investor gating and confidentiality states
3. replace remaining generic widget shapes with dedicated Hospitality modules
4. add operator projection parity
5. tie PDF generation inputs explicitly to the canonical data pack

## 12. Bottom Line

The right 3-hour move is not:

- polish the portal visually

The right 3-hour move is:

- establish the data model
- establish the customer projection
- prove the model on one real Hospitality path

That creates the foundation for a real acquisition-room system instead of another round of surface-level portal copy changes.
