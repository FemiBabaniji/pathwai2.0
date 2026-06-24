# Live Deal Room V1 Schema And API Spec

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-16

Primary references:

- [LIVE_DEAL_ROOM_V1_PRODUCT_PLAN.md](./LIVE_DEAL_ROOM_V1_PRODUCT_PLAN.md)
- [PORTAL_DOCUMENT_GENERATOR_5_HOUR_PLAN.md](./PORTAL_DOCUMENT_GENERATOR_5_HOUR_PLAN.md)
- [LIVE_DEAL_ROOM_V1_SQL_MIGRATION_SPEC.md](./LIVE_DEAL_ROOM_V1_SQL_MIGRATION_SPEC.md)
- [N8N_ENGINE_API_AND_EVENT_CONTRACT.md](./N8N_ENGINE_API_AND_EVENT_CONTRACT.md)
- [N8N_ENGINE_CONTRACT_ADDENDA.md](./N8N_ENGINE_CONTRACT_ADDENDA.md)
- [N8N_ENGINE_IMPLEMENTATION_PLAN.md](./N8N_ENGINE_IMPLEMENTATION_PLAN.md)

## 1. Scope

This spec defines the concrete V1 data model and API surface for a room-centric live deal room.

V1 principles:

- `engagements.portal_state` remains authoritative
- observations and signals are append-only
- one source: meeting transcripts
- one generation loop: manual consultant-triggered document generation

Machine-to-machine automation note:

- dashboard routes under `/api/engagements/*` remain human/session routes
- the n8n integration surface should be implemented as `/api/automation/v1/*`
- Composio remains internal to the engine and is not exposed directly to n8n

## 2. Core Tables

### 2.1 `consent_grants`

Purpose:

- prove the system had permission to ingest and reason over a source for a room

Columns:

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `tenant_id` | UUID FK | |
| `engagement_id` | UUID FK | |
| `source_kind` | text | `meeting_transcript` in V1 |
| `status` | text | `active`, `revoked`, `expired` |
| `granted_by` | UUID nullable | user actor when available |
| `scope_json` | jsonb | what source/provider/channel is covered |
| `retention_policy_json` | jsonb | retention and deletion policy |
| `granted_at` | timestamptz | |
| `revoked_at` | timestamptz nullable | |
| `created_at` | timestamptz | |
| `updated_at` | timestamptz | |

Indexes:

- `(tenant_id, engagement_id, status)`
- `(source_kind, status)`

### 2.2 `engagement_observation_sources`

Purpose:

- room-level connector state for the single active source

Columns:

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `tenant_id` | UUID FK | |
| `engagement_id` | UUID FK | |
| `source_kind` | text | `meeting_transcript` |
| `provider` | text | `zoom`, `fathom`, `gong`, `manual_upload` |
| `status` | text | `active`, `paused`, `error` |
| `connection_ref` | text nullable | provider-side ID |
| `config_json` | jsonb | provider-specific config |
| `last_seen_at` | timestamptz nullable | |
| `last_error` | text nullable | |
| `created_at` | timestamptz | |
| `updated_at` | timestamptz | |

Indexes:

- `(tenant_id, engagement_id, source_kind)`
- unique `(engagement_id, source_kind)`

### 2.3 `raw_observations`

Purpose:

- append-only normalized observation log

Columns:

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `tenant_id` | UUID FK | |
| `engagement_id` | UUID FK | |
| `source_id` | UUID FK | `engagement_observation_sources.id` |
| `consent_grant_id` | UUID FK | required authorization chain |
| `observation_type` | text | `meeting_transcript`, `meeting_summary` |
| `provider` | text | |
| `external_id` | text nullable | provider event or transcript ID |
| `occurred_at` | timestamptz | source event time |
| `received_at` | timestamptz | ingestion time |
| `raw_content_json` | jsonb | normalized payload |
| `raw_content_hash` | text | dedupe key |
| `status` | text | `received`, `processing`, `processed`, `failed` |
| `processing_error` | text nullable | |
| `created_at` | timestamptz | |
| `updated_at` | timestamptz | |

Constraints:

- unique `(source_id, raw_content_hash)`

Indexes:

- `(tenant_id, engagement_id, occurred_at desc)`
- `(status, received_at asc)`
- `(external_id)`

### 2.4 `intelligence_signals`

Purpose:

- append-only signal log emitted from observations

Columns:

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `tenant_id` | UUID FK | |
| `engagement_id` | UUID FK | |
| `observation_id` | UUID FK | source observation |
| `signal_type` | text | `summary`, `action_item`, `decision`, `risk`, `stage_suggestion` |
| `status` | text | `active`, `superseded`, `dismissed` |
| `confidence` | numeric | 0 to 1 |
| `title` | text nullable | compact label |
| `body` | text | signal content |
| `payload_json` | jsonb | typed details |
| `citations_json` | jsonb | evidence snippets and source refs |
| `supersedes_signal_id` | UUID nullable | revision lineage |
| `agent_name` | text | extractor identity |
| `agent_version` | text | prompt/runtime version |
| `created_at` | timestamptz | |
| `updated_at` | timestamptz | |

Indexes:

- `(tenant_id, engagement_id, signal_type, created_at desc)`
- `(engagement_id, status, created_at desc)`
- `(observation_id)`

Rules:

- signals are never updated in place
- revisions create new rows
- the current active signal is determined by `status`

### 2.5 `document_generation_runs`

Purpose:

- audit and lifecycle of generated artifacts

Columns:

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `tenant_id` | UUID FK | |
| `engagement_id` | UUID FK | |
| `requested_by` | UUID FK | consultant user |
| `recipe_key` | text nullable | stored preset key from room state |
| `status` | text | `queued`, `running`, `completed`, `failed`, `approved`, `rejected` |
| `provider_kind` | text | `mock`, `webhook`, `mcp` |
| `output_kind` | text | `proposal`, `memo`, `summary`, `contract` |
| `input_snapshot_json` | jsonb | context sent to provider |
| `instructions` | text nullable | custom instructions |
| `output_json` | jsonb nullable | generated draft output |
| `error` | text nullable | |
| `created_at` | timestamptz | |
| `completed_at` | timestamptz nullable | |
| `updated_at` | timestamptz | |

Indexes:

- `(tenant_id, engagement_id, created_at desc)`
- `(status, created_at asc)`

## 3. Existing Tables Reused

Authoritative room state remains in:

- `engagements`
- `engagements.portal_state`

Related existing records reused for context:

- `clients`
- `engagement_rooms`
- `engagement_events`
- `engagement_participants`

## 4. V1 `portal_state` Additions

V1 may extend `engagements.portal_state` with:

```json
{
  "liveSignals": {
    "lastProcessedObservationAt": "2026-04-16T18:00:00Z",
    "processingState": "idle",
    "summarySignalIds": [],
    "riskSignalIds": [],
    "decisionSignalIds": [],
    "actionItemSignalIds": [],
    "latestStageSuggestionSignalId": null
  },
  "documentGeneration": {
    "defaultsByStage": {},
    "lastRunId": null
  }
}
```

Rule:

- `portal_state` stores the projected room view
- append-only truth stays in observations/signals/runs

## 5. Route Families

### 5.0 Consent Grant Routes

#### `GET /api/engagements/[id]/consent-grants`

Purpose:

- list room-level consent grants for supported observation sources

Query params:

- `status`

Auth:

- engagement owner/editor/viewer

#### `POST /api/engagements/[id]/consent-grants`

Purpose:

- create an active consent grant for a room/source

Auth:

- engagement owner/editor

Request body:

```json
{
  "sourceKind": "meeting_transcript",
  "scope": {},
  "retentionPolicy": {}
}
```

#### `POST /api/engagements/[id]/consent-grants/[grantId]/revoke`

Purpose:

- revoke an active consent grant without deleting the audit trail

Auth:

- engagement owner/editor

### 5.1 Observation Source Routes

#### `GET /api/engagements/[id]/observation-sources`

Purpose:

- return room-level source connection state

Auth:

- engagement owner/editor/viewer

#### `PATCH /api/engagements/[id]/observation-sources`

Purpose:

- connect, pause, resume, or update the transcript source

Auth:

- engagement owner/editor

Request body:

```json
{
  "sourceKind": "meeting_transcript",
  "provider": "zoom",
  "status": "active",
  "config": {}
}
```

### 5.2 Observation Routes

#### `GET /api/engagements/[id]/observations`

Purpose:

- list normalized observations for debugging and operator review

Query params:

- `limit`
- `cursor`
- `type`

#### `POST /api/engagements/[id]/observations`

Purpose:

- manual ingest route for normalized observations

V1 use cases:

- connector webhook adapter
- manual transcript upload path

Required body:

```json
{
  "sourceKind": "meeting_transcript",
  "provider": "zoom",
  "occurredAt": "2026-04-16T17:40:00Z",
  "content": {}
}
```

Behavior:

- validate active consent
- dedupe by `raw_content_hash`
- enqueue signal extraction

### 5.3 Signal Routes

#### `GET /api/engagements/[id]/signals`

Purpose:

- list active and historical signals

Query params:

- `limit`
- `cursor`
- `signalType`
- `status`

#### `POST /api/engagements/[id]/signals/[signalId]/dismiss`

Purpose:

- allow consultant to dismiss a bad signal from active projection

Auth:

- engagement owner/editor

Behavior:

- marks signal `dismissed`
- does not delete the row
- triggers room projection refresh

#### `POST /api/engagements/[id]/signals/[signalId]/promote-stage`

Purpose:

- accept a stage suggestion into room state

Behavior:

- stage suggestions are never auto-applied in V1

### 5.4 Document Generation Routes

#### `GET /api/engagements/[id]/document-runs`

Purpose:

- list generation history

#### `POST /api/engagements/[id]/document-runs`

Purpose:

- trigger manual generation

Auth:

- engagement owner/editor

Request body:

```json
{
  "recipeKey": "proposal",
  "providerKind": "mcp",
  "outputKind": "proposal",
  "selectedSignalTypes": ["summary", "decision", "risk", "action_item"],
  "instructions": "Focus on next-step clarity."
}
```

Behavior:

- compile context from room state + active signals + selected room content
- create `document_generation_runs`
- enqueue provider execution

#### `GET /api/engagements/[id]/document-runs/[runId]`

Purpose:

- return one run and output draft

#### `POST /api/engagements/[id]/document-runs/[runId]/approve`

Purpose:

- mark a draft generated artifact approved for downstream delivery

V1 rule:

- approval is tracked
- auto-delivery is out of scope

## 6. Worker Responsibilities

One V1 worker process handles:

- observation processing
- signal extraction
- portal projection refresh
- document generation execution

Runtime entrypoints:

- `src/workers/deal-room-runtime.ts`
- `src/app/api/cron/process-live-deal-room/route.ts`

Local/dev script:

- `npm run worker:deal-room`

Runtime envs:

- `LIVE_DEAL_ROOM_INLINE_RUNTIME=1` to execute the runtime inside request handlers
- `LIVE_DEAL_ROOM_FORCE_FALLBACK_ANALYSIS=1` to force deterministic heuristic signal extraction during smoke tests
- `LIVE_DEAL_ROOM_COMPOSIO_TOOL` as the default Composio tool slug for document execution
- `LIVE_DEAL_ROOM_COMPOSIO_TOOL_PROPOSAL`, `..._MEMO`, `..._SUMMARY`, `..._CONTRACT` for output-specific Composio tool overrides
- `LIVE_DEAL_ROOM_COMPOSIO_INTEGRATION_TYPE` to prefer a specific connected integration when resolving `composioAccountId`
- `LIVE_DEAL_ROOM_DOCUMENT_WEBHOOK_URL` for webhook-backed document execution
- `LIVE_DEAL_ROOM_DOCUMENT_WEBHOOK_SECRET` for bearer auth to the webhook provider
- `LIVE_DEAL_ROOM_DOCUMENT_WEBHOOK_HEADERS` for extra JSON-encoded webhook headers

Verification helpers:

- `npm run test:live-deal-room-smoke` exercises consent, observation source activation, duplicate-observation rejection, concurrent worker claiming, stale-lease recovery, portal-state projection, and document completion
  Requires `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
- `scripts/live-deal-room-verification.sql` provides manual SQL spot checks for counts, latest signals, portal state, duplicate hashes, and stuck work items

## 7. Projection Rules

V1 projection updates `engagements.portal_state` from:

- latest active signals
- current engagement phase
- current document-run summaries

Projection outputs:

- live room summary
- action items panel
- risks panel
- decisions panel
- stage suggestion banner
- processing state banner

## 8. V1 Invariants

1. `engagements.portal_state` remains the live room authority.
2. Every ingested observation must reference an active consent grant.
3. Every signal must reference one source observation.
4. Signals are append-only and revisable, never overwritten.
5. Every visible signal must carry citations.
6. Document runs are draft outputs until explicitly approved.
7. Stage suggestions require consultant confirmation in V1.

## 9. Explicit V1 Deferrals

Not part of this spec:

- blueprint version tables
- rollout jobs
- adoption lineage
- overlay inheritance
- snapshot pinning
- multi-agent coordination
- machine execution runtime
- multi-source ingestion
