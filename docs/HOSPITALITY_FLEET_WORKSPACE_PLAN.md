# Hospitality Fleet Workspace Plan (PR 7)

Status: Draft — pending product locks below
Audience: Product, design, tech lead, senior reviewer
Last Updated: 2026-04-26

Related docs:
- [HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md](./HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md) — master sequence
- [HOSPITALITY_LIFECYCLE_DIFFERENTIATION_PLAN.md](./HOSPITALITY_LIFECYCLE_DIFFERENTIATION_PLAN.md) — lifecycle source PR 7 consumes
- [HOSPITALITY_SCOPE_OWNERSHIP_TABLE.md](./HOSPITALITY_SCOPE_OWNERSHIP_TABLE.md) — cascade contract this PR reads
- [HOSPITALITY_FLEET_AUDIENCE_RULES.md](./HOSPITALITY_FLEET_AUDIENCE_RULES.md) — Audience enum and category rules
- [references/hospitality-portal-surface-system/FLEET_WORKSPACE_VISUAL_REFERENCE.md](./references/hospitality-portal-surface-system/FLEET_WORKSPACE_VISUAL_REFERENCE.md) — locked design comps (fleet workspace + configure lifecycle) with annotated regions

## Architectural note: PR 7 is a UI surface, not an architecture change

This PR consumes the cascade contract (PR 4.5/4.75) and the per-audience lifecycle definitions (PR 4.8). It does not introduce new scope concepts. It does not write new persisted shapes beyond what already exists for engagements and lifecycle records. It does not modify operator action wrappers, the projector, or the surface catalog.

If implementing PR 7 forces a change to any of those files, **stop and reopen the audit** — the design is wrong.

## Purpose

This document does two things:

1. Captures the **product writeup** for how operators actually use the fleet detail page — drawn from real operator scenarios.
2. Specifies the **engineering plan** that lands those scenarios as code without violating the global rules from the master checklist.

Read sections 1–4 as product. Read sections 5–9 as engineering. Read section 10 as the gating list product owns.

## 1. Why this PR exists

### The current bug

[src/app/dashboard/fleet/[type]/page.tsx:9](../src/app/dashboard/fleet/%5Btype%5D/page.tsx#L9) validates `[type]` against `FleetRoomType = ["sales", "onboarding", "engagement", "renewal"]`. Audience fleet slugs (`corporate | owners | investors | cleaners`) don't match, so clicking an audience fleet routes to `notFound()` and the app falls back to dashboard.

Two unrelated abstractions share the word "fleet":

- **Audience fleet** — corporate/owners/investors/cleaners (the cascade contract from PR 4.5/4.75)
- **Room type** — sales/onboarding/engagement/renewal (an older operational notion in `control-plane/types`)

The URL collision is the most visible symptom. The deeper problem: there is no working surface for an operator to do focused work on a single audience.

### What's missing in product terms

- Cross-fleet triage exists (the dashboard answers "what needs me?")
- Per-engagement detail exists (the engagement record answers "what's happening with this customer?")
- **Per-fleet working surface does not exist** — there is no place to spend an hour on the owners pipeline, work through a list of investors awaiting Q3 reports, or run a bulk action on stuck corporate accounts

### What unblocks after this PR

- Operators have a real working surface for each audience
- Bulk actions become first-class (quarterly cadences, seasonal pushes)
- The fleet URL reconciles and stops 404'ing
- Search becomes global instead of fleet-scoped guesswork
- Roster + filter chips + inline edits replace navigation-heavy workflows

## 2. Operator scenarios

These are real operator workflows. Each surfaces what the fleet workspace must support and what it must not become.

### Scenario A — Working the owners list (the primary case)

The operator finishes morning triage on the dashboard, then opens the owners fleet to spend an hour on owner pipeline. Expects to see a stage-grouped list with gate status visible, sortable by time-in-stage, with inline actions for trivial edits.

**What the surface must support:**
- Stage-grouped roster as default
- Gate status (met / partial / missing) visible per row
- Inline actions: advance stage, add note, assign owner, open detail
- Days-in-stage on every row
- Filter chips: stuck > N days, gate missing, mine, recently updated

### Scenario B — Quarterly investor reporting

Operator opens investors fleet, filters to `ongoing_reporting` stage, selects all, uploads the Q3 report, sends. This happens predictably every quarter.

**What the surface must support:**
- Bulk select with persistent selection across filter changes
- Stage-bound bulk actions (send document, send message, advance stage, tag)
- Templates available per audience (the Q3 report template is investor-only)

### Scenario C — Onboarding a new corporate client

A new corporate account intake completes. Operator wants to add the engagement to the corporate fleet, see it land at `intro` stage, then walk it forward to `commercial_fit` once travel volume is validated.

**What the surface must support:**
- Visible "add engagement" affordance (or visible flow from intake → fleet)
- The new engagement appears at the correct starting stage automatically
- The gate proof ("travel volume validated") is visible and actionable

### Scenario D — Reactive search ("Why is the Singh property stuck?")

Operator gets an email, searches by owner name, lands on the engagement, sees stage and missing gate. They never went through the fleet page.

**What the surface must NOT do:**
- Force operators to choose an audience before searching for a person
- Be the entry point for reactive lookups
- Duplicate global search

### Scenario E — Editing fleet policy (deferred to PR 7.1)

Operator changes the corporate fleet's default response SLA from 24h to 12h. This affects every corporate engagement. Happens once a quarter at most.

**What the surface must NOT do:**
- Treat policy editing as a peer to per-engagement work
- Allow casual editing without confirmation
- Hide audit trail

This is **PR 7.1** territory, not PR 7.

## 3. The two-surface decision

PR 7 ships **only the work surface** at `/dashboard/fleet/[audience]`.

The config surface at `/dashboard/fleet/[audience]/settings` is **PR 7.1**, queued behind PR 7. Reasons:

- Different design tones — work surface is dense and fast; config surface is sparse and deliberate
- Different permission models — work surface is open to all operators; config surface is tenant-admin gated
- Different blast radius — per-engagement edits are local; fleet-policy edits affect every member
- Shipping them together would force one PR to satisfy both, which violates the strict-PR contract's "single architectural goal" rule

PR 7 may show a read-only **policy summary** in a collapsible right rail, but editing routes to PR 7.1's surface (or shows "edit in settings" disabled affordance until PR 7.1 ships).

## 4. The work surface specification

> **Visual reference**: the design comp delivered by product on 2026-04-26 resolves Locks 1, 2, 4, 5 and Open Questions 1 and 5. See section 12 for which locks remain open and section 17 for the layout the reference dictates.

### Layout

Three-column desktop layout (left nav / main / right rail):

**Left navigation (existing app shell, not part of PR 7):**
- App shell with `WORKSPACES` group (operational room types — Sales, Onboarding, Engagements, Renewals) and `FLEETS` group (audience cohorts — Corporate, Owners, Investors, Cleaners). Each fleet entry routes to `/dashboard/fleet/[audience]`. This is the URL reconciliation answer for Lock 1: room types and audience fleets coexist as parallel sidebar groups, the `[type]` route belongs to room types and `[audience]` belongs to fleets.

**Main content (top-down):**
1. **Breadcrumb** — `Fleet / Owners` (or whatever audience)
2. **Header** — audience name + `Audience` pill, one-line description, "View audience details" link, `Edit policy (opens in settings)` button (disabled until PR 7.1), `…` overflow menu
3. **Aggregate strip** — six tiles in this order: `Total engagements` (with delta), `By stage` (with colored dots per stage), `Avg. time in stage` (with delta vs prior period), `Conversion rate` (with terminal-stage label, e.g. `Agreement → Live` — see Open Question 9), `Stuck > 7 days` (clickable → filtered view), `Idle (no activity)` (clickable → filtered view)
4. **Filter chips** — `All / Mine / Stuck > 7d / Gate missing / Awaiting signature / Recently updated / At risk / +` plus `Save view` affordance for custom chip combinations. Per-fleet `Search this fleet` box on the right with filter icon.
5. **Bulk action bar** — appears when ≥1 row is selected. Shows `N selected` + `Select all M in this view`. Action set: `Send document / Send message / Advance stage / Assign owner / Tag / More / X (clear)`.
6. **Roster** — stage-grouped table. Each stage group is collapsible with a count badge (`Intro 24`, `Revenue Fit Assessment 38`). Each row: checkbox, engagement avatar+name+email, owner avatar+name, stage-since date, gate status (`✓ Met` / `◐ Partial` / `✗ Missing` with color), days-in-stage, last updated, comment icon, edit icon, `…`. Group footers show `+ N more in {stage}` for paginated reveal.

**Right rail (read-only in PR 7, editable links route to PR 7.1 settings):**
1. **Fleet policy summary** — `Last updated by {user} on {date}`, then key/value rows: Response SLA, Default owner, Auto-advance on gate met, Idle threshold. Closes with `View or edit policy →` link.
2. **Stage definition mini-rail** — a horizontal pipeline visualization of the audience's stage tuple from `getLifecycleDefinition(audience)`, with `View full lifecycle →` link.
3. **Common actions** — quick-action buttons: `Add engagement`, `Upload document`, `Send message`, `View analytics`. (Resolves Open Question 1.)
4. **What's new** — recent platform/operator-side updates feed (e.g., "Q3 investor reporting template" / "Bulk send now supports 50 items"). Optional polish; can ship empty in v1 if the feed source isn't ready.

### Default filter chips

- `Mine` — engagements assigned to current user
- `Stuck > 7d` — same stage for more than 7 days
- `Gate missing` — current stage's gate proof not satisfied
- `Awaiting signature` — signature is the only outstanding requirement
- `Recently updated` — moved or edited in last 24h
- `At risk` — operator-flagged or rule-flagged

Operators can save custom chip combinations per fleet.

### Roster row

Each row shows:
- Engagement name (links to detail)
- Current stage (badge)
- Gate status (✓ met / ◐ partial / ✗ missing — colored)
- Days-in-stage
- Owner avatar
- Inline action menu (advance stage, add note, reassign, open)

Default sort: stage order (per audience lifecycle), then days-in-stage descending within each stage.

### Search behavior

- **Per-fleet search** scoped to the current audience — fast, indexed
- **Global search** lives in the top nav, not on this page — finds engagements across fleets
- Both share the same search index; the per-fleet box is just pre-filtered

### Empty states

Five distinct empty states with explicit copy:

1. **Fresh fleet (zero engagements)** — "No engagements in this fleet yet. New ones land here automatically when assigned." + link to intake
2. **Filtered to nothing** — "No engagements match these filters." + clear-filters action
3. **Lifecycle definition missing** — "This fleet has no published lifecycle. Configure stages in fleet settings." + disabled link to PR 7.1
4. **Permission denied** — "You don't have access to this fleet's roster. Contact your admin."
5. **Loading** — skeleton rows, not a spinner

### Bulk action set (v1)

Limited and deliberate:

- Send document (from per-audience template list)
- Send message (templated)
- Tag / untag
- Reassign owner
- Advance stage (with confirm + bulk gate-check)

**Not in v1:**

- Bulk delete (rare, high blast — confirm twice if added later)
- Bulk archive (low priority)
- Bulk policy override (belongs in PR 7.1)

## 5. What stays the same

- Cascade contract from PR 4.5 / PR 4.75
- Per-audience lifecycle definitions from PR 4.8
- Engagement persistence (`engagements`, `lifecycle_records`, `portal_state`)
- Operator action wrappers and their `targetScope`
- Surface catalog
- The dashboard, the engagement detail page, the preview route

If PR 7 changes any of these, the design is wrong.

## 6. What's new

- Two new routes: `/dashboard/fleet/[audience]` and the URL reconciliation
- One new component family: `FleetWorkspace`, `FleetRoster`, `FleetFilterChips`, `FleetBulkActionBar`, `FleetEmptyState`
- Selectors under `src/lib/hospitality/fleet-workspace/` that aggregate engagements per fleet for the roster (joins from `engagements` filtered by `fleet_id`)
- Bulk action handlers reusing PR 2's operator action wrappers; no new action APIs

## 7. Implementation phasing

Single merged PR per the strict contract, but reviewable in five phases:

### Phase A — URL reconciliation (no UI changes)

- Rename `[type]` → `[roomType]` for the operational room types route, OR move them under `/dashboard/room-types/[type]` (one already exists at this path, so the move is one-way).
- Decide and execute. Recommendation: move the operational room types entirely under `/dashboard/room-types/`, free `[type]` for `[audience]`.
- All inbound links to old URLs get updated; redirects added for bookmarks.
- This phase is the riskiest because it touches navigation. Ship behind a feature flag if rollout fear is real.

### Phase B — Audience fleet detail route shell

- New route: `/dashboard/fleet/[audience]/page.tsx`
- Validates against `Audience` from PR 4.75 (closed union)
- Renders `<FleetWorkspace audience={audience} />` skeleton
- Handles 404 for invalid audience slugs cleanly

### Phase C — Roster + filters + search

- `FleetRoster` component reading from a new `getFleetRoster(audience, filters)` selector
- Filter chips with the six defaults above
- Per-fleet search box
- Stage grouping driven by `getLifecycleDefinition(audience).stages`
- Gate status computed per row from lifecycle definition + engagement state

### Phase D — Inline edits + bulk actions

- Inline action menu per row, hooked to existing operator action wrappers
- Bulk action bar; bulk handlers iterate operator actions sequentially with progress feedback
- Optimistic UI for trivial actions (note add); refetch for stage advance

### Phase E — Empty states + permission gating + audit logging hooks

- All five empty states with copy
- Permission gating via existing tenant role checks; disabled affordances with tooltips, not hidden controls
- Bulk actions emit `lifecycle_events` with `event_scope: 'operator'` per existing pattern (no new event types)

## 8. Allowed and banned files (PR contract)

### Allowed Existing Files

- [src/app/dashboard/fleet/page.tsx](../src/app/dashboard/fleet/page.tsx) — current implementation; will be heavily reduced
- [src/app/dashboard/fleet/[type]/page.tsx](../src/app/dashboard/fleet/%5Btype%5D/page.tsx) — URL reconciliation target
- [src/app/dashboard/fleet/[type]/triage/page.tsx](../src/app/dashboard/fleet/%5Btype%5D/triage/page.tsx) — triage stays at dashboard level; this route may move
- [src/app/dashboard/fleets/page.tsx](../src/app/dashboard/fleets/page.tsx) — currently a 1-line stub; may become the index
- `src/lib/control-plane/types.ts` — `FleetRoomType` enum may move
- [src/lib/hospitality/scope/audience.ts](../src/lib/hospitality/scope/audience.ts) — read-only; consumed for validation
- [src/lib/hospitality/lifecycles/index.ts](../src/lib/hospitality/lifecycles/index.ts) — read-only; consumed for stage tuples
- [src/lib/control-room/operator-actions.ts](../src/lib/control-room/operator-actions.ts) — read-only; consumed for bulk

### Allowed New Files

- `src/app/dashboard/fleet/[audience]/page.tsx`
- `src/app/dashboard/room-types/*` (if room types move under here)
- `src/components/dashboard/fleet-workspace/FleetWorkspace.tsx`
- `src/components/dashboard/fleet-workspace/FleetRoster.tsx`
- `src/components/dashboard/fleet-workspace/FleetFilterChips.tsx`
- `src/components/dashboard/fleet-workspace/FleetBulkActionBar.tsx`
- `src/components/dashboard/fleet-workspace/FleetEmptyState.tsx`
- `src/components/dashboard/fleet-workspace/FleetAggregateStrip.tsx`
- `src/lib/hospitality/fleet-workspace/selectors.ts`
- `src/lib/hospitality/fleet-workspace/types.ts`
- `src/lib/hospitality/fleet-workspace/filter-chips.ts`
- tests under `tests/unit/fleet-workspace/*`
- tests under `tests/integration/fleet-workspace/*`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/components/dashboard/hospitality/OperatorWorkspace.tsx](../src/components/dashboard/hospitality/OperatorWorkspace.tsx)
- [src/components/dashboard/portal-controls/PortalControlsPanel.tsx](../src/components/dashboard/portal-controls/PortalControlsPanel.tsx)
- [src/components/dashboard/panels/SlideOverPanel.tsx](../src/components/dashboard/panels/SlideOverPanel.tsx)
- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)
- `src/lib/hospitality/scope/*` (cascade contract is fixed)
- `src/lib/hospitality/lifecycles/*` (consumed read-only; not modified)
- `src/lib/hospitality/projector/*`
- [src/lib/hospitality/operator-workspace/actions.ts](../src/lib/hospitality/operator-workspace/actions.ts) — read-only; cannot modify scope metadata
- `supabase/migrations/*` (no schema changes for v1)

## 9. Acceptance criteria

- `/dashboard/fleet/[audience]` resolves for every value in `Audience` and 404s for everything else
- Old `/dashboard/fleet/[type]` semantics for room types either redirect or move cleanly under `/dashboard/room-types/`
- Roster default sort is stage order, then days-in-stage descending
- All six default filter chips work and are combinable
- Per-fleet search returns within 500ms for fleets up to 500 engagements (target metric, not a hard SLA)
- Bulk actions cap at 50 selected rows in v1 with explicit "select all matching" affordance for larger
- All five empty states render with the documented copy
- Disabled affordances for unpermitted actions show tooltips explaining why
- The page reads `getLifecycleDefinition(audience)` for stage tuples — no hardcoded stage strings in the component tree
- Mobile: roster is scrollable and tappable; bulk select is desktop-only in v1 (acceptable degradation)
- No new schema migrations
- No modifications to cascade contract files

## 10. Reject if

- the PR adds bulk delete or any irreversible bulk action
- the PR puts policy editing on the work surface
- the PR hardcodes stage names or audience slugs anywhere outside the validated route
- the PR introduces a new persisted shape (no fleet-level storage in v1; that's PR 8 territory)
- the PR uses `PrototypeRegistry*` for the roster
- the PR adds a new operator action API instead of consuming PR 2's wrappers
- the PR conflates the audience fleet and the operational room type concepts in any new code
- the PR ships without all five empty states
- the PR puts triage on this surface (triage stays at dashboard level)
- the PR adds cross-fleet awareness to this page (per-fleet only here; cross-fleet is dashboard)

## 11. Required tests

- route-level test: every `Audience` value resolves; arbitrary strings 404
- selector test: `getFleetRoster('owners', filters)` returns engagements bound to the owners fleet only
- selector test: stage grouping uses `getLifecycleDefinition(audience).stages`, not a hardcoded list
- filter chip tests: `stuck > 7d` excludes engagements that moved within 7 days; `gate missing` excludes engagements where the current stage's gate is satisfied
- bulk action test: selection persists across filter changes within a session
- bulk action test: bulk advance respects per-engagement gate state (operator confirms when bulking past missing gates)
- empty-state tests: each of the five renders correctly under its trigger condition
- permission test: tenant member sees disabled "edit policy" affordance with tooltip; tenant admin sees it enabled
- accessibility test: roster rows are keyboard-navigable; bulk select uses standard checkbox semantics

## 12. Product locks status

### Lock 1 — URL reconciliation strategy ✅ Closed (resolved by reference design 2026-04-26)

**Decision: hybrid approach — both concepts coexist as parallel sidebar groups.**

- `WORKSPACES` sidebar group → operational room types (Sales, Onboarding, Engagements, Renewals). Lives at `/dashboard/{workspace}/...` or stays at the existing room-type routes. Engineering picks the path that minimizes link churn.
- `FLEETS` sidebar group → audience cohorts (Corporate, Owners, Investors, Cleaners). Each routes to `/dashboard/fleet/[audience]`.
- The `[type]` route file at [src/app/dashboard/fleet/[type]/page.tsx](../src/app/dashboard/fleet/%5Btype%5D/page.tsx) becomes `[audience]` and consumes the `Audience` enum from PR 4.75. Old `[type]` semantics for room types move under `/dashboard/room-types/` (one route already exists at this path) or remain accessible via the WORKSPACES sidebar entries.

### Lock 2 — Default filter chip set ✅ Closed

**Decision: ship the six proposed chips as default.**

`All` / `Mine` / `Stuck > 7d` / `Gate missing` / `Awaiting signature` / `Recently updated` / `At risk`

Plus a `+` affordance for adding ad-hoc chips and a `Save view` link for persisting custom chip combinations per fleet (resolves the saved-chip-combos sub-question — saved views ship in v1).

### Lock 3 — Stuck-threshold default ⚠️ Still open

Proposal: 7 days.

Reference design uses 7 days as the chip label. Recommendation: ship 7 days as a fleet-wide default in v1; per-audience and per-stage variants land later if product asks. **Engineering can proceed with 7 days unless product flags otherwise.**

### Lock 4 — Bulk action set ✅ Closed

**Decision: ship the proposed set, with `More` overflow for additions later.**

`Send document` / `Send message` / `Advance stage` / `Assign owner` / `Tag` / `More`

Reference adds `More` overflow which engineering should populate sparingly — destructive actions never go here without explicit product approval. `Bulk delete`, `Bulk archive`, `Bulk policy override` remain excluded from v1.

### Lock 5 — Search scope ✅ Closed

**Decision: per-fleet box on this page, global search in the top app-shell nav.**

Reference design puts a `Search engagements, owners, documents…` box in the top header (global) and a separate `Search this fleet…` box in the filter-chip row (per-fleet). Closed/archived engagements are **excluded** from both by default; explicit toggle reveals them.

### Lock 6 — Mobile scope ⚠️ Still open

Proposal: read-mostly mobile. Roster + engagement detail tappable. Bulk select desktop-only in v1.

Reference design shows desktop layout only. Recommendation: ship desktop-first in v1 with roster scrollable on mobile and engagement detail tappable; explicitly disable bulk select on mobile breakpoints. **Engineering can proceed with this unless product flags.**

### Locks remaining to close before merge

- Lock 3 (stuck threshold default — engineering recommendation: 7 days)
- Lock 6 (mobile scope — engineering recommendation: desktop-first, read-mostly on mobile)

Both can be unilaterally closed by engineering with product sign-off via comment on this doc.

## 13. Open questions status

1. ~~Where does "add new engagement to fleet" live?~~ ✅ **Closed** — right rail "Common actions" panel, `Add engagement` button. Resolved by reference design 2026-04-26.
2. Should the aggregate strip include **conversion rate** per stage in v1, or defer to PR 7.2 (analytics)? ⚠️ **Open** — reference design shows `Conversion rate: 68% (Agreement → Live)` in the v1 strip. Two paths: (a) ship a single terminal-stage conversion in v1 (cheap if computed from current roster snapshot), defer detailed per-stage conversion to PR 7.2; (b) hide the tile in PR 7 entirely. **Engineering recommends option (a)**; flag if product disagrees.
3. ~~Does the saved-chip combinations feature ship in v1, or is the default six enough?~~ ✅ **Closed** — `Save view` ships in v1. Resolved by reference design.
4. Where does cross-tenant search go (if at all)? ⚠️ **Open** — out of scope for PR 7. Likely a follow-on or never. Recommendation: defer indefinitely.
5. ~~Should fleets that haven't been configured (no published lifecycle) be hidden from the audience switcher, or show as disabled with "needs setup"?~~ ✅ **Closed** — each audience appears as a fixed left-nav item under `FLEETS`. The empty-state handling ("Lifecycle definition missing") happens on the page itself, not in the nav. Resolved by reference design.
6. For the policy summary right rail (read-only): show all policy fields, or only the most-edited? ✅ **Closed by reference** — show four key/value rows (Response SLA, Default owner, Auto-advance on gate met, Idle threshold) plus a `View or edit policy →` link to the full editor (PR 7.1).
7. Pagination strategy: server-side after N rows? What's N? Recommendation: 100 with "load more," server-side beyond. Reference shows `+ N more in {stage}` group footers — implies per-stage-group pagination with a fixed initial slice. **Engineering recommends 3 rows per stage shown initially with `+ N more` to expand within the stage; fleet-wide pagination kicks in beyond ~200 engagements.**
8. Performance budget: target the median fleet (~30 engagements) cleanly; what's the planned behavior at 500+? Recommendation: virtualize the roster from day one.
9. **New** — `View audience details` link in the page header (next to the description) — what does it route to? Options: a modal explaining the audience, a route under `/dashboard/fleet/[audience]/audience-details`, or PR 7.1's settings page. Recommendation: route to PR 7.1's settings page when 7.1 ships; tooltip-explainer modal in v1.
10. **New** — `What's new` feed in the right rail: what's the data source? Recommendation: ship empty in v1 if no feed source is wired; populate from a `platform_announcements` table or similar in a follow-on PR.
11. **New** — `…` overflow menu next to `Edit policy` in the header: what's in it? Recommendation: `Export roster (CSV)`, `Configuration history`, `Audience details`. No destructive actions here.

## 14. Senior sign-off for PR 7

The reviewer must answer `yes` to all of these before merge. These are in addition to the master checklist's per-PR sign-off list.

1. Are all six product locks above closed?
2. Does `/dashboard/fleet/[audience]` resolve for every audience and 404 for everything else?
3. Is the roster default sort driven by `getLifecycleDefinition(audience).stages` (not hardcoded)?
4. Are bulk actions limited to the locked v1 set?
5. Are all five empty states present with the documented copy?
6. Does the policy summary right rail link to PR 7.1's settings route (or show disabled if 7.1 hasn't shipped)?
7. Is the cascade contract untouched?
8. Are operator actions consumed via existing wrappers (no new action APIs)?
9. Did the PR avoid adding fleet-level storage?

If any answer is `no`, this PR does not merge.

## 15. What follows PR 7

- **PR 7.1** — Configure mode for fleet requirements. Adds a third preview mode (alongside `client | operator | controls`) at `/dashboard/portal-preview/[engagementId]?mode=configure`. Tenant ticks which slots in the template are required to advance. No stage editing — structure comes from the operator-owned template. See section 16 below.
- **PR 7.2** — Fleet analytics. Conversion rates per stage, time-in-stage distributions, stage-velocity trends. Read-only.
- **PR 8** — Fleet-level storage. The first time an audience-policy field needs to persist outside the lifecycle definition (see Hard Stop trigger in master checklist), this PR designs `fleet_overrides` and wires it into the cascade resolver.

## 16. PR 7.1 design — Configure mode (operator-owned templates, tenant-set context)

### The product split this PR locks in

**Operator (platform/code) owns the immutable structure:**

- Stage **keys** (e.g., `revenue_fit`) — the identifiers used by the projector, lifecycle resolver, and binding. Renaming would corrupt engagement state.
- Stage **transitions** — what stage follows what.
- The **catalog of available** fields, document types, and surface slots per stage (the menu tenants pick from).
- **Brand-locked** copy, style, tone (anything `category: 'brand'` in the ownership table).
- Whether a given slot is **gateable in principle** (template can mark a slot "always required" or "never gateable").

All of this ships as code via PR 4.8 lifecycle definitions plus the surface catalog.

**Tenant (admin via configure mode) owns the contextual presentation and gating:**

- **Stage display labels** per fleet (the friendly name shown to operators and customers — `revenue_fit` becomes "Revenue Fit Assessment" or "Revenue Check," whatever the tenant wants. The underlying key never changes.)
- **Document library configuration** at each stage — pick from the template-allowed document types: which appear, in what order, which is **shown first** (the initial-instance default).
- **Per-stage guidance text** — overrideable copy explaining what this stage means to *this* tenant's customers.
- **Next-step lists** — per-stage operator-facing checklist (what the operator should be doing) and customer-facing call-to-action list (what the customer sees as their next steps). Plain prose.
- **Required-to-advance** toggles — which of the gateable slots are gates. Tick-box.

What tenants **cannot** do:

- Rename, reorder, add, or remove stage keys.
- Change which stage transitions to which.
- Invent new fields or document types beyond the template-allowed catalog.
- Edit `category: 'brand'` or template-locked slots.
- Make a non-gateable slot into a gate.

This matches our cascade contract exactly:

- **template scope** owns immutable structure (stage keys, transitions, slot catalog, brand copy) — not editable by tenant.
- **fleet scope** owns contextual presentation and gating choices (display labels, document library config, next-step lists, guidance, required toggles) — editable by tenant via configure mode.
- **portal scope** owns values (actual files, signatures, field values) — per engagement.

The split is intentionally narrower than self-service stage editing in CRM tools, but broader than tick-box-only. Tenants get the configurability they need to run their business in their own voice; the template stays coherent because the structural skeleton is operator-owned.

### Configure mode — dedicated configuration surface

> **Design reference**: 2026-04-26 product comp resolves the surface-location open question. Configure mode is **not** a fourth preview mode on the portal preview route. It is a **dedicated full-page configuration surface** at `/dashboard/fleet/[audience]/configure-lifecycle`. The portal preview stays as `client | operator | controls` (3 modes). "Preview as client" is a one-click affordance from the configuration surface that opens the client view of a representative engagement.

The trade-off this resolves: editing five edit areas across five stages on a rendered portal preview overlay is tedious. A dense structured editor — left rail (stage list) / main (per-stage editor) / right rail (policy summary + impact preview + activity history) — is materially faster, while a "Preview as client" button preserves the in-context check.

### Layout

Three columns on desktop:

**Header**
- Breadcrumb: `Fleet / Owners / Configure lifecycle`
- Title: `Configure lifecycle — {Audience}` with `Configure mode` pill
- Subtitle: `Customize how the {Audience} lifecycle is presented and what's required to advance.` + `Learn more →`
- Top right: `Exit configure mode` / `Discard changes` (disabled when no draft) / `Save changes` (primary)
- Sticky banner: `Changes save automatically. You can undo changes made in the last 24 hours. Undo history ↶`

**Left rail — Lifecycle stages list**
- Header: `Lifecycle stages` + helper copy `Stages are defined by the operator and can't be changed.` (this is the visible expression of the template/tenant boundary)
- One row per stage with: colored dot (matches the audience's stage palette), stage display label, current-stage badge if applicable, requirement count (`4 requirements`)
- Selected stage is highlighted
- Footer: `Preview as client` button — opens a representative engagement in client mode in a new tab

**Main panel — selected stage editor**
- Stage header: `{Display label}` + muted secondary text `Stage key: {key}` + `View client preview →` link (top right)
- Two-column row:
  - **Stage display label** — input with character counter `(30/80)`
  - **Guidance for clients (shown on portal)** — textarea with character counter `(89/500)`
- **Document library at this stage** — table with columns: Order, First (radio — exactly one row can be the default first-shown), Document type, Required to advance (checkbox), Actions (edit/remove). `+ Add from catalog` button. Footer note: `First item shown to clients ⓘ`.
- **Required engagement fields** (right side of the document library row): instructional copy + checkbox list of fields with checkmarks for required, `+ Add field` link.
- **Next steps for operators (internal)** — instructional copy + numbered, drag-reorderable list of free-text steps with delete affordance. `+ Add step`.
- **Next steps for clients (shown on portal)** — same shape as operator next steps, but customer-facing.
- **Footer info bar**: `Stage advances when all required documents and fields are complete.` + `Engagements in this stage: N • Will be affected by changes: M` + `Show impact details ↓` toggle.

**Right rail — context for the configuration session**
1. **Policy summary ({Audience} fleet)** — read-only key/value rows: Response SLA, Default owner, Auto-advance on gate met, Idle threshold. Closes with `View full policy →` link.
2. **Impact preview** — `{N} changes` badge, then a metrics-diff table:
   - Blocked from advancing: `current → after change` with delta arrow
   - Can advance: `current → after change` with delta arrow
   - Avg. time to advance: `current → after change` with delta arrow
   - `View affected engagements →` link (routes to filtered roster)
3. **Activity history** — recent edits across the configure session (today / yesterday groupings). Each entry: timestamp, actor name, what changed, `View change` link. `View all` link to full history.
4. **Help card** — `Questions about lifecycle configuration? See our guide or contact support. View guide →`

Five fleet-scope edits per stage, all in one place per the data model below — display label, guidance text, document library, required toggles (docs + fields), and the two next-step lists. The right-rail impact preview gives live confidence as the tenant edits.

### What lives where (data flow)

| Concern | Where it's defined | Who edits it |
|---|---|---|
| Stage keys, transitions | Per-audience lifecycle definition (PR 4.8 code) | Operator engineering, via PR |
| Catalog of available fields, document types, surface slots per stage | Template + surface catalog (PR 4 + PR 4.8) | Operator engineering, via PR |
| Brand copy, style, tone | Template `category: 'brand'` content | Operator engineering |
| **Stage display label per fleet** | **Fleet-scope override (PR 4.5/4.75 cascade)** | **Tenant admin via configure mode** |
| **Per-stage guidance text per fleet** | **Fleet-scope override** | **Tenant admin** |
| **Document library config (order, first-shown) per stage** | **Fleet-scope override** | **Tenant admin** |
| **Required-to-advance toggles per stage** | **Fleet-scope override** | **Tenant admin** |
| **Next-step lists (operator + customer) per stage** | **Fleet-scope override** | **Tenant admin** |
| Actual files / signatures / field values | Per-engagement state | End engagement / users |

Configure mode writes to fleet scope only — five distinct slot types per stage:

- `field.fleet.stage_label.{stage_key}` — `string`
- `field.fleet.stage_guidance.{stage_key}` — `string` (markdown allowed)
- `field.fleet.document_library.{stage_key}` — `Array<{type, order, firstShown}>`
- `field.fleet.gate_requirements.{stage_key}` — `{ docs: string[], fields: string[] }`
- `field.fleet.next_steps.{stage_key}` — `{ operator: string[], customer: string[] }`

All five resolve through the cascade for any engagement bound to that fleet. The slots themselves come from the lifecycle definition's `documentTypes[]`, `requireableFields[]`, and stage tuple.

### What gets simpler vs. the original PR 7.1 sketch

We do **not** ship:

- A separate settings page for lifecycle. The portal preview *is* the configuration surface.
- Stage list editor (drag-reorder, add, remove). Stages come from the template.
- Linear's category-grouped stage rail. Categories matter conceptually, but tenants don't see them.
- Process Street's AND/OR chip builder. v1 is implicit AND across all checked items.
- Draft → Publish flow. Saves are immediate with a 24h undo banner.
- Three-way migration policy at publish. The toggle change is a fleet-scope edit, so per-engagement version pinning handles it via the existing PR 4.5 resolver. Engagements either pick up the change immediately (default) or stay pinned to a snapshot of fleet requirements taken when they entered the stage (option).
- Stage cloning, stage probability, lifecycle diffs. Not needed when tenants don't edit structure.

### What we do still ship (and why)

- **Per-engagement requirement pinning** — when a fleet requirement changes mid-engagement, options matter. Default: changes apply forward (new gate kicks in for engagements not yet advanced). Snapshot: engagement carries the requirements it had when it entered the stage. Default to "apply forward"; expose snapshot as an opt-in per engagement if product wants it.
- **Hybrid save model** — auto-save with a 24h undo banner *and* explicit `Save changes` / `Discard changes` buttons in the header. Auto-save prevents lost work; explicit save lets a tenant batch a session of edits and commit them together with a single audit-log entry. Discard rolls back the entire draft session.
- **Audit trail in the right rail** — `Activity history` panel shows a chronological feed of edits with `View change` links per entry. Multi-user aware (shows other operators' edits with attribution). `View all` link routes to the full configuration history.
- **Permissions via the ownership table** — only `category: 'audience'` slots are tenant-editable. Brand-locked or template-locked slots show as disabled with tooltips. The left-rail copy `Stages are defined by the operator and can't be changed` makes the boundary explicit, not implicit.
- **Live impact preview** — right-rail panel shows three diff metrics while the tenant drafts: `Blocked from advancing` (count, before → after), `Can advance` (count, before → after), `Avg. time to advance` (days, before → after). The footer info bar on the main panel echoes the count for the active stage. `View affected engagements →` link takes the tenant to the filtered roster.
- **Stage key visibility** — every stage editor shows `Stage key: {key}` as muted secondary text below the display label. This is the explicit signal that the underlying identifier is operator-owned and immutable, while the display label is fleet-editable.
- **Preview as client affordance** — `Preview as client` button below the stage list and `View client preview →` link in each stage editor. Both open the audience's representative engagement in client mode in a new tab, so the tenant can verify their changes mid-edit.

### The 15-minute interaction

A tenant admin opens configure mode on a representative engagement. For each stage they walk through:

1. Set the **display label** in their voice ("Revenue check" instead of "Revenue fit")
2. Edit the **guidance text** to match their customer tone
3. Configure the **document library** — pick from the catalog, drag to reorder, set the first-shown default
4. Tick which **documents and fields** are required to advance
5. Edit the **next-step lists** for operator and customer

They close the page. Done.

Total interaction time: 10–15 minutes for a typical fleet of five stages. No drafts to manage. No publish dialog to confirm. No structural changes to fear. Each edit saves immediately, with a 24h undo window if something was wrong.

This is the seamless version. The structure is given; the tenant configures the context their business actually uses.

### What template authoring looks like (for the operator)

The operator (platform owner) authors templates in code. A template includes:

- Stages from the per-audience lifecycle definition (PR 4.8) — keys, transitions, ordering
- Surfaces from the catalog (PR 4)
- Per-stage `documentTypes[]` — the **catalog** of document types a tenant can include in the document library at this stage (tenants pick which, in what order)
- Per-stage `requireableFields[]` — the **catalog** of engagement fields a tenant can mark required at this stage
- **Default** stage display labels, guidance text, and next-step lists — what tenants see before they edit
- Brand-locked copy (`category: 'brand'`) — style, tone, masthead text that tenants cannot override
- Per-slot `gateable: true | false` flag — whether a slot is allowed to be a gate at all

The tenant never sees this code. They see the rendered portal in configure mode with the operator's defaults pre-populated, and they edit only the fleet-scope slots.

If a tenant asks for a new stage, a new field, a different surface, or wants a brand-locked element edited — that's a template change, which means an operator code change and redeploy. The platform discipline is "templates are operator-curated; tenants customize within them." This is what trades Salesforce-style flexibility for Notion-style coherence.

### Patterns we still borrow from the research

The earlier research stays useful for the operator-side authoring (the code/template work), even though tenants don't see most of it:

- **HubSpot's required-fields-as-gates** — the data model behind the toggle, even though the UI is now just a checkbox.
- **HubSpot's blocked-deletion-when-in-use** — when an operator releases a template change that removes a slot, engagements still using it stay valid until migrated.
- **Salesforce Path's per-stage guidance text** — operator-authored, tenant-visible. Helps tenants understand what each stage means before they tick requirements.
- **Soft commits + per-engagement version pinning** — already in our cascade contract; this PR just exercises it.

What we explicitly do *not* borrow anymore:

- Linear's category-grouped stage editor — no stage editing.
- Process Street's AND/OR chip builder — no logical operators in v1.
- Draft → Publish with three-way migration — overkill for a checkbox toggle.

### Open questions for PR 7.1 (not blocking PR 7)

1. **Snapshot or apply-forward** when a fleet requirement changes mid-engagement? Recommendation: apply-forward by default; opt-in snapshot if product wants the option.
2. **Undo window** — 24h, 48h, or per-tenant configurable? Recommendation: 24h v1. Reference confirms 24h.
3. ~~**Where does configure mode live in the URL?**~~ ✅ **Closed by 2026-04-26 reference design.** `/dashboard/fleet/[audience]/configure-lifecycle` — dedicated full-page surface, not a preview mode. Reuses the configure-mode permission gate but does not piggyback on the portal preview route's mode infrastructure.
4. **Permission gate** — tenant admins only, or also tenant managers? Recommendation: tenant admins only in v1.
5. ~~**Impact preview accuracy**~~ ✅ **Closed by reference.** Right-rail panel with three metrics: `Blocked from advancing`, `Can advance`, `Avg. time to advance`, each showing `current → after change` with delta arrow. Computed live as the tenant drafts. Refreshed at save time to avoid stale numbers.
6. ~~**Audit trail UX**~~ ✅ **Closed by reference.** Right-rail `Activity history` panel on the configure surface itself, multi-user aware, with per-entry `View change` link and `View all` to full history.
7. **Save model details** — auto-save vs. explicit save coexist; what triggers each? Engineering recommendation: every edit auto-saves to a per-tenant draft (so power-failure or tab-close doesn't lose work); `Save changes` commits the draft to the published fleet config and stamps a single audit entry; `Discard changes` rolls back the entire draft session.
8. **Concurrency** — two tenant admins editing the same fleet config: who wins? Recommendation: last-write-wins on individual fields with a non-blocking warning toast; explicit conflict only when an admin tries to publish over a remote change.
9. **Help guide content** — the right-rail `View guide →` link needs a destination. Recommendation: a docs page that mirrors this section, with screenshots.

## Bottom line

PR 7 makes the audience fleet a real working surface, not a 404. It consumes the cascade and lifecycle work that already shipped in PR 4.5/4.75/4.8 — it does not extend the architecture, it puts it to work. If the PR is tempted to add a new persisted shape, a new scope, a new action API, or operator policy editing: it has drifted, and review should reject.
