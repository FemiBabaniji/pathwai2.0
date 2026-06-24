# Analytics And Health Scoring GPT Execution Prompts

## Purpose

This document provides phased GPT prompts for implementing the analytics and health-scoring layer for the founder networking portal system.

Use these prompts after reading:

- [ANALYTICS_AND_HEALTH_SCORING.md](/Users/femiade/CoArray/docs/ANALYTICS_AND_HEALTH_SCORING.md:1)
- [BACKGROUND_JOBS_AND_PERSISTENCE.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE.md:1)
- [TRUST_PERMISSIONS_AND_POLICY.md](/Users/femiade/CoArray/docs/TRUST_PERMISSIONS_AND_POLICY.md:1)

## Shared Execution Contract

Every analytics phase should follow this loop:

1. inspect the current event and projection seams
2. implement the current phase only
3. audit whether the metric or score is actually well-defined and trustworthy
4. fix issues found during the audit
5. verify before moving on

Do not skip the audit loop.

## Shared Requirements

Before every phase, confirm:

- canonical events or stable projections exist for the metric being implemented
- trust and visibility boundaries are already understood
- the metric definition is explicit before code is written
- dashboards are not driving schema design backwards

## Shared Non-Negotiables

- Do not invent ad hoc metric definitions in UI components.
- Do not compute critical product metrics only from request-time page state.
- Do not expose restricted founder data through analytics surfaces.
- Do not define “strong networking profile” implicitly; version the threshold.
- Do not optimize dashboards before the metric dictionary and event mapping are clear.

## Shared Harness

Required verification:

- `./node_modules/.bin/tsc --noEmit --incremental false`

Preferred targeted tests after each phase:

- metric-definition tests
- score-formula tests
- event-to-metric mapping tests
- snapshot aggregation tests
- dashboard selector tests

If Vitest is blocked locally, keep tests in place and report the exact blocker.

## Prompt 1: Metric Inventory And Event Map

```md
<objective>
Implement phase 1 of the analytics and health-scoring roadmap.

Goal:
Create the metric dictionary, score definitions, and event/projection map for the founder networking product KPIs.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/ANALYTICS_AND_HEALTH_SCORING.md`
- `src/lib/accelerator/projection/build-presentation.ts`
- `src/lib/accelerator/portfolio/quality-signals.ts`
- `src/lib/accelerator/tenant-controller/build-cohort-insights.ts`
- `src/lib/accelerator/portfolio/dispatch-founder-proposal-review.ts`
- campaign and background runtime modules
</context>

<tasks>
1. Create a dedicated analytics-health module area if needed.
2. Add initial schema/types for:
   - metric definitions
   - score definitions
   - metric source mapping
   - snapshot definitions
3. Define explicit formulas and thresholds for the top-level KPIs.
4. Document which existing events or projections feed each KPI.
</tasks>

<audit>
Audit for:
- vague or circular metric definitions
- KPIs without stable source events
- multiple conflicting definitions for the same idea
- hidden dependencies on UI-only state
</audit>

<deliverable>
Report:
1. metric dictionary added
2. score definitions added
3. event/projection map added
4. remaining portfolio-health work for phase 2
</deliverable>
```

## Prompt 2: Portfolio Health And Completion Metrics

```md
<objective>
Implement phase 2 of the analytics and health-scoring roadmap.

Goal:
Turn readiness, widget quality, freshness, and low-signal status into durable portfolio-health metrics and health scores.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/ANALYTICS_AND_HEALTH_SCORING.md`
- phase-1 analytics-health definitions
- `src/lib/accelerator/projection/build-presentation.ts`
- `src/lib/accelerator/portfolio/quality-signals.ts`
- `src/lib/accelerator/tenant-controller/build-tenant-portfolio-index-record.ts`
- `src/lib/accelerator/tenant-controller/build-cohort-insights.ts`
</context>

<tasks>
1. Add portfolio-health metric builders.
2. Add founder-profile and tenant-cohort health score builders.
3. Define and implement the threshold for “strong networking profile”.
4. Add tests for completion, readiness, stale, and intake-only classifications.
</tasks>

<audit>
Audit for:
- score formulas that are not explainable
- duplicate definitions of stale or low-signal
- thresholds that do not align with product language
- metrics that cannot be aggregated consistently
</audit>

<deliverable>
Report:
1. portfolio-health metrics added
2. health score builders added
3. remaining proposal-funnel work for phase 3
</deliverable>
```

## Prompt 3: Proposal Funnel Metrics

```md
<objective>
Implement phase 3 of the analytics and health-scoring roadmap.

Goal:
Measure proposal creation, confirmation, rejection, revert behavior, and time-to-decision.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/ANALYTICS_AND_HEALTH_SCORING.md`
- phase-1 definitions
- `src/lib/accelerator/portfolio/dispatch-founder-proposal-review.ts`
- proposal lifecycle modules
- relevant founder proposal routes
</context>

<tasks>
1. Add proposal metric builders and funnel summaries.
2. Compute confirm, reject, revert, and edit-before-confirm rates.
3. Compute time-to-decision metrics.
4. Keep metrics aligned to auditable proposal events.
</tasks>

<audit>
Audit for:
- ambiguous terminal-state counting
- proposal metrics that double-count edits and confirms
- missing timestamps for funnel duration metrics
- drift between proposal state and event history
</audit>

<deliverable>
Report:
1. proposal funnel metrics added
2. proposal timing metrics added
3. remaining search/match metric work for phase 4
</deliverable>
```

## Prompt 4: Match/Search Usage And Quality Metrics

```md
<objective>
Implement phase 4 of the analytics and health-scoring roadmap.

Goal:
Measure search usage, match usefulness, zero-match behavior, and intro recommendation activity.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/ANALYTICS_AND_HEALTH_SCORING.md`
- `docs/SEARCH_AND_MATCH_QUALITY.md`
- tenant-controller matching modules
- founder network and directory search/inference modules
</context>

<tasks>
1. Add usage and quality metrics for search and matching.
2. Define event or snapshot requirements for search execution and match exposure.
3. Measure low-confidence or zero-match states where possible.
4. Add selectors or summaries for operator/product reporting.
</tasks>

<audit>
Audit for:
- quality metrics that only measure usage
- usage metrics without clear event sources
- zero-match metrics that ignore trust-safe discoverability boundaries
- mismatched definitions between founder-facing and operator-facing surfaces
</audit>

<deliverable>
Report:
1. match/search metrics added
2. usage and quality distinctions clarified
3. remaining campaign metric work for phase 5
</deliverable>
```

## Prompt 5: Campaign Performance Metrics

```md
<objective>
Implement phase 5 of the analytics and health-scoring roadmap.

Goal:
Measure campaign delivery, suppression, failure, founder response, and update-after-campaign outcomes.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/ANALYTICS_AND_HEALTH_SCORING.md`
- `src/lib/accelerator/notifications/founder-campaigns.ts`
- `src/lib/accelerator/notifications/founder-campaign-deliveries.ts`
- `src/jobs/accelerator-founder-campaign-delivery.ts`
</context>

<tasks>
1. Add campaign performance metric builders.
2. Compute send, suppression, and failure rates.
3. Define and implement response/update-after-campaign metrics.
4. Keep campaign metrics tied to meaningful founder actions, not only email delivery.
</tasks>

<audit>
Audit for:
- campaign metrics that stop at send volume
- response definitions that are too weak
- missing linkage between campaign events and founder follow-through
- double-counting across retries or re-sends
</audit>

<deliverable>
Report:
1. campaign performance metrics added
2. response definitions added
3. remaining lifecycle timing work for phase 6
</deliverable>
```

## Prompt 6: Lifecycle Time-To-Value Metrics

```md
<objective>
Implement phase 6 of the analytics and health-scoring roadmap.

Goal:
Measure how long it takes founders to reach portal-ready and strong-networking-profile states.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/ANALYTICS_AND_HEALTH_SCORING.md`
- intake/bootstrap modules
- portfolio-health metrics
- proposal and update event modules
</context>

<tasks>
1. Add lifecycle metric builders for intake-to-value timings.
2. Define event timestamps used for each lifecycle step.
3. Compute time from intake to portal-ready and to strong networking profile.
4. Add tests for lifecycle duration derivation.
</tasks>

<audit>
Audit for:
- lifecycle steps without reliable timestamps
- inconsistent “strong profile” threshold use
- timing metrics that mix draft and published states incorrectly
- missing edge-case handling for never-complete profiles
</audit>

<deliverable>
Report:
1. lifecycle metrics added
2. time-to-value definitions enforced
3. remaining snapshot/dashboard work for phase 7
</deliverable>
```

## Prompt 7: Durable Snapshots And Dashboard Selectors

```md
<objective>
Implement phase 7 of the analytics and health-scoring roadmap.

Goal:
Turn the metric and score builders into durable snapshots and dashboard-ready summaries.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/ANALYTICS_AND_HEALTH_SCORING.md`
- `docs/BACKGROUND_JOBS_AND_PERSISTENCE.md`
- all prior analytics-health modules
- operator workspace surfaces
</context>

<tasks>
1. Add snapshot builders and durable aggregation outputs.
2. Add background-runtime hooks or jobs where needed.
3. Add dashboard selectors for operator/product reporting.
4. Keep snapshot refresh behavior explicit and auditable.
</tasks>

<audit>
Audit for:
- dashboards pulling raw state instead of snapshots
- snapshot freshness ambiguity
- duplicated aggregation logic across surfaces
- unsafe exposure of restricted data in health summaries
</audit>

<deliverable>
Report:
1. snapshot and selector layers added
2. dashboard-ready summaries added
3. remaining end-to-end audit work for phase 8
</deliverable>
```

## Prompt 8: End-To-End Analytics Audit

```md
<objective>
Run the end-to-end analytics and health-scoring audit after phases 1-7 are complete.

Goal:
Verify that the networking system can be measured coherently across completion, freshness, proposals, search/match, campaigns, and lifecycle value.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read:
- `docs/ANALYTICS_AND_HEALTH_SCORING.md`
- all analytics-health modules
- relevant founder, operator, tenant-controller, and background runtime consumers
</context>

<tasks>
1. Audit metric correctness and consistency.
2. Audit health score usefulness and explainability.
3. Audit snapshot freshness and dashboard readiness.
4. Audit trust/policy compliance.
5. Fix structural analytics gaps found during the audit.
</tasks>

<deliverable>
Report:
1. final analytics-health completion status
2. major measurement gaps fixed
3. remaining risks or follow-up work
4. verification summary
</deliverable>
```

## Recommended Order

Run the prompts in this order:

1. metric inventory and event map
2. portfolio health and completion metrics
3. proposal funnel metrics
4. match/search usage and quality metrics
5. campaign performance metrics
6. lifecycle time-to-value metrics
7. durable snapshots and dashboard selectors
8. end-to-end analytics audit

Do not start dashboard work before the metric dictionary exists.
