# Fleet Blueprint Addendum D: Client Read Consistency

Status: Draft  
Owner: Product Engineering + Data Platform  
Last Updated: 2026-04-16

Primary references:

- [FLEET_BLUEPRINT_PRODUCTION_RFC.md](./FLEET_BLUEPRINT_PRODUCTION_RFC.md)
- [FLEET_BLUEPRINT_ADDENDUM_C_RESOLVER_MANIFEST.md](./FLEET_BLUEPRINT_ADDENDUM_C_RESOLVER_MANIFEST.md)

## 1. Purpose

This addendum makes the client-read guarantees explicit.

The production contract is not merely "read the latest ready snapshot." It is:

- one snapshot ID per request
- monotonic reads per client session
- bounded publish visibility
- read-your-writes for operator preview flows

## 2. Public Portal Contract

Public portal read flow:

1. Resolve the latest eligible `published_portal_snapshots.id` for the room.
2. Pin that snapshot ID for the request.
3. Read all portal content by that pinned ID only.

Rules:

- a request may never mix two snapshot IDs
- once a client session has observed snapshot version `N`, it must never see `< N`

## 3. Session Pinning

Client sessions must carry a snapshot pin:

- cookie or signed session token
- scoped to `(tenant_id, engagement_id)`
- stores highest observed `snapshot_version`

Read rule:

- if newest available snapshot is older than the session pin, return the pinned snapshot or fail closed

## 4. Authoring Preview Contract

Operator preview and publish confirmation flows need read-your-writes.

Allowed implementations:

- primary/read-write connection only for authoring preview
- or write barrier token passed from publish response into preview fetch

Preview routes may not rely on eventually consistent cache invalidation alone.

## 5. CDN And Cache Rules

Cache by immutable snapshot identity:

- `snapshot_id`
- `content_hash`

Do not cache a mutable "latest portal" document body without snapshot identity in the cache key.

Safe pattern:

- resolve latest snapshot ID server-side
- fetch immutable payload by ID
- emit `ETag` from `content_hash`

## 6. Visibility SLO

Target contract for migrated fleets:

- publish-to-visible p95 <= 5 seconds
- publish-to-visible p99 <= 15 seconds

If this cannot be met with current infra, the SLO must be revised explicitly. It must not remain implicit.

## 7. Failure Modes

If a newer snapshot is building:

- serve latest `ready` snapshot
- do not serve partial output

If the session pin references a superseded but still valid snapshot:

- it remains readable until session pin naturally advances

If no `ready` snapshot exists:

- public routes fail closed
- operator preview may show draft preview only in authenticated mode

## 8. Metrics

Track at minimum:

- `portal_snapshot_read_pin_regressions_total`
- `portal_snapshot_publish_visibility_seconds`
- `portal_snapshot_cache_hit_ratio`
- `portal_snapshot_read_failures_total`
