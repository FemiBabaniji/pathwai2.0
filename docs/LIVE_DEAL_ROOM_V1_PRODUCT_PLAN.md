# Live Deal Room V1 Product Plan

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-16

Primary references:

- [PORTAL_DOCUMENT_GENERATOR_5_HOUR_PLAN.md](./PORTAL_DOCUMENT_GENERATOR_5_HOUR_PLAN.md)
- [FLEET_BLUEPRINT_IMPLEMENTATION_PLAN.md](./FLEET_BLUEPRINT_IMPLEMENTATION_PLAN.md)

## 1. Decision

V1 is a product-first ship, not a fleet-control-plane build.

That means:

- ship a working room-centric deal room inside a quarter
- keep `engagements` as the room authority
- keep `engagements.portal_state` as the live portal state
- add one real observation source, one real intelligence pass, and one real document generation loop

The fleet blueprint architecture remains valid, but it moves to V2.

## 2. V1 Product Shape

V1 is three things:

1. A live deal room per customer.
2. One passive AI listener for meeting transcripts.
3. Document generation from accumulated room context and extracted signals.

Operational loop:

```text
meeting transcript
  -> raw observation
  -> signal extraction
  -> portal projection update
  -> consultant review
  -> document generation
```

## 3. Authority Model For V1

Room authority:

- `engagements`
- `engagements.portal_state`

Append-only intelligence records:

- `consent_grants`
- `engagement_observation_sources`
- `raw_observations`
- `intelligence_signals`
- `document_generation_runs`

Rule:

- signals inform the room
- signals do not replace the room as the product surface

## 4. What Ships In V1

### 4.1 Core Product

- create and manage a client-facing deal room
- render the room through the existing portal surfaces
- show meeting-processing and recent-signal activity
- generate proposals, summaries, or memos from room context

### 4.2 Intelligence Scope

- one source only: meeting transcripts
- one production-grade extraction pass:
  - summary
  - action items
  - decisions
  - risks
  - stage suggestion

### 4.3 Human Control

- consultant can review the room
- consultant can trigger document generation manually
- generated documents remain draft until reviewed
- stage changes remain human-confirmed in V1

## 5. What Does Not Ship In V1

Defer to V2:

- tenant blueprint versioning
- rollout engine
- fleet adoption records
- room overlay inheritance rules
- template upgrade flows
- multi-agent orchestration
- WhatsApp, email, calendar, or call listeners beyond meetings
- state-machine runtime as the main portal engine
- fleet-wide mass proliferation
- snapshot consistency machinery built for large-scale rollout

## 6. V1 Architecture

### 6.1 Ingestion

One source connector writes append-only `raw_observations`.

V1 supported source kinds:

- `meeting_transcript`
- `meeting_summary` if the provider returns both transcript and metadata

### 6.2 Intelligence

One worker consumes new observations and emits `intelligence_signals`.

Signals are append-only and citation-backed.

### 6.3 Portal Projection

Projection logic reads:

- current `engagements.portal_state`
- latest high-confidence active signals
- recent observation metadata

Then updates the live room view.

### 6.4 Document Generation

Document generation reads:

- engagement metadata
- client data
- selected room content
- recent active signals
- approved custom instructions

V1 document defaults may live in `engagements.portal_state.documentGeneration`.

## 7. V1 Repo Surfaces

Primary routes and files:

- room authority: [`src/app/api/engagements/[id]/portal-state/route.ts`](../src/app/api/engagements/%5Bid%5D/portal-state/route.ts)
- portal preview: [`src/app/dashboard/portal-preview/[engagementId]/page.tsx`](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx)
- primary portal UI: [`src/components/dashboard/RevenueRoomClientPortal.tsx`](../src/components/dashboard/RevenueRoomClientPortal.tsx)
- tenant room creation: [`src/lib/tenant/crud.ts`](../src/lib/tenant/crud.ts)
- current extraction seam: [`src/app/api/engagements/[id]/evidence/extract/route.ts`](../src/app/api/engagements/%5Bid%5D/evidence/extract/route.ts)
- current generator prototype reference: [`PORTAL_DOCUMENT_GENERATOR_5_HOUR_PLAN.md`](./PORTAL_DOCUMENT_GENERATOR_5_HOUR_PLAN.md)

## 8. 12-Week Plan

### Weeks 1-2: Scope Lock And Schema

Build:

- V1 schema for observations, signals, consent, document runs
- one worker runtime
- one meeting transcript ingestion contract

Exit condition:

- schema accepted
- route contract accepted
- no V2 blueprint work on the critical path

### Weeks 3-4: Meeting Transcript Ingestion

Build:

- one transcript connector or inbound webhook
- raw observation persistence
- consent enforcement
- operator-visible processing state

Exit condition:

- a meeting transcript lands on a room reliably

### Weeks 5-6: First Intelligence Pass

Build:

- observation processing worker
- extraction of summary, action items, decisions, risks, stage suggestion
- citation-backed signals

Exit condition:

- one room shows fresh signals after a meeting transcript arrives

### Weeks 7-8: Live Room Update

Build:

- room activity and “processing” UX
- signal-to-room projection into `portal_state`
- consultant confirmation for stage suggestion

Exit condition:

- a meeting changes the visible room state without manual copy/paste

### Weeks 9-10: Document Generation

Build:

- manual generate flow
- draft-only document outputs
- generation from the live signal pool
- saved defaults in room state

Exit condition:

- consultant can generate one useful artifact from live room context

### Weeks 11-12: Pilot Hardening

Build:

- retries and failure handling
- metrics and logging
- support tooling for observation/signal debugging
- pilot customer feedback loop

Exit condition:

- at least one serious pilot can use the system end to end

## 9. V1 Success Metrics

Minimum product metrics:

- transcript-to-room-update p95 under 15 minutes
- consultant can generate a draft document in under 2 minutes
- at least one pilot room uses signal-backed updates weekly
- support can trace every visible signal back to source evidence

## 10. V2 Backlog

The following move explicitly to V2:

- fleet blueprint authoring
- immutable blueprint versions
- rollout and dry-run infrastructure
- room adoption lineage
- override policy by stable element ID
- snapshot pinning for large-scale public reads
- machine-driven portal runtime
- multi-source ingestion
- multi-agent coordination

V1 learns what V2 needs. V1 does not pre-build V2.
