# Sarah V1 Automation Implementation Checklist

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-17

Primary references:

- [LIVE_DEAL_ROOM_V1_PRODUCT_PLAN.md](./LIVE_DEAL_ROOM_V1_PRODUCT_PLAN.md)
- [LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md](./LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md)
- [N8N_ENGINE_API_AND_EVENT_CONTRACT.md](./N8N_ENGINE_API_AND_EVENT_CONTRACT.md)
- [N8N_ENGINE_IMPLEMENTATION_PLAN.md](./N8N_ENGINE_IMPLEMENTATION_PLAN.md)
- [N8N_ENGINE_CONTRACT_ADDENDA.md](./N8N_ENGINE_CONTRACT_ADDENDA.md)

## 1. Purpose

This document turns Sarah's end-to-end story into the concrete V1 implementation checklist.

It is not a future-state blueprint document.
It is the current ship checklist for making this journey real:

```text
Sarah submits a form
  -> n8n qualifies the lead
  -> engine creates a room
  -> transcript lands
  -> engine extracts signals
  -> portal updates
  -> document draft is generated
  -> document is approved
  -> engine emits events
  -> n8n reacts
```

## 2. Sarah: Current Truth

| Sarah step | Current state | Notes |
|---|---|---|
| Form submit -> qualify | external to engine | `n8n` can do this already |
| Qualify -> create room | missing | `POST /api/automation/v1/rooms` is not implemented yet |
| Ingest meeting transcript | implemented | `POST /api/automation/v1/rooms/:roomId/observations` exists |
| Extract signals | implemented | live deal room runtime exists |
| Read room snapshot | implemented | `GET /api/automation/v1/rooms/:roomId` exists |
| Generate document | implemented | `POST /api/automation/v1/rooms/:roomId/documents` exists |
| Read document run | implemented | `GET /api/automation/v1/rooms/:roomId/documents/:runId` exists |
| Approve document | implemented | `POST /api/automation/v1/rooms/:roomId/documents/:runId/approve` exists |
| Promote stage suggestion | implemented | `POST /api/automation/v1/rooms/:roomId/stage-suggestions/:signalId/promote` exists |
| Engine pushes events to `n8n` | missing | schema exists, delivery code does not |
| Reference `n8n` workflow | missing | no canonical Sarah workflow artifact yet |

Operationally, Sarah's story is real from "transcript lands" onward.
The missing pieces are the start of the automation loop and the outbound notification loop.

## 3. Exact Order

Ship in this order:

1. Fix observation dedupe to match the contract.
2. Build `POST /api/automation/v1/rooms`.
3. Add automation smoke and route tests.
4. Build webhook subscription and delivery.
5. Publish the reference Sarah `n8n` workflow.

## 4. Phase 1: Dedupe Fix

### Why Sarah cares

If Fathom or another source retries Sarah's meeting webhook, the same transcript must not create duplicate observations, duplicate signals, or duplicate proposals.

### Contract to implement

Per [N8N_ENGINE_CONTRACT_ADDENDA.md](./N8N_ENGINE_CONTRACT_ADDENDA.md):

- if `externalId` is present:
  - fingerprint = `tenantId + roomId + sourceKind + provider + externalId`
- if `externalId` is absent:
  - fingerprint = `tenantId + roomId + sourceKind + provider + normalized_content_hash + occurredAt`
- `observationType` is not part of the first-cut dedupe key when `externalId` is present

### Files to update

- `src/lib/live-deal-room/api.ts`
- `src/app/api/engagements/[id]/observations/route.ts`
- `src/app/api/automation/v1/rooms/[roomId]/observations/route.ts`
- `scripts/live-deal-room-smoke.ts`

### Concrete changes

- Replace the current generic `computeObservationHash(input)` usage with a contract-specific helper.
- Make both the human route and automation route call the same dedupe helper.
- Keep using `raw_observations.raw_content_hash` as the persisted dedupe key.
- Preserve current DB uniqueness rules:
  - unique `(source_id, raw_content_hash)`
  - unique `(source_id, external_id)` when `external_id is not null`

### Acceptance

- Sarah's same meeting webhook can be replayed safely.
- The same provider `externalId` for the same room returns `409 DUPLICATE_OBSERVATION`.
- The same payload in two different rooms is allowed.
- The human route and automation route produce the same dedupe result.

### Tests

- `same_room_same_external_id_returns_409`
- `same_room_same_content_without_external_id_returns_409`
- `different_room_same_external_id_is_allowed`
- `different_tenant_same_external_id_is_allowed`
- `automation_and_human_routes_hash_the_same_way`

## 5. Phase 2: Create Room

### Why Sarah cares

This is Sarah's missing "Minute 0 -> Minute 1" step.
Without it, a human still has to create her room in the dashboard.

### Endpoint

`POST /api/automation/v1/rooms`

### Required auth and idempotency

- scope: `rooms:write`
- header: `Authorization: Bearer ...`
- header: `Idempotency-Key: ...`

### Response contract

Return:

- `room.id`
- `room.slug`
- `room.name`
- `room.phase`
- `room.portalUrl`
- `client.id`
- `client.name`

### Files to add

- `src/app/api/automation/v1/rooms/route.ts`
- `src/lib/live-deal-room/commands/create-room.ts`

### Files to update

- `src/app/api/engagements/route.ts`
- `src/lib/automation-idempotency.ts`
- `src/lib/live-deal-room/api.ts`

### Implementation rule

Do not fork room-creation logic.
Extract shared service logic from `POST /api/engagements` and let the automation route call the same command path.

### Concrete implementation choices

- Validate request shape against the automation contract.
- Support `initialPhase` with the current engagement phase set:
  - `intake`
  - `qualification`
  - `proposal`
  - `negotiation`
  - `signed`
  - `delivery`
  - `completed`
  - `archived`
- Support custom `rooms` or default to the current engagement room defaults.
- Preserve automation metadata in a V1-safe location:
  - recommended: `engagements.portal_state.automation.metadata`
- Store `client.externalRef` in that metadata for V1.
- Do not block the first cut on first-class CRM client-reference storage.
- If no existing client is supplied, create or reuse a client by tenant + normalized client name/slug.
- Record internal `engagement_created` with `source: "automation"`.
- Return `portalUrl` from the engagement slug.

### Sarah acceptance

After qualification, `n8n` can call the engine and receive a real room URL for Sarah without dashboard intervention.

### Tests

- `create_room_returns_room_and_client_payload`
- `create_room_replay_returns_same_response`
- `create_room_same_idempotency_key_different_payload_returns_409`
- `create_room_requires_rooms_write_scope`
- `create_room_is_tenant_scoped`
- `create_room_defaults_rooms_when_rooms_missing`
- `create_room_persists_flat_metadata_only`
- `create_room_rejects_nested_metadata`
- `create_room_records_engagement_created_event`

## 6. Phase 3: Smoke Tests

### Why Sarah cares

This is what turns "Sarah worked once" into "Sarah is a supported path."

### Goal

Add a minimum automation test suite before webhook complexity lands.

### Files to add

- `tests/api/automation-ping.route.test.ts`
- `tests/api/automation-rooms.route.test.ts`
- `tests/api/automation-observations.route.test.ts`
- `tests/api/automation-signals.route.test.ts`
- `tests/api/automation-documents.route.test.ts`
- `tests/api/automation-stage-promotion.route.test.ts`

### Files to update

- `scripts/automation-auth-smoke.ts`
- `scripts/live-deal-room-smoke.ts`

### Minimum route coverage

- `GET /api/automation/v1/ping`
- `POST /api/automation/v1/rooms`
- `GET /api/automation/v1/rooms/:roomId`
- `POST /api/automation/v1/rooms/:roomId/observations`
- `GET /api/automation/v1/rooms/:roomId/signals`
- `POST /api/automation/v1/rooms/:roomId/documents`
- `GET /api/automation/v1/rooms/:roomId/documents/:runId`
- `POST /api/automation/v1/rooms/:roomId/documents/:runId/approve`
- `POST /api/automation/v1/rooms/:roomId/stage-suggestions/:signalId/promote`

### Minimum behavior coverage

- auth failures
- missing scope failures
- cross-tenant room access denial
- idempotent replay
- idempotency conflict
- consent required
- source not active
- duplicate observation
- document approval only from completed state
- automation stage promotion gate requires `automation.allowStagePromotion = true`

### Sarah smoke

Add one happy-path smoke flow:

1. create Sarah's room
2. seed observation source and consent
3. ingest transcript
4. run runtime
5. assert signals exist
6. read snapshot
7. create document run
8. approve document run
9. promote stage suggestion when room automation flag is enabled

## 7. Phase 4: Webhook Delivery

### Why Sarah cares

Once Sarah's proposal is ready, the engine should tell `n8n`.
`n8n` should not have to poll forever to discover that state change.

### Endpoints to add

- `POST /api/automation/v1/webhook-subscriptions`
- `PATCH /api/automation/v1/webhook-subscriptions/:subscriptionId`
- `GET /api/automation/v1/webhook-subscriptions`

### Runtime files to add

- `src/lib/automation-events/projector.ts`
- `src/lib/automation-events/dispatcher.ts`
- `src/workers/automation-events.ts`
- `src/app/api/cron/process-automation-events/route.ts`
- `src/app/api/automation/v1/webhook-subscriptions/route.ts`
- `src/app/api/automation/v1/webhook-subscriptions/[subscriptionId]/route.ts`

### External event names

- `room.created`
- `room.observation.received`
- `room.signal.extracted`
- `room.stage.changed`
- `room.document.queued`
- `room.document.completed`
- `room.document.approved`
- `room.processing.failed`

### Internal to external mapping

| Internal engine event | External event | Sarah usage |
|---|---|---|
| `engagement_created` | `room.created` | send Sarah the room link |
| `observation_received` | `room.observation.received` | audit and workflow wake-up |
| `signal_extracted` or per-signal projection | `room.signal.extracted` | CRM update, Slack notification, branch workflow |
| `engagement_phase_changed` | `room.stage.changed` | update CRM deal stage |
| `document_generation_queued` | `room.document.queued` | monitor long-running generation |
| `document_generation_completed` | `room.document.completed` | ask for approval or notify rep |
| `document_generation_approved` | `room.document.approved` | send proposal to Sarah |
| `observation_processing_failed` | `room.processing.failed` | alert a human |

### Important implementation choice

`roomSequence` must come from `engagement_events.sequence`.

That means the webhook projector should treat `engagement_events` as the sequencing authority.
For `room.signal.extracted`, the cleanest first cut is:

- record one internal `signal_extracted` event per inserted active signal
- use that event's sequence as `roomSequence`

Do not invent a separate room sequence counter for webhook delivery.

### Delivery rules

- signed HTTPS POST
- `eventId`
- `eventType`
- `occurredAt`
- `roomSequence`
- at-least-once delivery
- retries at:
  - immediate
  - 1 minute
  - 5 minutes
  - 15 minutes
  - 60 minutes
- dead-letter after final failure

### Headers

- `X-CoArray-Event-Id`
- `X-CoArray-Event-Type`
- `X-CoArray-Event-Timestamp`
- `X-CoArray-Signature`

### Signature input

```text
<timestamp>.<raw_request_body>
```

### Sarah acceptance

When Sarah's transcript finishes processing or Mike approves her proposal, the engine emits the event and `n8n` can notify Slack, CRM, and email without polling.

### Tests

- `create_subscription_succeeds`
- `list_subscriptions_returns_tenant_only`
- `patch_subscription_rotates_secret_and_status`
- `project_room_created_from_engagement_created`
- `project_room_stage_changed_from_engagement_phase_changed`
- `project_room_document_completed_from_document_generation_completed`
- `project_room_document_approved_from_document_generation_approved`
- `project_room_signal_extracted_with_room_sequence`
- `dispatcher_signs_requests_correctly`
- `dispatcher_marks_2xx_delivered`
- `dispatcher_retries_non_2xx`
- `dispatcher_dead_letters_after_final_attempt`
- `consumer_can_dedupe_by_event_id`

## 8. Phase 5: Reference Sarah Workflow

### Why Sarah cares

This is the proof artifact that the whole flow works, not just the API surface.

### Files to add

- `docs/N8N_FIRST_WORKFLOW_TEMPLATE.md`
- `docs/n8n/sarah-form-to-proposal.json`

### Workflow shape

1. website form webhook enters `n8n`
2. enrich and qualify Sarah
3. `POST /api/automation/v1/rooms`
4. email Sarah the room link
5. wait for room events
6. on `room.signal.extracted`:
   - update CRM
   - notify rep
7. on `room.document.completed`:
   - create human approval step
8. on `room.document.approved`:
   - send proposal email
9. on `room.stage.changed`:
   - update CRM stage

### First-cut fallback

If webhook delivery is not live yet, document the polling fallback explicitly:

1. create room
2. sleep
3. `GET /api/automation/v1/rooms/:roomId`
4. branch on snapshot

Do not present polling as the final architecture.
It is only the temporary bridge.

### Acceptance

- the repo contains one canonical Sarah workflow
- the workflow uses the real automation API
- the workflow can be imported into `n8n`
- the markdown explains required credentials, scopes, and idempotency keys

## 9. Exact Sarah End-to-End Acceptance Flow

Sarah is fully supported when this sequence works without manual room creation and without blind polling:

1. Sarah submits a demo form.
2. `n8n` qualifies her.
3. `n8n` calls `POST /api/automation/v1/rooms`.
4. Sarah's room URL is returned immediately.
5. Sarah receives the portal link.
6. A meeting transcript lands through the engine-owned ingest path.
7. The engine records `room.observation.received`.
8. The runtime extracts signals.
9. The engine emits one or more `room.signal.extracted` events.
10. `n8n` updates CRM and notifies Mike.
11. `n8n` or a human calls `POST /api/automation/v1/rooms/:roomId/documents`.
12. The engine emits `room.document.completed`.
13. Approval happens.
14. The engine emits `room.document.approved`.
15. `n8n` sends the proposal to Sarah.
16. If stage promotion is approved, the engine emits `room.stage.changed`.

## 10. Not On Sarah's Critical Path

Do not block this checklist on:

- fleet blueprint V2 work
- multi-source ingestion beyond meetings
- full evidence -> candidate -> canonical workflow model
- client comment threads
- contract generation
- customer-success handoff rooms
- dashboard-wide reporting

Those matter later.
They are not required to make Sarah real in V1.
