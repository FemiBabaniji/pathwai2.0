# Hospitality Intake Context, Test, and Enrichment Plan

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-18

Primary references:

- [docs/HOSPITALITY_PORTAL_EDITOR_5_WEEK_PLAN.md](./HOSPITALITY_PORTAL_EDITOR_5_WEEK_PLAN.md)
- [docs/PORTAL_EDITOR_N8N_COMPOSIO_ENGINE_AUDIT.md](./PORTAL_EDITOR_N8N_COMPOSIO_ENGINE_AUDIT.md)
- [src/app/api/automation/v1/rooms/route.ts](../src/app/api/automation/v1/rooms/route.ts)
- [src/app/api/hospitality/portals/route.ts](../src/app/api/hospitality/portals/route.ts)
- [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
- [src/app/api/webhooks/composio/route.ts](../src/app/api/webhooks/composio/route.ts)
- [src/lib/live-deal-room/commands/create-observation.ts](../src/lib/live-deal-room/commands/create-observation.ts)
- [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)
- [docs/TESTING_SETUP.md](./TESTING_SETUP.md)

## 1. Purpose

This document answers three practical questions for the Hospitality workflow:

1. how to test intake-form data as it becomes portal context,
2. whether enrichment should be part of the intake-to-portal path and where it should run,
3. how to handle meeting transcripts and other listening context loaders without creating another side architecture.

The goal is not just correctness at the API boundary. The goal is confidence that the portal a prospect sees is grounded, personalized, and traceable back to real inputs.

## 2. Working Decision

### 2.1 Yes, we need data enrichment, but it should be executed by `n8n`, not inline in the app

Use a two-layer model:

- deterministic normalization is required before portal creation
- `n8n` enrichment is optional, asynchronous, and additive

The portal should be created from raw intake plus deterministic mapping even if all enrichment is down.

### 2.2 Meeting transcripts should stay first-class canonical observations

Do not create a separate transcript-only architecture.

Keep:

- intake form -> `seedData`
- transcript and other listening events -> canonical observation/loaders
- portal projection -> one engine-owned state path

### 2.3 Other listening context should follow the same loader contract

After `meeting_transcript`, add other sources as context loaders, not bespoke one-off integrations.

Priority order:

1. `meeting_transcript`
2. `signature_status`
3. `account_activity`
4. `inventory_snapshot`
5. `crm_company_profile`
6. `email_thread`

## 3. Current Baseline

Today the corporate workflow already has the right seams:

- room creation accepts `templateRef` and `seedData` in [src/app/api/automation/v1/rooms/route.ts](../src/app/api/automation/v1/rooms/route.ts)
- Hospitality room hydration builds stage widgets from `seedData` in [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
- templates already carry `enrichmentSources`, `listenerConfig`, and `automationConfig` in [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)
- Composio meeting webhooks now route into canonical observations in [src/app/api/webhooks/composio/route.ts](../src/app/api/webhooks/composio/route.ts)

That is enough to define a real test plan now.

## 4. Canonical Intake Context Model

The intake path should produce one canonical context object for portal hydration.

Recommended shape:

```ts
type HospitalityIntakeContext = {
  templateRef: string;
  intakeSubmission: {
    source: "tally" | "hosted_form" | "manual";
    submittedAt: string;
    externalSubmissionId?: string | null;
    rawPayload: Record<string, unknown>;
  };
  seedData: Record<string, unknown>;
  normalized: {
    clientName?: string | null;
    contactName?: string | null;
    contactEmail?: string | null;
    primaryMarket?: string | null;
    markets?: string[];
    volumeBand?: string | null;
    budgetBand?: string | null;
    timelineBand?: string | null;
  };
  enrichments: {
    deterministic: Record<string, unknown>;
    n8n: Array<{
      kind: string;
      orchestrator: "n8n";
      workflowKey: string;
      status: "pending" | "completed" | "failed";
      confidence?: number | null;
      output?: Record<string, unknown>;
      executionId?: string | null;
      completedAt?: string | null;
    }>;
  };
  provenance: Array<{
    field: string;
    source: string;
    confidence?: number | null;
  }>;
};
```

Rules:

- `seedData` is the minimum room-creation contract
- `normalized` is deterministic cleanup for display and routing
- `enrichments.n8n` never overwrites raw intake silently
- derived fields must preserve provenance

## 5. What To Test

### 5.1 Unit tests

Add focused unit coverage for deterministic data shaping:

- `buildSeedDataFields()` in [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
- `buildHospitalityPortalState()` in [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
- template fallback and draft normalization in [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
- canonical observation creation in [src/lib/live-deal-room/commands/create-observation.ts](../src/lib/live-deal-room/commands/create-observation.ts)
- Composio meeting payload normalization in [src/app/api/webhooks/composio/route.ts](../src/app/api/webhooks/composio/route.ts)

Recommended files:

- `tests/unit/hospitality-automation-room.test.ts`
- `tests/unit/hospitality-intake-context.test.ts`
- `tests/unit/composio-meeting-normalization.test.ts`

### 5.2 API route tests

Add route tests for:

- room creation with `templateRef` + `seedData`
- Hospitality portal creation via authenticated workspace route
- observation creation via machine API
- Composio webhook canonical meeting ingestion

Recommended files:

- `tests/api/automation-rooms-hospitality.route.test.ts`
- `tests/api/hospitality-portals.route.test.ts`
- `tests/api/automation-room-observations.route.test.ts`
- `tests/api/composio-webhook.route.test.ts`

### 5.3 End-to-end tests

Add one true corporate happy-path E2E and a few narrow E2E checks:

- intake submission creates room and renders portal
- transcript arrival updates room context
- proposal generation path stays intact after transcript processing
- duplicate webhook does not create duplicate observation state

Recommended file:

- `tests/e2e/hospitality-corporate-intake-to-portal.spec.ts`

### 5.4 Golden fixture tests for AI and transcript context

Store realistic fixtures and snapshot the structured outputs for:

- rich corporate intake
- sparse intake
- malformed intake with partial recovery
- rich transcript with action items and decisions
- transcript with almost no usable content
- multi-stakeholder enterprise transcript

Recommended fixture directory:

- `tests/fixtures/hospitality/intake/`
- `tests/fixtures/hospitality/transcripts/`

## 6. Test Matrix

### 6.1 Intake form data cases

Minimum matrix:

- happy-path corporate form with all fields present
- sparse form with only company, email, market, and free-text notes
- multi-market form with Toronto + Miami
- malformed numeric inputs such as `15+/year` or `$3-6k`
- duplicate submission replay
- same company with different contact
- same contact with updated needs

Assertions:

- portal creates successfully
- expected fields appear in request-summary widgets
- stage preview matches template
- no required field is hallucinated
- provenance is preserved for derived display fields

### 6.2 Transcript and listening cases

Minimum matrix:

- meeting transcript with clear summary/action items
- meeting summary without transcript text
- transcript with repeated speaker noise
- transcript webhook replay
- transcript for room without consent/source
- signature-status event after agreement stage
- account-activity event after signed stage

Assertions:

- canonical observation is written once
- room projection updates correctly
- inline automation delivery can run without breaking room state
- unsupported loader states fail closed and do not corrupt the room

## 7. Enrichment Strategy

### 7.1 What `n8n`-orchestrated enrichment should do

`n8n` enrichment is useful for:

- concise request-summary copy
- inferred urgency and buying posture
- recommended next-step wording
- market and portfolio framing language
- transcript summarization and action-item extraction
- light company profile synthesis when external data exists

### 7.2 What enrichment should not own

Enrichment should not be the source of truth for:

- company identity
- contact identity
- legal/commercial terms
- budget numbers
- pricing
- available inventory
- signature completion

Those must stay deterministic or externally sourced.

### 7.3 Recommendation

Use `n8n` enrichment only after room creation for V1.

Order of operations:

1. accept raw intake
2. run deterministic normalization
3. create room and hydrate portal immediately
4. queue async `n8n` enrichment
5. patch portal summary blocks or operator-facing notes when AI succeeds

This keeps response time fast and avoids making the user wait on model calls.

## 8. Deterministic Enrichment To Add Before AI

Before any model call, add cheap deterministic transforms:

- market normalization
- budget-band normalization
- volume-band normalization
- timeline-band normalization
- contact and company cleanup
- primary-market selection
- stage/owner routing hints

These can cover a large part of the “better push to portal” problem without introducing model variance.

## 9. Loader Model For Listening Context

Define a generic loader concept:

```ts
type HospitalityContextLoader = {
  sourceKind:
    | "intake_form"
    | "meeting_transcript"
    | "signature_status"
    | "account_activity"
    | "inventory_snapshot"
    | "crm_company_profile"
    | "email_thread";
  provider: string;
  externalId?: string | null;
  occurredAt: string;
  content: Record<string, unknown>;
  provenance: Record<string, unknown>;
};
```

Design rules:

- each loader writes canonical content, not bespoke UI state
- projection logic decides how loader output affects portal state
- each loader is idempotent
- each loader records provenance and timestamps
- each loader can be replayed from fixtures

## 10. Recommended Loader Rollout

### Phase A: finish intake + transcript reliability

- `intake_form`
- `meeting_transcript`

### Phase B: commercial state loaders

- `signature_status`
- `inventory_snapshot`

### Phase C: account-hub loaders

- `account_activity`
- `email_thread`
- `crm_company_profile`

## 11. Concrete Test Backlog

### P0

- room creation from `templateRef` + `seedData`
- deterministic seed-data-to-widget mapping
- Composio meeting webhook canonical ingest
- duplicate webhook/idempotency coverage
- transcript with no usable text degrades to summary-only

### P1

- `n8n` enrichment output contract tests
- enrichment failure does not block room creation
- signature-status loader contract tests
- account-activity loader contract tests

### P2

- multi-persona fixture coverage for owner and investor
- replay suite for historical webhook payloads
- E2E visual assertions for portfolio preview updates

## 12. Proposed Test File Layout

```text
tests/
  unit/
    hospitality-automation-room.test.ts
    hospitality-intake-context.test.ts
    composio-meeting-normalization.test.ts
  api/
    automation-rooms-hospitality.route.test.ts
    hospitality-portals.route.test.ts
    automation-room-observations.route.test.ts
    composio-webhook.route.test.ts
  e2e/
    hospitality-corporate-intake-to-portal.spec.ts
  fixtures/
    hospitality/
      intake/
      transcripts/
      account-activity/
      signature-status/
```

## 13. Acceptance Criteria

This plan is successful when:

- any valid intake form can create a portal without `n8n` enrichment
- the first portal view is materially useful from deterministic data alone
- `n8n` enrichment improves the portal but never blocks it
- transcript ingestion updates the same room truth model as intake-created state
- new listening sources can be added as loaders without inventing new runtime paths
- there is fixture-backed test coverage for the core corporate workflow

## 14. Bottom Line

Yes, Hospitality should use enrichment for a stronger first portal impression, but it should run through `n8n` as an async enhancement layer.

The minimum reliable architecture is:

- intake form -> deterministic normalized `seedData`
- room creation -> immediate portal hydration
- transcripts and other listening events -> canonical context loaders
- `n8n` -> optional summarization, prioritization, language refinement, and external enrichment orchestration

That is the cleanest way to get a fast, believable portal experience without making the workflow fragile.
