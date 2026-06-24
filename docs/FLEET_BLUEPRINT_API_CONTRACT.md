# Fleet Blueprint API Contract

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-16

Primary references:

- [FLEET_BLUEPRINT_PRODUCTION_RFC.md](./FLEET_BLUEPRINT_PRODUCTION_RFC.md)
- [FLEET_BLUEPRINT_SQL_MIGRATION_SPEC.md](./FLEET_BLUEPRINT_SQL_MIGRATION_SPEC.md)
- [FLEET_BLUEPRINT_ADDENDUM_A_STABLE_ELEMENT_IDENTITY.md](./FLEET_BLUEPRINT_ADDENDUM_A_STABLE_ELEMENT_IDENTITY.md)
- [FLEET_BLUEPRINT_ADDENDUM_D_CLIENT_READ_CONSISTENCY.md](./FLEET_BLUEPRINT_ADDENDUM_D_CLIENT_READ_CONSISTENCY.md)
- [FLEET_BLUEPRINT_OVERRIDE_POLICY_AND_AUTHORITY_MODE.md](./FLEET_BLUEPRINT_OVERRIDE_POLICY_AND_AUTHORITY_MODE.md)
- [FLEET_BLUEPRINT_ADDENDUM_E_STATE_MACHINE_PRIMITIVE.md](./FLEET_BLUEPRINT_ADDENDUM_E_STATE_MACHINE_PRIMITIVE.md)

This contract defines the new API surface for admin templates, tenant blueprints, rollouts, overlays, and fleet status.

## 1. Conventions

### 1.1 Auth

Platform admin routes:

- use `requireAuth()`
- then enforce `platform_admins.user_id = auth.context.user.id`

Tenant routes:

- use `requireTenantRequestRole(request, allowedRoles)`
- role mapping stays `owner | admin | editor | viewer`

Current conventions to preserve:

- JSON error responses use `{ error, message? }`
- tenant-scoped routes resolve tenant from hostname

### 1.2 Headers

Supported request headers:

- `X-Request-Id`: optional caller trace ID
- `X-Idempotency-Key`: required on publish, rollout, cancel, and retry operations

Supported response headers:

- `X-Request-Id`: echoed when supplied

### 1.3 Pagination

List routes support:

- `limit`
- `cursor`

Cursor is opaque and server-generated. Default `limit` is `25`. Max `limit` is `100`.

### 1.4 Concurrency

Draft mutation routes require `draftVersion` in the request body.

Server behavior:

- if `draftVersion` does not match the current row, return `409`
- response code is `DRAFT_VERSION_CONFLICT`

### 1.5 Standard Error Shape

```json
{
  "error": "Conflict",
  "code": "DRAFT_VERSION_CONFLICT",
  "message": "The draft was updated by another editor",
  "details": {}
}
```

## 2. Resource Shapes

Core response resources:

- `platformTemplate`
- `platformTemplateVersion`
- `fleetBlueprint`
- `fleetBlueprintDraft`
- `fleetBlueprintVersion`
- `fleetRollout`
- `fleetRolloutItem`
- `engagementBlueprintAdoption`
- `engagementPortalOverlay`
- `publishedPortalSnapshotSummary`
- `fleetRoomStatus`

Required common fields:

- all tenant resources return `tenantId`
- all versioned resources return `schemaVersion`
- all mutable resources return `updatedAt`
- all addressable payload fragments return stable IDs when included inline

## 3. Platform Admin Routes

These routes replace user-created template writes in [`src/app/api/templates/route.ts`](../src/app/api/templates/route.ts).

### 3.1 `GET /api/admin/templates`

Auth:

- platform admin

Query params:

- `status`
- `category`
- `search`
- `limit`
- `cursor`

Response:

```json
{
  "templates": [],
  "nextCursor": null
}
```

### 3.2 `POST /api/admin/templates`

Auth:

- platform admin

Request body:

```json
{
  "name": "Renewal Executive Portal",
  "slug": "renewal-executive-portal",
  "category": "renewal",
  "description": "Canonical renewal portal pattern"
}
```

Response:

- `201 Created`
- `{ "template": { ... } }`

### 3.3 `GET /api/admin/templates/[templateId]`

Returns template metadata plus latest published version summary.

### 3.4 `PATCH /api/admin/templates/[templateId]`

Allows metadata changes only:

- `name`
- `description`
- `category`
- `status`

Does not mutate any published payload.

### 3.5 `GET /api/admin/templates/[templateId]/versions`

Returns immutable versions ordered newest first.

### 3.6 `POST /api/admin/templates/[templateId]/versions`

Creates a new draft version row.

Request body:

```json
{
  "summary": "Add evidence-ready kickoff section",
  "schemaVersion": 1,
  "payload": {}
}
```

Response:

- `201 Created`
- `{ "version": { ... } }`

### 3.7 `POST /api/admin/templates/[templateId]/versions/[versionId]/publish`

Requires:

- `X-Idempotency-Key`

Behavior:

- marks the version published
- updates `platform_templates.current_version_id`
- emits an outbox event for tenant upgrade notifications

### 3.8 `POST /api/admin/templates/[templateId]/versions/[versionId]/deprecate`

Behavior:

- leaves existing tenant blueprints intact
- marks version deprecated for future adoption

## 4. Tenant Blueprint Routes

These routes become the control plane behind `/dashboard/portal-editor`.

### 4.1 `GET /api/tenant/fleet-blueprints`

Auth:

- `owner`, `admin`, `editor`, `viewer`

Query params:

- `fleetId`
- `category`
- `status`
- `authorityMode`
- `search`
- `limit`
- `cursor`

Response:

```json
{
  "blueprints": [],
  "nextCursor": null
}
```

### 4.2 `POST /api/tenant/fleet-blueprints`

Creates a tenant blueprint from an admin template.

Auth:

- `owner`, `admin`, `editor`

Request body:

```json
{
  "fleetId": "uuid",
  "name": "Renewal Fleet Blueprint",
  "templateVersionId": "uuid"
}
```

Response:

- `201 Created`
- `{ "blueprint": { ... }, "draft": { ... } }`

### 4.3 `GET /api/tenant/fleet-blueprints/[blueprintId]`

Returns blueprint metadata, lineage, authority mode, and latest version summaries.

### 4.4 `PATCH /api/tenant/fleet-blueprints/[blueprintId]`

Allows metadata changes:

- `name`
- `status`

Does not mutate draft payload.

### 4.4a `GET /api/tenant/fleet-blueprints/[blueprintId]/authority-mode`

Auth:

- `owner`, `admin`, `viewer`

Returns:

- current `authorityMode`
- transition history summary
- transition eligibility

### 4.4b `POST /api/tenant/fleet-blueprints/[blueprintId]/authority-mode`

Auth:

- `owner`, `admin`

Headers:

- `X-Idempotency-Key` required

Request body:

```json
{
  "toMode": "dual_write",
  "reason": "Pilot cutover for renewal fleet"
}
```

Behavior:

- validates documented transition rules
- records `fleet_blueprint_authority_transitions`
- returns `409 AUTHORITY_MODE_TRANSITION_INVALID` when preconditions fail

### 4.5 `GET /api/tenant/fleet-blueprints/[blueprintId]/draft`

Returns:

- current draft payload
- `draftVersion`
- validation summary
- edit lease state

### 4.6 `PATCH /api/tenant/fleet-blueprints/[blueprintId]/draft`

Auth:

- `owner`, `admin`, `editor`

Request body:

```json
{
  "draftVersion": 12,
  "summary": "Update placeholder evidence instructions",
  "payload": {},
  "lease": {
    "ownerId": "uuid"
  }
}
```

Behavior:

- validates payload
- increments `draftVersion`
- refreshes edit lease
- returns normalized draft plus validation result
- rejects payloads missing stable IDs on addressable nodes

Conflict response:

- `409 Conflict`
- code `DRAFT_VERSION_CONFLICT`

### 4.7 `POST /api/tenant/fleet-blueprints/[blueprintId]/validate`

Runs validation without publishing.

Response:

```json
{
  "validationState": "warning",
  "summary": {
    "warnings": [],
    "errors": []
  }
}
```

### 4.8 `POST /api/tenant/fleet-blueprints/[blueprintId]/publish`

Auth:

- `owner`, `admin`

Headers:

- `X-Idempotency-Key` required

Request body:

```json
{
  "draftVersion": 12,
  "summary": "Publish v3 for renewal fleet"
}
```

Behavior:

- validates draft again
- creates immutable `fleet_blueprint_versions` row
- updates `current_published_version_id`
- returns publish result and version metadata

Response:

```json
{
  "blueprintVersion": {},
  "blueprint": {}
}
```

### 4.9 `GET /api/tenant/fleet-blueprints/[blueprintId]/versions`

Returns immutable versions for history, diff, and rollback selection.

### 4.10 `GET /api/tenant/fleet-blueprints/[blueprintId]/upgrade-preview`

Purpose:

- preview opt-in upgrade from a newer admin template version

Query params:

- `targetTemplateVersionId`

Response:

```json
{
  "currentTemplateVersionId": "uuid",
  "targetTemplateVersionId": "uuid",
  "diff": {
    "structural": [],
    "copy": [],
    "policy": []
  },
  "requiresManualResolution": true
}
```

### 4.11 `POST /api/tenant/fleet-blueprints/[blueprintId]/adopt-template-version`

Auth:

- `owner`, `admin`

Headers:

- `X-Idempotency-Key` required

Behavior:

- creates a new draft based on the target admin template version
- does not auto-publish

## 5. Tenant Rollout Routes

These routes are the operational API for dry-run, apply, cancel, and retry.

### 5.1 `POST /api/tenant/fleet-rollouts/dry-run`

Auth:

- `owner`, `admin`

Headers:

- `X-Idempotency-Key` required

Request body:

```json
{
  "blueprintId": "uuid",
  "blueprintVersionId": "uuid",
  "selection": {
    "mode": "fleet",
    "fleetId": "uuid",
    "includeEngagementIds": [],
    "excludeEngagementIds": []
  }
}
```

Response:

```json
{
  "rollout": {},
  "summary": {
    "eligible": 120,
    "blocked": 8,
    "drifted": 11,
    "conflicted": 4
  }
}
```

### 5.2 `POST /api/tenant/fleet-rollouts`

Purpose:

- approve and queue a rollout

Auth:

- `owner`, `admin`

Headers:

- `X-Idempotency-Key` required

Request body:

```json
{
  "dryRunRolloutId": "uuid",
  "mode": "apply"
}
```

Behavior:

- converts a dry-run into an executable rollout or creates a new apply rollout from validated selection
- enforces one active rollout per blueprint

Conflict:

- `409 Conflict`
- code `ACTIVE_ROLLOUT_EXISTS`

### 5.3 `GET /api/tenant/fleet-rollouts/[rolloutId]`

Returns rollout state plus aggregate counters.

### 5.4 `GET /api/tenant/fleet-rollouts/[rolloutId]/items`

Query params:

- `status`
- `limit`
- `cursor`

Returns room-level results and failure details.

### 5.5 `POST /api/tenant/fleet-rollouts/[rolloutId]/cancel`

Auth:

- `owner`, `admin`

Headers:

- `X-Idempotency-Key` required

Behavior:

- marks queued rollout cancelled
- for running rollout, marks outstanding items cancelled and lets in-flight items finish

### 5.6 `POST /api/tenant/fleet-rollouts/[rolloutId]/retry-failed`

Auth:

- `owner`, `admin`

Headers:

- `X-Idempotency-Key` required

Behavior:

- only requeues `failed` and `dead_lettered` items that pass validation checks

### 5.7 `POST /api/tenant/fleet-rollouts/[rolloutId]/forward-rollback`

Purpose:

- create a new rollout toward a newly published corrective version

Behavior:

- does not rewind adoption pointers to an older version in place

## 6. Tenant Engagement Overlay And Snapshot Routes

These routes replace direct room-level authority writes.

### 6.1 `GET /api/tenant/engagements/[engagementId]/blueprint-adoption`

Auth:

- `owner`, `admin`, `editor`, `viewer`

Returns:

- current adoption record
- current overlay summary
- latest snapshot summary

### 6.2 `PATCH /api/tenant/engagements/[engagementId]/overlay`

Auth:

- `owner`, `admin`, `editor`

Request body:

```json
{
  "blueprintVersionId": "uuid",
  "schemaVersion": 1,
  "overlay": {},
  "summary": {}
}
```

Behavior:

- validates overlay policy against the adopted version
- rejects changes to fleet-locked fields
- stores diff only
- may trigger snapshot rebuild
- overlay operations must target stable element IDs, not array positions

Conflict responses:

- `409 OVERLAY_VERSION_MISMATCH`
- `409 OVERLAY_POLICY_VIOLATION`

### 6.3 `POST /api/tenant/engagements/[engagementId]/snapshot/rebuild`

Auth:

- `owner`, `admin`, `editor`

Purpose:

- force rebuild the published snapshot for one room

Typical use:

- resolver repair
- support workflow after evidence data changed

### 6.4 `GET /api/tenant/engagements/[engagementId]/snapshot`

Auth:

- tenant member with room access

Returns the latest immutable snapshot summary and, when authorized, the resolved payload preview.

## 7. Tenant Fleet Status Routes

These routes power `/dashboard/fleet` and `/dashboard/fleet/[type]`.

### 7.1 `GET /api/tenant/fleets`

Keeps the current directory route shape from [`src/app/api/tenant/fleets/route.ts`](../src/app/api/tenant/fleets/route.ts), but extends the response with blueprint status:

- `blueprintId`
- `authorityMode`
- `currentBlueprintVersion`
- `roomCounts`
- `pendingUpdateCount`
- `driftedCount`
- `failedSnapshotCount`

### 7.2 `GET /api/tenant/fleets/[fleetId]/rooms`

Auth:

- `owner`, `admin`, `editor`, `viewer`

Query params:

- `status`
- `adoptionState`
- `overrideState`
- `roomType`
- `search`
- `limit`
- `cursor`

Returns `fleetRoomStatus[]`.

Canonical status fields:

- `missingBindingCount`
- `blockingEvidenceCount`
- `publishEligibility`

## 8. Public And Preview Read Routes

### 8.1 Preview

Preview routes used by tenant operators must read from:

- draft payload + resolver output for unpublished preview
- `published_portal_snapshots` for published preview

They must not read direct engagement authority after cutover.

### 8.2 Public Client Portal Read

Public portal delivery must resolve from the latest `published_portal_snapshots` row only.

Required guarantees:

- one snapshot version per request
- no mixed-version page render
- monotonic reads once a client has received a newer snapshot ID
- immutable cache keys by `snapshotId` and `contentHash`
- session pinning by highest observed snapshot version per room

## 9. Deprecations

### 9.1 `/api/templates`

Current route:

- [`src/app/api/templates/route.ts`](../src/app/api/templates/route.ts)

Plan:

- remove tenant-facing `POST`
- optionally keep `GET` as a compatibility catalog view backed by `platform_templates`
- stop treating user-owned templates as authoritative

### 9.2 `/api/engagements/[id]/portal-state`

Current route:

- [`src/app/api/engagements/[id]/portal-state/route.ts`](../src/app/api/engagements/%5Bid%5D/portal-state/route.ts)

Plan:

- keep `GET` temporarily during migration
- for fleets in `legacy_room`, keep current `PATCH` and `POST`
- for fleets in `dual_write`, allow writes but emit compatibility sync warnings
- for fleets in `blueprint`, return `409 BLUEPRINT_MANAGED` on `PATCH` and `POST`

## 10. Failure Codes

Minimum machine-readable codes:

- `DRAFT_VERSION_CONFLICT`
- `INVALID_BLUEPRINT_PAYLOAD`
- `ACTIVE_ROLLOUT_EXISTS`
- `ROLLOUT_ITEM_DEAD_LETTERED`
- `OVERLAY_VERSION_MISMATCH`
- `OVERLAY_POLICY_VIOLATION`
- `BLUEPRINT_MANAGED`
- `AUTHORITY_MODE_TRANSITION_INVALID`
- `SNAPSHOT_BUILD_FAILED`
- `RESOLVER_SOURCE_UNAVAILABLE`
- `TEMPLATE_UPGRADE_MANUAL_RESOLUTION_REQUIRED`
- `IDEMPOTENCY_KEY_REUSED`

## 11. Idempotency Rules

Require `X-Idempotency-Key` on:

- template publish
- blueprint publish
- rollout dry-run creation
- rollout apply
- rollout cancel
- retry-failed
- forward rollback

Server rule:

- same key + same actor + same endpoint + same effective payload returns the original response
- same key + different payload returns `409 IDEMPOTENCY_KEY_REUSED`

## 12. Audit Expectations

Every mutating route must emit:

- one `portal_audit_events` row
- one `outbox_events` row if downstream async work is required

At minimum, audit:

- actor
- tenant
- entity type
- entity id
- event type
- payload summary
