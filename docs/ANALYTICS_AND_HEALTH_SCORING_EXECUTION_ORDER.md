# Analytics And Health Scoring Execution Order

## Purpose

This document defines the execution order for the analytics and health-scoring program for the founder networking portal system.

It is the loopable runbook for turning readiness, quality signals, proposal events, campaign events, and lifecycle events into a stable product measurement layer.

Use this alongside:

- [ANALYTICS_AND_HEALTH_SCORING.md](/Users/femiade/CoArray/docs/ANALYTICS_AND_HEALTH_SCORING.md:1)
- [ANALYTICS_AND_HEALTH_SCORING_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/ANALYTICS_AND_HEALTH_SCORING_GPT_EXECUTION_PROMPTS.md:1)

## Pre-Start Requirements

Before starting this runbook, the following should already be true:

1. the portfolio system produces stable per-portal truth and quality signals
2. the tenant-controller system produces stable cross-portal records and recommendations
3. trust and visibility boundaries are already defined
4. background jobs and persistence direction is clear enough to support durable snapshots

In practice, these upstream docs should already be treated as prerequisites:

- [BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md](/Users/femiade/CoArray/docs/BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md:1)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](/Users/femiade/CoArray/docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md:1)
- [TRUST_PERMISSIONS_AND_POLICY.md](/Users/femiade/CoArray/docs/TRUST_PERMISSIONS_AND_POLICY.md:1)
- [BACKGROUND_JOBS_AND_PERSISTENCE.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE.md:1)
- [SEARCH_AND_MATCH_QUALITY.md](/Users/femiade/CoArray/docs/SEARCH_AND_MATCH_QUALITY.md:1)

## Core Rule

Analytics should be built from stable contracts, not from dashboard convenience.

Do not use this program as a reason to invent:

- ad hoc KPI definitions in UI code
- request-time-only metrics for important product reporting
- private data exposure through metric aggregation
- an implicit definition of profile strength or response quality

## Execution Loop

Every stage in this runbook follows the same pattern:

1. inspect the current event and projection seams
2. implement the current stage only
3. audit the metric correctness, usefulness, and trust compliance
4. fix issues found during the audit
5. verify
6. only then move to the next stage

## Stage 0: Baseline Measurement Audit

Goal:

- understand what is already measurable before formalizing KPIs

Audit:

- readiness and widget quality signals
- proposal lifecycle events
- tenant low-signal and cohort insights
- campaign delivery state
- existing operator/dashboard summaries
- available timestamps for lifecycle metrics

Done when:

- the baseline measurement surface is explicit enough to design stable KPIs

Loop-back rules:

- if readiness/quality is still unstable -> loop back to portfolio-system cleanup
- if tenant records are not stable enough -> loop back to tenant-controller completion
- if trust boundaries for metrics are unclear -> loop back to trust/policy enforcement

## Stage 1: Metric Inventory And Event Map

Use prompt 1 from [ANALYTICS_AND_HEALTH_SCORING_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/ANALYTICS_AND_HEALTH_SCORING_GPT_EXECUTION_PROMPTS.md:1).

Goal:

- define the KPI dictionary and source mapping

Do not proceed until:

- the top-level metrics are explicitly defined
- “strong networking profile” has a clear threshold strategy
- event/projection sources are identified for each KPI

## Stage 2: Portfolio Health And Completion Metrics

Use prompt 2.

Goal:

- make portal completion and profile health measurable

Primary dependency:

- stage 1 metric definitions must already exist

Loop-back rule:

If stage 2 reveals conflicting definitions of readiness, low-signal, or staleness, loop back to stage 1 before continuing.

## Stage 3: Proposal Funnel Metrics

Use prompt 3.

Goal:

- measure proposal conversion and decision friction

Primary dependency:

- proposal lifecycle events must already be stable enough to count

Loop-back rule:

If stage 3 reveals ambiguous proposal states or missing timestamps, loop back to proposal lifecycle cleanup instead of patching the analytics layer.

## Stage 4: Match/Search Usage And Quality Metrics

Use prompt 4.

Goal:

- make search and matching measurable as product behaviors

Primary dependency:

- search and match quality direction should already be defined

Loop-back rule:

If stage 4 reveals missing usage events or unstable ranking outputs, loop back to the search-and-match quality program before forcing weak metrics into place.

## Stage 5: Campaign Performance Metrics

Use prompt 5.

Goal:

- measure delivery and founder follow-through

Primary dependency:

- campaign delivery state must already be durable

Loop-back rule:

If stage 5 reveals there is no reliable response signal after delivery, loop back to campaign/runtime instrumentation instead of inventing a fake response metric.

## Stage 6: Lifecycle Time-To-Value Metrics

Use prompt 6.

Goal:

- measure how long it takes founders to become network-ready

Primary dependency:

- the milestone timestamps must already be well defined

Loop-back rule:

If stage 6 reveals lifecycle steps without reliable timestamps, loop back to the relevant intake/bootstrap/update event path before continuing.

## Stage 7: Durable Snapshots And Dashboards

Use prompt 7.

Goal:

- make metrics operationally usable

Primary dependency:

- the metrics and scores must already be stable enough to snapshot

Loop-back rule:

If stage 7 reveals raw request-time aggregation is still carrying critical dashboards, loop back to snapshot and background-job design rather than duplicating logic in dashboards.

## Stage 8: End-To-End Analytics Audit

Use prompt 8.

Goal:

- confirm the networking system can be measured as a real product

Audit dimensions:

- metric correctness
- score usefulness
- lifecycle completeness
- dashboard readiness
- trust/policy compliance
- durability and freshness of snapshots

Done when:

- operators and product engineering can trust the measurement layer for decisions

## Loop-Back Rules

When the final audit finds a problem, loop back to the earliest broken layer:

- metric-definition gap -> Stage 1
- portfolio-health formula gap -> Stage 2
- proposal-funnel gap -> Stage 3
- search/match metric gap -> Stage 4
- campaign metric gap -> Stage 5
- lifecycle timing gap -> Stage 6
- snapshot/dashboard gap -> Stage 7

Do not patch late-stage dashboard symptoms if the metric contract is wrong upstream.

## Recommended Full Run Order

1. Stage 0 baseline measurement audit
2. Stage 1 metric inventory and event map
3. Stage 2 portfolio health and completion metrics
4. Stage 3 proposal funnel metrics
5. Stage 4 match/search usage and quality metrics
6. Stage 5 campaign performance metrics
7. Stage 6 lifecycle time-to-value metrics
8. Stage 7 durable snapshots and dashboards
9. Stage 8 end-to-end analytics audit

## Completion Standard

This runbook is complete when:

- completion, proposal, freshness, search/match, campaign, and lifecycle metrics are all explicitly defined and implemented
- health scores are explainable and reusable
- metrics draw from stable events and projections
- durable snapshots exist where needed
- operator and product dashboards can consume shared summaries
- trust and visibility boundaries still hold

## What Comes After This

After this runbook is green, the next maturity step should be product operations and experimentation:

- trend dashboards
- alert thresholds
- cohort comparisons
- KPI-based rollout gating
- controlled experiments on onboarding, proposals, search, and campaigns

But do not start experimentation until the metric contracts are stable and trusted.
