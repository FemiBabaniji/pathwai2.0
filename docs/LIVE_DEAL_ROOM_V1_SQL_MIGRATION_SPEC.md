# Live Deal Room V1 SQL Migration Spec

Status: Draft  
Owner: Data Platform + Product Engineering  
Last Updated: 2026-04-16

Primary references:

- [LIVE_DEAL_ROOM_V1_PRODUCT_PLAN.md](./LIVE_DEAL_ROOM_V1_PRODUCT_PLAN.md)
- [LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md](./LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md)

## 1. Scope

This is the concrete migration spec for the V1 live deal room ship path.

It covers only the five new V1 tables:

- `consent_grants`
- `engagement_observation_sources`
- `raw_observations`
- `intelligence_signals`
- `document_generation_runs`

It also includes:

- indexes
- check constraints
- RLS rules
- `portal_state` default backfill for the new V1 projection keys

## 2. Actual Migration Sequence

The repo already contains:

- `044_tenant_scoped_slug_uniqueness.sql`

So the actual next V1 migration files should be:

| Migration | File | Goal |
|---|---|---|
| `045` | `045_live_deal_room_observation_foundation.sql` | consent, observation-source, and raw-observation tables |
| `046` | `046_live_deal_room_signals_and_document_runs.sql` | signal log and document generation runs |
| `047` | `047_live_deal_room_rls_and_portal_state_backfill.sql` | RLS, triggers, policies, and room-state backfill |
| `048` | `048_live_deal_room_runtime_claims.sql` | atomic runtime claim/reset functions for observations and document runs |

Rule:

- these are the next actual migration numbers for the repo
- the V2 fleet-control-plane migration numbers in older docs are now deferred placeholders and must be renumbered later

## 3. Design Choices

### 3.1 Text + Check Constraints, Not New Enum Types

For V1, use `text` columns with targeted `check` constraints instead of a large enum set.

Why:

- provider names will change during pilots
- signal taxonomy may change quickly
- product-first V1 needs low-friction schema iteration

Use DB checks only for stable lifecycle states.

### 3.2 Keep Room Authority In `engagements.portal_state`

These migrations do not replace room authority.

They add append-only intelligence and generation records around the existing room model.

### 3.3 Use Existing Timestamp Trigger

Reuse the existing `update_updated_at_column()` trigger function from [`014_consulting_os.sql`](../supabase/migrations/014_consulting_os.sql:355).

Do not create another generic updated-at trigger function.

### 3.4 Runtime Claiming Moves To Postgres In 048

`048_live_deal_room_runtime_claims.sql` adds:

- `claim_live_deal_room_observation`
- `reset_stale_live_deal_room_observations`
- `claim_live_deal_room_document_run`
- `reset_stale_live_deal_room_document_runs`

This lets multiple live-deal-room workers claim work safely without app-side race windows.

## 4. Migration 045: Observation Foundation

Create:

- `consent_grants`
- `engagement_observation_sources`
- `raw_observations`

### 4.1 `consent_grants`

Purpose:

- track room-level permission to ingest and reason over a source

Columns:

| Column | Type | Default | Notes |
|---|---|---|---|
| `id` | uuid PK | `gen_random_uuid()` | |
| `tenant_id` | uuid FK | | references `tenants(id)` |
| `engagement_id` | uuid FK | | references `engagements(id)` |
| `source_kind` | text | | V1 expects `meeting_transcript` |
| `status` | text | `'active'` | `active`, `revoked`, `expired` |
| `granted_by` | uuid nullable | | references `auth.users(id)` |
| `scope_json` | jsonb | `'{}'::jsonb` | provider/channel scope |
| `retention_policy_json` | jsonb | `'{}'::jsonb` | retention/delete metadata |
| `granted_at` | timestamptz | `now()` | |
| `revoked_at` | timestamptz nullable | | |
| `created_at` | timestamptz | `now()` | |
| `updated_at` | timestamptz | `now()` | |

Checks:

- `status in ('active', 'revoked', 'expired')`
- `jsonb_typeof(scope_json) = 'object'`
- `jsonb_typeof(retention_policy_json) = 'object'`

Indexes:

- `consent_grants_tenant_engagement_status_idx` on `(tenant_id, engagement_id, status)`
- `consent_grants_source_kind_status_idx` on `(source_kind, status)`
- partial unique `consent_grants_one_active_per_source_idx` on `(engagement_id, source_kind)` where `status = 'active'`

Triggers:

- `consent_grants_updated_at`

### 4.2 `engagement_observation_sources`

Purpose:

- per-room source connection state

Columns:

| Column | Type | Default | Notes |
|---|---|---|---|
| `id` | uuid PK | `gen_random_uuid()` | |
| `tenant_id` | uuid FK | | references `tenants(id)` |
| `engagement_id` | uuid FK | | references `engagements(id)` |
| `source_kind` | text | | V1 expects `meeting_transcript` |
| `provider` | text | | `zoom`, `fathom`, `gong`, `manual_upload`, etc. |
| `status` | text | `'active'` | `active`, `paused`, `error` |
| `connection_ref` | text nullable | | provider connection ID |
| `config_json` | jsonb | `'{}'::jsonb` | connector config |
| `last_seen_at` | timestamptz nullable | | |
| `last_error` | text nullable | | |
| `created_at` | timestamptz | `now()` | |
| `updated_at` | timestamptz | `now()` | |

Checks:

- `status in ('active', 'paused', 'error')`
- `jsonb_typeof(config_json) = 'object'`

Indexes:

- unique `engagement_observation_sources_engagement_source_key` on `(engagement_id, source_kind)`
- `engagement_observation_sources_tenant_engagement_source_idx` on `(tenant_id, engagement_id, source_kind)`

Triggers:

- `engagement_observation_sources_updated_at`

### 4.3 `raw_observations`

Purpose:

- append-only normalized ingestion log

Columns:

| Column | Type | Default | Notes |
|---|---|---|---|
| `id` | uuid PK | `gen_random_uuid()` | |
| `tenant_id` | uuid FK | | references `tenants(id)` |
| `engagement_id` | uuid FK | | references `engagements(id)` |
| `source_id` | uuid FK | | references `engagement_observation_sources(id)` |
| `consent_grant_id` | uuid FK | | references `consent_grants(id)` |
| `observation_type` | text | | `meeting_transcript`, `meeting_summary` |
| `provider` | text | | |
| `external_id` | text nullable | | provider event ID |
| `occurred_at` | timestamptz | | source event time |
| `received_at` | timestamptz | `now()` | ingest time |
| `raw_content_json` | jsonb | | normalized source payload |
| `redacted_content_json` | jsonb nullable | | optional redacted form for safer downstream use |
| `raw_content_hash` | text | | dedupe key |
| `pii_status` | text | `'unclassified'` | `unclassified`, `contains_pii`, `redacted` |
| `status` | text | `'received'` | `received`, `processing`, `processed`, `failed` |
| `processing_error` | text nullable | | |
| `created_at` | timestamptz | `now()` | |
| `updated_at` | timestamptz | `now()` | |

Checks:

- `observation_type in ('meeting_transcript', 'meeting_summary')`
- `status in ('received', 'processing', 'processed', 'failed')`
- `pii_status in ('unclassified', 'contains_pii', 'redacted')`
- `jsonb_typeof(raw_content_json) = 'object'`
- `redacted_content_json is null or jsonb_typeof(redacted_content_json) = 'object'`

Indexes:

- unique `raw_observations_source_hash_key` on `(source_id, raw_content_hash)`
- partial unique `raw_observations_source_external_id_key` on `(source_id, external_id)` where `external_id is not null`
- `raw_observations_tenant_engagement_occurred_idx` on `(tenant_id, engagement_id, occurred_at desc)`
- `raw_observations_status_received_idx` on `(status, received_at asc)`
- `raw_observations_engagement_created_idx` on `(engagement_id, created_at desc)`

Triggers:

- `raw_observations_updated_at`

## 5. Migration 046: Signals And Document Runs

Create:

- `intelligence_signals`
- `document_generation_runs`

### 5.1 `intelligence_signals`

Purpose:

- citation-backed signal log derived from observations

Columns:

| Column | Type | Default | Notes |
|---|---|---|---|
| `id` | uuid PK | `gen_random_uuid()` | |
| `tenant_id` | uuid FK | | references `tenants(id)` |
| `engagement_id` | uuid FK | | references `engagements(id)` |
| `observation_id` | uuid FK | | references `raw_observations(id)` |
| `signal_type` | text | | `summary`, `action_item`, `decision`, `risk`, `stage_suggestion` in V1 |
| `status` | text | `'active'` | `active`, `superseded`, `dismissed` |
| `confidence` | numeric(4,3) | | check `0 <= confidence <= 1` |
| `title` | text nullable | | |
| `body` | text | | |
| `payload_json` | jsonb | `'{}'::jsonb` | typed fields |
| `citations_json` | jsonb | `'[]'::jsonb` | source refs/snippets |
| `supersedes_signal_id` | uuid nullable | | self-reference |
| `dismissed_by` | uuid nullable | | references `auth.users(id)` |
| `dismissed_at` | timestamptz nullable | | |
| `agent_name` | text | | extractor identity |
| `agent_version` | text | | prompt/runtime version |
| `created_at` | timestamptz | `now()` | |
| `updated_at` | timestamptz | `now()` | |

Checks:

- `status in ('active', 'superseded', 'dismissed')`
- `confidence >= 0 and confidence <= 1`
- `jsonb_typeof(payload_json) = 'object'`
- `jsonb_typeof(citations_json) = 'array'`

Indexes:

- `intelligence_signals_tenant_engagement_type_created_idx` on `(tenant_id, engagement_id, signal_type, created_at desc)`
- `intelligence_signals_engagement_status_created_idx` on `(engagement_id, status, created_at desc)`
- `intelligence_signals_observation_idx` on `(observation_id)`
- partial `intelligence_signals_stage_active_idx` on `(engagement_id, created_at desc)` where `signal_type = 'stage_suggestion' and status = 'active'`

Triggers:

- `intelligence_signals_updated_at`

Rule:

- signal content is immutable after insert
- only lifecycle metadata may change in V1:
  - `status`
  - `supersedes_signal_id`
  - `dismissed_by`
  - `dismissed_at`
  - `updated_at`

### 5.2 `document_generation_runs`

Purpose:

- lifecycle and audit of generated artifacts

Columns:

| Column | Type | Default | Notes |
|---|---|---|---|
| `id` | uuid PK | `gen_random_uuid()` | |
| `tenant_id` | uuid FK | | references `tenants(id)` |
| `engagement_id` | uuid FK | | references `engagements(id)` |
| `requested_by` | uuid FK | | references `auth.users(id)` |
| `recipe_key` | text nullable | | room-level preset key |
| `status` | text | `'queued'` | `queued`, `running`, `completed`, `failed`, `approved`, `rejected` |
| `provider_kind` | text | | `mock`, `webhook`, `mcp` |
| `output_kind` | text | | `proposal`, `memo`, `summary`, `contract` |
| `input_snapshot_json` | jsonb | `'{}'::jsonb` | exact context sent to provider |
| `instructions` | text nullable | | |
| `output_json` | jsonb nullable | | draft output payload |
| `error` | text nullable | | |
| `approved_by` | uuid nullable | | references `auth.users(id)` |
| `approved_at` | timestamptz nullable | | |
| `completed_at` | timestamptz nullable | | |
| `created_at` | timestamptz | `now()` | |
| `updated_at` | timestamptz | `now()` | |

Checks:

- `status in ('queued', 'running', 'completed', 'failed', 'approved', 'rejected')`
- `jsonb_typeof(input_snapshot_json) = 'object'`
- `output_json is null or jsonb_typeof(output_json) = 'object'`

Indexes:

- `document_generation_runs_tenant_engagement_created_idx` on `(tenant_id, engagement_id, created_at desc)`
- `document_generation_runs_status_created_idx` on `(status, created_at asc)`
- `document_generation_runs_engagement_status_idx` on `(engagement_id, status, created_at desc)`

Triggers:

- `document_generation_runs_updated_at`

## 6. Migration 047: RLS And `portal_state` Backfill

This migration should:

- enable RLS on all five tables
- create policies
- attach updated-at triggers
- backfill V1 `portal_state` defaults

### 6.1 RLS Model

Use the existing helpers:

- `public.user_has_tenant_access(tenant_id)`
- `public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor'])`
- `public.user_has_engagement_access(engagement_id)`

Read rule:

- authenticated tenant users with access to the tenant and engagement can read

Write rule:

- owner/admin/editor only
- service role bypass remains available for ingestion and workers

### 6.2 Policy Matrix

| Table | Select | Insert | Update | Delete |
|---|---|---|---|---|
| `consent_grants` | tenant + engagement access | owner/admin/editor | owner/admin/editor | owner/admin only |
| `engagement_observation_sources` | tenant + engagement access | owner/admin/editor | owner/admin/editor | owner/admin/editor |
| `raw_observations` | tenant + engagement access | owner/admin/editor | owner/admin/editor | none in V1 |
| `intelligence_signals` | tenant + engagement access | owner/admin/editor | owner/admin/editor | none in V1 |
| `document_generation_runs` | tenant + engagement access | owner/admin/editor | owner/admin/editor | none in V1 |

Suggested policy predicate pattern:

```sql
using (
  public.user_has_tenant_access(tenant_id)
  and public.user_has_engagement_access(engagement_id)
)
```

Suggested write predicate pattern:

```sql
with check (
  public.user_has_tenant_role(tenant_id, array['owner', 'admin', 'editor'])
)
```

### 6.3 Trigger Attachment

Attach `update_updated_at_column()` to:

- `consent_grants`
- `engagement_observation_sources`
- `raw_observations`
- `intelligence_signals`
- `document_generation_runs`

### 6.4 `portal_state` Backfill

Backfill only the new V1 keys. Do not rewrite existing room content.

Backfill target:

```json
{
  "liveSignals": {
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

Suggested update:

```sql
update engagements
set portal_state = jsonb_set(
  jsonb_set(
    coalesce(portal_state, '{}'::jsonb),
    '{liveSignals}',
    coalesce(
      portal_state->'liveSignals',
      '{
        "processingState":"idle",
        "summarySignalIds":[],
        "riskSignalIds":[],
        "decisionSignalIds":[],
        "actionItemSignalIds":[],
        "latestStageSuggestionSignalId":null
      }'::jsonb
    ),
    true
  ),
  '{documentGeneration}',
  coalesce(
    portal_state->'documentGeneration',
    '{"defaultsByStage":{},"lastRunId":null}'::jsonb
  ),
  true
)
where portal_state is null or jsonb_typeof(portal_state) = 'object';
```

## 7. No Historical Backfill Beyond `portal_state`

Do not backfill:

- `consent_grants`
- `engagement_observation_sources`
- `raw_observations`
- `intelligence_signals`
- `document_generation_runs`

Why:

- V1 intelligence begins from go-live forward
- inventing synthetic historical observations or signals would reduce trust

## 8. Verification Queries

Run after migrations:

```sql
select count(*) from consent_grants where tenant_id is null or engagement_id is null;
select count(*) from engagement_observation_sources where tenant_id is null or engagement_id is null;
select count(*) from raw_observations where raw_content_hash is null or raw_content_hash = '';
select count(*) from intelligence_signals where confidence < 0 or confidence > 1;
select count(*) from document_generation_runs where status not in ('queued','running','completed','failed','approved','rejected');
```

And after first pilot traffic:

```sql
select status, count(*) from raw_observations group by 1;
select signal_type, status, count(*) from intelligence_signals group by 1,2;
select status, count(*) from document_generation_runs group by 1;
select count(*) from raw_observations ro
left join consent_grants cg on cg.id = ro.consent_grant_id
where cg.id is null;
```

## 9. Open V1 SQL Decisions

- whether `raw_content_json` also needs a compressed archival copy in object storage
- whether `document_generation_runs.output_json` is enough or if generated files need a companion asset table in V1
- whether a later V1.1 adds `signal_reviews` instead of overloading signal status updates for dismissal
