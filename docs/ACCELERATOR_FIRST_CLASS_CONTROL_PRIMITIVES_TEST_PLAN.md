# Accelerator First-Class Control Primitives Test Plan

## Purpose

Prove that the new control primitives work as one headless data architecture,
not as UI-specific behavior.

The acceptance chain is:

```text
release graph
  -> request block sequence
  -> dispatch
  -> response capture
  -> completion evaluation
  -> projection outbox materialization
  -> runtime snapshot
  -> lineage timeline
  -> MCP/AI retrieval
```

If this chain passes without rendering the portal UI, the primitives are real.
The UI then becomes one projection over the same state engine.

## Primitives Under Test

- `accelerator.release.bind_graph`
- `accelerator.projection.materialize_outbox`
- `accelerator.snapshot.read_runtime`
- `accelerator.lineage.read_timeline`
- `accelerator.request.create`
- `accelerator.request.dispatch`
- `accelerator.request.capture_response`
- `accelerator.request.evaluate_completion`

## Current Test Spine

Use the existing tests as anchors:

- `tests/unit/accelerator-primitive-contracts.test.ts`
- `tests/unit/accelerator-primitive-runtime.test.ts`
- `tests/unit/accelerator-workflow-state-model.test.ts`
- `tests/integration/accelerator-temporal-worker.test.ts`
- `tests/unit/block-pocket-mcp-server-harness.test.ts`
- `tests/unit/accelerator-mipad-first-client.test.ts`
- `tests/unit/questionnaire-block-primitives.test.ts`
- `tests/unit/accelerator-context-ledger.test.ts`
- `tests/unit/accelerator-requests-workspace.test.ts`
- `tests/unit/accelerator-platform-static-gates.test.ts`

The missing proof is a single end-to-end control-plane harness that makes all
eight primitives collaborate around one portal/member/request scenario.

## Canonical Fixture

Create one reusable fixture:

```text
tests/fixtures/accelerator-control-plane-flow.ts
```

Fixture story:

- tenant: `tenant_mipad`
- portal: `portal_honoree_portfolio`
- object: `member_honoree_001`
- release: `release_control_plane_001`
- request: `request_speaker_readiness_update`
- blocks: text answer, date answer, file upload, consent checkbox
- dispatch channel: portal notification plus email adapter stub
- response: member answer plus document upload
- evaluation: complete after all required blocks are present
- projections: widget status, block pocket, vector marker, MCP resource
- times: fixed UTC timestamps across each lifecycle event

Every layer should reuse this fixture instead of inventing local mini-worlds.

## Test Layer 1: Manifest And Static Gates

Add or extend:

```text
tests/unit/accelerator-control-primitives-contracts.test.ts
```

Assertions:

- all eight primitive IDs exist in `listAcceleratorPrimitiveContracts`
- each primitive has input/output schema metadata
- each primitive has resource bindings and cache tags
- each primitive requires known release compatibility
- request mutation primitives require write permission classes
- snapshot and lineage primitives have read-only mutation policy
- projection materialization is worker/operator replay scoped
- every resource binding resolves through `getAcceleratorResource`
- contract modules remain under 350 lines

Exit gate:

```bash
npx vitest run tests/unit/accelerator-control-primitives-contracts.test.ts tests/unit/accelerator-platform-static-gates.test.ts
```

## Test Layer 2: Headless Primitive Harness

Add:

```text
tests/unit/accelerator-control-primitives-headless.test.ts
```

Use in-memory stores for:

- release graph store
- request store
- source event store
- primitive run store
- workflow block store
- projection outbox store
- runtime snapshot store
- lineage timeline store

Test the full chain:

1. bind the release graph
2. create the request from block sequence
3. dispatch it through stub delivery adapter
4. capture a response as source event plus answer blocks
5. evaluate completion
6. materialize projection outbox
7. read runtime snapshot
8. read lineage timeline

Assertions:

- no UI import or render state is needed
- every persisted record has tenant, portal, object, release, and time fields
- request blocks preserve order and stable IDs
- response answers latch to the correct request block IDs
- completion explains missing required blocks before the final response
- outbox rows are drained exactly once
- snapshot contains current request, projection, and workflow state
- timeline is strictly time ordered
- timeline includes parent/child latches from release to projection
- repeated calls with the same idempotency keys do not duplicate records

Exit gate:

```bash
npx vitest run tests/unit/accelerator-control-primitives-headless.test.ts
```

## Test Layer 3: Database And Security

Add:

```text
tests/integration/accelerator-control-primitives-db.test.ts
```

Use the existing Supabase mock first. Add migration dry-run coverage after the
schema stabilizes.

Assertions:

- Tenant A cannot read Tenant B requests, responses, snapshots, or timelines
- worker/system actors can materialize projection outbox rows
- member actors can only capture responses for allowed portal/object scope
- operator actors can replay safe projection batches
- duplicate dispatch does not create duplicate delivery attempts
- duplicate response capture with same payload hash is idempotent
- changed response payload creates a new source event version
- runtime snapshot query does not mutate tables
- lineage read applies redaction for actor permissions
- document upload/delete goes through source event and request block linkage

Exit gate:

```bash
npx vitest run tests/integration/accelerator-control-primitives-db.test.ts
```

## Test Layer 4: Temporal Orchestration

Add:

```text
tests/integration/accelerator-control-primitives-temporal.test.ts
```

Workflows to prove:

- request dispatch workflow
- response evaluation workflow
- projection outbox materialization workflow

Assertions:

- each activity calls the primitive runtime
- workflow memo includes tenant, portal, request, release, and source event refs
- retry after dispatch does not send duplicate notifications
- retry after response capture does not duplicate answers
- retry after projection write does not duplicate object projections
- failure records primitive run status and projection status
- replay can rebuild the runtime snapshot from durable state

Exit gate:

```bash
npx vitest run tests/integration/accelerator-temporal-worker.test.ts tests/integration/accelerator-control-primitives-temporal.test.ts
```

## Test Layer 5: MCP And AI Retrieval

Add:

```text
tests/unit/accelerator-control-primitives-mcp-ai.test.ts
```

Extend the MCP harness only after the headless test passes.

Queries to test:

- community-level: "Which honoree profiles are missing speaker readiness?"
- portal-level: "What changed in this honoree portfolio?"
- object-level: "What did this member submit for the speaker request?"
- request-level: "Which required blocks are incomplete?"
- document-level: "Which uploaded file supports the readiness answer?"

Assertions:

- MCP uses server-loaded context only
- retrieval returns the right block pockets, not the whole portal blob
- answers cite request ID, block ID, source event ID, and primitive run ID
- newer timestamped response beats stale response
- redacted actors cannot see private answer payloads
- AI context includes timeline and freshness metadata
- query result can explain why a pocket was selected

Exit gate:

```bash
npx vitest run tests/unit/block-pocket-mcp-server-harness.test.ts tests/unit/accelerator-control-primitives-mcp-ai.test.ts
```

## Test Layer 6: UI Projection Smoke

Add:

```text
tests/e2e/accelerator-control-primitives-operator-flow.spec.ts
```

Browser scenario:

- operator opens accelerator workspace
- operator creates or selects the fixture portal
- operator creates the request from reusable blocks
- operator dispatches request
- member response is simulated through the public/portal route
- dashboard updates from runtime snapshot
- timeline drawer reads lineage timeline
- AI/MCP inspection panel shows scoped context

Assertions:

- UI calls API routes that invoke primitives
- UI does not write request/projection state directly
- table/filter/search primitives still render consistently
- request status changes after projection materialization
- timeline contains the same event IDs as the headless harness
- no cross-tenant data is visible in browser route responses

Exit gate:

```bash
npx playwright test tests/e2e/accelerator-control-primitives-operator-flow.spec.ts
```

## Test Layer 7: Operability Gates

Add operational assertions after the functional gates pass:

- every primitive run emits a structured log event
- every outbox batch has a lease ID and materialization count
- cache invalidation tags include tenant, portal, and release scope
- runtime snapshot read has a bounded query count
- lineage read supports time-window pagination
- failed primitive run exposes retryability and human action hint
- worker health includes active release graph hash

Suggested file:

```text
tests/unit/accelerator-control-primitives-operability.test.ts
```

## Implementation Order

1. Add manifest/static tests for the eight primitive contracts.
2. Add the canonical fixture.
3. Build in-memory stores for the headless harness.
4. Implement the headless full-chain test.
5. Add DB/security integration coverage.
6. Add Temporal workflow coverage.
7. Add MCP/AI retrieval coverage.
8. Add browser smoke only after backend gates are green.
9. Add operability/performance assertions.

Do not start with the browser test. The browser is an acceptance smoke, not the
source of truth.

## Production Acceptance

The system works when this command group passes:

```bash
npx vitest run \
  tests/unit/accelerator-control-primitives-contracts.test.ts \
  tests/unit/accelerator-control-primitives-headless.test.ts \
  tests/integration/accelerator-control-primitives-db.test.ts \
  tests/integration/accelerator-control-primitives-temporal.test.ts \
  tests/unit/accelerator-control-primitives-mcp-ai.test.ts \
  tests/unit/accelerator-control-primitives-operability.test.ts

npx playwright test tests/e2e/accelerator-control-primitives-operator-flow.spec.ts
```

Required proof:

- one fixture can drive runtime, database, Temporal, MCP, AI, and UI tests
- all writes go through primitives
- all reads come from snapshots, projections, lineage, or MCP resources
- retries are idempotent
- tenant boundaries hold
- time ordering is deterministic
- AI retrieval selects the correct pocket of information per query
