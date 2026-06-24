# Portal Operating Loop 5-Day Plan

This plan turns the current dashboard, fleet, engagement, and portal flows into a tighter operating loop:

`Detect -> Focus -> Fix -> Verify -> Publish -> Monitor`

The goal is not a full redesign of the whole product.

The goal is to make the current product legible as a client-output operating system within five days of focused implementation.

## Success Criteria

By the end of Day 5:

- `/dashboard` reads as risk detection, not generic dashboard chrome
- `/dashboard/fleet` acts as the main operating surface
- every fleet row has one clear primary action
- engagement view supports explicit `fix` and `review` modes
- portal preview supports `Draft` vs `Live`
- publish returns users back into the loop
- state language is client-visible, not system-internal

## State Model To Lock First

Use this as the implementation contract for the 5-day plan.

```ts
type OutputState =
  | "at_risk"
  | "needs_update"
  | "ready"
  | "live";

type OutputFlags = {
  isStale: boolean;
  hasDraftChanges: boolean;
  hasValidationErrors: boolean;
  hasValidationWarnings: boolean;
  hasBlockedSources: boolean;
  hasPendingCriticalReview: boolean;
};

type EngagementOpsMode = "fix" | "review";

type FleetRowAction =
  | "fix"
  | "review"
  | "publish"
  | "monitor";
```

Derivation rule:

```ts
if (hasBlockedSources || hasValidationErrors || hasPendingCriticalReview) {
  return "at_risk";
}

if (hasDraftChanges && publishReady) {
  return "ready";
}

if (isStale || freshnessAging || draftOutOfSyncWithPublished) {
  return "needs_update";
}

return "live";
```

Primary action rule:

```ts
if (outputState === "at_risk") return "fix";
if (outputState === "ready") return "publish";
if (outputState === "needs_update") return "review";
return "monitor";
```

## Route Responsibilities

These responsibilities should stay fixed during implementation.

- `/dashboard`
  Detect client-facing risk and route users into the loop.

- `/dashboard/fleet`
  Focus the operator on which portals need action.

- `/dashboard?engagementId=...&mode=fix`
  Resolve blockers and missing information.

- `/dashboard?engagementId=...&mode=review`
  Confirm the draft is valid and ready for publication.

- `/dashboard/portal-preview/[engagementId]`
  Verify the exact client-facing output and publish it.

- `/workspace`
  Setup only. Sources, branding, workspace defaults.

## Day 1: Lock The State Model

### Goal

Define the output operating model and derive it from existing engagement signals.

### Build

- add `OutputState`
- add `OutputFlags`
- add `EngagementOpsMode`
- add `FleetRowAction`
- derive `recommendedAction`
- update fleet/home read-model functions to use the new model

### Likely files

- `src/lib/control-plane/fleet.ts`
- `src/lib/control-plane/home.ts`
- `src/lib/control-plane/types.ts`

### UI impact

No major visual redesign yet.

The objective is to make the underlying logic stable before rewriting surfaces.

### Done means

- fleet rows have a derived `outputState`
- fleet rows have a single `recommendedAction`
- dashboard read model uses the new output-driven logic
- stale is no longer modeled as a top-level output state

## Day 2: Rewrite Dashboard As Detection

### Goal

Make `/dashboard` feel like a risk detection surface instead of a generic home page.

### Build

- replace generic action-strip labels with client-visible consequence language
- make the main CTA dynamic:
  - `Review At-Risk Portals`
  - `Review Drafts Ready to Publish`
  - `Open Fleet`
- replace `Fleet Snapshot` with an `At Risk Portals` list
- demote generic engagement browsing slightly below risk and next move

### Copy changes

- `Needs Attention` -> `Client Experience At Risk`
- `No Live Portal` -> `No Live Client Portal`
- `Out of Date` -> `Clients Seeing Outdated Info`
- `Deliverables At Risk` -> `Updates Blocked`
- `Best Next Move` -> `What To Fix Next`

### Likely files

- `src/app/dashboard/page.tsx`
- `src/lib/control-plane/home.ts`

### Done means

- dashboard answers:
  - what is at risk
  - what should I do next
  - where do I go now
- dashboard no longer feels like a second fleet page

## Day 3: Upgrade Fleet Into The Main Operating Surface

### Goal

Make `/dashboard/fleet` the real operating page for the portfolio.

### Build

- replace old filters with:
  - `At Risk`
  - `Needs Update`
  - `Ready`
  - `Live`
- change table framing from system health to client-visible output state
- add one primary action per row based on `recommendedAction`
- add secondary actions behind a lighter affordance if needed
- update column language

### Copy changes

- `Freshness` -> `Update state`
- `Review` -> `Approval state`
- `Portal` -> `Client state`
- `Next issue` -> `Client view`

### Likely files

- `src/app/dashboard/fleet/page.tsx`
- `src/lib/control-plane/fleet.ts`

### Done means

- every row tells the operator:
  - what the client sees
  - what state the portal is in
  - what to do next
- fleet feels like an operator surface, not just a table of engagements

## Day 4: Split Engagement Into Fix And Review

### Goal

Stop the engagement view from trying to be inbox, editor, debugger, and publisher all at once.

### Build

- add `mode=fix` and `mode=review` routing
- in `fix` mode, prioritize:
  - issue list
  - missing info
  - source gaps
  - review blockers
- in `review` mode, prioritize:
  - resolved draft
  - validation summary
  - publish readiness
  - handoff to portal preview

### Likely files

- `src/components/dashboard/CaseCard.tsx`
- `src/components/dashboard/ClientPortalWidgets.tsx`
- any engagement detail shell components

### New components if needed

- `EngagementIssuePanel`
- `FixPanel`
- `ReviewPanel`

### Done means

- users can tell whether they are fixing issues or reviewing output
- the engagement surface is no longer one overloaded mode

## Day 5: Make Portal Preview The Verification And Publish Surface

### Goal

Turn portal preview into the explicit `verify -> publish` step in the loop.

### Build

- add `Draft` vs `Live` mode switch
- add a compact diff summary
- add explicit publish action
- after publish, route back into fleet with success context
- keep the portal body calm and client-like
- keep operational chrome in the header or drawer only

### Likely files

- `src/app/dashboard/portal-preview/[engagementId]/page.tsx`
- `src/components/dashboard/ClientPortalWidgets.tsx`

### Suggested additions

- `PortalReviewHeader`
- `PortalDiffSummary`
- `PublishStatusBar`

### Done means

- portal preview feels like a release surface, not just a read-only page
- users can verify what changed before publish
- publish returns users back into the operating loop

## User-Facing Language Rules

Keep these rules throughout implementation.

### Prefer these terms

- portal type
- client info
- engagement info
- auto-filled
- custom change
- draft
- live
- ready to publish

### Avoid these terms in user-facing UI

- binding
- variable
- resolution
- context registry
- override

These can remain in code and system docs.
They should not dominate the product UI.

## Non-Negotiable Constraints

- keep one primary action per fleet row
- do not reintroduce a giant mixed engagement surface
- do not make portal preview look like a builder
- do not expose raw systems language to end users
- do not let `stale` become a top-level output state again

## Recommended Validation Checklist

At the end of Day 5, verify:

- dashboard routes clearly into Fleet
- Fleet routes clearly into `fix`, `review`, or `publish`
- engagement `fix` and `review` are clearly distinct
- portal preview clearly distinguishes `Draft` and `Live`
- publish moves the user back into the loop
- labels describe client-visible consequence, not internal system health

## Outcome

If this plan is executed well, the product should feel like:

`I scan what clients are seeing, fix what’s wrong, and publish updates.`

Not:

`I navigate a set of dashboard pages and inspect internal state.`
