# Fleet Blueprint Implementation Plan

Status: Draft  
Owner: Product Engineering + Data Platform  
Last Updated: 2026-04-16

This document now represents the V2 control-plane plan, not the V1 product ship path.

For the product-first V1 path, use:

- [LIVE_DEAL_ROOM_V1_PRODUCT_PLAN.md](./LIVE_DEAL_ROOM_V1_PRODUCT_PLAN.md)
- [LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md](./LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md)

Primary references:

- [FLEET_BLUEPRINT_PRODUCTION_RFC.md](./FLEET_BLUEPRINT_PRODUCTION_RFC.md)
- [FLEET_BLUEPRINT_SQL_MIGRATION_SPEC.md](./FLEET_BLUEPRINT_SQL_MIGRATION_SPEC.md)
- [FLEET_BLUEPRINT_API_CONTRACT.md](./FLEET_BLUEPRINT_API_CONTRACT.md)
- [FLEET_BLUEPRINT_ADDENDUM_A_STABLE_ELEMENT_IDENTITY.md](./FLEET_BLUEPRINT_ADDENDUM_A_STABLE_ELEMENT_IDENTITY.md)
- [FLEET_BLUEPRINT_ADDENDUM_B_SCHEMA_EVOLUTION_POLICY.md](./FLEET_BLUEPRINT_ADDENDUM_B_SCHEMA_EVOLUTION_POLICY.md)
- [FLEET_BLUEPRINT_ADDENDUM_C_RESOLVER_MANIFEST.md](./FLEET_BLUEPRINT_ADDENDUM_C_RESOLVER_MANIFEST.md)
- [FLEET_BLUEPRINT_ADDENDUM_D_CLIENT_READ_CONSISTENCY.md](./FLEET_BLUEPRINT_ADDENDUM_D_CLIENT_READ_CONSISTENCY.md)
- [FLEET_BLUEPRINT_ADDENDUM_E_STATE_MACHINE_PRIMITIVE.md](./FLEET_BLUEPRINT_ADDENDUM_E_STATE_MACHINE_PRIMITIVE.md)
- [FLEET_BLUEPRINT_OVERRIDE_POLICY_AND_AUTHORITY_MODE.md](./FLEET_BLUEPRINT_OVERRIDE_POLICY_AND_AUTHORITY_MODE.md)
- [FLEET_BLUEPRINT_WORKER_RUNTIME_ADR.md](./FLEET_BLUEPRINT_WORKER_RUNTIME_ADR.md)

This plan breaks implementation into shippable phases tied to the current repo.

## 1. Current Repo Baseline

The current system already has:

- tenant fleet metadata API: [`src/app/api/tenant/fleets/route.ts`](../src/app/api/tenant/fleets/route.ts)
- tenant role enforcement: [`src/lib/tenant/auth.ts`](../src/lib/tenant/auth.ts)
- fleet dashboard routes: [`src/app/dashboard/fleet/page.tsx`](../src/app/dashboard/fleet/page.tsx), [`src/app/dashboard/fleet/[type]/page.tsx`](../src/app/dashboard/fleet/%5Btype%5D/page.tsx)
- template-only portal editor surface: [`src/app/dashboard/portal-editor/page.tsx`](../src/app/dashboard/portal-editor/page.tsx)
- current engagement portal authority route: [`src/app/api/engagements/[id]/portal-state/route.ts`](../src/app/api/engagements/%5Bid%5D/portal-state/route.ts)
- current user-facing templates route: [`src/app/api/templates/route.ts`](../src/app/api/templates/route.ts)

That means the implementation focus is not building the first UI. It is replacing room-centric authority with blueprint-centric authority without breaking the current operator workflow.

## 2. Phase Overview

| Phase | Goal | Exit Condition |
|---|---|---|
| `-1` | resolve architectural block-ons | addenda and worker ADR accepted |
| `0` | lock contract and shared types | payload schema and route contract frozen |
| `1` | add schema foundation | migrations `044` to `047` merged and verified |
| `2` | add admin template control plane | admin templates are authoritative and user template writes are blocked |
| `3` | move portal editor to tenant blueprint drafts | `/dashboard/portal-editor` saves draft payloads, not engagement `portal_state` |
| `4` | add version publish and rollout engine | immutable versions, dry-run, apply, retry, DLQ working |
| `5` | add room adoption, overlay, snapshot authority | room state resolves from blueprint + overlay + snapshot |
| `6` | rebuild fleet reads around status projection | `/dashboard/fleet` and `/dashboard/fleet/[type]` read blueprint adoption state |
| `7` | migrate pilot fleets and cut over legacy routes | selected fleets run in `dual_write`, then `blueprint` authority mode |
| `8` | cleanup and deprecate legacy paths | room-centric writes disabled for migrated fleets |
| `9` | activate state-machine runtime | machine-triggered rebuilds and transition logs are live |

## 3. Phase -1: Architectural Block-On Closure

Scope:

- stable element identity
- schema evolution registry
- resolver manifest
- client read consistency
- override policy and authority governance
- state-machine Option C decision
- worker runtime ADR

Deliverables:

- addenda accepted
- worker runtime decision accepted
- RFC references updated

Verification:

- no unresolved block-on gap remains implicit in the artifact set

## 4. Phase 0: Contract Freeze And Shared Types

Scope:

- confirm payload shape
- define schema versioning
- define override policy keys
- define rollout state constants
- define machine primitives in inert v1 form
- define stable element IDs on every addressable node

Files to add:

- `src/types/fleet-blueprint.ts`
- `src/types/fleet-rollout.ts`
- `src/types/fleet-machine.ts`
- `src/lib/blueprints/schema.ts`
- `src/lib/blueprints/validation.ts`
- `src/lib/blueprints/schema-migrations/index.ts`

Files to update:

- `src/lib/control-plane/types.ts`

Deliverables:

- TypeScript types mirroring the SQL and API specs
- one canonical `BlueprintPayloadV1` shape
- validation entrypoint used by APIs and editor
- migration registry bootstrapped even if only `v1`

Verification:

- unit tests for payload validation
- fixtures for valid, warning, and invalid payloads
- schema fixtures include stable IDs and inert machines

## 5. Phase 1: Schema Foundation

Scope:

- add migrations `044` to `047`
- add DB helpers and repository modules
- add RLS helper functions
- add resolver manifest fields

Files to add:

- `supabase/migrations/044_platform_templates_and_blueprints.sql`
- `supabase/migrations/045_blueprint_versions_and_rollouts.sql`
- `supabase/migrations/046_room_adoptions_overlays_and_snapshots.sql`
- `supabase/migrations/047_blueprint_rls_and_indexes.sql`
- `src/lib/tenant/blueprints.ts`
- `src/lib/tenant/rollouts.ts`
- `src/lib/portal-snapshots/store.ts`

Files to update:

- `src/lib/tenant/crud.ts`

Responsibilities:

- Data Platform owns migrations and SQL helper functions.
- Backend owns typed DB access wrappers.

Verification:

- migrations apply on a fresh DB
- migrations apply on an upgraded local snapshot
- RLS smoke tests for platform admin, tenant owner, tenant editor, viewer
- resolver manifest columns exist and are indexed

## 6. Phase 2: Admin Template Control Plane

Scope:

- create admin-only template APIs
- stop user-authored template creation as a product path
- keep a compatibility catalog if needed

Files to add:

- `src/app/api/admin/templates/route.ts`
- `src/app/api/admin/templates/[templateId]/route.ts`
- `src/app/api/admin/templates/[templateId]/versions/route.ts`
- `src/app/api/admin/templates/[templateId]/versions/[versionId]/publish/route.ts`
- `src/app/api/admin/templates/[templateId]/versions/[versionId]/deprecate/route.ts`
- `src/lib/admin/templates.ts`

Files to update:

- `src/app/api/templates/route.ts`
- `src/app/templates/page.tsx`

Responsibilities:

- Backend owns route handlers and audit writes.
- Product/UI owns catalog framing so `/templates` becomes browse/adopt, not tenant authoring.

Required behavior:

- tenant users can browse admin templates
- tenant users cannot create authoritative templates
- platform admins can publish template versions

Verification:

- admin template publish creates version lineage
- non-admin POST returns `403`
- existing tenant template browsing still works during transition

## 7. Phase 3: Tenant Blueprint Draft Authority

Scope:

- add tenant blueprint CRUD routes
- make portal editor load/save blueprint drafts
- keep legacy compatibility for unmigrated fleets
- expose authority-mode state in operator UI

Files to add:

- `src/app/api/tenant/fleet-blueprints/route.ts`
- `src/app/api/tenant/fleet-blueprints/[blueprintId]/route.ts`
- `src/app/api/tenant/fleet-blueprints/[blueprintId]/authority-mode/route.ts`
- `src/app/api/tenant/fleet-blueprints/[blueprintId]/draft/route.ts`
- `src/app/api/tenant/fleet-blueprints/[blueprintId]/validate/route.ts`
- `src/app/api/tenant/fleet-blueprints/[blueprintId]/publish/route.ts`
- `src/app/api/tenant/fleet-blueprints/[blueprintId]/versions/route.ts`
- `src/app/api/tenant/fleet-blueprints/[blueprintId]/upgrade-preview/route.ts`

Files to update:

- `src/app/dashboard/portal-editor/page.tsx`
- `src/components/dashboard/FleetPortalWorkbench.tsx`
- `src/components/dashboard/RevenueRoomClientPortal.tsx`
- `src/components/dashboard/Sidebar.tsx`

Responsibilities:

- Backend owns draft/version persistence and optimistic concurrency.
- Frontend owns draft fetch/save, lease refresh, conflict UI, and validation surfacing.

Critical rule:

- `Portal Editor` must stop persisting draft authority to engagement rows for blueprint-managed fleets.

Verification:

- edit/save increments `draftVersion`
- stale save returns conflict
- validation errors block publish
- current UI still works for fleets in `legacy_room`
- stable ID validation rejects malformed payloads

## 8. Phase 4: Version Publish And Rollout Engine

Scope:

- publish immutable blueprint versions
- add rollout dry-run, apply, retry, cancel
- add outbox and worker processing
- implement the worker runtime from the ADR
- add operational metrics and alerts

Files to add:

- `src/app/api/tenant/fleet-rollouts/dry-run/route.ts`
- `src/app/api/tenant/fleet-rollouts/route.ts`
- `src/app/api/tenant/fleet-rollouts/[rolloutId]/route.ts`
- `src/app/api/tenant/fleet-rollouts/[rolloutId]/items/route.ts`
- `src/app/api/tenant/fleet-rollouts/[rolloutId]/cancel/route.ts`
- `src/app/api/tenant/fleet-rollouts/[rolloutId]/retry-failed/route.ts`
- `src/app/api/tenant/fleet-rollouts/[rolloutId]/forward-rollback/route.ts`
- `src/lib/fleet-rollouts/create-dry-run.ts`
- `src/lib/fleet-rollouts/queue.ts`
- `src/lib/fleet-rollouts/process-item.ts`
- `src/lib/outbox/dispatch.ts`
- `src/workers/fleet-runtime.ts`

Files to update:

- `src/lib/tenant/blueprints.ts`

Responsibilities:

- Backend owns rollout creation, item generation, idempotency, and audit.
- Infra/backend owns queue worker entrypoint and retry policy.

Required operational rules:

- one active rollout per blueprint
- item processing is at-least-once and idempotent
- poison-pill rooms become `dead_lettered`
- fair scheduling by tenant is enforced

Verification:

- dry-run produces correct counts
- apply rollout creates items
- duplicate idempotency key returns original result
- bad room does not block the rollout
- worker metrics emit during local and staging runs

## 9. Phase 5: Adoption, Overlay, Resolver, Snapshot Authority

Scope:

- add room adoption records
- add overlay mutation route
- add snapshot build path
- switch preview/public reads to snapshot authority for migrated fleets
- persist resolver manifest and manifest hash
- enforce override policy by stable element ID

Files to add:

- `src/app/api/tenant/engagements/[engagementId]/blueprint-adoption/route.ts`
- `src/app/api/tenant/engagements/[engagementId]/overlay/route.ts`
- `src/app/api/tenant/engagements/[engagementId]/snapshot/route.ts`
- `src/app/api/tenant/engagements/[engagementId]/snapshot/rebuild/route.ts`
- `src/lib/portal-resolution/resolve-blueprint.ts`
- `src/lib/portal-resolution/merge-overlay.ts`
- `src/lib/portal-snapshots/build.ts`
- `src/lib/portal-snapshots/read.ts`

Files to update:

- `src/app/api/engagements/[id]/portal-state/route.ts`
- `src/lib/portal/published-room-snapshot.ts`

Responsibilities:

- Backend owns resolver, overlay policy enforcement, and snapshot immutability.
- Frontend owns room-level override UX only after policy data is available.

Critical rule:

- room preview and public reads must resolve from `published_portal_snapshots` once a fleet enters `blueprint` authority mode

Verification:

- overlay edit only stores diffs
- locked fields reject mutation
- snapshot rebuild is deterministic
- reads never mix snapshot versions
- property-based tests cover overlay merge behavior

## 10. Phase 6: Fleet Status Projection And Dashboard Read Cutover

Scope:

- add a read model for fleet room status
- update fleet directory and room tables to use adoption/rollout/snapshot state

Files to add:

- `src/app/api/tenant/fleets/[fleetId]/rooms/route.ts`
- `src/lib/fleet-status/read-model.ts`
- `src/lib/fleet-status/project.ts`

Files to update:

- `src/app/api/tenant/fleets/route.ts`
- `src/app/dashboard/fleet/page.tsx`
- `src/app/dashboard/fleet/[type]/page.tsx`
- `src/app/dashboard/fleet/[type]/triage/page.tsx`
- `src/components/dashboard/FleetCategoriesDirectory.tsx`

Responsibilities:

- Backend owns projection freshness and query shape.
- Frontend owns table filters and status presentation.

Required table columns:

- blueprint version
- latest available version
- rollout status
- override state
- missingBindingCount
- blockingEvidenceCount
- publishEligibility
- last propagated at

Verification:

- `/dashboard/fleet` shows category-level blueprint coverage
- `/dashboard/fleet/[type]` sorts/filters against projected status, not live expensive joins
- status field names match the RFC read model exactly

## 11. Phase 7: Pilot Migration And Dual-Write

Scope:

- seed pilot fleet blueprints
- backfill adoptions and snapshots
- run dual-write on selected fleets
- require manual approval for `authority_mode` transitions
- add authority transition audit support

Files to add:

- `supabase/migrations/048_blueprint_authority_governance_and_backfill.sql`
- `src/lib/migrations/fleet-blueprint-backfill.ts`
- `src/lib/migrations/portal-state-compat-sync.ts`

Files to update:

- `src/lib/tenant/crud.ts`
- `src/app/api/engagements/[id]/portal-state/route.ts`

Responsibilities:

- Data Platform owns backfill scripts and verification queries.
- Backend owns compatibility sync and route gating by `authority_mode`.

Pilot selection criteria:

- small number of fleets
- known placeholder room seed
- moderate evidence complexity
- operator team available for validation

Verification:

- snapshot parity checks pass
- no unexplained adoption gaps
- rollback drill completes
- snapshot and manifest hashes match old-path expectations for pilot cohorts

## 12. Phase 8: Legacy Write Shutdown And Cleanup

Scope:

- disable room-centric writes for migrated fleets
- keep compatibility reads only where still needed
- document removal path for `render_templates` and direct room publish logic

Files to add:

- `supabase/migrations/049_blueprint_cutover_cleanup.sql`

Files to update:

- `src/app/api/templates/route.ts`
- `src/app/api/engagements/[id]/portal-state/route.ts`
- `src/app/dashboard/portal-editor/page.tsx`

Responsibilities:

- Backend owns route deprecation and error behavior.
- Product/UI owns removing legacy affordances from operator screens.

Verification:

- blueprint-managed fleets return `409 BLUEPRINT_MANAGED` for legacy room writes
- support runbook exists for cutover and rollback

## 13. Phase 9: State-Machine Runtime Activation

Scope:

- activate persisted machine definitions
- ingest CRUD/domain events into machine transitions
- rebuild snapshots from machine state projections

Files to add:

- `src/lib/fleet-machines/compile.ts`
- `src/lib/fleet-machines/execute.ts`
- `src/lib/fleet-machines/project.ts`
- `src/workers/machine-runtime.ts`
- future migration for `engagement_machine_states`
- future migration for `engagement_machine_transitions`

Verification:

- event-driven transitions are deterministic
- machine projection changes rebuild snapshots
- room overlays cannot mutate machine topology

## 14. Route-By-Route Ownership

| Route | Source Of Truth | Primary Files |
|---|---|---|
| `/templates` | `platform_templates`, `platform_template_versions` | `src/app/templates/page.tsx`, `src/app/api/templates/route.ts`, `src/app/api/admin/templates/*` |
| `/dashboard/portal-editor` | `fleet_blueprint_drafts`, `fleet_blueprints` | `src/app/dashboard/portal-editor/page.tsx`, `src/components/dashboard/FleetPortalWorkbench.tsx`, `src/components/dashboard/RevenueRoomClientPortal.tsx`, `src/app/api/tenant/fleet-blueprints/*` |
| `/dashboard/fleet` | fleet directory + status projection | `src/app/dashboard/fleet/page.tsx`, `src/components/dashboard/FleetCategoriesDirectory.tsx`, `src/app/api/tenant/fleets/route.ts` |
| `/dashboard/fleet/[type]` | fleet room status projection | `src/app/dashboard/fleet/[type]/page.tsx`, `src/app/api/tenant/fleets/[fleetId]/rooms/route.ts` |
| `/dashboard/fleet/[type]/triage` | rollout items, drift, failures | `src/app/dashboard/fleet/[type]/triage/page.tsx`, `src/app/api/tenant/fleet-rollouts/[rolloutId]/items/route.ts` |
| engagement workspace portal controls | adoption, overlay, snapshots | `src/app/api/tenant/engagements/[engagementId]/*`, `src/app/api/engagements/[id]/portal-state/route.ts` |
| public portal read | `published_portal_snapshots` | snapshot read modules and existing public route handlers |

## 15. Testing Matrix

Minimum test coverage before broad cutover:

- payload validation unit tests
- schema migration registry tests
- API integration tests for blueprint draft conflict handling
- rollout idempotency tests
- rollout poison-pill isolation tests
- overlay policy enforcement tests
- property-based overlay merge tests
- snapshot monotonic read tests
- RLS tests for admin, owner, editor, viewer
- migration parity tests for pilot fleets
- load tests for fleet status projection and rollout fan-out
- failure-injection tests for worker restart, retry, and DLQ handling

## 16. Recommended First Shipping Slice

If the team needs the smallest useful slice:

1. Ship phases `0` to `3`.
2. Add publish-only versioning from phase `4`.
3. Delay full rollout worker fan-out until dry-run and single-fleet apply are stable.

Do not skip:

- optimistic draft concurrency
- immutable blueprint versions
- room adoption pointers
- snapshot authority for migrated fleets
