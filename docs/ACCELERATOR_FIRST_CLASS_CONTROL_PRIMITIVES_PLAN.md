# Accelerator First-Class Control Primitives Plan

## Purpose

Add eight first-class Accelerator primitives that make releases, projections,
runtime snapshots, lineage, and request lifecycle behavior explicit platform
contracts.

Required primitives:

- `accelerator.release.bind_graph`
- `accelerator.projection.materialize_outbox`
- `accelerator.snapshot.read_runtime`
- `accelerator.lineage.read_timeline`
- `accelerator.request.create`
- `accelerator.request.dispatch`
- `accelerator.request.capture_response`
- `accelerator.request.evaluate_completion`

These should become core primitive contracts, not helpers hidden inside routes,
widgets, request components, or MIPAD-specific code.

## Current Context

The repo already has the right substrate:

- split primitive contract modules under `src/lib/accelerator/packet/contracts`
- object/source primitives in `object-primitives.ts`
- release binding logic in `primitives/release.ts`
- runtime, workflow, projection status, and Temporal worker scaffolding
- request/block primitives and questionnaire block stream work

Gap: the platform does not yet expose release graph binding, projection outbox
materialization, runtime snapshot reads, lineage reads, or request lifecycle as
first-class primitive contracts.

## Design Rule

The primitives should form one platform control-plane family:

```text
release graph
  -> request lifecycle
  -> source/response capture
  -> primitive/workflow runs
  -> projection outbox
  -> runtime snapshot
  -> lineage timeline
```

Routes and UI call these primitives. They should not rebuild the behavior.

## Contract Placement

Add:

```text
src/lib/accelerator/packet/contracts/control-plane.ts
```

Export it from:

```text
src/lib/accelerator/packet/contracts/manifest.ts
src/lib/accelerator/packet/primitive-contracts.ts
```

Keep the file under 350 lines. If it grows, split:

```text
contracts/release-projection.ts
contracts/snapshot-lineage.ts
contracts/request-lifecycle.ts
```

## Primitive Contracts

| Primitive | Kind | Purpose |
| --- | --- | --- |
| `accelerator.release.bind_graph` | `mutate` | Persist a release graph that binds primitives, resources, widgets, workflows, policies, vector schema, MCP schema, and cache tags. |
| `accelerator.projection.materialize_outbox` | `project` | Drain projection effects/outbox rows into widget, MCP, vector, block-pocket, and runtime status projections. |
| `accelerator.snapshot.read_runtime` | `query` | Read the current runtime state for a tenant/portal/release without touching UI render state. |
| `accelerator.lineage.read_timeline` | `query` | Read a time-ordered lineage timeline across source events, object events, primitive runs, workflow blocks, projections, requests, and responses. |
| `accelerator.request.create` | `mutate` | Create a request as a versioned block sequence tied to tenant, portal, object, release, and requester. |
| `accelerator.request.dispatch` | `mutate` | Dispatch a request through allowed channels and emit auditable delivery/outbox state. |
| `accelerator.request.capture_response` | `ingest` | Capture member/client response payloads into source events and request response blocks. |
| `accelerator.request.evaluate_completion` | `project` | Evaluate request completion from block answers, required evidence, policy, and freshness rules. |

Do not add a new primitive kind unless the existing kinds cannot model the
behavior. These map cleanly to `mutate`, `ingest`, `query`, and `project`.

## Resource Bindings

Add resource definitions only where existing resources are not precise enough.

| Resource | Need |
| --- | --- |
| `resource.release_graph_store` | Release graph, graph hash, compatibility metadata. |
| `resource.projection_outbox_store` | Pending projection effects and materialization leases. |
| `resource.runtime_snapshot_store` | Runtime read model for release/primitive/workflow/projection state. |
| `resource.lineage_timeline_store` | Time-ordered event/run/projection/request timeline reads. |
| `resource.request_store` | Request definitions, block sequences, dispatches, responses, completion state. |
| `resource.delivery_adapter` | Email, portal notification, Slack/Discord, webhook dispatch boundary. |

Reuse existing `resource.queue`, `resource.block_stream_store`,
`resource.source_event_store`, `resource.portal_object_store`,
`resource.object_projection_store`, `resource.mcp_adapter`, and
`resource.next_data_cache` where possible.

## Primitive Details

### `accelerator.release.bind_graph`

- Reads: primitive manifest, resource registry, widget manifest, workflow
  versions, policy model, vector schema, MCP schema.
- Writes: release graph store and primitive release table.
- Emits: `release.graph_bound`.
- Cache tags: primitive release, runtime snapshot, MCP/schema.
- Policy: owner/admin/system only.
- Idempotency: tenant id, release id, manifest hash, graph hash.

### `accelerator.projection.materialize_outbox`

- Reads: projection outbox, object projection effects, primitive runs.
- Writes: object projections, projection statuses, block-pocket index status,
  vector refresh markers, MCP advertised resources.
- Emits: `projection.outbox_materialized`.
- Cache tags: widget projection, block-pocket index, vector source context.
- Policy: worker/system, operator replay allowed.
- Idempotency: tenant id, portal id, release id, outbox batch id.

### `accelerator.snapshot.read_runtime`

- Reads: release graph, primitive runs, workflow runs, projection statuses,
  connector health, request status.
- Writes: none.
- Emits: `runtime.snapshot_read`.
- Policy: no mutation; tenant-scoped read.
- Use in operator monitor, MCP, and AI planning.

### `accelerator.lineage.read_timeline`

- Reads: source events, object events, block streams, request events, primitive
  runs, workflow block runs, projection statuses.
- Writes: none.
- Emits: `lineage.timeline_read`.
- Policy: relationship-aware read with redaction.
- Must return time, source, parent latch, child latch, release id, and actor.

## Request Lifecycle Primitives

### `accelerator.request.create`

- Creates a request as a block sequence.
- Attaches tenant, portal, object, release, due date, request owner, and policy.
- Writes request store and block stream.
- Emits `request.created`.

### `accelerator.request.dispatch`

- Sends or schedules the request through approved delivery adapters.
- Writes dispatch attempts and delivery outbox rows.
- Emits `request.dispatched`.
- Must be idempotent by request id, channel, recipient, release id.

### `accelerator.request.capture_response`

- Captures responses as source events first.
- Writes response blocks and source-event linkage.
- Emits `request.response_captured`.
- Must support portal form, upload, webhook, email reply, and operator entry.

### `accelerator.request.evaluate_completion`

- Reads request definition, required blocks, responses, documents, freshness,
  and policy.
- Writes completion projection and next action.
- Emits `request.completion_evaluated`.
- Must explain missing fields and stale evidence for nudges.

## Runtime And Temporal Integration

Temporal should orchestrate request lifecycle and projection outbox work, but
these primitives remain the source of contract truth.

First Temporal workflows:

- request dispatch workflow
- request response evaluation workflow
- projection outbox materialization workflow

Each workflow activity should call `runAcceleratorPrimitive`, not duplicate the
primitive behavior.

## MCP And AI Integration

Expose these read surfaces to MCP:

- runtime snapshot resource
- lineage timeline resource
- request state resource
- release graph resource

MCP must never accept caller-supplied data packs as trusted context. It should
read server-loaded projections filtered by tenant policy and relationship
checks.

## Migration Plan

### Phase 1: Manifest Contracts

- Add `control-plane.ts`.
- Add the eight contracts.
- Add resource definitions.
- Extend primitive contract tests to require the eight IDs.

Exit gate: manifest and static gates pass.

### Phase 2: Stores And Schemas

- Add Zod schemas for each input/output.
- Add repository interfaces for release graph, projection outbox, runtime
  snapshot, lineage timeline, and request store.
- Add migrations only after repository contracts are stable.

Exit gate: schema tests and repository mocks pass.

### Phase 3: Runtime Handlers

- Register default handlers for query primitives.
- Implement mutate/project handlers behind store interfaces.
- Make missing stores fail in production recording mode.

Exit gate: primitive runtime tests cover success, idempotency, denial, and
failure recording.

### Phase 4: Request System Migration

- Route current request/questionnaire creation through
  `accelerator.request.create`.
- Route dispatch through `accelerator.request.dispatch`.
- Route answer/upload capture through `accelerator.request.capture_response`.
- Route status/nudge checks through `accelerator.request.evaluate_completion`.

Exit gate: current request table behavior is unchanged but backed by primitives.

### Phase 5: MIPAD Proof

- Use MIPAD honoree update/document requests as the first client proof.
- Show lineage from request creation to dispatch, response capture, completion,
  projection outbox, runtime snapshot, and MCP timeline.

Exit gate: MIPAD operator can see request lifecycle and AI/MCP can cite it.

## Tests

- Manifest includes all eight primitive IDs.
- Every new primitive has lifecycle, cache tags, resource bindings, and policy.
- Query primitives have `mutationPolicy: none`.
- Request primitives are tenant-scoped and release-aware.
- Projection outbox materialization writes projection statuses.
- Runtime snapshot never imports UI state.
- Lineage timeline redacts raw content for unauthorized actors.
- MIPAD request lifecycle produces source events before object/projection state.

## Non-Negotiables

- No file over 350 lines.
- No UI component imports in contract/runtime/store modules.
- No request response can update canonical state without a source event.
- No projection can be considered fresh without a release id and primitive run id.
- No timeline entry without time, tenant, release, actor, and provenance.
