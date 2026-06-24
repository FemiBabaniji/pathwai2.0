# Solutions Builder UI Component Contracts

## Principle

Use existing Accelerator primitives before creating new UI. New components are
allowed only when they are reusable and bound to this contract.

## Required Primitives

Table:

- `AcceleratorWorkspaceTable`
- `AcceleratorWorkspaceTableRow`
- `AcceleratorWorkspaceTableCell`
- `AcceleratorWorkspaceTableEmptyState`
- `AcceleratorWorkspaceTableNoticeRow`

Toolbar:

- `AcceleratorWorkspaceTableControls`
- `AcceleratorWorkspaceTableFilterTabs`
- `AcceleratorWorkspaceTableFilterGroup`
- `AcceleratorWorkspaceTableFilterButton`
- `AcceleratorWorkspaceTableSearchField`
- `AcceleratorWorkspaceTableIconButton`

Status/actions:

- `AcceleratorWorkspaceStatusPill`
- `AcceleratorWorkspaceBadge`
- `AcceleratorWorkspaceActionButton`
- `AcceleratorWorkspaceActionLink`
- `AcceleratorWorkspaceMenuSurface`
- `AcceleratorWorkspaceMenuAction`

Settings/forms:

- `SettingsUtilityBar`
- `SettingsTabRail`
- `SettingsGroup`
- `SettingsRow`
- `SettingsTextInput`
- `SettingsSelect`
- `SettingsToggle`
- `SettingsStepper`
- `SettingsSlider`
- `SettingsSaveBar`
- `SettingsInlineMessage`

State helpers:

- `buildWorkspaceTableState`
- `buildWorkspaceFilterTabs`
- `applyWorkspaceTableQuery`
- `matchesWorkspaceSearch`

## New Primitive Approval

A new primitive is allowed only if:

1. It is needed by at least two Solutions Builder surfaces.
2. It cannot be represented by the existing primitives.
3. It has a small prop contract.
4. It is covered by a unit/render test.
5. It does not introduce new color, spacing, or type values.
6. The file stays under 350 lines.

## Required New Primitives

Only these new primitives are approved for the first build.

### `SolutionBuilderPageShell`

Purpose:

- consistent internal builder page frame

Required props:

```text
title
eyebrow
description?
actions?
children
```

Rules:

- max width comes from visual-system contract
- no hero
- no card wrapper around the whole page
- sticky utility bar is outside or first child

### `SolutionBuilderEvidenceDrawer`

Purpose:

- standard drawer for release, failure, and run evidence

Required props:

```text
open
title
subtitle?
sections
footer
onClose
```

Rules:

- width `420px` or `480px`
- focus trap required
- footer owns destructive/confirm actions
- no nested cards

### `SolutionBuilderReadinessList`

Purpose:

- compact release readiness evidence

Required props:

```text
items
onOpenEvidence?
```

Item fields:

```text
id
label
status
evidenceLabel
evidenceId?
reason?
```

Rules:

- status must use allowed state labels
- no green check without evidence id
- failed/blocked rows open evidence drawer

### `SolutionBuilderMetricStrip`

Purpose:

- compact, non-card metric row

Required props:

```text
metrics
```

Metric fields:

```text
id
label
value
unit?
tone
evidenceId?
```

Rules:

- max four metrics
- no large cards
- value uses tabular numbers

## Forbidden Components

Do not create:

- custom table implementation
- custom segmented tabs
- custom search input
- custom status pill
- custom drawer style
- card grid for main browsing
- hero section
- marketing-style stat cards
- freeform canvas for version one
- CSS module with one-off design tokens

## Table Contract

Every builder table must:

- use `AcceleratorWorkspaceTable`
- define columns in a `const`
- use width percentages
- include empty state
- include selected row state when row opens detail
- have one primary action per row
- avoid paragraph text inside cells
- include `minWidth`

Table rows:

- primary line: `13px` or `14px`, medium
- secondary line: `11.5px` or `12px`, muted
- status pill: max one per cell
- action cell: right aligned

## Toolbar Contract

Every browsing screen must use:

```text
filter tabs left
optional filter group middle
search right
optional icon actions far right
```

Search:

- placeholder starts with `Search`
- width `220px` to `280px`
- search parts come from `workspace-table-primitives`

Filter tabs:

- count required when data exists
- no more than five tabs
- active tab uses white pill on muted background

## Drawer Contract

Drawer anatomy:

```text
header
body
footer
```

Header:

- title `15px` or `16px`
- subtitle `12px`
- close icon button

Body:

- groups with `16px` gap
- evidence rows use label/value pairs
- long JSON/log values are collapsed by default

Footer:

- primary action right
- secondary action left or before primary
- destructive action separated and confirmed

## Form Contract

Forms use settings rows.

Rules:

- one concept per row
- label left, control right on desktop
- stacked on mobile
- helper text under label
- disabled controls show reason
- save/revert bar appears after unsaved changes

## Empty State Contract

Empty state must include:

- icon
- title
- one sentence explanation
- one next action when user can fix it

Forbidden:

- cute copy
- generic "No data"
- empty cards with decorative art
