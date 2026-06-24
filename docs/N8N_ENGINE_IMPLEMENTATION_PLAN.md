# n8n Engine Implementation Plan

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-17

Primary references:

- [N8N_ENGINE_API_AND_EVENT_CONTRACT.md](./N8N_ENGINE_API_AND_EVENT_CONTRACT.md)
- [N8N_ENGINE_CONTRACT_ADDENDA.md](./N8N_ENGINE_CONTRACT_ADDENDA.md)
- [LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md](./LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md)

## 1. Goal

Implement a tenant-scoped automation layer that lets n8n:

- create and inspect rooms
- ingest observations
- fetch signals
- generate and approve documents
- receive engine webhook events

without exposing Composio or dashboard session auth to n8n.

## 2. Design Rules

1. n8n talks only to `/api/automation/v1/*`.
2. Automation routes reuse existing live-deal-room service logic.
3. Engine-owned events remain the source of truth; automation delivery is a projection.
4. Machine auth is tenant-scoped and auditable.
5. Subscription delivery is at-least-once with signatures and idempotent consumers.

## 3. Implementation Phases

## Phase 0: Freeze Boundary

Outcome:

- contract approved before route work begins

Tasks:

- approve the event list in [N8N_ENGINE_API_AND_EVENT_CONTRACT.md](./N8N_ENGINE_API_AND_EVENT_CONTRACT.md)
- approve the clarifications in [N8N_ENGINE_CONTRACT_ADDENDA.md](./N8N_ENGINE_CONTRACT_ADDENDA.md)
- confirm which first workflow is being built in n8n
- confirm first ingestion-owner decisions per source

Acceptance:

- no route implementation starts until the source-ownership table is agreed

## Phase 1: Machine Auth Foundation

Outcome:

- n8n can authenticate as a tenant automation client

Schema:

- `automation_accounts`
- `automation_api_keys`
- `automation_webhook_subscriptions`
- `automation_webhook_deliveries`
- `automation_idempotency_keys`

Key columns:

- `automation_accounts`: `id`, `tenant_id`, `name`, `status`, `created_at`
- `automation_api_keys`: `id`, `automation_account_id`, `key_prefix`, `key_hash`, `scopes`, `last_used_at`, `revoked_at`
- `automation_webhook_subscriptions`: `id`, `tenant_id`, `automation_account_id`, `target_url`, `secret_encrypted`, `events`, `status`, `last_success_at`, `last_error`
- `automation_webhook_deliveries`: `id`, `subscription_id`, `event_id`, `event_type`, `payload_json`, `status`, `attempt_count`, `next_attempt_at`, `last_response_code`, `last_error`
- `automation_idempotency_keys`: `id`, `tenant_id`, `route_key`, `idempotency_key`, `request_hash`, `response_status`, `response_body_json`, `created_at`

Files:

- `supabase/migrations/049_automation_auth_and_webhooks.sql`
- `src/lib/automation-auth.ts`
- `src/lib/automation-idempotency.ts`
- `scripts/issue-automation-key.ts`
- `scripts/automation-auth-smoke.ts`

Acceptance:

- bearer token auth works without browser session
- tokens enforce tenant and scope restrictions
- duplicate idempotency key returns prior response
- CLI issuance path can create a real tenant-scoped automation token and print it once
- smoke harness verifies valid, missing, malformed, and revoked token behavior against `/api/automation/v1/ping`

## Phase 2: Automation Route Namespace

Outcome:

- stable `/api/automation/v1/*` routes exist

Files:

- `src/app/api/automation/v1/rooms/route.ts`
- `src/app/api/automation/v1/rooms/[roomId]/route.ts`
- `src/app/api/automation/v1/rooms/[roomId]/observations/route.ts`
- `src/app/api/automation/v1/rooms/[roomId]/signals/route.ts`
- `src/app/api/automation/v1/rooms/[roomId]/documents/route.ts`
- `src/app/api/automation/v1/rooms/[roomId]/documents/[runId]/route.ts`
- `src/app/api/automation/v1/rooms/[roomId]/documents/[runId]/approve/route.ts`
- `src/app/api/automation/v1/rooms/[roomId]/stage-suggestions/[signalId]/promote/route.ts`

Implementation rule:

- route handlers call shared service functions
- they do not reimplement database logic independently of the existing engagement routes

Service extraction targets:

- engagement creation from `src/app/api/engagements/route.ts`
- observation creation from `src/app/api/engagements/[id]/observations/route.ts`
- signal listing from `src/app/api/engagements/[id]/signals/route.ts`
- document run creation from `src/app/api/engagements/[id]/document-runs/route.ts`
- stage promotion from `src/app/api/engagements/[id]/signals/[signalId]/promote-stage/route.ts`

Recommended service files:

- `src/lib/live-deal-room/commands/create-room.ts`
- `src/lib/live-deal-room/commands/create-observation.ts`
- `src/lib/live-deal-room/queries/get-room-snapshot.ts`
- `src/lib/live-deal-room/queries/list-signals.ts`
- `src/lib/live-deal-room/commands/create-document-run.ts`
- `src/lib/live-deal-room/commands/approve-document-run.ts`
- `src/lib/live-deal-room/commands/promote-stage-suggestion.ts`

Acceptance:

- automation routes return the contract envelope
- all mutating routes require `Idempotency-Key`
- human routes continue to work unchanged

## Phase 3: Event Projection And Subscription Delivery

Outcome:

- internal room events are projected outward to subscribed n8n webhooks

Files:

- `src/app/api/automation/v1/webhook-subscriptions/route.ts`
- `src/app/api/automation/v1/webhook-subscriptions/[subscriptionId]/route.ts`
- `src/lib/automation-events/projector.ts`
- `src/lib/automation-events/dispatcher.ts`
- `src/workers/automation-events.ts`
- `src/app/api/cron/process-automation-events/route.ts`

Implementation rule:

- source of truth remains `engagement_events`
- outward automation events are projected from current engine events plus signal/document state

Required projections:

- `observation_received` -> `room.observation.received`
- `engagement_phase_changed` -> `room.stage.changed`
- `document_generation_queued` -> `room.document.queued`
- `document_generation_completed` -> `room.document.completed`
- `document_generation_approved` -> `room.document.approved`
- `observation_processing_failed` -> `room.processing.failed`
- new signal inserts -> `room.signal.extracted`
- room creation -> `room.created`

Acceptance:

- subscription create, list, patch routes work
- outbound deliveries are signed
- failed deliveries retry and then dead-letter

## Phase 4: Snapshot Route For Workflows

Outcome:

- n8n can branch on a compact room snapshot instead of reconstructing state client-side

Files:

- `src/lib/live-deal-room/queries/get-room-snapshot.ts`
- `src/app/api/automation/v1/rooms/[roomId]/route.ts`

Snapshot contents:

- room metadata
- phase
- portal processing state
- active signal counts
- latest stage suggestion
- most recent document run summary

Acceptance:

- one request gives n8n enough data to branch on room activity
- route does not expose raw operator-only internals unnecessarily

## Phase 5: n8n First Workflow Template

Outcome:

- first real workflow uses the automation contract end-to-end

Recommended first workflow:

- intake form submission
- create room
- send portal email
- wait
- fetch room snapshot
- branch on activity
- generate proposal recap after observation arrives

Artifacts:

- `docs/N8N_FIRST_WORKFLOW_TEMPLATE.md`
- `docs/N8N_EVENT_DRIVEN_WORKFLOW_TEMPLATE.md`
- exported n8n JSON workflow template
- environment setup instructions

Current artifact path:

- `docs/n8n/sarah-form-to-proposal.json`
- `docs/n8n/sarah-engine-events.json`

Acceptance:

- one real workflow executes against staging without manual API calls

## 4. Non-Goals For First Cut

Not part of the first implementation:

- custom n8n node package
- n8n direct Composio usage
- multi-tenant shared event bus
- SSE or websocket streaming to n8n
- cross-room bulk automation endpoints

## 5. Operational Requirements

## 5.1 Security

- machine tokens must be hashed at rest
- webhook secrets must be encrypted at rest
- all deliveries must use HMAC signatures
- automation logs must include tenant, account, route, and idempotency key

## 5.2 Observability

Track:

- automation auth failures
- idempotency hits and conflicts
- outbound event queue depth
- webhook delivery success rate
- delivery p95 latency
- dead-letter counts by event type

Metric suggestions:

- `automation_auth_failures_total{reason,tenant_id}`
- `automation_idempotency_hits_total{route_key,tenant_id}`
- `automation_idempotency_conflicts_total{route_key,tenant_id}`
- `automation_webhook_delivery_attempts_total{event_type,status,tenant_id}`
- `automation_webhook_delivery_latency_ms{event_type,tenant_id}`
- `automation_webhook_dead_letters_total{event_type,tenant_id}`

SLO suggestions:

- webhook delivery success rate over 24h >= `99%`
- webhook delivery p95 latency <= `5s`
- dead-letter rate <= `0.1%` of deliveries

Alert suggestions:

- dead-letter count > `25` in `1h`
- delivery success rate < `95%` in `15m`
- auth failure spike > baseline by `5x`

## 5.3 Replay

First cut requirement:

- failed deliveries can be retried from dead-letter state
- event payloads are stored durably in `automation_webhook_deliveries`

## 5.4 Rollout And Migration

Rollout rules:

1. ship machine auth behind a feature flag first
2. expose one stub automation endpoint to validate auth and scoping
3. issue the first real automation key only in staging
4. validate the first n8n workflow against staging before production issuance
5. enable production automation per tenant, not globally

Team rule:

- `/api/automation/v1/*` is the only supported machine interface
- dashboard routes are not a supported substitute for workflow integrations

## 5.5 Automation-Layer Failure Isolation

The engine must continue to function if the automation layer is degraded.

Explicit requirements:

- dashboard and consultant flows remain functional if automation auth, delivery, or subscription processing fails
- internal room events remain durable even if outbound webhook delivery is down
- failed automation deliveries queue for retry and dead-letter; they do not block core room processing
- automation key revocation must take effect immediately for new requests
- rate limits protect the engine from runaway workflows

## 6. Suggested Sequence

1. Build machine auth and idempotency tables.
2. Extract shared room command/query services from current routes.
3. Ship `/api/automation/v1/rooms`, `/observations`, `/signals`, `/documents`.
4. Ship snapshot route.
5. Ship webhook subscriptions and dispatcher.
6. Build the first n8n workflow template.

## 7. Repo Ownership

Backend route ownership:

- `src/app/api/automation/v1/*`

Shared domain logic ownership:

- `src/lib/live-deal-room/*`
- `src/lib/automation-auth.ts`
- `src/lib/automation-idempotency.ts`
- `src/lib/automation-events/*`

Infra ownership:

- `supabase/migrations/*`
- `src/workers/automation-events.ts`
- `src/app/api/cron/process-automation-events/route.ts`

Docs ownership:

- this plan
- [N8N_ENGINE_API_AND_EVENT_CONTRACT.md](./N8N_ENGINE_API_AND_EVENT_CONTRACT.md)
- first workflow template doc
