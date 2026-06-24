# Solutions Builder UI Enforcement Matrix

## Purpose

This file converts design taste into reviewable rules. A PR that violates this
matrix should be rejected even if the screen "looks okay."

## Allowed File Locations

UI components:

```text
src/components/dashboard/accelerator/solutions-builder/
```

Server/data models:

```text
src/lib/accelerator/solutions-builder/
```

Internal routes:

```text
src/app/internal/accelerator/solutions/
src/app/internal/accelerator/solution-runs/
```

Tenant runtime route:

```text
src/app/[tenantSlug]/dashboard/(accelerator-workspace)/solutions/
```

Rules:

- internal builder components cannot live inside tenant route folders
- tenant runtime cannot import from `solutions-builder/*/edit`
- shared primitives must live outside route folders
- no one-off component folder for a single screen unless it has a route file

## File Budgets

Hard limits:

| File type | Max lines |
| --- | --- |
| route/page file | `120` |
| screen component | `220` |
| table component | `180` |
| drawer component | `220` |
| form component | `180` |
| UI model/helper | `250` |
| test file | `320` |
| markdown contract | `350` |

If a file approaches its budget, split by responsibility. Do not solve it with
compressed unreadable code.

## Import Rules

Every builder table component must import:

```text
AcceleratorWorkspaceTable
AcceleratorWorkspaceTableRow
AcceleratorWorkspaceTableCell
```

Every browsing screen must import:

```text
AcceleratorWorkspaceTableControls
AcceleratorWorkspaceTableFilterTabs
AcceleratorWorkspaceTableSearchField
```

Every settings/detail screen must import at least one:

```text
SettingsGroup
SettingsRow
SettingsSaveBar
```

Every table state model must use:

```text
buildWorkspaceTableState
```

Forbidden:

- custom `<table>` outside `AcceleratorWorkspaceTable`
- custom segmented controls for table filters
- custom search shell
- custom status pill
- custom drawer chrome without `SolutionBuilderEvidenceDrawer`

## Class Value Restrictions

Arbitrary Tailwind values are allowed only for approved system values.

Allowed width arbitrary values:

```text
max-w-[1120px]
max-w-[1180px]
max-w-[1240px]
w-[420px]
w-[480px]
w-[720px]
w-[840px]
min-w-[860px]
max-w-[360px]
max-w-[56ch]
```

Allowed radius arbitrary values:

```text
rounded-[4px]
rounded-[6px]
rounded-[7px]
rounded-[8px]
rounded-[10px]
```

Allowed text arbitrary values:

```text
text-[10.5px]
text-[11px]
text-[11.5px]
text-[12px]
text-[12.5px]
text-[13px]
text-[14px]
text-[15px]
text-[16px]
text-[18px]
text-[20px]
text-[22px]
text-[26px]
```

Allowed square icon button sizes:

```text
h-7 w-7
h-8 w-8
```

Forbidden unless modifying token files:

- new hex colors
- `bg-gradient-*`
- `from-*`, `via-*`, `to-*`
- `shadow-xl`, `shadow-2xl`, `drop-shadow-*`
- radius above `10px`
- `rounded-full` except status pills, avatars, and close buttons
- viewport font sizes
- arbitrary `z-index` above existing drawer/menu needs

## Layout Restrictions

Forbidden:

- page-level card wrapping the whole builder
- nested cards
- hero layout
- split marketing layout
- decorative metric cards above main table
- freeform canvas in version one
- horizontal nav that duplicates table tabs
- large empty decorative illustration

Required:

- sticky utility bar
- table-first browsing
- right drawer for row detail
- compact settings rows for configuration
- explicit release/readiness evidence

## Status Tone Matrix

| Label | Tone |
| --- | --- |
| `draft` | default |
| `ready` | accent |
| `blocked` | warning |
| `publishing` | accent |
| `published` | success |
| `instantiated` | success |
| `warning` | warning |
| `failed` | danger |
| `rolled_back` | default |
| `unknown` | default |
| `not configured` | warning |
| `not run` | default |

No other tones are allowed in the first build.

## Screen Acceptance Matrix

Solutions table:

- one table
- no cards above table
- five tabs max
- search visible at desktop
- row opens drawer

Detail page:

- left configuration column
- right readiness rail
- no wizard
- unsaved changes show save/revert bar

Blocks editor:

- table-only
- no drag library import
- up/down controls visible
- order persists or shows save/revert

Release panel:

- publish disabled until readiness passes
- rollback pointer visible
- evidence drawer available

Runs page:

- failure drawer includes workflow id
- replay action requires confirmation
- terminal rows are read-only

Tenant runtime:

- read-only installed solutions table
- no builder edit import
- no release authoring

## Review Commands

Run these before final response or PR handoff:

```bash
wc -l docs/ACCELERATOR_SOLUTIONS_BUILDER*.md
rg "bg-gradient|from-|via-|to-|shadow-xl|shadow-2xl|drop-shadow" src/components/dashboard/accelerator/solutions-builder
rg "rounded-\\[(1[1-9]|[2-9][0-9])px\\]" src/components/dashboard/accelerator/solutions-builder
rg "text-\\[(?!10\\.5px|11px|11\\.5px|12px|12\\.5px|13px|14px|15px|16px|18px|20px|22px|26px)" src/components/dashboard/accelerator/solutions-builder
rg "#[0-9A-Fa-f]{3,8}" src/components/dashboard/accelerator/solutions-builder
rg "passed|production ready|synced|verified|healthy|done" src/components/dashboard/accelerator/solutions-builder src/lib/accelerator/solutions-builder
rg "solutions-builder" "src/app/[tenantSlug]/dashboard/(accelerator-workspace)/solutions"
```

If the folder does not exist yet, the command may return no files. Once the
folder exists, unexpected matches must be fixed or justified in review.

## Rejection Standard

Reject the PR when:

- a developer says "temporary mock" in production route code
- a status has no evidence source
- a screen uses custom table/filter/search primitives
- a route mixes internal builder and tenant runtime concerns
- a style choice cannot point to this contract or a token file
- browser screenshots show crowding, visual drift, or hidden primary actions
