# Fleet Blueprint Production RFC

Status: Draft  
Owner: Product + Data Platform  
Last Updated: 2026-04-16

## 1. Purpose

This RFC defines the production architecture for the fleet blueprint system.

It turns the current room-centric portal implementation into a blueprint-centric control plane that supports:

- admin-owned templates
- tenant-owned fleet blueprints
- immutable blueprint versioning
- controlled rollout to many client rooms
- local room overlays
- immutable published client snapshots

This RFC is concrete by design. It specifies:

- schema
- state transitions
- invariants
- failure semantics
- migration plan
- route-by-route ownership

Companion documents:

- [FLEET_BLUEPRINT_ADDENDUM_A_STABLE_ELEMENT_IDENTITY.md](./FLEET_BLUEPRINT_ADDENDUM_A_STABLE_ELEMENT_IDENTITY.md)
- [FLEET_BLUEPRINT_ADDENDUM_B_SCHEMA_EVOLUTION_POLICY.md](./FLEET_BLUEPRINT_ADDENDUM_B_SCHEMA_EVOLUTION_POLICY.md)
- [FLEET_BLUEPRINT_ADDENDUM_C_RESOLVER_MANIFEST.md](./FLEET_BLUEPRINT_ADDENDUM_C_RESOLVER_MANIFEST.md)
- [FLEET_BLUEPRINT_ADDENDUM_D_CLIENT_READ_CONSISTENCY.md](./FLEET_BLUEPRINT_ADDENDUM_D_CLIENT_READ_CONSISTENCY.md)
- [FLEET_BLUEPRINT_ADDENDUM_E_STATE_MACHINE_PRIMITIVE.md](./FLEET_BLUEPRINT_ADDENDUM_E_STATE_MACHINE_PRIMITIVE.md)
- [FLEET_BLUEPRINT_OVERRIDE_POLICY_AND_AUTHORITY_MODE.md](./FLEET_BLUEPRINT_OVERRIDE_POLICY_AND_AUTHORITY_MODE.md)
- [FLEET_BLUEPRINT_WORKER_RUNTIME_ADR.md](./FLEET_BLUEPRINT_WORKER_RUNTIME_ADR.md)

## 2. Current System Reality

The current repo has the right raw ingredients, but the authority boundaries are wrong for production:

- `fleets` is metadata and categorization only, not a blueprint authority object: [043_multi_tenant_portal_foundation.sql](../supabase/migrations/043_multi_tenant_portal_foundation.sql:134)
- `render_templates` is still treated like an application-facing template system: [src/app/api/templates/route.ts](../src/app/api/templates/route.ts:1)
- new rooms are created directly as `engagements` with `fleet_id`, but no blueprint adoption/version lineage: [src/lib/tenant/crud.ts](../src/lib/tenant/crud.ts:336)
- portal editing and publish are persisted per engagement via `engagements.portal_state`: [src/app/api/engagements/[id]/portal-state/route.ts](../src/app/api/engagements/%5Bid%5D/portal-state/route.ts:120)

That means the current system can render a portal editor and fleet UI, but it cannot safely support:

- mass proliferation
- room adoption tracking
- blueprint versioning
- drift detection
- rollback
- template upgrade control

## 3. Goals

The production system must:

- allow platform admins to author canonical templates
- allow tenant operators to derive fleet blueprints from those templates
- version blueprint changes immutably
- roll blueprint versions out asynchronously to many rooms
- preserve allowed room-specific overrides
- compute immutable published client snapshots
- support upgrade, rollback, and audit without destructive rewrites

## 4. Non-Goals

This RFC does not include:

- CRDT or realtime collaborative editing
- automatic three-way merge for template upgrades
- direct client-side reads from draft blueprint state
- event sourcing for all product objects

V1 uses relational source-of-truth tables, append-only audit, and queue-backed propagation.

## 5. Canonical Domain Model

The system has four authoritative layers:

```text
Platform Template Version
  -> Fleet Blueprint Draft
  -> Fleet Blueprint Version
  -> Rollout
  -> Room Adoption
  -> Published Client Snapshot
```

Definitions:

- `Platform Template`: admin-authored, global, read-only to tenants
- `Fleet Blueprint`: tenant-owned operational blueprint for one fleet/category
- `Fleet Blueprint Version`: immutable published version of a blueprint
- `Room Adoption`: which room is on which blueprint version
- `Room Overlay`: local room-specific differences from the adopted blueprint version
- `Published Client Snapshot`: immutable client-safe artifact for reads

## 6. Authoritative Read and Write Rules

### 6.1 Source of Truth

- template authority: `platform_template_versions`
- blueprint authority: `fleet_blueprint_drafts` and `fleet_blueprint_versions`
- rollout authority: `fleet_rollouts` and `fleet_rollout_items`
- room adoption authority: `engagement_blueprint_adoptions`
- room override authority: `engagement_portal_overlays`
- client read authority: `published_portal_snapshots`

### 6.2 Compatibility Rule

`engagements.portal_state` remains during migration but is no longer authoritative after cutover.

After cutover:

- writes go to blueprint/adoption/overlay tables
- published client reads resolve from `published_portal_snapshots`
- `engagements.portal_state` becomes a compatibility cache and can later be removed

## 7. Schema

## 7.1 Existing Tables Reused

| Table | Role in Target System |
|---|---|
| `tenants` | ownership boundary |
| `fleets` | runtime category container and tenant routing object |
| `engagements` | client room identity and lifecycle object |
| `clients` | external account identity |
| `engagement_rooms` | room content inventory where still needed for room-specific content |
| `engagement_events` | legacy event log, still useful for audit mirroring |

## 7.2 New Tables

### `platform_templates`

Admin-owned logical template.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `slug` | text unique | stable lookup key |
| `name` | text | human label |
| `category` | text | sales/onboarding/engagement/renewal/custom |
| `status` | enum | `draft`, `published`, `deprecated`, `archived` |
| `current_version_id` | UUID nullable | latest published version |
| `created_by` | UUID | platform admin |
| `created_at` | timestamptz | |
| `updated_at` | timestamptz | |

Constraints:

- only platform admins can mutate
- one logical template can have many immutable versions

### `platform_template_versions`

Immutable admin template version.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `template_id` | UUID FK | parent template |
| `version_number` | int | monotonic per template |
| `status` | enum | `draft`, `published`, `deprecated` |
| `schema_version` | int | payload schema version |
| `payload_json` | jsonb | canonical template payload |
| `content_hash` | text | immutable hash |
| `summary` | text | release note |
| `created_by` | UUID | platform admin |
| `created_at` | timestamptz | |

Indexes:

- `(template_id, version_number desc)`
- `(template_id, status)`

### `fleet_blueprints`

Tenant-owned operational blueprint derived from a platform template.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `tenant_id` | UUID FK | tenant boundary |
| `fleet_id` | UUID FK | one blueprint per fleet container in v1 |
| `name` | text | operator label |
| `status` | enum | `draft`, `published`, `archived` |
| `source_template_id` | UUID nullable | logical admin template |
| `source_template_version_id` | UUID nullable | template version originally adopted |
| `current_draft_id` | UUID nullable | latest draft |
| `current_published_version_id` | UUID nullable | latest live blueprint version |
| `created_by` | UUID | tenant user |
| `created_at` | timestamptz | |
| `updated_at` | timestamptz | |

Constraints:

- unique `(tenant_id, fleet_id)` in v1

### `fleet_blueprint_drafts`

Mutable tenant draft.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `blueprint_id` | UUID FK | |
| `draft_version` | int | optimistic concurrency token |
| `schema_version` | int | payload schema version |
| `payload_json` | jsonb | editable draft payload |
| `based_on_blueprint_version_id` | UUID nullable | ancestor published version |
| `edit_lease_owner_id` | UUID nullable | current editor |
| `edit_lease_expires_at` | timestamptz nullable | short lease |
| `validation_state` | enum | `unknown`, `valid`, `warning`, `invalid` |
| `validation_summary_json` | jsonb | errors, warnings |
| `updated_by` | UUID | |
| `updated_at` | timestamptz | |

### `fleet_blueprint_versions`

Immutable published tenant blueprint version.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `blueprint_id` | UUID FK | |
| `version_number` | int | monotonic per blueprint |
| `schema_version` | int | payload schema version |
| `payload_json` | jsonb | immutable operational blueprint |
| `content_hash` | text | immutable hash |
| `summary` | text | publish note |
| `published_by` | UUID | |
| `published_at` | timestamptz | |
| `source_template_version_id` | UUID nullable | admin template lineage |

Indexes:

- `(blueprint_id, version_number desc)`
- `(blueprint_id, published_at desc)`

### `fleet_rollouts`

One approved propagation job for one blueprint version.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `tenant_id` | UUID FK | |
| `blueprint_id` | UUID FK | |
| `blueprint_version_id` | UUID FK | rollout target |
| `status` | enum | `draft`, `queued`, `running`, `completed`, `completed_with_failures`, `failed`, `cancelled` |
| `mode` | enum | `dry_run`, `apply`, `forward_rollback` |
| `selection_json` | jsonb | room selection criteria |
| `summary_json` | jsonb | aggregate counters |
| `requested_by` | UUID | |
| `approved_by` | UUID nullable | optional approval flow |
| `queued_at` | timestamptz nullable | |
| `started_at` | timestamptz nullable | |
| `completed_at` | timestamptz nullable | |

Constraints:

- at most one active rollout per `blueprint_id`
- active = `queued` or `running`

### `fleet_rollout_items`

Per-room rollout work item.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `rollout_id` | UUID FK | |
| `tenant_id` | UUID FK | |
| `engagement_id` | UUID FK | room target |
| `target_blueprint_version_id` | UUID FK | |
| `status` | enum | `pending`, `running`, `succeeded`, `failed`, `blocked`, `skipped`, `dead_lettered` |
| `attempt_count` | int | retry count |
| `idempotency_key` | text unique | safe retry key |
| `failure_code` | text nullable | machine-readable |
| `failure_detail_json` | jsonb | error detail |
| `drift_detected` | boolean | |
| `overlay_conflict` | boolean | |
| `started_at` | timestamptz nullable | |
| `completed_at` | timestamptz nullable | |

Indexes:

- `(rollout_id, status)`
- `(tenant_id, status)`
- `(engagement_id, completed_at desc)`

### `engagement_blueprint_adoptions`

Room adoption pointer.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `tenant_id` | UUID FK | |
| `engagement_id` | UUID FK unique | one active adoption record per room |
| `blueprint_id` | UUID FK | |
| `blueprint_version_id` | UUID FK | current adopted version |
| `state` | enum | `in_sync`, `pending_update`, `drifted`, `blocked`, `archived` |
| `last_rollout_item_id` | UUID nullable | last change source |
| `last_propagated_at` | timestamptz nullable | |
| `last_snapshot_id` | UUID nullable | latest published snapshot |
| `created_at` | timestamptz | |
| `updated_at` | timestamptz | |

### `engagement_portal_overlays`

Room-local diff from adopted blueprint version.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `tenant_id` | UUID FK | |
| `engagement_id` | UUID FK | |
| `blueprint_version_id` | UUID FK | overlay target version |
| `schema_version` | int | overlay schema version |
| `overlay_json` | jsonb | diff only, not full room copy after migration |
| `override_summary_json` | jsonb | changed sections/widgets |
| `state` | enum | `clean`, `has_overrides`, `conflicted`, `migration_required` |
| `updated_by` | UUID | |
| `updated_at` | timestamptz | |

Constraints:

- unique `(engagement_id, blueprint_version_id)`

### `published_portal_snapshots`

Immutable published client-safe artifact.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `tenant_id` | UUID FK | |
| `engagement_id` | UUID FK | |
| `blueprint_version_id` | UUID FK | snapshot lineage |
| `overlay_id` | UUID nullable | local overlay applied |
| `snapshot_version` | int | monotonic per engagement |
| `status` | enum | `building`, `ready`, `failed`, `superseded` |
| `resolved_payload_json` | jsonb | resolved render-safe payload |
| `content_hash` | text | |
| `built_by_rollout_item_id` | UUID nullable | |
| `published_by` | UUID nullable | |
| `published_at` | timestamptz nullable | |
| `failure_code` | text nullable | |
| `failure_detail_json` | jsonb | |
| `created_at` | timestamptz | |

Constraints:

- unique `(engagement_id, snapshot_version)`

### `blueprint_data_bindings`

Structured token/data map owned by a blueprint version.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `blueprint_version_id` | UUID FK | |
| `binding_key` | text | ex: `client.name`, `deal.next_step` |
| `source_kind` | text | crm/form/file/meeting/system |
| `source_path` | text | path or resolver key |
| `fallback_strategy` | enum | `empty`, `warning`, `block`, `literal` |
| `fallback_literal` | text nullable | |
| `required_for_publish` | boolean | |
| `metadata_json` | jsonb | |

Constraints:

- unique `(blueprint_version_id, binding_key)`

### `blueprint_evidence_rules`

Structured evidence requirements per blueprint version.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `blueprint_version_id` | UUID FK | |
| `rule_key` | text | ex: `msa`, `kickoff_notes` |
| `section_key` | text | owning section/widget group |
| `source_kinds` | text[] | allowed sources |
| `required_state` | enum | `required`, `optional`, `recommended` |
| `publish_effect` | enum | `none`, `warning`, `block` |
| `stale_after_hours` | int nullable | freshness threshold |
| `metadata_json` | jsonb | |

### `data_resolution_runs`

Resolver trace per room/version build.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `tenant_id` | UUID FK | |
| `engagement_id` | UUID FK | |
| `blueprint_version_id` | UUID FK | |
| `snapshot_id` | UUID nullable | if snapshot was built |
| `status` | enum | `running`, `ready`, `failed` |
| `resolved_bindings_json` | jsonb | values and lineage |
| `missing_bindings_json` | jsonb | unresolved keys |
| `evidence_status_json` | jsonb | evidence availability and staleness |
| `created_at` | timestamptz | |
| `completed_at` | timestamptz nullable | |

### `portal_audit_events`

Append-only operational audit.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `tenant_id` | UUID FK | |
| `entity_type` | text | template, blueprint, rollout, adoption, snapshot |
| `entity_id` | UUID | |
| `event_type` | text | typed event key |
| `event_version` | int | payload schema version |
| `actor_id` | UUID nullable | |
| `payload_json` | jsonb | |
| `created_at` | timestamptz | |

Partition strategy:

- partition by month and tenant hash in production

### `outbox_events`

Reliable async dispatch table.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `tenant_id` | UUID FK | |
| `event_type` | text | |
| `entity_type` | text | |
| `entity_id` | UUID | |
| `payload_json` | jsonb | |
| `status` | enum | `pending`, `dispatched`, `failed` |
| `created_at` | timestamptz | |
| `dispatched_at` | timestamptz nullable | |

## 7.3 Payload Shape

Every blueprint payload must include:

```json
{
  "schemaVersion": 1,
  "layout": {},
  "stages": [],
  "widgets": [],
  "markdownBlocks": [],
  "dataBindings": [],
  "evidenceRules": [],
  "machines": [],
  "transitionBindings": [],
  "projections": [],
  "overridePolicy": {},
  "documentGeneration": {},
  "publishPolicy": {},
  "rolloutPolicy": {}
}
```

Rule:

- payloads without explicit `schemaVersion` are invalid
- addressable elements without stable IDs are invalid

## 8. State Transitions

## 8.1 Platform Template

```text
draft -> published -> deprecated -> archived
```

Rules:

- only platform admin can transition
- published versions are immutable
- deprecated versions remain readable and adoptable for existing tenants

## 8.2 Fleet Blueprint Draft

```text
editable -> validating -> valid|warning|invalid
valid|warning -> publishable
publishable -> published version created
```

Rules:

- draft mutations require optimistic concurrency token
- validation runs on every save and before publish
- invalid drafts cannot publish

## 8.3 Fleet Blueprint Version

```text
published -> active
published -> superseded
published -> source of forward_rollback
```

Rules:

- immutable once created
- exactly one `current_published_version_id` per blueprint

## 8.4 Rollout

```text
draft -> dry_run
dry_run -> approved
approved -> queued -> running -> completed|completed_with_failures|failed|cancelled
```

Rules:

- one active rollout per blueprint
- rollout always targets a single immutable blueprint version
- if a new blueprint version is published during rollout, it creates a new rollout later; it does not mutate the in-flight rollout target

## 8.5 Rollout Item

```text
pending -> running -> succeeded
pending -> running -> failed -> retry -> running
pending -> blocked
failed -> dead_lettered
pending -> skipped
```

Rules:

- item processing is at-least-once
- handlers must be idempotent
- one poison-pill room must not block sibling items

## 8.6 Room Adoption

```text
in_sync -> pending_update
pending_update -> in_sync
pending_update -> blocked
in_sync -> drifted
drifted -> in_sync
any -> archived
```

Rules:

- adoption state is computed from adopted version, available version, and overlay condition
- room can be `in_sync` only if adopted version equals target version and overlay is compatible

## 8.7 Published Snapshot

```text
building -> ready -> superseded
building -> failed
failed -> rebuilt -> ready
```

Rules:

- client reads hit only `ready`
- a snapshot, once `ready`, is immutable
- superseding creates a new snapshot row, not an update in place

## 8.8 Authority Mode

```text
legacy_room -> dual_write -> blueprint
blueprint -> dual_write
dual_write -> legacy_room
```

Rules:

- authority transitions are manual and audited
- `legacy_room -> blueprint` direct transition is forbidden
- downgrade requires explicit owner/admin approval and reason

## 9. Invariants

## 9.1 Tenant Isolation

1. Every tenant-owned table row must carry `tenant_id`.
2. Every application query touching tenant-owned state must filter by `tenant_id`.
3. RLS must enforce tenant boundaries at the database layer.

## 9.2 Template and Blueprint Authority

4. Templates are admin-owned and read-only to tenant users.
5. A fleet blueprint may reference at most one source template version as lineage.
6. A tenant blueprint version must never mutate when the source template changes.

## 9.3 Versioning

7. Published template versions are immutable.
8. Published blueprint versions are immutable.
9. Version numbers are monotonic per parent object.
10. Every payload has a required `schemaVersion`.
11. Every addressable payload element has a required stable ID.

## 9.4 Draft Editing

12. Draft save must reject stale writes using optimistic concurrency.
13. There may be only one active edit lease per draft.
14. Lease expiry must never block a new editor indefinitely.

## 9.5 Rollout

15. At most one rollout may be `queued` or `running` per blueprint.
16. A rollout always processes exactly one blueprint version.
17. Rollout item handlers must be idempotent.
18. A failed room must not fail the entire rollout unless configured by policy.

## 9.6 Adoption and Overlay

19. Every live room has exactly one active adoption record.
20. Every overlay targets exactly one adopted blueprint version.
21. Overlay writes must not silently retarget to a new blueprint version.
22. Overlay schema incompatibility must transition room state to `migration_required` or `blocked`, never silently drop changes.
23. Override policy is keyed by stable element ID and enforced on every overlay write.

## 9.7 Snapshot Consistency

24. Client reads must resolve against one snapshot ID per request.
25. Client reads must never mix two snapshot versions in one render.
26. Snapshot version numbers are monotonic per engagement.
27. A client must never observe snapshot version regression.

## 9.8 Audit and Recovery

28. Every publish, rollout, adoption mutation, and snapshot publish must write an audit event.
29. Any `ready` snapshot must be rebuildable from blueprint version + overlay + source lineage manifest + resolver version.
30. Forward rollback must produce a new blueprint version, not rewrite history.

## 9.9 Authority Governance

31. `authority_mode` transitions are allowed only through the documented state machine.
32. `authority_mode` transitions must be audited with actor, reason, and timestamp.
33. Fleets in `blueprint` mode must reject legacy room-authority writes.

## 10. Failure Semantics

## 10.1 Draft Save Failure

If draft save hits a stale `draft_version`:

- reject with HTTP `409`
- return latest draft metadata and diff summary
- do not last-write-win

## 10.2 Validation Failure

If draft validation fails:

- save draft with `validation_state = invalid`
- block publish
- record validation errors in `validation_summary_json`

## 10.3 Rollout Item Failure

If one item fails:

- mark item `failed`
- increment `attempt_count`
- retry up to configured max
- move to `dead_lettered` after final retry
- do not fail sibling items

## 10.4 Poison-Pill Room

If a room consistently crashes resolver/overlay merge:

- mark `dead_lettered`
- mark adoption `blocked`
- emit alertable audit event
- exclude from automatic retry until human action

## 10.5 Resolver Failure

If data binding resolution fails because source is unavailable:

- mark `data_resolution_runs.status = failed`
- keep previous `ready` snapshot active
- set rollout item `blocked` if publish policy requires data freshness
- never serve partial unresolved snapshot as `ready`

## 10.6 Snapshot Build Failure

If snapshot build fails:

- current published snapshot remains authoritative
- new snapshot row remains `failed`
- rollout item may succeed or block based on configured policy:
  - `adoption_only`: adoption may advance while publish is blocked
  - `publish_required`: rollout item is `blocked`

V1 policy:

- use `publish_required` for all client-visible rollouts

## 10.7 Rollback

Rollback semantics in v1 are forward rollback only:

- publish a new blueprint version that semantically restores a prior version
- queue a new rollout
- do not mutate prior adoption history backward

Reason:

- avoids invalidating snapshot history
- avoids retargeting overlays silently
- preserves audit correctness

## 10.8 Template Upgrade Conflict

If a tenant requests upgrade from template version `T1` to `T2`:

- do not auto-merge in v1
- generate diff preview
- allow tenant to create a new draft derived from `T2`
- preserve existing blueprint until tenant publishes the upgraded draft

## 10.9 Worker Crash / Duplicate Delivery

Queue delivery is assumed at-least-once.

Handlers must:

- check `idempotency_key`
- no-op safely if target adoption already equals desired state and snapshot hash already exists

## 11. Migration Plan

Migration must preserve behavior while moving authority away from `engagements.portal_state`.

## 11.1 Phase 0: Prepare

- add all new tables
- add RLS and indexes
- add feature flags:
  - `fleet_blueprint_write_path`
  - `fleet_blueprint_read_path`
  - `fleet_snapshot_read_path`
  - `templates_admin_only`

## 11.2 Phase 1: Freeze Template Ownership

- stop tenant creation of new logical templates
- identify current `render_templates` rows that become platform templates
- create `platform_templates` and `platform_template_versions`
- map existing public/system templates into admin-owned template versions

Rule:

- existing user-created templates are not dropped immediately
- they become legacy content and are hidden from new blueprint adoption until manually reviewed

## 11.3 Phase 2: Create Tenant Blueprints

For each tenant fleet:

- create `fleet_blueprints` row
- attach source template lineage where deterministically possible
- create initial `fleet_blueprint_draft`
- create baseline `fleet_blueprint_version` representing current operational default

For seeded category fleets from migration `043`, create one blueprint per fleet row.

## 11.4 Phase 3: Backfill Room Adoption

For each engagement with `fleet_id`:

- create `engagement_blueprint_adoptions`
- point to the fleet's baseline published blueprint version
- set state to `in_sync` provisionally

If engagement has no `fleet_id`, route to a tenant-specific catch-all blueprint or leave excluded until manual resolution.

## 11.5 Phase 4: Backfill Overlay and Snapshot

For each engagement:

- read existing `engagements.portal_state`
- create `engagement_portal_overlays` preserving current room-specific portal shape
- create `published_portal_snapshots` for the latest published room if one exists
- create `data_resolution_runs` entry for migration traceability

V1 migration rule:

- treat legacy engagement portal state as a full overlay payload under `migration_mode`
- mark overlay state `has_overrides`
- later normalization into minimal diffs is a background cleanup task, not part of cutover

This preserves current behavior without requiring a perfect diff algorithm at migration time.

## 11.6 Phase 5: Dual Write

For a limited period:

- blueprint/editor mutations write new blueprint tables
- room publish writes new snapshot tables
- compatibility cache also updates `engagements.portal_state`

Reads remain on legacy path until shadow validation is complete.

## 11.7 Phase 6: Shadow Validation

For a sample of tenants:

- compare legacy rendered portal output to new snapshot output
- compare published visibility and evidence labels
- verify monotonic snapshot reads
- verify rollout item idempotency in staging and canary tenants

Exit criteria:

- no blocking mismatches
- rollback drill passes
- template upgrade dry-run works end-to-end

## 11.8 Phase 7: Cutover

- switch `/dashboard/portal-editor` to blueprint write path only
- switch fleet status views to materialized blueprint/adoption view
- switch client/public portal reads to `published_portal_snapshots`
- keep `engagements.portal_state` as compatibility cache only

## 11.9 Phase 8: Cleanup

After stable cutover:

- disable legacy writes to `engagements.portal_state`
- remove legacy user template creation
- deprecate portal preview codepaths that assume engagement-authoritative state

## 12. Route-by-Route Ownership

## 12.1 `/templates`

Purpose:

- browse admin-owned platform templates
- inspect template versions
- adopt template into a tenant fleet blueprint

Reads:

- `platform_templates`
- `platform_template_versions`

Writes:

- none for tenant users
- admin-only template authoring lives in a separate admin route

Must not:

- edit tenant blueprint drafts
- create room instances directly

## 12.2 `/dashboard/fleet`

Purpose:

- directory of fleet categories and fleet-level operational entry points

Reads:

- `fleets`
- `fleet_blueprints`
- materialized aggregate counts from adoption/rollout status

Writes:

- none in v1 other than navigation and optional fleet metadata edits

## 12.3 `/dashboard/fleet/[type]`

Purpose:

- operational table of rooms belonging to one fleet category

Reads:

- materialized `fleet_room_status_view`
- `engagement_blueprint_adoptions`
- latest rollout status per room

Writes:

- trigger room-level actions:
  - preview room
  - open room
  - re-run rollout item
  - mark blocked room for manual review

Must not:

- edit blueprint structure directly

## 12.4 `/dashboard/fleet/[type]/triage`

Purpose:

- resolve intake/adoption conflicts and rollout blockers for that category

Reads:

- intake queue
- blocked rollout items
- adoption rows in `blocked` or `migration_required`

Writes:

- human resolution actions
- retry requests
- requeue item

## 12.5 `/dashboard/portal-editor`

Purpose:

- edit tenant fleet blueprint drafts
- validate
- publish blueprint versions
- run dry-run and rollout actions

Reads:

- `fleet_blueprints`
- `fleet_blueprint_drafts`
- `fleet_blueprint_versions`
- validation results
- rollout previews

Writes:

- draft save
- publish blueprint version
- create dry-run
- queue rollout
- trigger forward rollback

Must not:

- directly edit a client room as source of truth

Template mode rule:

- portal editor is blueprint-first, not engagement-first

## 12.6 `/dashboard/portal-preview/[engagementId]`

Purpose:

- inspect one room's resolved state and published snapshot lineage

Reads:

- `engagement_blueprint_adoptions`
- `engagement_portal_overlays`
- latest `published_portal_snapshots`

Writes:

- local overlay edits only if policy allows
- publish snapshot for that room only if room-level publish is part of policy

Must not:

- mutate blueprint base

## 12.7 Public Portal Routes

Routes:

- `/portal/[slug]`
- tenant portal routes

Purpose:

- serve immutable client-safe snapshots

Reads:

- `published_portal_snapshots`

Writes:

- none

Consistency rule:

- one request resolves against one snapshot ID only

## 12.8 API Ownership Summary

| Route Family | Canonical Write Target |
|---|---|
| `/api/templates` | platform templates only, admin-owned |
| `/api/tenant/fleets` | fleet metadata, not blueprint payloads |
| `/api/engagements/[id]/portal-state` | deprecated after cutover; compatibility only |
| new `/api/fleet-blueprints/*` | blueprint drafts, versions, validation, publish |
| new `/api/fleet-rollouts/*` | rollout dry-run, queue, retry, cancel |
| new `/api/engagements/[id]/overlay` | room-local overlay writes |
| public portal APIs | snapshot reads only |

## 13. Required Materialized Read Models

To avoid expensive joins on every fleet table request, create:

### `fleet_room_status_view`

Contains one row per engagement with:

- tenant_id
- fleet_id
- engagement_id
- blueprint_id
- adopted_blueprint_version_id
- latest_available_blueprint_version_id
- adoption_state
- rollout_status
- overlay_state
- missing_binding_count
- blocking_evidence_count
- publish_eligibility
- last_propagated_at
- last_snapshot_version

Refresh strategy:

- synchronous update on rollout item completion for touched room
- periodic reconciliation job

## 14. V1 Delivery Cut

V1 must include:

- admin-owned platform templates
- tenant blueprint drafts and immutable versions
- optimistic draft concurrency
- rollout dry-run
- queue-backed rollout items with retries and DLQ
- room adoption pointers
- room overlays
- immutable published snapshots
- fleet room status materialization
- forward rollback only

V1 excludes:

- CRDT collaboration
- auto-merge template upgrades
- pointer rewind rollback
- cross-blueprint bulk merge tooling

## 15. Open Questions

These are the only unresolved production questions after this RFC:

1. Do we require explicit approval for production rollouts above a room-count threshold?
2. Do we allow room-level publish outside fleet rollout, or enforce publish only through rollout?
3. Should a tenant have multiple blueprints per fleet in v2, or keep one blueprint per fleet in v1?

Recommendation:

- keep one blueprint per fleet in v1
- add approval threshold later if enterprise demand appears
- keep room-level publish disabled unless there is a documented workflow need

## 16. Decision Summary

This RFC adopts the following hard decisions:

- templates are admin-owned
- fleet blueprints are tenant-owned
- blueprint versions are immutable
- rollouts are async and idempotent
- one active rollout per blueprint
- rollback is forward rollback only
- room state is blueprint adoption + overlay + published snapshot
- `engagements.portal_state` is transitional compatibility only

This is the minimum architecture that is production-safe for a multi-tenant fleet blueprint system.
