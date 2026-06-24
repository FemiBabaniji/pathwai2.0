# Background Jobs And Persistence

## Purpose

This document defines the durable jobs and persistence layer for the founder networking portal system.

It covers the system move from mostly request-time recomputation toward durable, auditable, retryable background execution.

Primary concerns:

- tenant index refresh jobs
- match recompute jobs
- campaign scheduling
- proposal persistence
- stale-profile detection

## Relationship To Existing Docs

This document sits on top of:

- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](/Users/femiade/CoArray/docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md:1)
- [OPERATOR_WORKSPACE.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE.md:1)

It should extend the repo's existing queue and worker model, not bypass it.

Relevant current infrastructure:

- [src/jobs/index.ts](/Users/femiade/CoArray/src/jobs/index.ts:1)
- [src/lib/queue/types.ts](/Users/femiade/CoArray/src/lib/queue/types.ts:1)
- [src/lib/queue/wrappers.ts](/Users/femiade/CoArray/src/lib/queue/wrappers.ts:1)
- [src/lib/jobs/processor.ts](/Users/femiade/CoArray/src/lib/jobs/processor.ts:1)

## Problem

Right now, too much accelerator networking behavior still depends on request-time loading and recomputation.

That causes problems:

- tenant-wide refreshes depend on interactive requests
- matching and insights can drift or go stale without a scheduled repair loop
- scheduled campaigns are modeled logically but not yet guaranteed by durable job execution
- proposal state is tracked in per-portal stored state, but not yet treated as a durable first-class review queue
- stale-profile detection exists conceptually, but should become a durable recurring system signal

## Product Definition

The background-jobs and persistence layer is the runtime backbone for the founder networking system.

It ensures that:

- important recomputation work does not rely on page loads
- operator actions can be scheduled and replayed safely
- proposal and campaign workflows are durable and auditable
- stale founder records are detected continuously
- tenant intelligence stays fresh enough to trust

## Core Principles

1. Use the existing queue/job infrastructure as the canonical async runtime.
2. Every durable accelerator job should have typed payloads, idempotency rules, retry behavior, and tenant scope.
3. Request paths should enqueue meaningful background work instead of trying to do all recomputation inline.
4. Persistence should separate:
   - durable business objects
   - derived projections
   - ephemeral UI state
5. Scheduled work should be explicit, observable, and restart-safe.

## Non-Goals

- This is not a new general-purpose queue platform.
- This is not permission to move all logic off the request path blindly.
- This is not a replacement for canonical portfolio or tenant-controller truth contracts.
- This is not an in-memory or best-effort scheduler.

## What Should Become Durable

## 1. Tenant Index Refresh

Current need:

- founder edits
- AI enrichment confirms
- intake imports
- operator changes

should all be able to trigger index refresh work without requiring immediate recomputation during the request.

Durable target:

- event or mutation requests `TENANT_INDEX_REFRESH_REQUESTED`
- a queue job refreshes the tenant portfolio index projection
- a periodic safety rebuild cron repairs missed or failed refreshes

## 2. Match Recompute

Current need:

- founder matching and recommendation quality should stay current as tenant data changes

Durable target:

- meaningful index refresh or recommendation-triggering events enqueue match recompute work
- recomputation writes back durable match-edge or capability projection outputs
- the operator workspace and founder surfaces read these outputs rather than recomputing live where possible

## 3. Campaign Scheduling

Current need:

- founder campaigns already support `draft`, `scheduled`, and `sent` concepts
- scheduled sends need durable execution and replay safety

Durable target:

- schedule action persists a campaign record
- a queue job dispatches at the right time
- campaign sends are idempotent and auditable
- failures retry cleanly and become visible if dead-lettered

## 4. Proposal Persistence

Current need:

- enrichment proposals currently live in portfolio stored state and event history

Durable target:

- proposals should remain founder- and operator-reviewable even across process restarts, multi-surface reads, and future queue-driven workflows
- proposal lifecycle should be queryable without reconstructing everything from UI state alone

Important nuance:

This does not necessarily mean abandoning per-portal stored state immediately. It means introducing a durable proposal object strategy, even if the first step is a mirrored persistence path or an indexed projection.

## 5. Stale-Profile Detection

Current need:

- stale profiles matter for matching, operator attention, and campaign targeting

Durable target:

- a recurring job scores founder records for staleness
- outputs become durable attention signals or recommendations
- operator workspace and campaign targeting can consume them directly

## Durable Runtime Model

## Existing Foundation

The repo already has:

- queue job definitions
- cron definitions
- job claiming and retry behavior
- queue wrappers
- worker entrypoints

That means this program should extend:

- queue job names
- queue payload typing
- wrappers
- processors
- observability

not create a parallel async mechanism.

## Suggested New Job Families

These names should align with the current queue naming pattern.

```text
accelerator.tenant-index.refresh
accelerator.tenant-index.safety-rebuild
accelerator.tenant-matches.recompute
accelerator.founder-campaign.dispatch
accelerator.founder-campaign.schedule
accelerator.proposal.persist
accelerator.stale-profile.detect
```

## Suggested Responsibilities

### `accelerator.tenant-index.refresh`

- tenant-scoped
- refresh one tenant portfolio index projection
- safe to enqueue repeatedly with idempotency controls

### `accelerator.tenant-index.safety-rebuild`

- cron-driven
- periodic full rebuild for protection against missed event-driven refreshes

### `accelerator.tenant-matches.recompute`

- recompute tenant match edges and related capability outputs
- usually triggered after index refresh or important founder-profile change

### `accelerator.founder-campaign.dispatch`

- deliver a specific scheduled or immediate campaign
- emit auditable events
- mark status transitions

### `accelerator.founder-campaign.schedule`

- optional helper job if campaign scheduling requires a separate orchestration pass
- may be simplified away if direct scheduled enqueue is sufficient

### `accelerator.proposal.persist`

- persist or mirror proposal data into a durable store/projection
- keep proposal lifecycle queryable for founder and operator review surfaces

### `accelerator.stale-profile.detect`

- scan relevant founder records
- identify stale profiles
- emit durable attention signals or recommendations

## Persistence Model

## Durable Objects To Support

### A. Tenant Index Projection

One durable tenant-wide read model per tenant that can be rebuilt safely.

### B. Match / Recommendation Projection

Durable or semi-durable outputs for:

- match edges
- stale-profile alerts
- recommendation snapshots

### C. Campaign Records

Campaigns should exist as explicit durable records, not just transient request payloads plus engagement events.

Minimum needs:

- campaign id
- tenant id
- purpose
- audience
- targets
- status
- scheduled time
- sent time
- delivery attempts or dispatch metadata

### D. Proposal Records

Proposal persistence should support:

- proposal id
- portal id
- source submission id
- widget ids
- change set
- status lifecycle
- created / confirmed / rejected / reverted timestamps

### E. Stale-Profile Signals

Staleness should become queryable, not just inferred ad hoc from current record timestamps during every request.

## Event Triggers

The following events should be able to enqueue work:

- `INTAKE_SUBMITTED`
- `PORTAL_BOOTSTRAPPED`
- `PORTFOLIO_WIDGET_UPDATED`
- `AI_ENRICHMENT_CONFIRMED`
- `TENANT_INDEX_REFRESH_REQUESTED`
- `TENANT_MATCHES_RECOMPUTED`
- `NOTIFICATION_CAMPAIGN_SCHEDULED`
- `FOUNDER_BULK_UPDATE_REQUESTED`

## Scheduling Rules

## Event-Driven

Use when:

- founder-visible truth changed
- a proposal was confirmed
- a campaign was created or scheduled

## Cron-Driven

Use when:

- repairing stale index state
- recomputing long-tail stale-profile detection
- checking due scheduled campaigns

## Hybrid

Use when:

- quick event-driven freshness is desired
- but eventual background repair is required for correctness

This is the recommended mode for tenant index and stale-profile maintenance.

## Architecture Boundaries

### Belongs in Queue / Jobs

- refresh orchestration
- recomputation
- scheduled sends
- stale scans
- persistence mirroring or durable projection writes

### Belongs in `portfolio/`

- per-portal truth
- proposal semantics
- provenance
- founder-visible state transitions

### Belongs in `tenant-controller/`

- tenant-wide reasoning contracts
- match and recommendation builders

### Belongs in operator workspace

- review and action surfaces
- queue and recommendation display
- campaign and proposal controls

### Does not belong in request handlers

- large recompute loops
- scheduled dispatch logic
- safety rebuild logic
- long-running cross-tenant scans

## Observability Requirements

Every accelerator durable job should expose:

- queued
- claimed
- completed
- retried
- dead-lettered
- tenant scope
- idempotency key where relevant

Operator-facing systems should eventually be able to answer:

- when the last tenant index refresh succeeded
- when matches were last recomputed
- whether a scheduled campaign is pending or failed
- whether stale-profile detection is up to date

## Suggested Repo Targets

Potential implementation targets:

- `src/jobs/accelerator-tenant-index-refresh.ts`
- `src/jobs/accelerator-tenant-index-safety-rebuild.ts`
- `src/jobs/accelerator-tenant-matches-recompute.ts`
- `src/jobs/accelerator-founder-campaign-dispatch.ts`
- `src/jobs/accelerator-proposal-persist.ts`
- `src/jobs/accelerator-stale-profile-detect.ts`
- `src/lib/queue/wrappers.ts`
- `src/lib/accelerator/background-jobs/*`

## MVP Scope

### MVP 1

- tenant index refresh job
- match recompute job
- campaign scheduling path
- queue wrappers for accelerator job families

### MVP 2

- proposal persistence strategy
- stale-profile detection job
- durable recommendation or attention projection

### MVP 3

- richer repair loops
- job health dashboarding
- advanced scheduling and replay controls

## Acceptance Criteria

- accelerator refreshes do not depend only on request-time recomputation
- scheduled campaigns can run durably
- match recomputation can run asynchronously and safely
- proposal persistence is durable enough for multi-surface review
- stale-profile detection is a real recurring system capability
- all new accelerator async work extends the existing queue runtime instead of bypassing it

## Next Implementation Step

The next engineering step after this doc should be:

1. add accelerator-specific queue job names and payload contracts
2. implement tenant index refresh and match recompute jobs
3. add durable campaign scheduling
4. define proposal persistence strategy
5. add stale-profile detection and projection outputs
