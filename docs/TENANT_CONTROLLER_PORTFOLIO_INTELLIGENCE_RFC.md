# Tenant Controller Portfolio Intelligence

## Agent Brief

Build a tenant-level controller for accelerator tenants that can read every portal's published accelerator datapack, normalize that information into a stable tenant-wide index, and power cross-portal capabilities such as founder matching, cohort insights, and networking recommendations.

This document is both:

- a context document explaining why the system exists
- an execution path another AI agent can follow safely

## Problem

Each accelerator portal currently owns strong local truth through its portal datapack and published accelerator snapshot.

That is good for:

- founder-specific profile rendering
- per-portal edits
- local AI enrichment
- portal publishing

But tenant-wide capabilities need a second layer:

- founder-to-founder matching
- mentor matching
- cohort gap analysis
- portfolio-wide search
- operator alerts
- future investor shortlists

Right now, those cross-portal behaviors are expressed through feature-specific code such as:

- `src/lib/accelerator/network-directory/load.ts`
- `src/lib/accelerator/founder-network.ts`

Those are useful early slices, but they are not yet an official tenant intelligence architecture.

## Core Principle

There should be:

- one **local portal truth model**
- one **tenant-wide read model**

Not:

- many feature-specific ad hoc scans across `portal_state`

In short:

```text
portal datapack = local truth
tenant controller = cross-portal intelligence
tenant portfolio index = normalized read model for intelligence
```

## System Context

### Existing local-truth architecture

The current accelerator flow already gives us most of the raw inputs we need:

- intake normalization in `src/lib/accelerator/intake/mapping.ts`
- portal-state projection in `src/lib/accelerator/projector/build-portal-state.ts`
- published snapshot parsing in `src/lib/accelerator/published-snapshot.ts`
- founder editing and AI enrichment through portal-specific routes
- portfolio widget-system scaffolding in `src/lib/accelerator/portfolio/`

### Existing cross-portal architecture

The current repo already has partial tenant-level capabilities:

- network-directory loading in `src/lib/accelerator/network-directory/load.ts`
- founder matching in `src/lib/accelerator/founder-network.ts`

These should become consumers of the tenant-controller read model instead of being the read model themselves.

## Intended Flow

```text
portal intake / founder edits / operator edits / ai notes / uploads
-> portal datapack
-> published accelerator snapshot
-> tenant controller ingest
-> tenant portfolio index
-> network graph + match suggestions + cohort insights
-> widgets, operator tools, and controller event proposals
```

## Non-Negotiable Invariants

Any implementation agent should preserve these rules:

1. Portal datapacks remain the source of truth for one portal.
2. The tenant controller reads normalized portal truth, not page-local render state.
3. The tenant controller should prefer proposing or dispatching events over directly rewriting arbitrary portal fields.
4. Networking and cohort capabilities should read from the tenant portfolio index.
5. Shared normalization logic should live in the tenant-controller module, not be duplicated inside widgets or routes.

## Pre-Start Alignment

Before implementation starts, these decisions should be explicitly set out. Another agent should not begin major tenant-controller work until these are answered or accepted as defaults.

### 1. Scope boundary

Set whether the first rollout is:

- accelerator-only
- BFN-first but accelerator-compatible
- all accelerator tenants immediately

Default recommendation:

- build accelerator-generic contracts
- validate first on BFN sample and BFN tenant-shaped data

### 2. Source-of-truth contract

Lock the controller input contract before building downstream capabilities.

Must confirm:

- the tenant controller reads published accelerator snapshots
- it does not read page-local UI view models
- it does not read ad hoc widget-local fetch payloads
- it may optionally retain raw datapack copies for deeper analysis, but normalized records stay the primary working shape

Default recommendation:

- primary controller input = `AcceleratorPublishedSnapshot`
- primary cross-portal working shape = `TenantPortfolioIndexRecord`

### 3. Record freshness policy

Decide when the tenant index is considered current.

Questions to settle:

- should index rebuild happen on every portal publish
- should founder edits trigger immediate refresh
- should AI note application trigger immediate refresh
- should Airtable ingestion trigger immediate refresh
- is there also a scheduled background rebuild

Default recommendation:

- event-driven refresh on publish and meaningful datapack mutation
- periodic safety rebuild in the background

### 4. Write policy and authority

The tenant controller must not become a hidden write backdoor.

Set explicitly:

- when it is allowed to be `read_only`
- when it is allowed to be `propose_only`
- which actions are allowed through `apply_via_portal_event`
- whether any direct write path is permitted at all

Default recommendation:

- no arbitrary direct portal field writes
- controller writes only through normalized portal or controller events

### 5. Tenant eligibility rules

Decide which tenants can participate.

Questions:

- only `accelerator` vertical tenants
- only tenants with published snapshots
- should archived portals be excluded
- should suspended tenants be excluded

Default recommendation:

- accelerator vertical only
- archived portals excluded
- suspended or archived tenants excluded
- only valid published accelerator snapshots indexed

### 6. Data classification

Set what is safe to expose across tenant-wide intelligence surfaces.

Must classify fields into:

- safe for founder-to-founder discovery
- safe for operator-only insight
- safe for AI-only processing
- not eligible for cross-portal use

Important examples to classify before implementation grows:

- founder phone and email
- unpublished scheduling links
- sensitive intake context
- legal support and wellbeing fields
- accessibility fields

Default recommendation:

- keep contact and sensitive logistics fields out of broad tenant discovery by default
- keep them available only to operator-safe or explicitly approved capabilities

### 7. Provenance expectations

Decide how much provenance the controller must preserve in phase 1.

Options:

- minimal: current snapshot path only
- medium: snapshot path plus timestamp and source class
- full: field-level source lineage across intake, founder edits, AI enrichment, and operator updates

Default recommendation:

- medium now
- schema should remain compatible with full provenance later

### 8. Matching quality bar

Define what “good enough” matching means before building more capabilities.

Must agree on:

- top signals that matter most
- what counts as a bad match
- how many reasons to show
- whether scores are internal-only or user-visible

Default recommendation:

- keep raw score mostly internal
- expose 2-3 human-readable reasons
- prefer interpretable rules before heavy AI ranking

### 9. Performance expectations

Set rough operating constraints before index loading logic expands.

Questions:

- expected portal count per tenant
- acceptable latency for one tenant index build
- whether results should be cached
- whether heavy capability recomputation should be async

Default recommendation:

- synchronous loading is acceptable for smaller tenants
- capability recomputation should become async once tenant size or usage grows

### 10. Test fixtures and sample tenants

Set the canonical test inputs before implementation spreads.

Need:

- one BFN-like published snapshot fixture
- one sparse or low-signal fixture
- one multi-portal tenant fixture for matching
- one archived or invalid portal fixture

Default recommendation:

- keep using BFN sample portal data
- add a second intentionally sparse accelerator fixture
- add a multi-record tenant-controller fixture set

### 11. Rollout strategy

Choose how the new tenant-controller path is introduced.

Options:

- dark launch behind code path only
- feature flag by tenant
- replace existing network-directory path immediately

Default recommendation:

- dark launch or tenant-flagged rollout first
- run new index builder in parallel with current directory logic before cutover

### 12. Observability

Decide what should be measurable before rollout.

Need at minimum:

- index build success or failure
- skipped portal counts
- invalid snapshot counts
- match generation counts
- stale data detection

Default recommendation:

- log build stats and invalid-record reasons from the start

### 13. Definition of done

Set the first real milestone before implementation begins.

Recommended first milestone:

- one tenant-wide index loader exists
- one published snapshot reliably maps to one index record
- network-directory loading can consume tenant index records
- matching can run from tenant index records
- no duplicate normalization path remains in the old directory loader

### Pre-Start Checklist

Another agent should treat this list as blocking:

- source-of-truth input contract is agreed
- write authority is limited and explicit
- tenant eligibility rules are agreed
- sensitive field classification is agreed
- fixture set exists for sparse and rich accelerator portals
- rollout strategy is chosen
- success criteria for phase 1 are written down
- observability expectations are defined

## What Exists Already

These files are already implemented and should be treated as current foundation:

```text
src/lib/accelerator/tenant-controller/
  schema.ts
  build-tenant-portfolio-index-record.ts
  index.ts
```

### `schema.ts`

Defines:

- tenant-controller capabilities
- tenant-wide index contracts
- match edge contracts
- insight and recommendation contracts

### `build-tenant-portfolio-index-record.ts`

Defines:

- `buildTenantPortfolioIndexRecord(...)`
- `buildTenantPortfolioIndexRecordFromPortalState(...)`
- `buildTenantPortfolioIndex(...)`

This is the current bridge from one published accelerator snapshot to one normalized tenant index record.

## Why the Record Builder Matters

Without a record builder, every feature that wants cross-portal intelligence has to:

- parse `portal_state`
- rediscover packet fields
- re-normalize string arrays
- rebuild link extraction
- independently choose fallback behavior

That guarantees drift.

With the record builder:

- one snapshot becomes one reusable record
- normalization happens once
- founder matching, directory views, and operator insights can share a stable contract

## Canonical Tenant Contracts

The following interfaces are now the official tenant-controller vocabulary.

### `TenantPortfolioIndexRecord`

Represents one portal's tenant-wide read-model record.

Important fields:

- founder identity
- startup identity
- stage and readiness
- network intent and support signals
- strengths and growth areas
- goals
- public links
- optional field-source metadata

### `TenantPortfolioIndex`

Represents the tenant-wide record set:

- tenant identity
- generation metadata
- record list
- record count

### `TenantFounderMatchEdge`

Represents one scored relationship between two tenant records.

### `TenantControllerInsight`

Represents one tenant-wide AI or rules insight.

### `TenantControllerRecommendation`

Represents one suggested action that could be surfaced to operators or later written back through controller events.

## Write Policy

The tenant controller should support these practical write modes:

- `read_only`
- `propose_only`
- `apply_via_portal_event`

That means:

- read all portal datapacks
- compute cross-portal intelligence
- return suggestions, alerts, or proposals
- avoid unrestricted direct writes

## Agent Execution Path

This section is the operational path another AI agent should follow.

### Phase 0: Understand and preserve context

Goal:

- understand the current local-truth architecture before changing tenant-level behavior

Files to read first:

```text
src/lib/accelerator/published-snapshot.ts
src/lib/accelerator/packet/types.ts
src/lib/accelerator/network-directory/load.ts
src/lib/accelerator/founder-network.ts
src/lib/accelerator/portfolio/schema.ts
src/lib/accelerator/tenant-controller/schema.ts
src/lib/accelerator/tenant-controller/build-tenant-portfolio-index-record.ts
```

Done when:

- the agent can explain the difference between portal truth and tenant read-model truth

### Phase 1: Stabilize the tenant portfolio record builder

Status:

- partially complete

Current files:

```text
src/lib/accelerator/tenant-controller/build-tenant-portfolio-index-record.ts
tests/unit/tenant-portfolio-index-record.test.ts
```

Tasks:

1. Keep the builder aligned with published snapshot shape.
2. Keep field extraction consistent with future tenant matching needs.
3. Avoid feature-specific assumptions that only work for BFN.
4. Preserve optional provenance and raw datapack support for deeper controller use cases.

Done when:

- one published accelerator snapshot can be converted into one valid `TenantPortfolioIndexRecord`
- one raw `portal_state` value can be adapted through snapshot parsing into the same record shape

Verification:

- `./node_modules/.bin/tsc --noEmit --incremental false`
- `tests/unit/tenant-portfolio-index-record.test.ts`

### Phase 2: Build tenant-wide index loading

Goal:

- load all accelerator portals for one tenant and convert them into one `TenantPortfolioIndex`

Create:

```text
src/lib/accelerator/tenant-controller/load-tenant-portfolio-index.ts
```

Inputs:

- tenant slug or tenant id
- database client

Responsibilities:

1. Load the tenant and verify vertical is `accelerator`.
2. Load non-archived engagements with `portal_state`.
3. Parse each portal state as an accelerator snapshot.
4. Convert each snapshot into a `TenantPortfolioIndexRecord`.
5. Return one sorted `TenantPortfolioIndex`.

Important:

- do not duplicate normalization logic already in `build-tenant-portfolio-index-record.ts`

Done when:

- one function can produce a stable tenant-wide index using only engagement rows and published snapshots

### Phase 3: Refactor network-directory loading to consume the index

Goal:

- stop maintaining a parallel normalization path for directory profile generation

Primary file:

```text
src/lib/accelerator/network-directory/load.ts
```

Tasks:

1. Replace direct snapshot-to-directory-profile normalization with tenant index loading.
2. Either:
   - map `TenantPortfolioIndexRecord -> AcceleratorNetworkDirectoryProfile`
   - or evolve network-directory types to share tenant-controller contracts more directly

Rules:

- keep external route behavior stable if possible
- preserve current public link behavior

Done when:

- directory loading no longer owns a duplicate founder/startup/network normalization path

### Phase 4: Refactor founder matching to consume the index

Goal:

- stop running tenant-wide matching directly from raw `AcceleratorDataPack`

Primary file:

```text
src/lib/accelerator/founder-network.ts
```

Tasks:

1. Either add a new tenant-controller-native matcher
2. Or adapt the current founder matcher so it operates over tenant index records first

Preferred direction:

- `TenantPortfolioIndexRecord` becomes the primary matching input

Rationale:

- matching is a tenant capability, not a widget-local trick

Done when:

- founder matching can run off the tenant index without needing page-specific packet shapes

### Phase 5: Build tenant capability modules

Goal:

- formalize tenant-wide outputs as reusable services

Create:

```text
src/lib/accelerator/tenant-controller/build-network-graph.ts
src/lib/accelerator/tenant-controller/build-match-suggestions.ts
src/lib/accelerator/tenant-controller/build-cohort-insights.ts
```

Responsibilities:

- network graph: relationship edges across records
- match suggestions: top recommended founder or mentor paths
- cohort insights: repeated gaps, patterns, and opportunities

Done when:

- tenant-wide outputs exist outside widget code and can be reused by APIs, widgets, and operator tools

### Phase 6: Wire tenant-controller outputs into surfaces

Goal:

- make widgets and operator tools display tenant-controller outputs instead of recalculating them locally

Likely targets:

```text
src/components/accelerator/shell/AiConnectionSuggestions.tsx
src/app/api/portal/[slug]/founder-network/route.ts
operator or fleet workspace readers
```

Rules:

- widgets should display controller outputs
- widgets should not become the place where tenant-level reasoning lives

Done when:

- tenant-level suggestions are read from controller outputs or tenant index-backed services

### Phase 7: Add controller event integration

Goal:

- allow tenant insights and recommendations to write back safely through events

Future file:

```text
src/lib/accelerator/tenant-controller/dispatch-tenant-controller-event.ts
```

Recommended event examples:

- `TENANT_INDEX_REFRESH_REQUESTED`
- `TENANT_MATCHES_RECOMPUTED`
- `TENANT_INSIGHT_PROPOSED`
- `TENANT_PORTAL_ENRICHMENT_REQUESTED`

Done when:

- tenant controller can propose enrichments or actions without directly mutating arbitrary portal fields

## File Ownership Guide

Use this when deciding where new logic belongs.

### Belongs in `portfolio/`

- per-portal truth
- widget ownership
- local rendering contracts
- per-widget provenance and edit semantics

### Belongs in `tenant-controller/`

- cross-portal normalization
- tenant-wide indexing
- matching
- cohort analytics
- recommendations
- tenant-level controller proposals

### Does not belong in widgets

- recomputing cross-tenant matches from raw snapshots
- loading every portal ad hoc for one page
- inventing tenant-wide data contracts locally

## Verification Checklist

Any implementation phase should verify:

1. TypeScript passes:
   `./node_modules/.bin/tsc --noEmit --incremental false`
2. Tenant index records remain stable when built from published snapshots.
3. Directory and matching behavior still work after moving onto tenant index inputs.
4. New tenant-controller outputs are reusable from multiple callers.

## Risks

### Risk: duplicate normalization survives

Symptom:

- directory loader, founder matcher, and tenant controller all keep their own field extraction logic

Mitigation:

- centralize on `buildTenantPortfolioIndexRecord(...)`

### Risk: tenant controller starts reading UI state

Symptom:

- widget props or shell-local view models become controller inputs

Mitigation:

- only allow published snapshot, canonical datapack, or canonical portfolio-domain inputs

### Risk: tenant controller becomes a write backdoor

Symptom:

- arbitrary portal fields are rewritten without event semantics

Mitigation:

- keep `read_only`, `propose_only`, and `apply_via_portal_event` as the allowed mental model

## Current Status

Implemented:

- `src/lib/accelerator/tenant-controller/schema.ts`
- `src/lib/accelerator/tenant-controller/build-tenant-portfolio-index-record.ts`
- `tests/unit/tenant-portfolio-index-record.test.ts`

Next best implementation target:

- `src/lib/accelerator/tenant-controller/load-tenant-portfolio-index.ts`

## Relationship To The Portfolio Widget System

The tenant controller depends on the per-portal portfolio architecture but does not replace it.

Relationship:

- `src/lib/accelerator/portfolio/schema.ts` = local per-portal domain vocabulary
- `src/lib/accelerator/tenant-controller/schema.ts` = cross-portal tenant intelligence vocabulary

This is the intended model:

```text
one portal truth model
-> one tenant read model
-> many tenant capabilities
```

## Final Success Condition

This initiative is successful when:

- every accelerator portal still owns its own datapack
- the tenant controller can process all portal datapacks safely
- networking and cohort capabilities run on a shared tenant-wide index
- widgets display tenant outputs instead of inventing tenant logic
- tenant intelligence can eventually feed back into portals through controlled events
