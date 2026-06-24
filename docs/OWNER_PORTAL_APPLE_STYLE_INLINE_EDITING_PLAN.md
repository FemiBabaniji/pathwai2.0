# Owner Portal Apple-Style Inline Editing Plan

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-26

## 1. Goal

Make the owner portal widgets feel editable to the maximum useful degree without turning the page into an admin dashboard.

The target is Apple-like, not in visual mimicry, but in interaction model:

- content stays primary
- controls appear in context
- empty states become the fastest path to action
- deeper system reasoning is available without overwhelming the default view
- direct manipulation is preferred over form-heavy editing

The first slice should start with the owner property widget and the proposal-stage right panel shown in the current owner preview.

## 2. What To Keep

Do not introduce a second portal authoring model.

Keep the current structure:

- template shell regions in `draft.shell` for masthead and context bands
  - `src/app/dashboard/portal-editor/page.tsx:1603`
  - `src/app/dashboard/portal-editor/page.tsx:1615`
- stage blocks in `draft.blocksByStage`
  - `src/app/dashboard/portal-editor/page.tsx:1625`
- block schemas as the authoring contract
  - `src/lib/hospitality/blocks.ts:145`
- engagement-level live preview and template-mode binding inspection
  - `src/components/dashboard/RevenueRoomClientPortal.tsx:507`
  - `src/components/dashboard/RevenueRoomClientPortal.tsx:2500`
- ledger writes for truth-bearing runtime facts
  - `src/lib/ledger/server.ts:38`

The architecture should remain:

`template shell + stage blocks + instance overlay + ledger`

not:

`template shell + special-case widget editor + parallel runtime store`

## 3. Current Gaps

### 3.1 Property widget is only half-block-driven

The left-side property summary already comes from the shell `property_snapshot` block:

- schema: `src/lib/hospitality/blocks.ts:171`
- default owner shell seed: `src/lib/hospitality/blocks.ts:697`
- runtime read: `src/components/dashboard/hospitality/CorporateBlockTree.tsx:1276`
- resolved rows: `src/components/dashboard/hospitality/CorporateBlockTree.tsx:1776`

But the blank area under it is not an editable asset surface yet.

### 3.2 Proposal-stage right panel is still partially hardcoded

The exact content from the screenshot is synthesized in the renderer, not expressed as editable blocks:

- derived stage message and commercial facts: `src/components/dashboard/hospitality/CorporateBlockTree.tsx:1866`
- hardcoded "What we found" rows: `src/components/dashboard/hospitality/CorporateBlockTree.tsx:1912`
- hardcoded "How we'd move forward" items: `src/components/dashboard/hospitality/CorporateBlockTree.tsx:1919`
- render location: `src/components/dashboard/hospitality/CorporateBlockTree.tsx:2528`

That means the strongest-looking part of the owner proposal experience is still not truly editable.

### 3.3 Portal editor only edits scalar props well

The block editor currently opens scalar props inline, but structured collections are only summarized:

- shell block editing: `src/app/dashboard/portal-editor/page.tsx:2196`
- stage block editing: `src/app/dashboard/portal-editor/page.tsx:2294`
- scalar-only editor behavior: `src/app/dashboard/portal-editor/page.tsx:2602`

This is the main reason checklists, metadata rows, image categories, and ordered field collections are not first-class yet.

### 3.4 There is a seed of a "why is this here?" inspector, but it is too shallow

Template binding inspection already exists:

- state: `src/components/dashboard/RevenueRoomClientPortal.tsx:507`
- floating inspector: `src/components/dashboard/RevenueRoomClientPortal.tsx:2500`
- shape: `src/components/dashboard/RevenueRoomClientPortal.types.ts:539`

Today it explains token substitution. It does not yet explain:

- evidence
- confidence
- lifecycle source
- whether a value is AI-derived, operator-set, or client-submitted
- what should write to ledger vs overlay

### 3.5 The asset path exists, but it is not connected to this widget

There is already an asset upload route for block-scoped media:

- `src/app/api/engagements/[id]/rooms/[roomKey]/blocks/[blockId]/assets/route.ts:9`

And there is already a public portal upload path that writes engagement blocks and lifecycle events:

- `src/app/api/portal/[slug]/upload/route.ts:11`

But the owner property widget does not use these paths as an inline gallery surface yet.

## 4. Apple-Style Interaction Rules

These rules should drive implementation.

### 4.1 Empty state is the action

For the photo area under "Your property", the empty state should not say much.

It should be one quiet tile:

- dotted border
- `+`
- short label like `Add photos`

No modal-first workflow. Click directly into upload.

### 4.2 Selection reveals editing

The default portal stays clean. Edit controls appear only when:

- the portal is in edit mode
- the widget is selected
- a row is hovered or focused

This is the right model for the proposal metadata rows and checklist items.

### 4.3 Reordering is direct, but never exclusive

Use drag handles for checklist row reordering, but keep fallback controls:

- move up
- move down
- duplicate
- delete

This matches the repo's existing bias toward explicit controls and aligns with accessible drag-and-drop expectations.

### 4.4 Deep reasoning belongs in an auxiliary panel, not in the main copy layer

The mini control room should live inside the widget frame as a collapsible strip or tray, not as always-visible metadata.

Default state:

- collapsed
- one subtle `Why this?` or `Sources` affordance

Expanded state:

- explanation
- evidence
- confidence
- override controls

### 4.5 Not every edit should hit the ledger

This is critical.

Edits split into four authority lanes:

- `template draft`
  - default copy, default ordering, default structure for future engagements
- `instance overlay`
  - engagement-specific presentation changes that do not change underlying truth
- `block assets`
  - photos, screenshots, files, thumbnails
- `ledger`
  - truth-bearing facts, AI outputs, operator corrections, stage-affecting judgments

If this split is not enforced, the system will become incoherent fast.

## 5. Recommended Product Model

### 5.1 Property widget

Keep `property_snapshot` as the canonical left-column fact block.

Add an inline gallery surface directly beneath it inside the same context band region.

Recommended implementation:

- reuse `media_gallery` as the asset contract
- treat `media_gallery` differently when it lives in `shell.contextBandLeft`
- render it as an inline property gallery, not as a generic standalone card

This avoids inventing a new widget family while still producing the right owner-facing behavior.

### 5.2 Proposal-stage right panel

Break the hardcoded proposal panel into explicit editable block data.

Recommended structure:

- `stage_tracker`
  - keeps the stage progress bar and fraction
- new `status_badges` block
  - powers `Fit: Strong` and `Confidence: High`
- new `fact_rows` block
  - powers:
    - `Property fit`
    - `Estimated annual revenue`
    - `Setup requirements`
- existing `checklist` block
  - powers `How we'd move forward`

The renderer can still compose these into one strong right-column surface. The change is that content stops living in renderer conditionals and starts living in template data.

### 5.3 Inline mini control room

Add a widget-level tray called `InlineWidgetControlRoom`.

Sections:

- `Content`
  - edit fields, rows, checklist items, order
- `Sources`
  - token paths, source system, evidence refs, confidence, last update
- `Overrides`
  - bound/manual/hybrid mode
  - reset to template
  - promote local change back to template

This should extend the current binding inspector, not replace it with a new system.

## 6. First Implementation Slice

### Phase 1: Make the proposal card block-driven

1. Add structured collection editing to the portal editor for:
   - `property_snapshot.fields`
   - `stage_tracker.steps`
   - `checklist.items`
   - `action_registry.actions`
   - row-based metadata collections
2. Replace hardcoded proposal arrays in `CorporateBlockTree` with block props.
3. Seed owner proposal stage defaults with editable block data instead of renderer-only logic.

This phase removes the biggest product contradiction: premium UI with non-editable internals.

### Phase 2: Add photos under the property snapshot

1. Seed a `media_gallery` block in owner shell `contextBandLeft`.
2. Render it inline beneath `property_snapshot`.
3. In edit mode, show the dotted `+ Add photos` tile when empty.
4. Wire operator uploads to block assets:
   - `src/app/api/engagements/[id]/rooms/[roomKey]/blocks/[blockId]/assets/route.ts:9`
5. Match the reference UI more closely:
   - add a local section title like `Property images`
   - keep one short helper line
   - use a large centered upload target
   - show a small tips list beneath it
6. Later, optionally expose a customer-safe upload path for owner-contributed photos if the business wants that.

### Phase 3: Add the inline widget control room

1. Start with `Sources`.
2. Reuse current token inspection state and extend it with:
   - evidence references
   - source kind
   - confidence
   - manual override status
3. Surface it as a small tray inside the selected widget, not a separate page.

### Phase 4: Route edits to the correct authority layer

Use the following write rules:

- photo upload -> `engagement_block_assets`
- row reorder / section label / checklist presentation copy -> overlay or template draft
- operator correction of AI-rendered fact -> ledger slot write
- stage-changing decision -> existing lifecycle or ledger transition path

## 7. Data Authority Rules

### 7.1 Should write to ledger

Examples:

- `Property fit`
- `Estimated annual revenue`
- `Setup requirements`
- any AI-generated value with business meaning
- any operator correction to those values

These should become named slot keys over time, then use `recordSlotValue(...)`.

### 7.2 Should stay in template or overlay

Examples:

- row order
- whether `Confidence` is shown
- heading copy
- whether the checklist has 3 or 4 lines
- whether the gallery is grid or stack

These are presentation decisions, not canonical truth.

### 7.3 Should write to block assets

Examples:

- property photos
- floor plans
- screenshots
- comps images if attached visually

## 8. UX Details For The Property Widget

Recommended interaction:

1. In normal mode, the widget looks static and premium.
2. In edit mode, selecting the left column reveals:
   - subtle block outline
   - `Edit` affordance
   - dotted `+ Add photos` tile if empty
3. Clicking a property field turns it into inline edit, not a remote form.
4. Clicking `Sources` opens the mini control room tray and explains:
   - which intake or enrichment field fed the value
   - whether it is manual, bound, or hybrid
   - what the latest resolved value is

This keeps the page readable while still making it deeply operable.

### 8.1 Image module shape

The reference UI clarifies that the image area should be a dedicated subsection inside the property card, not a separate management screen.

Recommended structure:

- section title: `Property images`
- one-sentence helper copy
- large dotted upload surface with centered `+`
- explicit action label like `Add photos`
- accepted file hint below the action label
- compact tips list beneath the uploader

State model:

- `empty`
  - dotted upload surface
  - tips visible
- `uploading`
  - same frame, progress feedback in place
- `populated`
  - thumbnails replace the empty surface
  - one persistent `+ Add` tile remains so adding more photos stays frictionless

Important rule:

- this module should stay visually fused to the property widget
- it should not open a second editor surface
- once populated, it should still read as `property details + property images`, not as two unrelated widgets

## 9. Concrete Repo Moves

### Renderer

- remove proposal-stage hardcoded arrays from `CorporateBlockTree`
- compose the right summary card from blocks
- support inline shell `media_gallery` rendering in `contextBandLeft`

### Editor

- replace collection summaries with real collection editors in `BlockOutlineRow`
- add add/remove/reorder for array-backed props
- support per-item mode switching for bound/manual/hybrid fields

### Runtime

- extend binding inspection to include richer provenance
- add overlay write path for non-ledger inline edits
- route truth-bearing corrections into ledger helpers

## 10. Recommendation

The first implementation should not start with a generic "make every widget editable" pass.

It should start with one owner-specific vertical slice:

1. property snapshot + inline gallery
2. proposal metadata rows
3. editable proposal checklist
4. inline sources tray

That slice will prove the right contract for:

- block-driven premium UI
- Apple-style contextual editing
- ledger vs overlay separation
- inline explanation without admin clutter

If that slice works, the same pattern can expand to agreement and onboarding with much lower risk.

## 11. External Design References

Official Apple guidance that supports this direction:

- Human Interface Guidelines: hierarchy, consistency, layout
- Sidebars: auxiliary navigation should not dominate content
- Collections: image content should use simple, standard visual layouts
- Drag and drop: direct manipulation plus fallback actions and clear feedback
- Edit menus and context menus: contextual actions should stay near the selected item
- Notes and Reminders patterns: checklist editing, drag reorder, collapsible detail, lightweight organization
