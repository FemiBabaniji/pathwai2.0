# Fleet Blueprint SQL Migration Spec

Status: Draft  
Owner: Data Platform + Product Engineering  
Last Updated: 2026-04-16

This document represents the deferred V2 control-plane migration plan.

For the actual next V1 migrations in this repo, use:

- [LIVE_DEAL_ROOM_V1_SQL_MIGRATION_SPEC.md](./LIVE_DEAL_ROOM_V1_SQL_MIGRATION_SPEC.md)

This document turns the production RFC into an ordered SQL migration plan for this repo.

Primary reference: [FLEET_BLUEPRINT_PRODUCTION_RFC.md](./FLEET_BLUEPRINT_PRODUCTION_RFC.md)

Companion references:

- [FLEET_BLUEPRINT_ADDENDUM_C_RESOLVER_MANIFEST.md](./FLEET_BLUEPRINT_ADDENDUM_C_RESOLVER_MANIFEST.md)
- [FLEET_BLUEPRINT_OVERRIDE_POLICY_AND_AUTHORITY_MODE.md](./FLEET_BLUEPRINT_OVERRIDE_POLICY_AND_AUTHORITY_MODE.md)
- [FLEET_BLUEPRINT_WORKER_RUNTIME_ADR.md](./FLEET_BLUEPRINT_WORKER_RUNTIME_ADR.md)

## 1. Scope

This spec defines:

- ordered migration files after `043_multi_tenant_portal_foundation.sql`
- new enums, tables, constraints, and indexes
- temporary cutover helpers needed for dual-write and staged adoption
- row-level security expectations
- backfill strategy from current `fleets`, `engagements`, `render_templates`, and `portal_state`

This spec does not include full copy-paste SQL for every object, but it is concrete enough to implement the migrations directly.

## 2. Current Authority Being Replaced

The current repo still stores authority in the wrong places for mass proliferation:

- `render_templates` is user-creatable and user-owned
- `fleets` is metadata only
- `engagements.portal_state` is the live draft and publish authority
- `engagements.fleet_id` links rooms to a fleet, but there is no blueprint version lineage

Migration must preserve current reads while moving authority to blueprint/adoption/snapshot tables.

## 3. Migration Series

Recommended migration sequence:

| Migration | File | Goal |
|---|---|---|
| `044` | `044_platform_templates_and_blueprints.sql` | add admin template and tenant blueprint foundation |
| `045` | `045_blueprint_versions_and_rollouts.sql` | add immutable versions, rollout jobs, rollout items |
| `046` | `046_room_adoptions_overlays_and_snapshots.sql` | add room adoption, overlay, snapshot, resolver trace |
| `047` | `047_blueprint_rls_and_indexes.sql` | add RLS policies, helper functions, partial indexes |
| `048` | `048_blueprint_authority_governance_and_backfill.sql` | add authority transition audit, seed rows, enable staged cutover |
| `049` | `049_blueprint_cutover_cleanup.sql` | disable legacy writes, remove temporary migration helpers |

Rule:

- `044` to `047` must be safe on an empty database and on a live upgraded database.
- `048` must be rerunnable.
- `049` must not run until fleet-level cutover metrics show readiness.

## 4. Shared Design Decisions

### 4.1 IDs

- Use `uuid` primary keys everywhere.
- Reuse existing `tenant_id`, `fleet_id`, and `engagement_id` keys where possible.

### 4.2 JSON Authority

- Store blueprint and overlay payloads in `jsonb`.
- Every blueprint payload must include `schemaVersion`.
- Add `check (jsonb_typeof(payload_json) = 'object')` on every JSON payload column that stores an object.

### 4.3 Hashes

- Store `content_hash` on immutable versions and snapshots.
- Hash must be computed from canonicalized JSON, not stringified unsorted JSON.

### 4.4 Temporary Cutover Helper

Add a temporary authority field on `fleet_blueprints`:

| Column | Type | Default | Purpose |
|---|---|---|---|
| `authority_mode` | enum | `legacy_room` | indicates whether writes still go to `engagements.portal_state`, dual-write, or blueprint authority |

Values:

- `legacy_room`
- `dual_write`
- `blueprint`

This field is operationally useful during migration and may be retained after cutover for visibility.

## 5. Enums

Create these enums in `044` and `045`.

| Enum | Values |
|---|---|
| `platform_template_status` | `draft`, `published`, `deprecated`, `archived` |
| `fleet_blueprint_status` | `draft`, `published`, `archived` |
| `fleet_blueprint_authority_mode` | `legacy_room`, `dual_write`, `blueprint` |
| `draft_validation_state` | `unknown`, `valid`, `warning`, `invalid` |
| `fleet_rollout_status` | `draft`, `queued`, `running`, `completed`, `completed_with_failures`, `failed`, `cancelled` |
| `fleet_rollout_mode` | `dry_run`, `apply`, `forward_rollback` |
| `fleet_rollout_item_status` | `pending`, `running`, `succeeded`, `failed`, `blocked`, `skipped`, `dead_lettered` |
| `engagement_adoption_state` | `in_sync`, `pending_update`, `drifted`, `blocked`, `archived` |
| `overlay_state` | `clean`, `has_overrides`, `conflicted`, `migration_required` |
| `published_snapshot_status` | `building`, `ready`, `failed`, `superseded` |
| `binding_fallback_strategy` | `empty`, `warning`, `block`, `literal` |
| `evidence_required_state` | `required`, `optional`, `recommended` |
| `evidence_publish_effect` | `none`, `warning`, `block` |
| `resolution_run_status` | `running`, `ready`, `failed` |
| `outbox_status` | `pending`, `dispatched`, `failed` |

## 6. Migration 044: Platform Templates And Tenant Blueprints

Create:

- `platform_templates`
- `platform_template_versions`
- `fleet_blueprints`
- `fleet_blueprint_drafts`

### 6.1 `platform_templates`

Key constraints:

- unique `slug`
- `current_version_id` nullable until first publish
- `created_by` references the platform admin user

Indexes:

- unique `(slug)`
- `(status, updated_at desc)`

### 6.2 `platform_template_versions`

Key constraints:

- unique `(template_id, version_number)`
- immutable after publish

Indexes:

- `(template_id, version_number desc)`
- `(template_id, status)`
- optional `gin (payload_json jsonb_path_ops)` only if version diff/search requires it

### 6.3 `fleet_blueprints`

Key constraints:

- unique `(tenant_id, fleet_id)` in v1
- `source_template_id` and `source_template_version_id` nullable for system-seeded or legacy fleets
- `authority_mode` defaults to `legacy_room`

Indexes:

- unique `(tenant_id, fleet_id)`
- `(tenant_id, status, updated_at desc)`
- `(tenant_id, authority_mode, updated_at desc)`

### 6.4 `fleet_blueprint_drafts`

Key constraints:

- unique `(blueprint_id)`
- `draft_version` starts at `1`
- `validation_summary_json` defaults to `'{}'::jsonb`

Indexes:

- unique `(blueprint_id)`
- `(edit_lease_owner_id, edit_lease_expires_at)`

## 7. Migration 045: Blueprint Versions, Bindings, Evidence, Rollouts

Create:

- `fleet_blueprint_versions`
- `blueprint_data_bindings`
- `blueprint_evidence_rules`
- `fleet_rollouts`
- `fleet_rollout_items`

### 7.1 `fleet_blueprint_versions`

Key constraints:

- unique `(blueprint_id, version_number)`
- immutable row after insert
- `content_hash` required

Indexes:

- `(blueprint_id, version_number desc)`
- `(blueprint_id, published_at desc)`

### 7.2 `blueprint_data_bindings`

Key constraints:

- unique `(blueprint_version_id, binding_key)`

Indexes:

- `(blueprint_version_id, required_for_publish desc)`
- `(source_kind, source_path)`

### 7.3 `blueprint_evidence_rules`

Key constraints:

- unique `(blueprint_version_id, rule_key)`

Indexes:

- `(blueprint_version_id, publish_effect)`
- `(section_key)`

### 7.4 `fleet_rollouts`

Key constraints:

- one row per requested rollout
- at most one active rollout per blueprint

Required partial unique index:

```sql
create unique index fleet_rollouts_one_active_per_blueprint
on fleet_rollouts (blueprint_id)
where status in ('queued', 'running');
```

Other indexes:

- `(tenant_id, status, queued_at desc)`
- `(blueprint_version_id, created_at desc)`

### 7.5 `fleet_rollout_items`

Key constraints:

- unique `idempotency_key`
- `attempt_count` defaults to `0`

Indexes:

- `(rollout_id, status)`
- `(tenant_id, status, started_at asc)`
- `(engagement_id, completed_at desc)`

Recommended check constraints:

- `attempt_count >= 0`
- `failure_detail_json is null or jsonb_typeof(failure_detail_json) = 'object'`

## 8. Migration 046: Room Adoptions, Overlays, Snapshots, Resolver, Audit

Create:

- `engagement_blueprint_adoptions`
- `engagement_portal_overlays`
- `published_portal_snapshots`
- `data_resolution_runs`
- `portal_audit_events`
- `outbox_events`

### 8.1 `engagement_blueprint_adoptions`

Key constraints:

- unique `(engagement_id)`
- current room must point to exactly one active blueprint version after cutover

Indexes:

- unique `(engagement_id)`
- `(tenant_id, blueprint_id, state)`
- `(blueprint_version_id, updated_at desc)`

### 8.2 `engagement_portal_overlays`

Key constraints:

- unique `(engagement_id, blueprint_version_id)`
- overlay must target the currently adopted version once a room is in `blueprint` authority mode

Indexes:

- `(tenant_id, engagement_id, updated_at desc)`
- `(state, updated_at desc)`

### 8.3 `published_portal_snapshots`

Key constraints:

- unique `(engagement_id, snapshot_version)`
- only one current `ready` snapshot per engagement

Required partial unique index:

```sql
create unique index published_portal_snapshots_one_current_ready
on published_portal_snapshots (engagement_id)
where status = 'ready';
```

Indexes:

- `(tenant_id, engagement_id, created_at desc)`
- `(blueprint_version_id, created_at desc)`
- `(built_by_rollout_item_id)`

### 8.4 `data_resolution_runs`

Required columns:

- `resolution_manifest_json`
- `manifest_hash`
- `resolver_version`

Indexes:

- `(engagement_id, created_at desc)`
- `(tenant_id, status, created_at desc)`
- `(snapshot_id)`
- `(engagement_id, manifest_hash)`

### 8.5 `portal_audit_events`

Implementation choice:

- use a single append-only table in dev
- partition by month in prod once volume justifies it

Indexes:

- `(tenant_id, created_at desc)`
- `(entity_type, entity_id, created_at desc)`
- `(event_type, created_at desc)`

### 8.6 `outbox_events`

Indexes:

- `(status, created_at asc)`
- `(tenant_id, event_type, created_at desc)`

## 9. Migration 047: RLS, Helper Functions, And Policy Lockdown

Add helper SQL functions:

- `is_platform_admin(p_user_id uuid) returns boolean`
- `can_access_tenant(p_tenant_id uuid, p_user_id uuid) returns boolean`
- `tenant_role_for(p_tenant_id uuid, p_user_id uuid) returns text`
- `can_transition_blueprint_authority_mode(p_blueprint_id uuid, p_to_mode text, p_user_id uuid) returns boolean`

RLS expectations:

| Table Group | Read | Write |
|---|---|---|
| `platform_templates`, `platform_template_versions` | platform admins, tenant server routes | platform admins only |
| tenant blueprint tables | tenant members by `tenant_id` | owner/admin/editor depending on route |
| rollout tables | tenant members by `tenant_id` | owner/admin/editor, with approve/cancel limited to owner/admin |
| audit and outbox | service role and tenant server routes only | service role and server routes only |
| published snapshots | no direct public table access | service role only |

Policy rule:

- direct browser reads should not hit blueprint tables with service-role semantics
- public portal rendering must read through a server route, not direct PostgREST access

## 10. Migration 048: Authority Governance, Backfill, And Dual-Write

This migration is data-movement plus helper SQL, not just DDL.

Create:

- `fleet_blueprint_authority_transitions`

Indexes:

- `(tenant_id, blueprint_id, created_at desc)`
- `(to_mode, created_at desc)`

### 10.1 Render Template Backfill

Do not automatically treat every `render_templates` row as a platform template.

Backfill policy:

- candidate rows with `visibility = 'public'` become review candidates
- platform admins curate which candidates are promoted into `platform_templates`
- private user templates do not become platform templates automatically

### 10.2 Fleet Blueprint Seed Rows

For every existing `fleets` row:

- create one `fleet_blueprints` row
- set `authority_mode = 'legacy_room'`
- leave `current_published_version_id` null until a real blueprint version exists

### 10.3 Engagement Adoption Backfill

Do not synthesize room adoption for every engagement immediately.

Backfill policy:

- only create `engagement_blueprint_adoptions` when the fleet has a published blueprint version
- until then, the engagement remains legacy-room managed

This avoids inventing fake lineage from inconsistent room states.

### 10.4 Compatibility Snapshots

For fleets explicitly selected for cutover:

- build a seed blueprint version from an approved placeholder room or admin-curated seed
- create adoption rows for target engagements
- create first `published_portal_snapshots` from resolved blueprint plus optional overlay
- mark blueprint `authority_mode = 'dual_write'`

### 10.5 Dual-Write Behavior

During `dual_write`:

- blueprint editor writes draft/version authority tables
- legacy engagement publish route still writes `engagements.portal_state`
- background sync writes a compatibility representation back into `portal_state`

Rule:

- compatibility sync is best effort and observable
- snapshot authority still comes from `published_portal_snapshots`

## 11. Migration 049: Cutover And Cleanup

Run only after:

- target fleets have adoption coverage
- snapshot build success rate is acceptable
- portal editor no longer depends on engagement-backed writes

Changes:

- reject `PATCH` and `POST` writes on `/api/engagements/[id]/portal-state` for `authority_mode = 'blueprint'`
- switch public and preview reads to `published_portal_snapshots`
- optionally make `render_templates` read-only to non-admin users
- optionally drop temporary sync helpers after the final tenant cohort migrates

Do not drop `engagements.portal_state` in the first cleanup migration. Keep it as compatibility/read cache until a later removal cycle.

## 12. Backfill Order

Recommended order:

1. Deploy `044` to `047`.
2. Seed `fleet_blueprints` for all fleets.
3. Curate platform templates from `render_templates`.
4. Select pilot fleets.
5. Create first blueprint version for each pilot fleet from an approved seed room.
6. Build adoptions and snapshots for pilot rooms.
7. Switch pilot fleets to `dual_write`.
8. Validate parity between compatibility `portal_state` and snapshot-backed reads.
9. Switch pilot fleets to `blueprint`.
10. Repeat by cohort.

## 13. Verification Queries

Minimum SQL verification set after migration:

```sql
select count(*) from fleet_blueprints where tenant_id is null;
select blueprint_id, version_number from fleet_blueprint_versions group by 1, 2 having count(*) > 1;
select blueprint_id from fleet_rollouts where status in ('queued', 'running') group by 1 having count(*) > 1;
select engagement_id from published_portal_snapshots where status = 'ready' group by 1 having count(*) > 1;
select engagement_id from engagement_blueprint_adoptions group by 1 having count(*) > 1;
```

And during cutover:

```sql
select authority_mode, count(*) from fleet_blueprints group by 1;
select state, count(*) from engagement_blueprint_adoptions group by 1;
select status, count(*) from fleet_rollout_items group by 1;
select failure_code, count(*) from published_portal_snapshots where status = 'failed' group by 1;
```

## 14. Open SQL Decisions To Confirm Before Implementation

- whether `portal_audit_events` starts partitioned or becomes partitioned in a later migration
- whether `payload_json` stays in Postgres only or eventually moves to object storage with a DB pointer
- whether `authority_mode` remains permanent operational metadata or is removed after global cutover
- whether `render_templates` remains as a legacy archive table or is eventually folded into platform template history
