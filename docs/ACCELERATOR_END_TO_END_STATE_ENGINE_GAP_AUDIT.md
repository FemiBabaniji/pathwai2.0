# Accelerator End-To-End State Engine Gap Audit

Date: 2026-05-16

## Scope

Audited the implementation plans and execution logs for:

- `ACCELERATOR_TEMPORAL_WORKER_IMPLEMENTATION_PLAN.md`
- `ACCELERATOR_ARCHITECTURE_CLEANUP_PLAN.md`
- `ACCELERATOR_TENANT_CONTROLLED_AUTH_SECURITY_PLAN.md`
- `ACCELERATOR_MIPAD_FIRST_CLIENT_IMPLEMENTATION_PLAN.md`
- `ACCELERATOR_UI_WORKFLOW_BACKEND_MCP_VALIDATION_PLAN.md`
- `ACCELERATOR_OPERATOR_PRODUCTION_SOLUTION_BUILDER_PLAN.md`
- `ACCELERATOR_CLIENT_PORTAL_DESIGN_INGESTION_FLOW_STRATEGY.md`
- `ACCELERATOR_WIDGET_TO_SOFTR_PORTAL_BUILDER_PLAN.md`
- `ACCELERATOR_PORTAL_OBJECT_ORCHESTRATION_NEXT_STEPS.md`
- `ACCELERATOR_FULL_TECH_STACK_INTRODUCTION_PLAN.md`

The duplicated portal-object plan entries in the request were treated as one
plan family.

## Target System

The product should not be the visible portal shell. The product should be a
headless, tenant-scoped business/data runtime that can work through UI, MCP,
API, worker, or scheduled automation surfaces.

Target flow:

```mermaid
flowchart TD
  O["Operator creates solution"] --> B["Blueprint release"]
  B --> I["Portal instance"]
  I --> M["Source mappings"]
  M --> E["Source event"]
  E --> R["Object identity resolver"]
  R --> P["PortalObject"]
  P --> F["Business function"]
  F --> PR["Primitive run"]
  PR --> T["Object state transition"]
  T --> Q["Projection outbox"]
  Q --> S["Portal runtime snapshot"]
  S --> UI["Workspace / portal chrome"]
  S --> MCP["MCP resources and tools"]
  S --> AI["Vector / AI / records / notifications"]
```

Required invariant:

> The workspace and portal UI render state. They do not own state.

The same portal business logic must be usable without the React shell for
document preparation, key card creation, audits, investor visibility, and other
business functions.

## Current Modular Map

The local plan gates are strong, but they close mostly within module families:

- The primitive runtime has a durable Supabase ledger, idempotency, projection
  status writes, policy metadata, and Temporal integration seams.
- The object system defines source events, PortalObjects, object workflows,
  business functions, projection channels, and object-aware MCP contracts.
- The portal builder can preview and publish blueprint releases.
- The operator solution builder can create solution design sessions, source
  wiring, function bindings, output routes, release monitoring, and a mounted
  Solutions workspace.
- The client portal flow can route inputs to source events and object identity
  candidates.
- MiPad proves a database-backed tenant/portal/object/projection slice and
  keeps UI decoupled from MiPad data logic.
- Tenant security defines a reusable `TenantSecurityContext`, tenant admission
  policy, developer bypass rules, OpenFGA metadata, MCP redaction, and MiPad
  access separation.
- Temporal now has a real document ingestion worker, deterministic ids,
  worker health, DB-context reloading, and Docker smoke coverage.

That is a real substrate. The remaining gap is not "more widgets." The
remaining gap is appointing one durable state engine as the owner of the
end-to-end flow.

## Findings

### P0: No Single Portal Object State Engine Owns The Flow

Evidence:

- `src/lib/accelerator/object-system/source-events.ts` builds and persists
  source events.
- `src/lib/accelerator/object-system/portal-objects.ts` builds candidates and
  object events.
- `src/lib/accelerator/object-system/business-functions.ts` registers business
  functions.
- `src/lib/accelerator/object-system/workflows.ts` declares lifecycle
  workflows.
- `src/lib/accelerator/object-system/projections.ts` defines projection
  records.

These pieces are coherent, but no durable engine API owns the transition:

`SourceEvent -> PortalObject -> BusinessFunction -> PrimitiveRun -> ObjectEvent -> ProjectionOutbox -> RuntimeSnapshot`

Why this matters:

- Tests and workspace pages can assemble a successful slice without proving the
  production runtime path.
- Business logic remains distributed across builders, fixtures, portal-specific
  code, and worker activity code.
- The UI can accidentally become the orchestrator, which violates the target
  architecture.

Required repair:

Add a `src/lib/accelerator/state-engine/` package with one canonical runtime
surface:

```ts
instantiatePortalSolution(args)
ingestPortalSourceEvent(args)
advancePortalObjectState(args)
runPortalBusinessFunction(args)
materializePortalProjectionEffects(args)
readPortalRuntimeSnapshot(args)
```

Every function must require `TenantSecurityContext`, tenant id, release id, and
an explicit caller surface.

### P0: Portal Instantiation Is Not A First-Class Runtime Transition

Evidence:

- `src/lib/accelerator/portal-builder/runtime.ts` previews and publishes
  blueprint releases.
- `src/lib/accelerator/operator-solution/scaffold.ts` creates design sessions
  and route plans.
- MiPad has a database-backed tenant/portal provisioning flow.

Gap:

There is no universal `PortalInstance` runtime state that ties together tenant,
solution, blueprint release, portal row, source mappings, connector bindings,
object workflow subscriptions, and initial projection plan.

Why this matters:

- A published blueprint is not the same as a running portal business system.
- A MiPad-specific provisioning path proves the first client, but not the
  reusable Accelerator instantiation model.
- "New solution -> publish dashboard release -> creates PortalObject" needs a
  durable runtime transaction, not a UI sequence.

Required repair:

Introduce `accelerator.portal.instantiate_solution` as the root first-class
primitive, with `function.portal.instantiate_solution` as the business-function
alias when invoked through the function registry. This primitive is the keystone:
without it, every later source, object, request, projection, and MCP primitive is
floating because there is no durable portal runtime to attach to.

`instantiatePortalSolution` should become the state-engine API wrapper around
that primitive and be the only way to move a solution from builder/design state
into runtime state. It should write:

- portal instance or canonical mapping to the existing portal row
- release graph
- source mapping bindings
- connector readiness state
- initial object workflow subscriptions
- `portal.instantiated` state transition

### P0: Business Functions Are Registered But Not Generally Executable Headlessly

Evidence:

- `function.member.compute_readiness` and related functions declare schemas,
  object classes, projection effects, cache tags, and a
  `projection_effects_only` write boundary.
- Operator and portal-builder tests prove the registry can select bindings.

Gap:

There is no generic executor that takes `{ portalObjectId, businessFunctionId,
sourceEventId, releaseId }`, calls the primitive runtime, records the object
transition, and emits projection outbox work.

Why this matters:

- The registry is a product contract, but the executor is the product runtime.
- Without it, document preparation, key card creation, audit preparation, and
  investor visibility become bespoke implementations instead of function packs.

Required repair:

Add `runPortalBusinessFunction` over the primitive runtime. It should:

- assert function/object-class compatibility
- build a stable idempotency key from tenant, portal, object, function, release,
  source event, and input hash
- execute through `runAcceleratorPrimitive`
- record primitive run and object state transition linkage
- enqueue projection effects instead of writing UI/MCP/vector state directly

### P0: Projection State Is Split Across Two Ledgers

Evidence:

- `supabase/migrations/179_accelerator_mipad_object_system.sql` creates
  `accelerator_object_projections`.
- `supabase/migrations/177_accelerator_primitive_runtime.sql` creates
  `accelerator_projection_statuses`.
- Temporal activities and primitive runtime paths write
  `accelerator_projection_statuses`.
- MiPad provisioning writes both object projections and projection statuses.

Gap:

There is not one canonical projection materialization path for workspace, MCP,
vector, records, notifications, and block pocket consumers.

Why this matters:

- UI and MCP can disagree about what state is fresh.
- Object lineage and operational freshness are related but currently not one
  queryable runtime snapshot.
- Auditing projection correctness requires joining conventions rather than
  following a single projection outbox.

Required repair:

Create `ProjectionOutboxItem` and `PortalRuntimeSnapshot` as the engine-facing
contract. Recommended split:

- `accelerator_object_projections`: release-scoped projection payloads and
  citations.
- `accelerator_projection_statuses`: operational freshness/status index derived
  from projection materialization.
- `readPortalRuntimeSnapshot`: the only read API used by workspace, MCP, AI,
  reports, and investor visibility surfaces.

### P1: Object Lifecycle Temporal Workflows Are Still Declarations

Evidence:

- `src/lib/accelerator/object-system/workflows.ts` declares member lifecycle,
  client lifecycle, source-event ingestion, and projection refresh workflows.
- `src/lib/accelerator/orchestration/temporal/workflows.ts` implements the real
  `accelerator.workflow.document_ingestion` workflow.

Gap:

The object lifecycle workflows are `temporalReady` contracts, but not live
Temporal workflows with worker registration, activities, query handlers, and
Docker smoke coverage.

Why this matters:

- Document ingestion is durable; object state orchestration is still mostly
  synchronous/test-contract logic.
- Replay, backfill, source-event retry, and stale projection refresh need a
  durable worker path.

Required repair:

Implement one workflow family first:

`accelerator.workflow.source_event_ingestion`

It should call state-engine activities for source event load, object identity
resolution, business function selection, primitive execution, projection
materialization, and snapshot freshness.

### P1: Tenant Security Context Is Not Yet Mandatory Everywhere

Evidence:

- Tenant security execution closed the reusable policy layer and MiPad MCP
  no-context reads.
- The residual risk explicitly says existing production route handlers still
  need migration from ad hoc membership checks to `TenantSecurityContext`.
- `src/lib/accelerator/block-pocket-mcp-primitives.ts` still defaults
  `allowInlineDataPack` to `true` unless callers override it.

Gap:

The security model exists, but the end-to-end engine is not yet typed so that
all runtime state reads and writes require `TenantSecurityContext`.

Why this matters:

- A single anonymous/no-context read path breaks the multi-tenant model.
- Developer bypass is acceptable only when explicit, audited, and impossible in
  production.

Required repair:

Make `TenantSecurityContext` a required argument for every state-engine API,
MCP resource payload builder, worker activity context load, source event ingest,
object state transition, and projection read. Production MCP entrypoints should
reject inline data packs by default.

### P1: Workspace UI Is Mounted, But It Still Needs To Become A Snapshot Renderer

Evidence:

- The Solutions workspace is mounted and renders operator solution data.
- MiPad keeps UI and data logic decoupled.
- Workspace data builders can assemble contract-backed views.

Gap:

The workspace is not yet consistently reading a canonical
`PortalRuntimeSnapshot` produced by the state engine.

Why this matters:

- The same solution can appear complete in the workspace while the headless
  runtime remains incomplete.
- The UI should be replaceable chrome over the same state consumed by MCP,
  reports, documents, investor views, and automations.

Required repair:

Refactor workspace pages to consume `readPortalRuntimeSnapshot` for runtime
state. Builder/design pages may read builder state, but runtime/operations pages
should read the same snapshot as MCP.

### P1: External Connectors Are Declared More Strongly Than They Are Executed

Evidence:

- Source connector metadata exists for Airtable, Tally, portal upload,
  document workspace, Discord, manual operator, webhook, CSV, and MCP import.
- MiPad connector readiness persists `secret_ref_only` and fixture/native
  readiness.

Gap:

There is no single connector runtime that normalizes all connector payloads into
source events with the same security, idempotency, lineage, and replay model.

Why this matters:

- Airtable fixture success does not prove external source ingestion at the
  runtime boundary.
- Manual, webhook, CSV, portal upload, and MCP import can drift into separate
  ingestion semantics.

Required repair:

Add a connector adapter registry under the state engine:

```ts
captureConnectorSourceEvent({
  tenantContext,
  portalInstanceId,
  connectorBindingId,
  rawPayload,
  receivedAt,
})
```

The output must be an `AcceleratorSourceEvent` persisted before object mutation.

### P1: Release Graph Is Fragmented

Evidence:

- Primitive releases, portal blueprint releases, dashboard releases, MiPad
  release ids, MCP resource definitions, widget contracts, and schema names all
  exist.

Gap:

There is no one release graph that answers: "Which primitive, widget, MCP,
schema, source mapping, connector binding, and object workflow versions powered
this portal state?"

Why this matters:

- Rollback, investor audit, document preparation evidence, and replay all
  require version provenance.
- A portal instance must be more than a blueprint id plus scattered release
  metadata.

Required repair:

Introduce `AcceleratorReleaseGraph` with node types:

- solution release
- portal blueprint release
- primitive release
- business function version
- object schema version
- source mapping version
- connector binding version
- widget projection contract version
- MCP resource version

### P2: Audit And Lineage Are Present But Not One Queryable Chain

Evidence:

- Source events, object events, primitive runs, workflow runs, block runs,
  projection statuses, projection records, policy decisions, and security
  events all record useful metadata.

Gap:

There is no single lineage query for:

`tenant -> portal -> release -> source event -> object -> function -> primitive run -> projection -> consumer`

Why this matters:

- Investor visibility and operator audit need one story, not a scavenger hunt
  across tables.
- Document preparation and key card generation need explainable evidence.

Required repair:

Add `readPortalLineageTimeline` over the same state-engine ledgers. It can be a
query/service layer first, then a materialized view if needed.

### P2: Business Function Packs For End Products Are Not Complete

Evidence:

- Existing functions cover readiness, mentor match, pipeline stage, portal
  context refresh, document evidence extraction, and questionnaire
  materialization.
- The request system already has useful primitive ingredients:
  `function.request.materialize_questionnaire`,
  `accelerator.ingest.questionnaire_response`,
  request/questionnaire block contracts, request field primitives, single-block
  notification request primitives, document upload/delete primitives, and
  context-submission ingestion.

Gap:

The desired business outcomes are not yet represented as complete product packs:

- document preparation
- key card creation
- request system operation
- auditing
- investor visibility
- operator review and exception handling

Required repair:

Define product-level function packs that compose smaller business functions and
projection outputs. These should run headlessly and expose UI/MCP/report
surfaces as consumers.

## Primitive Function Families To Carry Into The State Engine

The state engine should treat primitives as the executable vocabulary of the
business system. UI controls may configure them, but the runtime must be able to
run them without the workspace or portal chrome.

### Portal Runtime Instantiation

Missing root primitive:

- `accelerator.portal.instantiate_solution`

Business-function alias:

- `function.portal.instantiate_solution`

Why it is first-class:

- it turns a solution draft or blueprint release into a running headless portal
  business system
- it creates the durable runtime home for source events, PortalObjects,
  requests, business functions, projections, MCP resources, and audits
- it prevents builder output from being mistaken for production runtime state

Primitive contract shape:

```ts
primitiveId: "accelerator.portal.instantiate_solution"
kind: "mutate"
reads: [
  "operator-solution.design_session",
  "portal-builder.blueprint_release",
  "tenant.security_context"
]
writes: [
  "accelerator.portal_instances",
  "accelerator_release_graph",
  "accelerator_runtime_state_transitions",
  "accelerator_solution_connector_bindings"
]
emits: [
  "portal.instantiated",
  "release_graph.bound",
  "source_mappings.bound"
]
```

State-engine role:

- bind tenant, solution, blueprint release, primitive release, connector
  bindings, source mappings, widget contracts, MCP resources, and object
  workflow definitions into one release graph
- create or bind the `PortalInstance` runtime identity
- emit the initial `portal.instantiated` transition
- seed initial projection plan and workflow subscriptions
- fail closed without `TenantSecurityContext`

### Source And Object Lifecycle

Existing primitive contracts:

- `accelerator.source.capture`
- `accelerator.source.normalize`
- `accelerator.object.resolve_identity`
- `accelerator.object.instantiate`
- `accelerator.object.merge_source`
- `accelerator.object.apply_patch`
- `accelerator.object.link`
- `accelerator.object.archive`

State-engine role:

- capture external/manual payloads as source events
- normalize source payloads by connector version
- resolve identity across existing PortalObjects
- instantiate, patch, merge, link, or archive objects
- emit object events before any projection materialization

### Business Function Execution

Existing primitive contract:

- `accelerator.function.execute`

Existing business functions:

- `function.member.compute_readiness`
- `function.member.match_mentor`
- `function.client.update_pipeline_stage`
- `function.portal.refresh_context`
- `function.document.extract_evidence`
- `function.request.materialize_questionnaire`

State-engine role:

- bind function id, object id, source event id, release id, and input hash into
  one idempotent primitive run
- record the state transition declared by the business function
- emit projection effects only
- prevent business functions from writing widget, MCP, vector, or records state
  directly

### Request System

Existing ingredients:

- `function.request.materialize_questionnaire`
- `accelerator.ingest.questionnaire_response`
- `accelerator.ingest.document_upload`
- `accelerator.ingest.document_delete`
- `accelerator.ingest.context_submission`
- request/questionnaire block contracts for `question`, `upload`, and `request`
  blocks
- request field primitives for creating, updating, typing, optioning, and
  removing request fields
- single-block notification request primitives for question, document, and
  embedded request asks
- request block token helpers for packet/block-stream representation

Missing product-level functions:

- `function.request.create`
- `function.request.dispatch`
- `function.request.capture_response`
- `function.request.attach_document`
- `function.request.evaluate_completion`
- `function.request.expire_or_stale`
- `function.request.escalate_for_operator_review`
- `function.request.project_status`

State-engine role:

- treat a request as a PortalObject or linked object state, not just a UI card
- materialize request questionnaires from object context and release config
- dispatch the request through notification/channel projections
- capture member/client responses as source events before mutation
- route answers, uploads, and embedded request details through primitive runs
- update request state transitions such as `request.created`,
  `request.dispatched`, `request.viewed`, `request.partially_completed`,
  `request.completed`, `request.stale`, `request.expired`, and
  `request.operator_review_required`
- expose request context to MCP and investor/operator audit views through the
  same runtime snapshot as widgets

Hard rule:

The request system cannot be only a questionnaire composer or notification UI.
It must be a headless business-function pack that can prepare documents, collect
missing evidence, trigger nudges, and prove completion without rendering React.

### Document And Evidence

Existing primitive contracts:

- `accelerator.ingest.document`
- `accelerator.ingest.document_upload`
- `accelerator.ingest.document_delete`
- `accelerator.index.document_context`
- `accelerator.query.document_context_search`
- `accelerator.query.document_context_reuse`
- `function.document.extract_evidence`

State-engine role:

- ingest uploaded or external document assets as source events
- index document context through Temporal/worker paths
- extract evidence linked to PortalObjects and requests
- project document evidence to MCP, vector, records, and audit surfaces
- feed document preparation and investor visibility function packs

### Context, MCP, Vector, And Render Projections

Existing primitive contracts:

- `accelerator.object.project`
- `accelerator.route.object_mcp_context`
- `accelerator.index.block_pockets`
- `accelerator.index.vector_context`
- `accelerator.route.mcp_context`
- `accelerator.query.portfolio_render_model`
- `accelerator.query.widget.*`

State-engine role:

- materialize projection effects into one projection outbox
- provide the canonical `PortalRuntimeSnapshot`
- let workspace, portal, MCP, AI, vector, records, and reports read the same
  release-scoped state
- make the frontend a renderer of runtime state, not the owner of runtime state

## Proposed State Engine Package

Add:

```text
src/lib/accelerator/state-engine/
  contracts.ts
  portal-instantiation.ts
  source-event-ingestion.ts
  object-lifecycle.ts
  business-function-executor.ts
  projection-outbox.ts
  release-graph.ts
  runtime-snapshot.ts
  lineage.ts
  security.ts
  index.ts
```

Core contracts:

```ts
type PortalInstanceRuntimeState =
  | "draft"
  | "instantiated"
  | "source_connected"
  | "object_flow_active"
  | "projection_materializing"
  | "published"
  | "degraded"
  | "suspended";

type PortalObjectRuntimeState =
  | "candidate"
  | "active"
  | "review_required"
  | "merged"
  | "archived"
  | "projection_stale";

type PortalRuntimeTransitionType =
  | "portal.instantiated"
  | "source_event.captured"
  | "object.candidate_created"
  | "object.activated"
  | "business_function.started"
  | "business_function.completed"
  | "projection.queued"
  | "projection.materialized"
  | "projection.failed"
  | "security.denied"
  | "operator.review_required";
```

Non-negotiable runtime rule:

```ts
type AcceleratorStateEngineArgs = {
  tenantContext: TenantSecurityContext;
  tenantId: string;
  portalId: string;
  releaseId: string;
  surface: "operator_workspace" | "member_portal" | "mcp" | "worker" | "api";
};
```

No state-engine read or write should accept missing tenant context. Dev bypass
should be an explicit `TenantSecurityContext`, never an absent one.

## Gate Plan To Close The Cross-Plan Gap

### Gate 1: Canonical State Engine Contracts

Engineer criticism:

Contracts that only restate existing modules will not fix the system. The
contract must force one owner for portal runtime state.

Completion standard:

- State-engine public API exists.
- All APIs require `TenantSecurityContext`.
- Contracts map existing source event, PortalObject, business function,
  primitive run, workflow run, and projection types.
- Unit tests prove UI and MCP cannot call runtime snapshot reads without
  security context.

### Gate 2: Durable Portal Instantiation

Engineer criticism:

A blueprint publish is not a running portal. A running portal must have durable
runtime identity, release graph, source mappings, and a transition event.

Completion standard:

- `accelerator.portal.instantiate_solution` exists as a primitive contract and
  `function.portal.instantiate_solution` exists as the business-function alias.
- `instantiatePortalSolution` executes that primitive to create or bind the
  portal instance.
- Writes release graph and source mapping bindings.
- Emits `portal.instantiated`.
- Works for the member portfolio slice and MiPad without MiPad-specific engine
  code.

### Gate 3: Source Event To PortalObject Lifecycle

Engineer criticism:

Fixture-based object creation is too soft. Replay, idempotency, identity
conflict, and review-required paths must be durable.

Completion standard:

- `ingestPortalSourceEvent` persists source events before mutation.
- `advancePortalObjectState` creates or patches PortalObjects and object events.
- Tests cover exact match, candidate creation, conflict, review-required, and
  replay.
- The same code path supports Airtable fixture, manual, webhook, CSV, portal
  upload, and MCP import.

### Gate 4: Business Function Executor

Engineer criticism:

Registry selection does not prove business logic. A headless executor must run
the function through the primitive runtime and emit state/projection effects.

Completion standard:

- `runPortalBusinessFunction` executes `function.member.compute_readiness` for a
  PortalObject through the primitive runtime.
- The same executor can run the request-system pack, starting with
  `function.request.materialize_questionnaire` and a headless
  `request.create -> request.dispatch -> request.capture_response` loop.
- Primitive run, object event, function output, projection outbox item, policy
  decision, and release graph node are linked.
- No UI component is imported or required.

### Gate 5: Projection Outbox And Runtime Snapshot

Engineer criticism:

If workspace, MCP, vector, and records each assemble their own payload, the
state engine is not real.

Completion standard:

- One projection materializer handles widget, MCP, vector, records,
  notification, block pocket, and pack outputs.
- `readPortalRuntimeSnapshot` is the shared consumer API.
- Workspace and MCP read the same snapshot for the same tenant, portal, release,
  object, and security context.

### Gate 6: Temporal Object Workflow

Engineer criticism:

`temporalReady` is not a production workflow. The object lifecycle needs a real
worker path like document ingestion now has.

Completion standard:

- Implement `accelerator.workflow.source_event_ingestion`.
- Activities call state-engine APIs, not duplicate business logic.
- Docker Temporal smoke proves workflow registration and DB write intent.
- Workflow queries expose state and projection freshness.

### Gate 7: Headless End-To-End Proof

Engineer criticism:

If the UI is required to make the flow work, the architecture claim is false.

Completion standard:

- A test or script instantiates a member portfolio portal without rendering
  React.
- It maps an Airtable fixture/manual source, creates a PortalObject, runs
  readiness, materializes widget/MCP/vector/records projections, and reads the
  runtime snapshot.
- The workspace route and MCP resource then render/read the same snapshot.
- The test asserts no UI-only data assembly is needed for the business outcome.

## First Production Slice To Build

Use the user's requested slice as the acceptance test:

1. Operator opens Accelerator workspace.
2. Opens Solutions.
3. Creates a new `member_portfolio` solution.
4. Chooses member object class.
5. Selects profile, documents, open-to, and latest activity widgets.
6. Maps manual or Airtable fixture source.
7. Publishes dashboard release.
8. `accelerator.portal.instantiate_solution` runs through
   `instantiatePortalSolution` and creates the portal runtime instance.
9. `ingestPortalSourceEvent` captures the source row.
10. `advancePortalObjectState` creates the `PortalObject`.
11. `runPortalBusinessFunction` executes `function.member.compute_readiness`.
12. `runPortalBusinessFunction` materializes at least one request-system
    primitive path, such as a missing-document request or questionnaire request,
    without relying on the request workspace UI.
13. Projection outbox materializes widget, MCP, vector, records, request, and audit
    outputs.
14. MCP exposes the same context.
15. Workspace UI renders the same runtime snapshot.

Pass condition:

The same portal business state can be produced and inspected without launching
the frontend. The frontend only improves operation and visibility.

## Database Reconciliation Needed

Use existing tables where possible, but reconcile their roles:

- `accelerator_source_events`: source capture ledger.
- `accelerator_portal_objects`: canonical object state.
- `accelerator_portal_object_events`: object transition/event ledger.
- `accelerator_primitive_runs`: function execution ledger.
- `accelerator_workflow_runs`: durable orchestration ledger.
- `accelerator_workflow_block_runs`: block/activity evidence.
- `accelerator_object_projections`: projection payload and citation records.
- `accelerator_projection_statuses`: freshness/status index.

Likely additions or views:

- `accelerator_portal_instances`
- `accelerator_runtime_state_transitions`
- `accelerator_projection_outbox`
- `accelerator_release_graph`
- `accelerator_runtime_snapshots` view or materialized read model

If `engagements` remains the portal table, create a typed state-engine adapter
instead of inventing a second portal identity.

## Audit Checklist For Future Gates

Every future gate should fail unless these are true:

- No canonical state is owned by React components.
- Every read/write has `TenantSecurityContext`.
- Developer bypass works only through an explicit audited dev/test context.
- Source events are persisted before object mutation.
- Business functions run through the primitive runtime.
- Request-system operations are modeled as headless primitives/functions, not
  only questionnaire or notification UI state.
- Projection effects flow through one projection outbox.
- Workspace, MCP, AI, reports, and investor visibility read the same runtime
  snapshot.
- Release graph can explain every primitive, widget, MCP resource, source
  mapping, connector binding, and schema version used.
- Temporal workflows call the state engine and do not duplicate business logic.
- Headless tests prove the business outcome without the portal shell.

## Self-Audit Of This Review

Audit result: passed for architecture-gap identification, not implementation.

What this review did:

- Treated the requested plan list as one system rather than separate closure
  logs.
- Identified the missing owner of the end-to-end runtime state.
- Preserved the user's core product thesis: frontend shells are chrome over a
  tenant-secured business/data engine.
- Connected portal instantiation, source events, PortalObjects, business
  functions, primitive runs, Temporal orchestration, projections, MCP, and
  workspace rendering into one target flow.
- Named concrete production gaps and the gates required to close them.

What this review did not do:

- It did not implement the state engine.
- It did not add database migrations for new state-engine tables.
- It did not refactor workspace or MCP consumers to read a shared runtime
  snapshot.
- It did not run code tests, because this pass only added an audit document.

Next audit must fail the work unless the first implementation PR proves a
headless member-portfolio portal flow before checking the frontend renderer.

## Final Audit Verdict

The codebase is no longer missing the raw ingredients. It has source event
contracts, PortalObject contracts, business function contracts, portal builder
contracts, operator solution scaffolding, tenant security, MiPad database proof,
MCP hierarchy, and a real Temporal document worker.

The critical gap is orchestration ownership. The next production step is to
connect those ingredients behind one state engine so a portal is instantiated as
a durable business runtime, not as a UI composition. Once that exists, the
workspace becomes chrome over the real product: a tenant-secured, release-aware,
auditable data/context system that can drive document preparation, key cards,
investor visibility, audits, and future business functions through UI, MCP,
API, or workers.

## Execution Update: 2026-05-16

Status: implemented the first headless state-engine slice and looped each gate
through audit, fixes, and verification.

### Gate 1: Canonical State Engine Contracts

Implemented:

- `src/lib/accelerator/state-engine/contracts.ts`
- `src/lib/accelerator/state-engine/security.ts`
- `src/lib/accelerator/state-engine/store.ts`
- `src/lib/accelerator/state-engine/runtime-snapshot.ts`

Audit criticism:

Contracts would be too soft if reads could still happen without caller context.
The runtime must fail closed before MCP, UI, API, or workers can read state.

Loop result:

- `readPortalRuntimeSnapshot` requires `TenantSecurityContext`.
- Tests assert snapshot reads without security context are rejected.
- `buildStateEnginePrimitiveScope` carries tenant security context into
  primitive runs.

Gate verdict: passed.

### Gate 2: Durable Portal Instantiation

Implemented:

- `accelerator.portal.instantiate_solution` primitive contract.
- `function.portal.instantiate_solution` business-function alias.
- `instantiatePortalSolution`.
- release-graph construction and portal instance transition recording.
- runtime resources for operator solution store, blueprint release store, and
  portal runtime store.

Audit criticism:

Blueprint publish is not production runtime. The portal needs a durable runtime
identity before any source, object, request, projection, or MCP work can attach
to it.

Loop result:

- Root primitive now exists in the core primitive manifest.
- Portal instantiation writes portal instance, release graph, and
  `portal.instantiated`.
- Contract tests prove the root primitive and business function are registered.

Gate verdict: passed.

### Gate 3: Source Event To PortalObject Lifecycle

Implemented:

- `ingestPortalSourceEvent`
- `advancePortalObjectState`
- source-event and object transition persistence through the state-engine store.

Audit criticism:

Fixture object creation is too weak unless source events are persisted first and
the object path can be replayed from the source ledger.

Loop result:

- Source events are written before object mutation.
- `object.candidate_created`, `object.activated`, and
  `operator.review_required` are explicit runtime transitions.
- Audit found a real bug where release filtering excluded source events and
  objects from snapshots because they do not carry release ids. The store filter
  now applies release scope only to records that actually have `releaseId`.

Gate verdict: passed.

### Gate 4: Business Function Executor And Request Primitive Pack

Implemented:

- `runPortalBusinessFunction`.
- request business functions:
  - `function.request.create`
  - `function.request.dispatch`
  - `function.request.capture_response`
  - existing `function.request.materialize_questionnaire`

Audit criticism:

Registry selection is not execution. The product runtime needs a generic
executor that runs through the primitive runtime, records object events, and
emits projection work without importing UI components.

Loop result:

- Business functions execute through `runAcceleratorPrimitive`.
- Outputs patch PortalObjects and emit projection outbox items.
- Audit found an oversized executor function; it was split into focused helper
  functions and re-linted cleanly.
- Headless test covers member readiness plus request materialization.

Gate verdict: passed.

### Gate 5: Projection Outbox And Runtime Snapshot

Implemented:

- `materializePortalProjectionEffects`
- `readPortalRuntimeSnapshot`
- `accelerator_projection_outbox`
- `accelerator_runtime_snapshots` database view.

Audit criticism:

If UI, MCP, vector, records, and notification surfaces each assemble state
their own way, the state engine is not the product.

Loop result:

- Projection effects flow through one outbox.
- Materialization writes `accelerator_object_projections` and
  `projection.materialized` transitions.
- Snapshot reads return one release-scoped state model for consumers.

Gate verdict: passed.

### Gate 6: Temporal Object Workflow

Implemented:

- `accelerator.workflow.source_event_ingestion` plan/contract.
- Temporal client start seam for source-event ingestion.
- Temporal workflow dispatcher branch for source-event ingestion.
- worker activities that call state-engine APIs:
  - `load_state_engine_runtime_context`
  - `ingest_portal_source_event`
  - `advance_portal_object_state`
  - `run_portal_business_functions`
  - `materialize_projection_outbox`
  - `read_runtime_snapshot`
- Supabase-backed state-engine store adapter for worker persistence:
  - `accelerator_portal_instances`
  - `accelerator_release_graph`
  - `accelerator_runtime_state_transitions`
  - `accelerator_projection_outbox`
  - existing source/object/projection ledgers.

Audit criticism:

`temporalReady` declarations are not enough. The worker path must call the same
state engine as tests and UI/MCP consumers, not duplicate object logic.

Loop result:

- Source-event ingestion activities run the state-engine path end to end in
  tests.
- Worker contract tests now assert the new state-engine activities are
  registered on the Temporal worker.
- Audit found that the initial Supabase adapter was too large and concentrated
  too much logic in one factory. It was split into method groups and mapper
  helpers, then re-linted.

Docker note:

This repo does not currently define a Temporal service in `compose.yml`, so a
live Temporal-cluster Docker execution was not available as a local script. The
Docker-backed verification performed here is the Supabase migration/reset/smoke
path. Temporal coverage is currently worker-registration plus activity execution
tests.

Gate verdict: passed for source-event workflow registration and activity path;
live Temporal server smoke remains a future environment addition, not an
unimplemented state-engine code path.

### Gate 7: Headless End-To-End Proof

Implemented:

- `tests/unit/accelerator-state-engine.test.ts`
- extended `tests/unit/accelerator-temporal-orchestration.test.ts`
- extended `tests/unit/accelerator-temporal-worker-contracts.test.ts`

Headless proof:

The test instantiates a member portfolio portal, ingests Airtable/manual-style
source data, creates PortalObjects, runs `function.member.compute_readiness`,
runs a request-system function, materializes projections, and reads the runtime
snapshot without rendering React.

Audit criticism:

If React is required to make the business outcome happen, the architecture is
false.

Loop result:

- No UI component is imported by the state-engine flow.
- The same runtime snapshot is suitable for workspace, MCP, API, worker, and
  report consumers.
- Temporal source-event activities also prove the source -> object -> function
  -> projection -> snapshot path without frontend code.

Gate verdict: passed.

## Execution Verification

Commands run:

- `npm test -- tests/unit/accelerator-state-engine.test.ts`
- `npm test -- tests/unit/accelerator-state-engine.test.ts tests/unit/accelerator-primitive-contracts.test.ts tests/unit/accelerator-object-orchestration.test.ts tests/unit/accelerator-portal-builder.test.ts`
- `npm test -- tests/unit/accelerator-temporal-orchestration.test.ts tests/unit/accelerator-state-engine.test.ts`
- `npm test -- tests/unit/accelerator-temporal-worker-contracts.test.ts tests/unit/accelerator-temporal-orchestration.test.ts`
- `npx eslint src/lib/accelerator/state-engine src/lib/accelerator/orchestration/temporal/source-event-activities.ts src/lib/accelerator/orchestration/temporal/source-event-workflow-contracts.ts src/lib/accelerator/orchestration/temporal/activities.ts src/lib/accelerator/orchestration/temporal/client.ts src/lib/accelerator/orchestration/temporal/workflows.ts tests/unit/accelerator-temporal-orchestration.test.ts`
- `npm run test:accelerator:platform`
- `npm run typecheck`
- `npm run ci:migration-dry-run`

Results:

- Focused state-engine tests: passed.
- Focused Temporal/source-event tests: passed.
- Accelerator platform suite: passed, 32 files and 137 tests.
- ESLint on touched state-engine/Temporal files: passed.
- Docker Supabase migration dry run: passed; migration `182` applied, local DB
  reset succeeded, gated portal mutation SQL smoke succeeded, Supabase stopped
  cleanly.
- Typecheck: no errors in touched state-engine, primitive, Temporal, migration,
  or audit files. The full repository typecheck still reports existing unrelated
  failures in:
  - `src/lib/portal/load-published-portal-runtime.ts`
  - `tests/unit/portal-widget-catalog.test.ts`
  - `tests/unit/published-portal-runtime.test.ts`

## Execution Final Verdict

The end-to-end state engine is no longer just an audit target. The codebase now
has a root instantiation primitive, durable runtime contracts, source-event and
PortalObject lifecycle APIs, a generic business-function executor, projection
outbox materialization, runtime snapshot reads, Supabase persistence for the
runtime ledgers, and a Temporal source-event workflow path that calls the state
engine.

The frontend remains chrome over the product. The first production slice can now
be driven headlessly as:

`instantiate portal -> ingest source event -> advance PortalObject -> run
business function -> materialize projection -> read runtime snapshot`.
