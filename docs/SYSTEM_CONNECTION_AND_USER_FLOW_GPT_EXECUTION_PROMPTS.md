# System Connection And User Flow GPT Execution Prompts

## Purpose

This document provides phased GPT prompts for making sure the founder networking portal system is truly connected end to end and supports real user flow.

Use these prompts after reading:

- [SYSTEM_CONNECTION_AND_USER_FLOW.md](/Users/femiade/CoArray/docs/SYSTEM_CONNECTION_AND_USER_FLOW.md:1)
- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)
- [FOUNDER_NETWORKING_PORTAL_EXECUTION_ORDER.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_EXECUTION_ORDER.md:1)

## Shared Execution Contract

Every integration phase should follow this loop:

1. inspect the current journey and handoff coverage
2. implement the current phase only
3. audit whether the journey is actually connected for a user
4. fix issues found during the audit
5. verify before moving on

Do not skip the audit loop.

## Shared Requirements

Before every phase, confirm:

- lower-level subsystem contracts are already stable enough to connect
- the current phase is focused on connection and handoff quality, not inventing new subsystem architecture
- user-visible behavior and downstream system effects are both considered
- async/runtime handoffs are included where relevant

## Shared Non-Negotiables

- Do not create a second controller or orchestration engine.
- Do not solve journey gaps by bypassing subsystem boundaries.
- Do not treat “the API returns” as proof that the user flow is complete.
- Do not ignore async or background consequences of a user action.
- Do not ship disconnected module success as end-to-end success.

## Shared Harness

Required verification:

- `./node_modules/.bin/tsc --noEmit --incremental false`

Preferred targeted tests after each phase:

- journey checkpoint tests
- route-to-runtime handoff tests
- founder flow integration tests
- operator flow integration tests
- event/job linkage tests
- snapshot/analytics linkage tests

If Vitest is blocked locally, keep tests in place and report the exact blocker.

## Prompt 1: Journey Inventory And Checkpoint Map

```md
<objective>
Implement phase 1 of the system-connection and user-flow roadmap.

Goal:
Create the explicit inventory of founder and operator journeys, their checkpoints, and the subsystem handoffs that support them.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/SYSTEM_CONNECTION_AND_USER_FLOW.md`
- the main founder portal, tenant-controller, operator workspace, jobs, trust, analytics, rollout, and productization docs
</context>

<tasks>
1. Create a shared journey/checkpoint vocabulary in code or spec-facing form.
2. Map each major journey to its checkpoints and owning subsystem seams.
3. Identify which handoffs already exist and which are still weak or implicit.
</tasks>

<audit>
Audit for:
- journeys without explicit checkpoint ownership
- subsystem boundaries that are still too vague to connect safely
- hidden async handoffs missing from the map
</audit>

<deliverable>
Report:
1. journey inventory added
2. checkpoint map added
3. main broken handoffs identified for phase 2
</deliverable>
```

## Prompt 2: Founder Journey Connection Audit And Fixes

```md
<objective>
Implement phase 2 of the system-connection and user-flow roadmap.

Goal:
Audit and fix the founder-facing end-to-end journey from intake through portal improvement, confirmed updates, and better discovery.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/SYSTEM_CONNECTION_AND_USER_FLOW.md`
- phase-1 checkpoint map
- founder portal system docs and relevant implementation files
</context>

<tasks>
1. Audit intake -> portal-ready -> portal-open flow.
2. Audit weak-widget -> contextualization -> proposal -> confirm flow.
3. Audit confirmed update -> tenant refresh -> improved match/search flow.
4. Fix the earliest broken handoffs found.
</tasks>

<audit>
Audit for:
- founder actions with no visible next step
- proposal confirms that do not close the downstream loop
- match/search surfaces that lag behind confirmed truth updates
- founder-facing dead ends or silent waits
</audit>

<deliverable>
Report:
1. founder journeys audited
2. broken handoffs fixed
3. remaining operator-journey work for phase 3
</deliverable>
```

## Prompt 3: Operator Journey Connection Audit And Fixes

```md
<objective>
Implement phase 3 of the system-connection and user-flow roadmap.

Goal:
Audit and fix the operator-facing journey from attention signal to review, campaign action, and measurable founder impact.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/SYSTEM_CONNECTION_AND_USER_FLOW.md`
- phase-1 checkpoint map
- operator workspace docs and implementation seams
- campaign/runtime docs and implementation seams
</context>

<tasks>
1. Audit recommendation/health -> operator queue flow.
2. Audit proposal review -> canonical mutation flow.
3. Audit operator campaign decision -> runtime delivery -> founder response flow.
4. Fix the earliest broken operator handoffs found.
</tasks>

<audit>
Audit for:
- operator queue states with no actionable follow-through
- campaign sends with no closed response path
- operator actions that do not connect to measurable outcomes
- duplicate or contradictory action surfaces
</audit>

<deliverable>
Report:
1. operator journeys audited
2. broken handoffs fixed
3. remaining async/runtime work for phase 4
</deliverable>
```

## Prompt 4: Async And Runtime Connection Audit

```md
<objective>
Implement phase 4 of the system-connection and user-flow roadmap.

Goal:
Audit and fix the async/runtime handoffs that connect mutations, jobs, recomputes, and durable snapshots back into user-visible or operator-visible outcomes.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/SYSTEM_CONNECTION_AND_USER_FLOW.md`
- background-jobs and persistence docs
- tenant-controller event and job modules
- analytics snapshot/runtime modules if they exist
</context>

<tasks>
1. Audit mutation -> event -> job -> recompute flows.
2. Audit campaign schedule/send -> delivery -> response tracking flows.
3. Audit snapshot refresh paths for health, search, and campaign state.
4. Fix runtime gaps where the loop is not actually closing.
</tasks>

<audit>
Audit for:
- events that do not trigger the needed async work
- jobs that complete with no downstream product effect
- stale projections that make journeys feel disconnected
- request-time and job-time behavior drift
</audit>

<deliverable>
Report:
1. async/runtime handoffs audited
2. broken loops fixed
3. remaining trust/analytics/rollout work for phase 5
</deliverable>
```

## Prompt 5: Trust, Analytics, And Rollout Connection Audit

```md
<objective>
Implement phase 5 of the system-connection and user-flow roadmap.

Goal:
Make sure trust, analytics, and rollout support the same end-to-end journeys instead of operating beside them.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/SYSTEM_CONNECTION_AND_USER_FLOW.md`
- trust/policy docs
- analytics/health docs
- rollout/experimentation docs
</context>

<tasks>
1. Audit trust gates along the core founder and operator journeys.
2. Audit analytics coverage for the critical checkpoints.
3. Audit rollout/experiment consistency across connected sync and async flows.
4. Fix structural connection gaps found in these layers.
</tasks>

<audit>
Audit for:
- journeys that work but are not measurable
- journeys that are measurable but violate trust assumptions
- rollout variants that break downstream handoffs
- policy gates that strand the user with no next step
</audit>

<deliverable>
Report:
1. trust/analytics/rollout connection gaps fixed
2. journey support improved across governance layers
3. remaining productization connection work for phase 6
</deliverable>
```

## Prompt 6: Productization Connection Audit

```md
<objective>
Implement phase 6 of the system-connection and user-flow roadmap.

Goal:
Make sure tenant presets, widget sets, intake profiles, and notification presets still produce coherent end-to-end journeys beyond BFN.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/SYSTEM_CONNECTION_AND_USER_FLOW.md`
- `docs/GENERALIZE_BEYOND_BFN.md`
- productization modules if they exist
</context>

<tasks>
1. Audit preset-driven founder journeys.
2. Audit preset-driven operator/runtime behavior.
3. Check whether a second tenant could use the full journey without hidden BFN assumptions.
4. Fix productization connection gaps found during the audit.
</tasks>

<audit>
Audit for:
- preset resolution that breaks user flow
- widget or notification presets that do not close the loop properly
- BFN-only assumptions hidden in cross-tenant journeys
</audit>

<deliverable>
Report:
1. productization journey gaps fixed
2. beyond-BFN connection quality improved
3. remaining end-to-end audit work for phase 7
</deliverable>
```

## Prompt 7: End-To-End User Flow Audit

```md
<objective>
Run the final end-to-end system-connection and user-flow audit after phases 1-6 are complete.

Goal:
Verify that the founder networking system behaves like one connected product across founder, operator, runtime, governance, and productization layers.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read:
- `docs/SYSTEM_CONNECTION_AND_USER_FLOW.md`
- all major subsystem docs
- the implementation changes from earlier phases
</context>

<tasks>
1. Audit the founder happy path.
2. Audit the founder weak-signal and contextualization paths.
3. Audit the search/match path.
4. Audit the operator attention and campaign path.
5. Audit the rollout/experiment and productization path.
6. Fix structural journey gaps found during the audit.
</tasks>

<deliverable>
Report:
1. final connected-system completion status
2. which journeys are now fully connected
3. remaining risks or follow-up work
4. verification summary
</deliverable>
```

## Recommended Order

Run the prompts in this order:

1. journey inventory and checkpoint map
2. founder journey audit and fixes
3. operator journey audit and fixes
4. async and runtime connection audit
5. trust, analytics, and rollout connection audit
6. productization connection audit
7. end-to-end user flow audit

Do not start with dashboard work or UX polish.

Start with the handoffs and the journeys.
