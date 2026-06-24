# Analytics And Health Scoring

## Purpose

This document defines the analytics and health-scoring layer for the founder networking portal system.

It covers product metrics and operational health signals such as:

- portal completion rate
- proposal confirm rate
- stale-profile rate
- match quality and usage
- campaign response rate
- time from intake to strong networking profile

This is the measurement layer for the system once the core architecture is stable.

It should turn portfolio truth, tenant-controller outputs, proposal events, campaign events, and background-job behavior into a coherent set of metrics and health scores.

## Relationship To Existing Docs

This document sits on top of:

- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)
- [BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md](/Users/femiade/CoArray/docs/BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md:1)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](/Users/femiade/CoArray/docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md:1)
- [OPERATOR_WORKSPACE.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE.md:1)
- [BACKGROUND_JOBS_AND_PERSISTENCE.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE.md:1)
- [TRUST_PERMISSIONS_AND_POLICY.md](/Users/femiade/CoArray/docs/TRUST_PERMISSIONS_AND_POLICY.md:1)
- [SEARCH_AND_MATCH_QUALITY.md](/Users/femiade/CoArray/docs/SEARCH_AND_MATCH_QUALITY.md:1)

It should extend the existing scoring, event, and runtime seams already in the repo.

Relevant current implementation seams:

- readiness scoring in [src/lib/accelerator/projection/build-presentation.ts](/Users/femiade/CoArray/src/lib/accelerator/projection/build-presentation.ts:160)
- widget quality and gap signals in [src/lib/accelerator/portfolio/quality-signals.ts](/Users/femiade/CoArray/src/lib/accelerator/portfolio/quality-signals.ts:1)
- tenant low-signal detection in [src/lib/accelerator/tenant-controller/build-cohort-insights.ts](/Users/femiade/CoArray/src/lib/accelerator/tenant-controller/build-cohort-insights.ts:1)
- tenant index readiness projection in [src/lib/accelerator/tenant-controller/build-tenant-portfolio-index-record.ts](/Users/femiade/CoArray/src/lib/accelerator/tenant-controller/build-tenant-portfolio-index-record.ts:1)
- proposal review actions in [src/lib/accelerator/portfolio/dispatch-founder-proposal-review.ts](/Users/femiade/CoArray/src/lib/accelerator/portfolio/dispatch-founder-proposal-review.ts:1)
- founder campaign targeting and events in [src/lib/accelerator/notifications/founder-campaigns.ts](/Users/femiade/CoArray/src/lib/accelerator/notifications/founder-campaigns.ts:1)
- founder campaign delivery records in [src/lib/accelerator/notifications/founder-campaign-deliveries.ts](/Users/femiade/CoArray/src/lib/accelerator/notifications/founder-campaign-deliveries.ts:1)
- queue/job observability in [src/lib/observability/logger.ts](/Users/femiade/CoArray/src/lib/observability/logger.ts:1)

## Problem

The system now has many of the right product and architecture primitives:

- intake-to-portal bootstrap
- widget quality signals
- proposal lifecycle
- tenant-controller matching and recommendations
- campaign sends and delivery records
- durable background jobs

But measurement is still fragmented.

Today:

- readiness exists, but it is mostly presentation-oriented
- low-signal detection exists, but not yet as a full product KPI
- proposal events exist, but not yet as a proposal funnel metric system
- campaign deliveries exist, but not yet as a product response model
- search and match quality outputs exist, but not yet as usage/quality analytics
- time-to-strong-profile is not yet a first-class lifecycle metric

That means the team can observe individual mechanics, but not yet manage the networking system as a measurable product.

## Product Definition

The analytics and health-scoring layer is the system that answers:

- how healthy are founder profiles across the tenant
- how fast are founders reaching usable networking quality
- whether AI proposals are helping or being ignored
- whether matching and search are actually being used
- whether campaigns produce meaningful founder updates
- which founders, cohorts, or flows are degrading over time

This should become the measurement backbone for:

- operator dashboards
- product health reporting
- campaign strategy
- match/search quality monitoring
- stale-profile repair loops
- future rollout and experimentation

## Core Principles

1. Metrics should be tied to canonical events or stable projections, not one-off UI queries.
2. Health scores should be explainable and decomposable.
3. Product metrics should separate funnel metrics from health metrics.
4. Tenant-level metrics should aggregate from safe, normalized per-portal records.
5. Background jobs should compute durable snapshots where request-time aggregation becomes too expensive.
6. Metrics should be useful to operators and product engineering, not just decorative.
7. Analytics must respect trust and visibility rules.

## Non-Goals

- This is not a generic company-wide BI program.
- This is not a substitute for observability logs or infra monitoring.
- This is not permission to use raw private founder data in broad dashboard views.
- This is not a mandate to warehouse every event before defining useful metrics.
- This is not a marketing attribution system.

## Existing Measurement Foundations

### Readiness scoring

The accelerator presentation already computes:

- `readinessScore`
- `readinessLabel`

in [src/lib/accelerator/projection/build-presentation.ts](/Users/femiade/CoArray/src/lib/accelerator/projection/build-presentation.ts:160).

This is a strong seed for portal completion and profile-strength metrics, but it should become part of a broader health model rather than remain only presentation metadata.

### Widget quality summaries

The portfolio system already computes:

- completeness
- confidence
- freshness
- gap signals

through [src/lib/accelerator/portfolio/quality-signals.ts](/Users/femiade/CoArray/src/lib/accelerator/portfolio/quality-signals.ts:1).

These are strong seeds for per-widget and per-profile health scoring.

### Low-signal detection

The tenant-controller already identifies low-signal profiles in [src/lib/accelerator/tenant-controller/build-cohort-insights.ts](/Users/femiade/CoArray/src/lib/accelerator/tenant-controller/build-cohort-insights.ts:1).

This is a useful base for stale-profile and weak-discoverability metrics.

### Proposal lifecycle events

The proposal system already emits distinct review actions such as:

- confirm
- reject
- revert
- save edit

in [src/lib/accelerator/portfolio/dispatch-founder-proposal-review.ts](/Users/femiade/CoArray/src/lib/accelerator/portfolio/dispatch-founder-proposal-review.ts:1).

This is the right basis for proposal funnel metrics.

### Campaign delivery records

The campaign runtime already stores delivery-level state such as:

- pending
- sent
- failed
- suppressed
- skipped

in [src/lib/accelerator/notifications/founder-campaign-deliveries.ts](/Users/femiade/CoArray/src/lib/accelerator/notifications/founder-campaign-deliveries.ts:1).

This is the right basis for campaign delivery and response metrics.

## Metric Scope

This document covers six major metric programs:

1. portal completion and profile health
2. proposal funnel metrics
3. stale-profile and profile freshness metrics
4. match/search quality and usage metrics
5. campaign performance metrics
6. lifecycle time-to-value metrics

## 1. Portal Completion And Profile Health

### Core questions

- how many founder portals are strong enough to support matching and discovery
- which widgets are typically missing
- which profiles are complete but stale
- which profiles look strong superficially but are still low-confidence

### Suggested metrics

```ts
type PortalHealthMetrics = {
  portalCompletionRate: number;
  networkReadyRate: number;
  averageReadinessScore: number | null;
  averageWidgetCompleteness: number | null;
  lowConfidenceProfileRate: number;
  profileFreshnessRate: number;
};
```

### Suggested definitions

- `portalCompletionRate`
  Percent of active founder portals above a defined completion threshold.
- `networkReadyRate`
  Percent of active founder portals above the “strong networking profile” threshold.
- `averageReadinessScore`
  Average of normalized readiness scores across active published portals.
- `averageWidgetCompleteness`
  Mean completeness across key networking widgets.

Important rule:

The “strong networking profile” threshold should be explicit and versioned, not implied by UI wording alone.

## 2. Proposal Funnel Metrics

### Core questions

- are AI/founder proposals useful
- are founders reviewing them
- are operators reviewing them when needed
- where does proposal friction happen

### Suggested metrics

```ts
type ProposalFunnelMetrics = {
  proposalCreatedCount: number;
  proposalConfirmRate: number;
  proposalRejectRate: number;
  proposalRevertRate: number;
  proposalEditBeforeConfirmRate: number;
  medianTimeToProposalDecisionMinutes: number | null;
};
```

### Suggested definitions

- `proposalConfirmRate`
  Confirmed proposals divided by proposals that reached a terminal decision window.
- `proposalEditBeforeConfirmRate`
  Share of confirmed proposals that were edited before confirmation.
- `medianTimeToProposalDecisionMinutes`
  Time from proposal creation to confirm/reject/revert.

This should help answer whether contextual AI is actually helping founders strengthen their profile.

## 3. Stale-Profile And Freshness Metrics

### Core questions

- how many profiles have not been meaningfully updated recently
- which cohorts are degrading in discoverability
- how much of the portfolio is still based only on intake

### Suggested metrics

```ts
type ProfileFreshnessMetrics = {
  staleProfileRate: number;
  intakeOnlyProfileRate: number;
  lowSignalProfileRate: number;
  medianDaysSinceMeaningfulProfileUpdate: number | null;
};
```

### Suggested definitions

- `staleProfileRate`
  Percent of active founder profiles past the freshness threshold.
- `intakeOnlyProfileRate`
  Percent of profiles never refined after intake.
- `lowSignalProfileRate`
  Percent of profiles below the minimum signal threshold for reliable discovery.

These should align with the existing freshness and low-signal models rather than inventing a different idea of “stale.”

## 4. Match Quality And Usage Metrics

### Core questions

- are founders using search and match features
- are results useful enough to act on
- is match quality improving over time
- which founders are invisible because their profile is weak

### Suggested metrics

```ts
type MatchAndSearchMetrics = {
  searchQueryCount: number;
  searchUsageRate: number;
  matchViewRate: number;
  introRecommendationCount: number;
  introActionRate: number;
  lowConfidenceMatchRate: number;
  zeroMatchProfileRate: number;
};
```

### Important nuance

This program has two very different kinds of metrics:

- usage metrics
- quality metrics

Usage tells us:

- whether people used the system

Quality tells us:

- whether the system returned useful results

Both are necessary.

### Examples of quality-side metrics

- average confidence of top-N results
- share of profiles with at least one strong match
- share of searches returning at least one relevant recommendation
- operator-dismissed or ignored intro suggestions if those states later exist

## 5. Campaign Performance Metrics

### Core questions

- are campaigns reaching people
- are founders responding with actual profile improvement
- which campaign purposes create healthy updates

### Suggested metrics

```ts
type CampaignPerformanceMetrics = {
  campaignSendCount: number;
  deliverySuccessRate: number;
  suppressionRate: number;
  failureRate: number;
  campaignResponseRate: number;
  updateAfterCampaignRate: number;
};
```

### Suggested definitions

- `deliverySuccessRate`
  Sent deliveries divided by deliverable notifications.
- `suppressionRate`
  Suppressed deliveries divided by deliverable notifications.
- `campaignResponseRate`
  Founders who meaningfully responded after a campaign divided by founders successfully reached.
- `updateAfterCampaignRate`
  Founders who produced a qualifying profile update within the response window divided by founders successfully reached.

Important rule:

Campaign response should not be defined only as email delivery.

It should be tied to a meaningful founder action such as:

- portal visit
- proposal confirmation
- widget update
- profile freshness improvement

## 6. Lifecycle Time-To-Value Metrics

### Core questions

- how long does it take a founder to go from intake to useful networking presence
- where do founders stall
- are portal-ready flows actually accelerating outcomes

### Suggested metrics

```ts
type LifecycleMetrics = {
  medianTimeFromIntakeToPortalReadyHours: number | null;
  medianTimeFromIntakeToStrongNetworkingProfileHours: number | null;
  medianTimeFromPortalReadyToFirstMeaningfulUpdateHours: number | null;
};
```

### Important rule

“Strong networking profile” must use a clear threshold, likely built from:

- readiness score
- widget-quality completeness
- freshness
- low-signal status

This threshold should be explicit and reusable in both product logic and analytics.

## Health Score Model

The system should not rely on a single magic number.

Instead, it should have layered health scores.

### Suggested score layers

```ts
type FounderProfileHealthScore = {
  overall: number;
  completeness: number;
  freshness: number;
  confidence: number;
  discoverability: number;
  matchability: number;
};

type TenantCohortHealthScore = {
  overall: number;
  completion: number;
  freshness: number;
  proposalFlow: number;
  discoveryHealth: number;
  campaignEffectiveness: number;
};
```

### Why this matters

A single score is good for:

- triage
- trend lines
- comparison

But sub-scores are needed for:

- diagnosis
- action
- operator explanation

## Event And Snapshot Requirements

Analytics should rely on two input classes:

1. canonical events
2. durable analytic snapshots

### Event examples

- intake submitted
- portal bootstrapped
- proposal created
- proposal confirmed
- proposal rejected
- founder profile updated
- campaign delivery sent
- campaign delivery failed
- search executed
- match surfaced
- intro accepted or acted on later if instrumented

### Snapshot examples

- daily tenant portfolio health snapshot
- daily campaign performance snapshot
- daily proposal funnel snapshot
- daily search/match usage snapshot

## Suggested Module Areas

```text
src/lib/accelerator/analytics-health/
  schema.ts
  metric-definitions.ts
  portfolio-health.ts
  proposal-metrics.ts
  freshness-metrics.ts
  match-metrics.ts
  campaign-metrics.ts
  lifecycle-metrics.ts
  scoring.ts
  snapshots.ts
```

This should become the shared analytics layer instead of scattered per-dashboard queries.

## Product Surfaces

### Operator workspace

Should show:

- cohort health score
- weak-profile counts
- proposal funnel summaries
- campaign performance summaries
- time-to-strong-profile trends

### Founder portal

Should only show safe self-facing health cues such as:

- completeness progress
- freshness nudges
- networking-profile strength

It should not expose internal operator analytics by default.

### Product and internal dashboards

Should show:

- tenant trend lines
- cohort-by-cohort comparisons
- proposal conversion
- search/match usage
- campaign outcomes

## Trust And Policy Constraints

All analytics work must still respect:

- founder-visible vs operator-visible boundaries
- tenant-safe discovery rules
- auditability of derived scores when needed
- privacy rules around campaign and founder data

Analytics should aggregate from safe source events and projections, not become a hidden data-exposure bypass.

## Suggested Phased Implementation

## Phase 1: Metric Inventory And Definitions

Create:

- metric dictionary
- health score definitions
- event-to-metric mapping
- threshold definitions for “strong networking profile”

Done when:

- every top-level KPI is explicitly defined and measurable in principle

## Phase 2: Portfolio Health And Completion Metrics

Implement:

- completion metrics
- profile-strength metrics
- stale/intake-only metrics
- founder and tenant health scores

Done when:

- portfolio health can be measured consistently across a tenant

## Phase 3: Proposal Funnel Metrics

Implement:

- proposal creation/decision metrics
- proposal confirm rate
- decision-time metrics
- edit-before-confirm metrics

Done when:

- proposal effectiveness is measurable and trendable

## Phase 4: Match/Search Usage And Quality Metrics

Implement:

- search usage metrics
- match visibility metrics
- zero-match and low-confidence metrics
- intro recommendation usage metrics

Done when:

- the team can tell whether search and matching are working as product features

## Phase 5: Campaign Performance Metrics

Implement:

- send, suppression, and failure metrics
- response and update-after-campaign metrics
- campaign-purpose comparisons

Done when:

- operator campaigns can be judged by outcomes, not just send volume

## Phase 6: Lifecycle Time-To-Value Metrics

Implement:

- intake-to-portal-ready timing
- intake-to-strong-profile timing
- portal-ready-to-update timing

Done when:

- the system can measure onboarding speed and quality maturation

## Phase 7: Durable Snapshots And Dashboards

Implement:

- durable metric snapshots
- background job refreshes
- operator-facing and product-facing summary surfaces

Done when:

- metrics are stable enough to power ongoing dashboards instead of ad hoc queries

## Phase 8: End-To-End Analytics Audit

Audit:

- metric correctness
- score usefulness
- trust/policy compliance
- snapshot freshness
- operator usefulness

Done when:

- the networking system can be run as a measured product

## Acceptance Criteria

This program is complete when:

- portal completion, proposal confirm, stale-profile, match/search, campaign, and lifecycle metrics are explicitly defined
- founder and tenant health scores are explainable
- analytics draw from canonical events and stable projections
- durable snapshots exist where needed
- operators can see actionable health summaries
- the system can measure time from intake to strong networking profile
- trust and policy boundaries still hold

## Next Step

The first implementation step should be the metric dictionary and event map.

Do not begin dashboard polishing before:

- metric definitions are locked
- score formulas are explicit
- and the canonical event sources are identified
