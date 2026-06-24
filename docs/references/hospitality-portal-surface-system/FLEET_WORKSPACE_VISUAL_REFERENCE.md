# Fleet Workspace + Configure Lifecycle — Visual Reference

Status: Locked design reference
Last Updated: 2026-04-26
Authoritative for: PR 7 (Fleet Workspace) and PR 7.1 (Configure Mode)

Related docs:
- [HOSPITALITY_FLEET_WORKSPACE_PLAN.md](../../HOSPITALITY_FLEET_WORKSPACE_PLAN.md) — engineering plan + product writeup
- [HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md](../../HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md) — master sequence

---

## 1. Fleet Workspace — `/dashboard/fleet/[audience]`

Authoritative reference for **PR 7**. Resolves Locks 1, 2, 4, 5 and Open Questions 1, 5, 6 from the engineering plan.

![Fleet Workspace — Owners (reference)](./fleetpage.png)

### Regions

**App shell (top):**
- `Operator workspace` selector (left of the search)
- Global search bar — `Search engagements, owners, documents…` (resolves Lock 5: global search lives in top nav, not on the fleet page)
- Notifications bell with badge
- User menu with avatar (`Sarah R.`)

**Left navigation (existing app shell, not in PR 7's scope but documented for clarity):**
- Top group: `Overview`, `Dashboard`, `Search`
- `WORKSPACES` group → operational room types: `Sales`, `Onboarding`, `Engagements`, `Renewals`. Routes to existing room-type pages.
- `FLEETS` group → audience cohorts: `Corporate`, `Owners` (active in this view), `Investors`, `Cleaners`. Each routes to `/dashboard/fleet/[audience]`. **This is the Lock 1 resolution** — room types and audience fleets coexist as parallel sidebar groups.
- Lower group: `Tasks` (with count badge), `Templates`, `Reports`
- Bottom: `Settings`, `Help`

**Header (main):**
- Breadcrumb: `Fleet / Owners`
- Audience icon + title (`Owners fleet`) + `Audience` pill
- One-line description (`Manage owner relationships across the full lifecycle.`) + `View audience details` link
- Top-right: `Edit policy (opens in settings)` button (disabled until PR 7.1 ships) + `…` overflow menu

**Aggregate strip (six tiles):**
1. `Total engagements` — large count, delta vs. prior period (`↑ 12 this week`)
2. `By stage` — count per stage with colored dots (`24 Intro / 38 Rev. Fit / 32 Agreement / 22 Setup / 12 Live`)
3. `Avg. time in stage` — duration, delta vs. last 30 days (`14.2 days ↓ 2.1 vs last 30 days`)
4. `Conversion rate` — terminal-stage conversion (`68% Agreement → Live`). See [Open Question 9](../../HOSPITALITY_FLEET_WORKSPACE_PLAN.md#13-open-questions-status) — engineering recommendation is to ship simple terminal-stage conversion in v1; per-stage detail defers to PR 7.2.
5. `Stuck > 7 days` — count + `View stuck` link (filters roster to the chip)
6. `Idle (no activity)` — count + `View idle` link

**Filter chips + per-fleet search row:**
- Default chips: `All` / `Mine` / `Stuck > 7d` / `Gate missing` / `Awaiting signature` / `Recently updated` / `At risk` / `+`
- `Save view` link for persisting custom chip combinations (resolves the saved-chip-combo sub-question)
- Right side: `Search this fleet…` box + filter icon (resolves Lock 5: per-fleet search box on this page)

**Bulk action bar (visible when ≥1 row selected):**
- Selection count (`8 selected`) + `Select all 38 in this view`
- Action buttons: `Send document` / `Send message` / `Advance stage` / `Assign owner` / `Tag` / `More` / `X` (clear)
- Resolves Lock 4 (excluded from v1: bulk delete, bulk archive, bulk policy override)

**Roster (stage-grouped):**
- One group per audience-lifecycle stage with collapsible header (`Intro 24`, `Revenue Fit Assessment 38`, `Agreement 32`, `Setup 22`)
- Default stage order from `getLifecycleDefinition('owners').stages`
- Per-row columns: checkbox, engagement icon + name + email, owner avatar + name, `Stage since` date, `Gate status` (`✓ Met` / `◐ Partial` / `✗ Missing` with color), `Days in stage`, `Last updated`, comment icon, edit icon, `…`
- Group footer: `+ N more in {stage}` to expand within the group

**Right rail:**
1. **Fleet policy summary** — read-only key/value rows: `Last updated by … on …`, `Response SLA: 12h`, `Default owner: Unassigned`, `Auto-advance on gate met: On`, `Idle threshold: 21 days`. Closes with `View or edit policy →` (disabled until PR 7.1).
2. **Stage definition (owners)** — horizontal pipeline with colored dots (`Intro → Rev. Fit → Agreement → Setup → Live`) + `View full lifecycle →` link.
3. **Common actions** — `Add engagement`, `Upload document`, `Send message`, `View analytics`. Resolves Open Question 1.
4. **What's new** — recent platform/operator-side updates feed (e.g., `Q3 investor reporting template (New)`, `Bulk send now supports 50 items`, `Gate check improvements`) + `View all updates`. Optional polish; can ship empty in v1 if the feed source isn't ready.

---

## 2. Configure Lifecycle — `/dashboard/fleet/[audience]/configure-lifecycle`

Authoritative reference for **PR 7.1**. Resolves the surface-location open question: configure mode is a **dedicated full-page editor**, not a fourth preview mode on the portal preview route.

![Configure Lifecycle — Owners (reference)](./fleetcycleedit.png)

### Regions

**App shell (top):** unchanged from the fleet workspace.

**Left navigation:** unchanged from the fleet workspace. The `Owners` fleet remains highlighted because configure mode is scoped to the audience.

**Header (main):**
- Breadcrumb: `Fleet / Owners / Configure lifecycle`
- Title: `Configure lifecycle — Owners` + `Configure mode` pill
- Subtitle: `Customize how the Owners lifecycle is presented and what's required to advance.` + `Learn more →`
- Top-right action group: `Exit configure mode` / `Discard changes` (disabled when no draft) / `Save changes` (primary, green). The hybrid save model: every edit auto-saves to a draft; `Save changes` commits the draft as a single audit entry; `Discard changes` rolls back the entire session.
- Sticky banner: `Changes save automatically. You can undo changes made in the last 24 hours.` + `Undo history ↶`

**Left rail — Lifecycle stages list:**
- Header: `Lifecycle stages`
- Helper copy (the visible expression of the template/tenant boundary): `Stages are defined by the operator and can't be changed.`
- One row per stage: colored dot, stage display label, current-stage badge if applicable, requirement count (`4 requirements`)
- Stage list shown in this comp: `Intro` (Current stage, 4 requirements) / `Revenue Fit` (5) / `Agreement` (6) / `Setup` (5) / `Live` (3)
- Footer: `Preview as client` button — opens the audience's representative engagement in client mode in a new tab

**Main panel — selected stage editor (`Intro` shown):**

*Stage header:*
- Colored dot + display label (`Intro`)
- Muted secondary text: `Stage key: intro` (the explicit signal that the underlying identifier is operator-owned and immutable)
- Top-right: `View client preview →`

*Two-column row:*
- **Stage display label (shown to operators and clients)** — input with character counter (`30/80`). Reference value: `Introduction & Qualification`.
- **Guidance for clients (shown on portal)** — textarea with character counter (`89/500`). Reference value: `We're getting to know your property and confirming alignment. This helps us determine next steps.`

*Document library at this stage:*
- Subtitle: `Choose and order the documents shown in the portal. The first item is shown by default.`
- `+ Add from catalog` button (top right of the panel)
- Table columns: `Order` (drag handle + index), `First` (radio — exactly one row can be the default first-shown), `Document type` (typed icon + label), `Required to advance` (checkbox), `Actions` (edit / remove)
- Reference rows: `Owner Information Form` (first, required), `Property Details Questionnaire` (required), `Property Photos`, `Historical Financials (Optional)`
- Footer note: `First item shown to clients ⓘ`

*Required engagement fields (right side of document library row):*
- Instructional copy: `Select which fields must be completed to advance from this stage.`
- Checkbox list — checked items are required: `Owner name ✓`, `Property address ✓`, `Estimated units ✓`, `Target monthly revenue ✓`, `Ownership structure`, `Year built`
- `+ Add field` link

*Next steps for operators (internal):*
- Subtitle: `These tasks help your team move this engagement forward.`
- Drag-reorderable numbered list with delete affordance
- Reference items: `1. Review owner background and property details / 2. Confirm property meets minimum requirements / 3. Schedule discovery call`
- `+ Add step`

*Next steps for clients (shown on portal):*
- Subtitle: `These steps are shown to clients as what they need to do.`
- Same shape as operator steps
- Reference items: `1. Complete the owner information form / 2. Share property details and documents / 3. Join the discovery call`
- `+ Add step`

*Footer info bar:*
- `Stage advances when all required documents and fields are complete.`
- `Engagements in this stage: 24 • Will be affected by changes: 24`
- `Show impact details ↓` toggle to reveal richer impact details inline

**Right rail:**

1. **Policy summary (Owners fleet)** — read-only, mirrors the fleet workspace right rail
   - `Last updated Apr 26, 2026 by Sarah R.`
   - `Response SLA: 12h`, `Default owner: Unassigned`, `Auto-advance on gate met: On`, `Idle threshold: 21 days`
   - `View full policy →`

2. **Impact preview** — `{N} changes` badge (shows `3 changes` in this comp)
   - Helper: `These changes will affect 24 engagements.`
   - Diff table with three metrics:
     | Metric | Current | After change |
     |---|---|---|
     | Blocked from advancing | 8 | 4 (↓ 4) |
     | Can advance | 16 | 20 (↑ 4) |
     | Avg. time to advance | 9.2 days | 7.1 days (↓ 2.1) |
   - `View affected engagements →` (filters the fleet roster to the affected set)

3. **Activity history** — `View all` link top-right
   - Day-grouped feed: `Today`, `Yesterday`, …
   - Each entry: timestamp, actor, what changed, `View change` link
   - Reference entries:
     - Today 10:23 AM — `You updated document library in Intro stage` — `View change`
     - Today 10:21 AM — `You made fields required in Intro stage` — `View change`
     - Yesterday 4:42 PM — `Alex M. updated next steps for clients in Revenue Fit stage` — `View change`
     - Yesterday 4:40 PM — `Alex M. updated guidance text in Agreement stage` — `View change`

4. **Help card** — `Questions about lifecycle configuration? See our guide or contact support. View guide →`

---

## 3. Cross-screen behaviors locked by these references

- **`Audience` enum and `FLEETS` left-nav group** are the canonical surfaces for selecting an audience cohort. No dropdowns, no slug-pickers in the URL.
- **`Edit policy (opens in settings)`** on the fleet workspace and `Configure lifecycle` (this surface) are two different routes — the policy summary editor (PR 7.1, separate from this spec) versus the lifecycle configuration editor (this spec).
- **`Stage key` is always shown as muted secondary text** in any editor surface that exposes a stage. Tenants see they are configuring *around* an operator-locked key, never *editing* it.
- **`Preview as client` and `View client preview`** are the consistent escape hatches across the configuration surface. They route to the audience's representative engagement in client mode (new tab).
- **Right-rail `Policy summary` block** is identical in shape across both screens (same fields, same order). One component, two surfaces.

## 4. What's not in these references (still open)

- Empty states — five distinct states still need design comps (zero engagements, filtered to nothing, missing lifecycle, permission denied, loading)
- Mobile breakpoints — references are desktop-only
- Disabled `Edit policy` state on the fleet workspace pre-PR-7.1
- The `…` overflow menu on the fleet workspace header — engineering recommendation: `Export roster (CSV)`, `Configuration history`, `Audience details`
- The `More` overflow on the bulk action bar — populate sparingly; no destructive actions without product approval
- Tooltip copy on permission-gated affordances

These belong in PR 6 (Visual Alignment Pass) follow-on or as part of the per-PR design work.

---

## Image asset paths (for reference)

- `./fleetpage.png` — the Owners fleet workspace in section 1
- `./fleetcycleedit.png` — the Configure Lifecycle editor in section 2

These two PNGs sit alongside this markdown file in the same directory.
