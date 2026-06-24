# Accelerator Dynamic Portal Builder UI Engineer Brief

## Mission
Build an operator-facing portal/dashboard builder inside the Accelerator
workspace.

Primary visual and interaction reference:

- [ACCELERATOR_PORTAL_EDITOR_SYSTEM_REFERENCE.md](./ACCELERATOR_PORTAL_EDITOR_SYSTEM_REFERENCE.md)

The experience should feel like:

- Retool for data, actions, bindings, preview, and publish discipline
- Softr for fast portal assembly from reusable blocks
- modern iOS widgets for compact, beautiful, adjustable dashboard cards

Do not build a generic page editor. Build a builder that edits a versioned
`PortalBlueprint`, then compiles it into a primitive-backed portal runtime.

## Non-Negotiables
- The builder lives inside the current Accelerator workspace styling.
- The live member/client dashboard can use iOS-inspired widget styling.
- The UI never owns canonical business data.
- Every data read comes from projection/runtime primitives.
- Every meaningful write routes through backend primitives.
- Draft, preview, and publish must be separate states.
- Layout changes are stored as blueprint changes, not direct DOM state.
- No file may exceed 350 lines.
- Use existing `@dnd-kit` dependencies for drag and reorder.
- Do not create nested cards or a marketing-style page.

## Existing Code To Use
Start here:

```text
src/lib/accelerator/portal-builder/index.ts
src/lib/accelerator/portal-builder/blueprints.ts
src/lib/accelerator/portal-builder/blocks.ts
src/lib/accelerator/portal-builder/runtime.ts
src/lib/accelerator/portal-builder/function-bindings.ts
src/lib/accelerator/portal-builder/source-mappings.ts
src/lib/accelerator/portal-builder/outputs.ts
src/lib/accelerator/portfolio/widget-projection-contracts.ts
src/components/dashboard/accelerator/workspace-pages/AcceleratorSolutionsWorkspacePageView.tsx
src/components/portal-shell/PortalShell.tsx
src/components/portal-shell/WidgetRenderer.tsx
tests/unit/accelerator-portal-builder.test.ts
tests/unit/accelerator-operator-solution-workspace-ui.test.ts
```

The builder already has render-only block contracts, default blueprints,
preview/publish helpers, source mappings, and runtime releases. Extend these
rather than starting a separate UI-only model.

## Product Shape

The operator should be able to:

1. Open `Solutions` in the Accelerator workspace.
2. Choose a portal type: member, client, network, MIPAD honoree, document room.
3. Pick a starter blueprint.
4. Drag widgets into a responsive dashboard canvas.
5. Resize widgets using constrained size presets.
6. Configure each widget's data binding, actions, visibility, and style.
7. Preview as operator, member, client, or external AI/MCP consumer.
8. Inspect runtime data, lineage, and missing context.
9. Publish a release.
10. Roll back or replay projections after publish.

## Data Model Direction

Keep the current `masonry` layout for compatibility, but add a new layout mode:

```ts
type PortalBlueprintLayout =
  | ExistingMasonryLayout
  | PortalGridLayoutV1;
```

Proposed grid contract:

```ts
type PortalGridLayoutV1 = {
  kind: "grid_v1";
  columns: 12;
  rowHeight: number;
  breakpoints: {
    desktop: PortalLayoutCell[];
    tablet: PortalLayoutCell[];
    mobile: PortalLayoutCell[];
  };
};

type PortalLayoutCell = {
  instanceId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW: number;
  minH: number;
  sizePreset: "small" | "medium" | "wide" | "large" | "hero";
};
```

Do not remove `masonry` until every existing test and runtime has a migration
path.

## Widget Instance Direction

Extend `PortalBlockInstance` carefully:

```ts
type PortalBlockInstance = {
  instanceId: string;
  blockId: string;
  widgetId: string;
  pageId: string;
  config: Record<string, unknown>;
  layout?: Record<string, unknown>;
  style?: PortalWidgetStyleConfig;
  dataBinding?: PortalWidgetDataBinding;
  visibility?: PortalWidgetVisibilityConfig;
};
```

The widget contract comes from `listPortalBuilderBlocks()`. The instance only
stores operator choices.

## Builder Screen Layout

Build one focused workspace screen:

```text
┌────────────────────────────────────────────────────────────┐
│ Top bar: portal type, draft status, preview, publish       │
├──────────────┬───────────────────────────────┬─────────────┤
│ Widget rail  │ Responsive canvas             │ Inspector   │
│              │                               │             │
│ Blocks       │ Drag/resizable widgets        │ Config      │
│ Data sources │ Desktop/tablet/mobile preview │ Bindings    │
│ Templates    │                               │ Visibility  │
└──────────────┴───────────────────────────────┴─────────────┘
```

Keep it work-focused:

- no hero section
- no marketing copy
- compact controls
- clear status
- strong inspectability
- same Accelerator workspace shell

## Components To Build

Suggested files:

```text
src/components/dashboard/accelerator/portal-builder/PortalBuilderWorkspace.tsx
src/components/dashboard/accelerator/portal-builder/PortalBuilderTopBar.tsx
src/components/dashboard/accelerator/portal-builder/PortalWidgetLibraryRail.tsx
src/components/dashboard/accelerator/portal-builder/PortalBuilderCanvas.tsx
src/components/dashboard/accelerator/portal-builder/PortalWidgetFrame.tsx
src/components/dashboard/accelerator/portal-builder/PortalWidgetInspector.tsx
src/components/dashboard/accelerator/portal-builder/PortalPreviewModeSwitch.tsx
src/components/dashboard/accelerator/portal-builder/PortalPublishPanel.tsx
src/components/dashboard/accelerator/portal-builder/portal-builder-reducer.ts
src/components/dashboard/accelerator/portal-builder/portal-builder-model.ts
```

If any file approaches 300 lines, split before it reaches 350.

## UI Primitives

Use these standard pieces:

- segmented controls for draft/preview/live and device size
- icon buttons for undo, redo, duplicate, delete, resize, publish
- searchable widget rail
- drag handles on widgets
- resize handles on selected widgets
- side inspector tabs: Content, Data, Actions, Visibility, Style
- status chips for draft, dirty, published, stale, error
- inline warnings for broken data bindings

Use `lucide-react` icons. Do not draw custom SVG controls when an icon exists.

## Drag And Resize Rules

Use `@dnd-kit/core`, `@dnd-kit/sortable`, and `@dnd-kit/utilities`.

Start with constrained behavior:

- widgets snap to a 12-column grid on desktop
- tablet uses 6 columns
- mobile becomes one-column ordered stack
- drag changes layout cells, not DOM-only order
- resize changes `w`, `h`, and `sizePreset`
- selected widget shows handles and inspector
- keyboard reorder is supported
- invalid drops show a blocked state

Do not implement arbitrary freeform positioning in version one.

## iOS-Inspired Widget Styling

The live portal widgets should feel polished and glanceable:

- card radius max 8px unless existing component requires otherwise
- compact header with icon, title, and status
- clear data hierarchy
- soft but restrained borders and shadows
- size-aware rendering for small, medium, wide, large, hero
- stacked widgets where related blocks can rotate or collapse
- touch-friendly controls on mobile

Avoid decorative blobs, heavy gradients, and one-note palettes.

## Backend Binding Rules

The UI must call APIs that route to primitives:

- publish blueprint: `accelerator.release.bind_graph`
- read dashboard state: `accelerator.snapshot.read_runtime`
- inspect timeline: `accelerator.lineage.read_timeline`
- materialize widget output: `accelerator.projection.materialize_outbox`
- create request block flow: `accelerator.request.create`
- dispatch request: `accelerator.request.dispatch`
- capture member response: `accelerator.request.capture_response`
- evaluate request state: `accelerator.request.evaluate_completion`

The builder can preview draft projections, but live pages read release-scoped
projections only.

## Reducer Actions

Implement a pure reducer before wiring APIs:

```text
select_blueprint
add_widget_instance
move_widget_instance
resize_widget_instance
duplicate_widget_instance
remove_widget_instance
update_widget_config
update_widget_data_binding
update_widget_visibility
update_widget_style
change_breakpoint
preview_as_role
mark_draft_saved
mark_publish_started
mark_publish_succeeded
mark_publish_failed
```

Reducer tests should prove all layout mutations are serializable and stable.

## Inspector Requirements

When a widget is selected, the inspector shows:

- widget contract summary
- supported object classes
- projection primitive ID
- available source binding kinds
- data binding form
- action binding list
- visibility rule builder
- size preset selector
- style controls
- broken binding warnings
- lineage shortcut after publish

The inspector must never expose raw JSON as the primary operator workflow.

## Publish Flow

Publish should be explicit:

1. Validate blueprint.
2. Validate widget projection coverage.
3. Validate data bindings.
4. Validate action bindings.
5. Validate tenant permissions.
6. Bind release graph.
7. Materialize initial projections.
8. Refresh runtime snapshot.
9. Show release ID and rollback option.

The publish button is disabled until validation passes.

## Tests To Add

Unit:

```text
tests/unit/accelerator-portal-builder-layout.test.ts
tests/unit/accelerator-portal-builder-reducer.test.ts
tests/unit/accelerator-portal-builder-ui-model.test.ts
```

Component:

```text
tests/unit/accelerator-portal-builder-workspace.test.tsx
```

E2E:

```text
tests/e2e/accelerator-portal-builder-drag-publish.spec.ts
```

Test requirements:

- add widget from rail
- drag widget to new grid position
- resize widget to `wide`
- configure data binding
- preview desktop/tablet/mobile
- publish release
- assert API route uses primitive path
- assert published dashboard reads runtime snapshot/projections
- assert timeline opens from lineage primitive

## Build Order

1. Extend the blueprint layout types with `grid_v1`.
2. Add pure layout helpers and reducer.
3. Add reducer tests.
4. Build static builder workspace using fixture data.
5. Add widget rail from `listPortalBuilderBlocks()`.
6. Add canvas rendering from blueprint layout.
7. Add `@dnd-kit` drag/reorder.
8. Add resize and size presets.
9. Add inspector tabs.
10. Wire preview to `previewPortalBlueprint`.
11. Wire publish to release/primitives API.
12. Add Playwright drag/publish smoke.

## Done Means

- Operator can assemble a portal from reusable widgets.
- Layout is drag adjustable and responsive.
- Widget styling feels modern, compact, and polished.
- Published portal is driven by primitive projections, not UI state.
- The same blueprint can feed portal UI, MCP, AI retrieval, and timeline.
- Existing portal-builder tests still pass.
- New UI tests prove drag, resize, configure, preview, and publish.
