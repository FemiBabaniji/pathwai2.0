# Accelerator Portal Object Orchestration Next Steps

## Purpose

This plan follows `ACCELERATOR_FULL_TECH_STACK_INTRODUCTION_PLAN.md`.

The next platform move is to make every external input instantiate or update a
typed portal object, then run business functions against that object through the
primitive runtime. UI, MCP, vector, pack, records, and notifications become
outputs of the same object workflow.

```text
source event
  -> normalized source payload
  -> portal object identity resolution
  -> member/client object instantiated or patched
  -> business function primitive runs
  -> workflow/block ledger records the run
  -> projections update UI, MCP, vector, pack, and records
```

## Research Anchors

- Retool data sources are configured resources: https://docs.retool.com/data-sources/concepts
- Retool workflows run blocks over resources and prior block outputs:
  https://docs.retool.com/workflows/quickstart
- Retool query caching has explicit stale-data tradeoffs:
  https://docs.retool.com/queries/concepts/caching
- Retool source control uses versioned platform releases:
  https://docs.retool.com/source-control/quickstart
- MCP exposes tools for actions, resources for context, and prompts for
  templates: https://modelcontextprotocol.io/docs/learn/architecture

## Current Constraints

- `src/lib/accelerator/packet/primitive-contracts.ts` is over the 350-line cap.
- `src/lib/accelerator/primitives/runtime.ts` is over the 350-line cap.
- `src/lib/accelerator/primitives/resources.ts` has core resources but no named
  source connector or object store resources.
- `src/lib/accelerator/primitives/mcp.ts` exposes primitive/release metadata,
  but not object-scoped resources.
- `SourceEvent`, `PortalObject`, `BusinessFunction`, and object projections do
  not yet exist as first-class contracts.

Do not add object orchestration into oversized files. Split first, then extend.

## Retool Mapping

| Retool capability | Accelerator next object |
| --- | --- |
| Data source | `AcceleratorSourceConnector` and resource registry entry. |
| Resource query | `accelerator.source.normalize.*` primitive. |
| Workflow block | Object primitive run with block output. |
| Reusable query/function | `AcceleratorBusinessFunction`. |
| App state | Portal object projection read by widgets. |
| Query cache | Object/release/policy scoped cache tags. |
| Source control release | Object schema and function manifest in primitive release. |
| Run history | Source event, object event, primitive run, workflow block run. |

## Target Contracts

### Source Event

```ts
type AcceleratorSourceEvent = {
  sourceEventId: string;
  sourceKind: "airtable" | "tally" | "portal_upload" | "document_workspace" | "discord" | "manual" | "webhook" | "csv" | "mcp_import";
  tenantId: string;
  portalId: string | null;
  externalId: string | null;
  occurredAt: string;
  acceptedAt: string;
  payloadHash: string;
  rawPayloadRef: string | null;
  normalizedPayload: Record<string, unknown>;
};
```

### Portal Object

```ts
type AcceleratorPortalObject = {
  objectId: string;
  tenantId: string;
  portalId: string | null;
  objectClass: "member" | "client" | "company" | "request" | "document" | "evidence";
  lifecycleState: "candidate" | "active" | "needs_review" | "merged" | "archived";
  sourceIdentities: readonly AcceleratorObjectSourceIdentity[];
  canonicalFields: Record<string, unknown>;
  derivedFields: Record<string, unknown>;
  version: number;
  headHash: string;
};
```

### Business Function

```ts
type AcceleratorBusinessFunction = {
  functionId: string;
  allowedObjectClasses: readonly AcceleratorPortalObject["objectClass"][];
  inputSchema: string;
  outputSchema: string;
  stateTransition: string | null;
  primitiveId: string;
  projectionEffects: readonly AcceleratorProjectionEffect[];
  cacheTags: readonly string[];
  mcpExposure: "none" | "resource" | "tool";
};
```

## New Primitive Families

Add these as split contract modules, not inside the current monolith.

```text
accelerator.source.capture
accelerator.source.normalize
accelerator.object.resolve_identity
accelerator.object.instantiate
accelerator.object.merge_source
accelerator.object.apply_patch
accelerator.object.link
accelerator.object.archive
accelerator.function.execute
accelerator.object.project
accelerator.route.object_mcp_context
```

## Resources To Add

Extend `AcceleratorResourceRegistry` with:

```text
resource.source_event_store
resource.source_connector.airtable
resource.source_connector.tally
resource.source_connector.webhook
resource.source_connector.csv
resource.portal_object_store
resource.object_identity_index
resource.business_function_registry
resource.object_projection_store
```

Each resource must declare auth mode, tenant scope, environment, cache policy,
allowed primitive kinds, observability labels, and version.

## Build Sequence

### Phase 1: Split The Existing Primitive Surface

- Split `primitive-contracts.ts` into type, lifecycle, core primitive, widget,
  source/object primitive, and manifest files.
- Split `primitives/runtime.ts` into run types, idempotency, execution,
  workflow binding, stores, and error classification.
- Keep barrel exports stable so existing callers do not churn.

Exit gate:

- No touched source file over 350 lines.
- Existing primitive runtime tests still pass.

### Phase 2: Add Source Event Contracts

- Add `src/lib/accelerator/object-system/source-events.ts`.
- Add Zod schemas for source event input and normalized payload envelope.
- Add source connector registry with Airtable, Tally, portal upload, document
  workspace, Discord, manual operator, webhook, CSV, and MCP import.
- Persist source events before object mutation.

Exit gate:

- Every ingested payload has `sourceEventId`, `occurredAt`, `acceptedAt`,
  `payloadHash`, and source connector version.

### Phase 3: Add Portal Object Contracts

- Add `src/lib/accelerator/object-system/portal-objects.ts`.
- Define object classes for `member`, `client`, `company`, `request`,
  `document`, and `evidence`.
- Add source identity rules:
  - Airtable record id
  - email
  - domain
  - portal participant id
  - document content hash
  - questionnaire response id
  - external webhook id
- Add object event types: instantiated, patched, merged, linked, archived.

Exit gate:

- An input can create a candidate object without touching UI code.
- Identity resolver can return exact, candidate, conflict, or review-required.

### Phase 4: Add Object Business Functions

- Add `src/lib/accelerator/object-system/business-functions.ts`.
- Register functions as primitive-backed units:
  - `function.member.compute_readiness`
  - `function.member.match_mentor`
  - `function.client.update_pipeline_stage`
  - `function.portal.refresh_context`
  - `function.document.extract_evidence`
  - `function.request.materialize_questionnaire`
- Each function declares state transition, projection effects, cache tags,
  idempotency, and MCP exposure.

Exit gate:

- A business function cannot write directly to pack/widget/vector/MCP stores.
- It emits projection effects consumed by runtime/outbox workers.

### Phase 5: Add Object Workflow Definitions

- Add workflow definitions:
  - `accelerator.workflow.member_object_lifecycle`
  - `accelerator.workflow.client_object_lifecycle`
  - `accelerator.workflow.source_event_ingestion`
  - `accelerator.workflow.object_projection_refresh`
- Each workflow block is a primitive run with input/output hashes.
- Use Temporal later for durable execution; until then, record workflow/block
  runs through existing primitive workflow stores.

Exit gate:

- A source event can be replayed without duplicating object state.
- Workflow history explains which business functions ran and why.

### Phase 6: Add Projection Channels

Projection effects should write to named outputs:

```text
object_projection.pack
object_projection.widget
object_projection.mcp_resource
object_projection.vector_chunk
object_projection.block_pocket
object_projection.records
object_projection.notification
```

Each projection stores source event id, object id, primitive run id, release id,
projection status, and freshness time.

Exit gate:

- UI reads object/widget projections.
- MCP reads server-loaded object resources.
- AI/vector answers cite object -> source event -> block/chunk lineage.

### Phase 7: Add Object-Aware MCP

Expose these resource shapes:

```text
accelerator://objects/{objectClass}/{objectId}
accelerator://objects/{objectClass}/{objectId}/timeline
accelerator://portals/{portalId}/objects
accelerator://portals/{portalId}/context
accelerator://source-events/{sourceEventId}
accelerator://business-functions
```

Expose these tools through runtime only:

```text
search_portal_objects
get_portal_object_context
apply_object_business_function
inspect_object_projection_freshness
```

Exit gate:

- MCP never accepts caller-supplied packs in production mode.
- Tool discovery is filtered by actor, tenant, release, and policy.

## First End-To-End Proof

Use the smallest valuable path:

```text
Airtable founder row or Tally response
  -> source event captured
  -> normalized into member object candidate
  -> identity resolver creates or updates objectClass="member"
  -> `function.member.compute_readiness` runs
  -> workflow/block run recorded
  -> pack and widget projection refresh
  -> MCP object resource returns object context
  -> vector/AI citation points back to source event
```

## Acceptance Gates

- No source, mutation, ingestion, or MCP tool bypasses primitive runtime.
- No new object contract file over 350 lines.
- Every source event has stable idempotency and payload hash.
- Every portal object mutation records source event, object event, primitive run,
  and release.
- Every business function declares allowed object classes and projection effects.
- Every projection records freshness and stale/failure state.
- MCP object resources load server-side through policy and release scope.
- AI answers can cite source event -> object -> function -> projection lineage.

## Immediate PR Order

1. Split oversized primitive files.
2. Add source event and connector contracts.
3. Add portal object and identity resolver contracts.
4. Add business function registry.
5. Add object primitive contracts.
6. Add object projection effect contracts.
7. Add object-aware MCP resource/tool definitions.
8. Add one end-to-end fixture test for source event to member projection.
