# Solutions Builder UI Surface Contracts

## Principle

Each screen has a fixed job. Do not combine builder authoring, run debugging,
tenant runtime, and release approval into one decorative super-screen.

## Internal Route Map

```text
/internal/accelerator/solutions
/internal/accelerator/solutions/[solutionId]
/internal/accelerator/solution-runs/[runId]
```

These routes are superadmin/internal only. Tenant slug is selected as data, not
as the route owner.

## Tenant Route Map

```text
/[tenantSlug]/dashboard/solutions
```

Tenant route is runtime/status only. It cannot import edit components.

## 1. Solutions Table

Route: `/internal/accelerator/solutions`

Layout:

```text
sticky utility bar
page heading row
tab/search toolbar
shared table
right detail drawer
```

Tabs:

```text
All, Drafts, Ready, Published, Failed
```

Columns:

| Column | Width | Content |
| --- | --- | --- |
| Solution | `26%` | name, slug, template |
| Tenant | `18%` | tenant name, slug |
| Type | `12%` | object class / portal type |
| Release | `14%` | version, hash short |
| Health | `12%` | status pill |
| Last run | `10%` | relative time |
| Next | `8%` | one action |

Rules:

- no summary card grid above the table
- counts live in tabs or a compact metric row
- row click opens detail drawer
- the rightmost column has one primary next action only

## 2. Solution Detail

Route: `/internal/accelerator/solutions/[solutionId]`

Layout:

```text
sticky utility bar
two-column content shell
left: detail groups
right: readiness/release rail
```

Width:

- content shell `1120px`
- left column flexible
- right rail `320px`
- right rail collapses below `960px`

Required groups:

- Overview
- Tenant binding
- Source bindings
- Blocks
- Metrics
- Permissions
- Release readiness

Rules:

- use `SettingsGroup` and `SettingsRow`
- no full-page wizard
- no giant form card
- section actions live in row controls or drawer footer
- long configuration opens a drawer

## 3. Blocks Editor

First version is table-led.

Columns:

| Column | Width | Control |
| --- | --- | --- |
| Order | `72px` | up/down icon buttons |
| Block | `24%` | block name and primitive |
| Data source | `18%` | source select |
| Visibility | `14%` | role pill/toggle |
| Required | `12%` | checkbox |
| Projection | `18%` | projection status |
| Actions | `10%` | configure menu |

Rules:

- no drag-first implementation
- no freeform canvas
- no absolute-positioned widgets
- no visual resizing in version one
- configuration opens a drawer
- order changes persist immediately or show save/revert bar

Drag can ship later only after:

- persisted order exists
- keyboard reorder exists
- undo exists
- save/revert exists
- browser tests prove no layout jump

## 4. Release Panel

Placement:

- right rail on detail page
- `480px` drawer for release evidence

Rows:

| Row | Evidence |
| --- | --- |
| Blueprint hash | release record |
| Source mapping hash | release record |
| Primitive release id | primitive release |
| Metric contracts | metric records |
| Permissions | policy decision |
| Preview | preview run |
| Approval | approval record |
| Rollback pointer | prior release |

Actions:

- Preview
- Publish
- Roll back
- Clone template

Rules:

- publish disabled until readiness rows pass
- every disabled publish state has an inline reason
- no modal wizard for first version
- no fake green checkmarks
- no success state until a release record exists

## 5. Runs Table

Route: `/internal/accelerator/solution-runs/[runId]`

Columns:

| Column | Width | Content |
| --- | --- | --- |
| Step | `20%` | step label |
| Primitive/activity | `22%` | primitive/activity id |
| Status | `12%` | status pill |
| Started | `12%` | timestamp |
| Duration | `10%` | ms/sec |
| Evidence | `16%` | event/run id |
| Next | `8%` | replay/open |

Failure drawer width: `480px`.

Failure drawer fields:

- error message
- source event id
- primitive run id
- workflow run id
- input hash
- retry identity
- replay action

Rules:

- no replay button without visible workflow/run identity
- failed step row stays selected when drawer opens
- terminal statuses cannot be edited from UI

## 6. Tenant Runtime Page

Route: `/[tenantSlug]/dashboard/solutions`

Allowed content:

- installed solutions table
- portal links
- open requests count
- freshness status
- last run summary
- support/debug link if authorized

Forbidden content:

- blueprint editor
- connector editor
- block order editor
- release authoring
- Temporal replay
- primitive binding editor

Tenant columns:

- Solution
- Portal
- Status
- Open requests
- Freshness
- Last update
- Next

This page should feel operational, not authoring-oriented.
