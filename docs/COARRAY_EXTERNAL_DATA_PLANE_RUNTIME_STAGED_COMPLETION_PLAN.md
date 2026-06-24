# CoArray External Data Plane Runtime Staged Completion Plan

## Target

Move CoArray from roughly **4/10** for the external-data-plane thesis to **8.5-9/10**: a credible production pilot where CoArray runs as a governed runtime beside customer-owned systems, emits variable AI/MCP outputs, and avoids becoming the default owner of customer data storage and security.

The target architecture is not "no UI." It is:

```text
external customer data plane
-> customer-side gateway or scoped connector
-> signed source event refs
-> external object authority binding
-> primitive execution
-> AI/MCP governed context/action layer
-> output-plane materialization
-> portal/app/report/workflow/vector/external writeback
-> receipt, replay, reconciliation
```

## Completion Definition

CoArray is "complete enough" for the thesis when one live pilot can prove:

1. A workflow runs without a CoArray portal open.
2. The external customer system remains authoritative.
3. CoArray can operate in `hash_ref_only` storage mode.
4. AI/MCP output cannot materialize without citations and policy.
5. The same runtime output can produce a portal/app view, MCP resource, report/workflow task, and external writeback.
6. External writeback produces ACK/failure receipts.
7. Projections can be deleted and rebuilt.
8. Policy rotation, duplicate events, stale connectors, failed writebacks, and worker restarts are tested.
9. Service-role access is not the normal customer/member runtime read path.
10. The buyer can understand CoArray as runtime infrastructure, not a portal builder.

## Stage 0: Lock The Pilot And Product Boundary

**Backend score after stage:** still 4/10, but directionally locked.

Do this before deeper engineering. Otherwise the architecture will drift back into portal-builder gravity.

### Scope

Pick one first-market pilot:

```text
program operator
source: Airtable or HubSpot/Salesforce
files: Drive/SharePoint or object-store fixture
workflow: member/founder profile enrichment + report + sponsor/investor-ready output
outputs: CoArray portal view, MCP resource, PDF/report artifact, external CRM/Airtable writeback
```

### Deliverables

- Write a one-page pilot contract: source systems, authoritative fields, output targets, policy roles, data-retention mode.
- Decide the default storage mode for the pilot: `hash_ref_only`.
- Declare CoArray-managed-copy mode as a fallback, not the strategic default.

### Exit Gate

The pilot can be expressed as this sequence:

```text
external event -> source ref -> object binding -> primitive -> output plane -> writeback ACK
```

If it cannot, the pilot is too vague.

## Stage 1: Introduce Runtime Scope Separate From Portal

**Backend score after stage:** 4.8/10.

This is the foundation. Until `portalId` stops being the authority key, CoArray is a headless portal runtime, not an external-data-plane runtime.

### Code Areas

- `src/lib/accelerator/state-engine/contracts.ts`
- `src/lib/accelerator/state-engine/source-event-ingestion.ts`
- `src/lib/accelerator/state-engine/object-lifecycle.ts`
- `src/lib/accelerator/state-engine/projection-outbox.ts`
- `src/lib/accelerator/primitives/runtime.ts`
- `src/lib/accelerator/object-system/source-events.ts`
- `src/lib/accelerator/object-system/portal-objects.ts`

### Migration Work

Add:

```text
203_accelerator_runtime_scopes.sql
```

Tables:

```text
accelerator_customer_data_planes
accelerator_external_systems
accelerator_runtime_scopes
accelerator_runtime_scope_projection_targets
```

Columns to add gradually:

```text
data_plane_id
runtime_scope_id
projection_target_id
projection_target_kind
```

Keep `portal_id` where existing portal projections need it, but stop making it the required runtime identity.

### Tests

Add:

```text
tests/unit/accelerator-runtime-scope-contracts.test.ts
tests/unit/accelerator-runtime-without-portal.test.ts
```

### Exit Gate

A unit test proves:

```text
source event -> object binding -> primitive run -> output outbox
```

with `runtimeScopeId` present and `portalId: null`.

## Stage 2: Add External Authority Binding And Data-Minimized Source Events

**Backend score after stage:** 5.5/10.

This stage prevents CoArray from accidentally becoming the customer database.

### Code Areas

- `src/lib/accelerator/object-system/source-events.ts`
- `src/lib/accelerator/object-system/portal-objects.ts`
- `src/lib/accelerator/state-engine/object-lifecycle.ts`
- `src/lib/accelerator/state-engine/supabase-store.ts`
- new `src/lib/accelerator/external-authority/`

### Migration Work

Add:

```text
204_accelerator_external_authority_refs.sql
```

Tables:

```text
accelerator_external_object_bindings
accelerator_external_field_authority_rules
accelerator_source_payload_refs
```

Add source-event fields:

```text
external_authority_ref
payload_storage_policy
redacted_payload_preview
customer_raw_payload_ref
```

Storage modes:

```text
hash_ref_only
redacted_summary
coarray_managed_copy
```

### Required Rule

For embedded mode:

```text
normalized_payload is optional/minimized
canonical_fields are derived cache only
external object id + authority rules decide truth
```

### Tests

Add:

```text
tests/unit/accelerator-external-data-plane-authority.test.ts
tests/unit/accelerator-source-event-raw-ref-boundary.test.ts
tests/unit/accelerator-object-field-authority.test.ts
```

### Exit Gate

A test proves CoArray can process an external event using:

- payload hash,
- customer raw payload ref,
- external object id,
- redacted/minimized payload,
- field authority rules,

without storing the full canonical customer record.

## Stage 3: Build The Output Plane

**Backend score after stage:** 6.4/10.

Current output routing names useful targets, but materialization is not real enough. This stage makes outputs first-class.

### Code Areas

Create:

```text
src/lib/accelerator/output-plane/contracts.ts
src/lib/accelerator/output-plane/materializers.ts
src/lib/accelerator/output-plane/portal-runtime.ts
src/lib/accelerator/output-plane/mcp-vector.ts
src/lib/accelerator/output-plane/report.ts
src/lib/accelerator/output-plane/workflow.ts
src/lib/accelerator/output-plane/external-writeback.ts
src/lib/accelerator/output-plane/index.ts
```

Modify:

- `src/lib/accelerator/object-system/projections.ts`
- `src/lib/accelerator/operator-solution/output-routing.ts`
- `src/lib/accelerator/state-engine/projection-outbox.ts`
- `src/lib/accelerator/state-engine/contracts.ts`

### Migration Work

Add:

```text
205_accelerator_output_routes.sql
206_accelerator_output_materialization_receipts.sql
```

Core records:

```text
output_route_id
runtime_scope_id
target_kind
target_system_id
required_citation_policy
required_policy_class
materialization_status
receipt_id
receipt_hash
```

Target kinds:

```text
portal_projection
app_runtime
mcp_resource
vector_index
report_artifact
workflow_task
notification
external_writeback
customer_app_state
```

### Tests

Add:

```text
tests/unit/accelerator-output-plane-materialization.test.ts
tests/unit/accelerator-output-routing-durable-plan.test.ts
tests/unit/accelerator-output-routes-rls-policy.test.ts
```

### Exit Gate

One primitive output materializes to:

```text
portal/app projection
MCP resource
report artifact or workflow task
external writeback proposal
```

and every materialization creates a receipt.

## Stage 4: Add Governed External Writeback

**Backend score after stage:** 7.1/10.

This is the decisive proof that CoArray is not only reading and projecting. It can cause change in the customer system under policy and leave evidence.

### Code Areas

Create:

```text
src/lib/accelerator/writeback/contracts.ts
src/lib/accelerator/writeback/propose.ts
src/lib/accelerator/writeback/validate.ts
src/lib/accelerator/writeback/dispatch.ts
src/lib/accelerator/writeback/receipts.ts
src/lib/accelerator/writeback/compensation.ts
src/lib/accelerator/writeback/index.ts
```

Add primitives:

```text
accelerator.writeback.propose
accelerator.writeback.validate
accelerator.writeback.dispatch
accelerator.writeback.record_ack
accelerator.writeback.compensate
```

### Migration Work

Add:

```text
207_accelerator_external_writeback_lifecycle.sql
```

Tables:

```text
accelerator_writeback_proposals
accelerator_writeback_dispatches
accelerator_writeback_receipts
accelerator_writeback_compensations
```

### Required Lifecycle

```text
proposal
-> policy check
-> dry run
-> operator approval or auto-approval policy
-> dispatch
-> external ACK/failure
-> compensation/retry/reconcile
```

### Tests

Add:

```text
tests/unit/accelerator-external-writeback-lifecycle.test.ts
tests/unit/accelerator-writeback-idempotency.test.ts
tests/unit/accelerator-writeback-compensation.test.ts
tests/integration/accelerator-external-writeback-temporal.test.ts
```

### Exit Gate

The pilot external system receives a writeback, and CoArray records:

- proposal,
- policy decision,
- dry-run hash,
- primitive run id,
- projection id,
- dispatch id,
- external ACK id,
- external version after write.

## Stage 5: Harden AI/MCP As Governed Output Bus

**Backend score after stage:** 7.7/10.

AI/MCP should be allowed to propose and route outputs, not silently mutate state.

### Code Areas

- `src/lib/accelerator/block-pocket-mcp-primitives.ts`
- `src/lib/accelerator/block-pocket-mcp-contracts.ts`
- `src/lib/accelerator/block-pocket-mcp-scope-authorization.ts`
- `src/lib/accelerator/client-portal/ai-mcp-projection.ts`
- `src/lib/accelerator/operator-solution/output-routing.ts`
- new `src/lib/accelerator/output-plane/mcp-tools.ts`

### MCP Tool Rule

Allow:

```text
propose_output_materialization
inspect_output_receipt
inspect_projection_freshness
read_citation_packet
```

Block in production:

```text
direct raw data read
direct object mutation
direct writeback dispatch without policy/approval
caller-supplied context packs
```

### Tests

Add:

```text
tests/unit/accelerator-mcp-output-citation-policy.test.ts
tests/unit/accelerator-mcp-output-materialization-tool.test.ts
tests/unit/accelerator-mcp-denied-action-behavior.test.ts
```

### Exit Gate

An MCP caller can propose a report, portal projection, or writeback proposal, but cannot execute unreviewed writes or access raw customer data.

## Stage 6: Customer-Side Gateway Harness

**Backend score after stage:** 8.2/10.

This stage proves custody. It can start as a local harness before becoming a deployable agent.

### Code Areas

Create:

```text
src/lib/accelerator/customer-gateway/contracts.ts
src/lib/accelerator/customer-gateway/source-adapters.ts
src/lib/accelerator/customer-gateway/raw-payload-store.ts
src/lib/accelerator/customer-gateway/policy-adapter.ts
src/lib/accelerator/customer-gateway/writeback-adapter.ts
src/lib/accelerator/customer-gateway/harness.ts
```

### Harness Components

Simulate:

```text
customer CRM/Airtable table
customer object store
customer IAM policy
customer vault/token store
customer event bus
customer writeback API
```

### Tests

Add:

```text
tests/unit/accelerator-customer-side-gateway-boundary.test.ts
tests/integration/accelerator-customer-gateway-harness.test.ts
tests/integration/accelerator-customer-iam-policy-rotation.test.ts
```

### Exit Gate

The runtime can complete the pilot loop while:

- raw payload stays in customer-side harness,
- CoArray stores hash/ref/receipts,
- customer policy decides access,
- customer writeback API receives the governed update.

## Stage 7: Replay, Rebuild, Chaos, And Operator Recovery

**Backend score after stage:** 8.7/10.

Replay must become product behavior, not test-only comfort.

### Code Areas

- `src/lib/accelerator/app-runtime/restore-replay.ts`
- `src/lib/accelerator/orchestration/temporal/`
- `src/lib/accelerator/state-engine/runtime-snapshot.ts`
- `src/lib/accelerator/output-plane/materializers.ts`
- `src/lib/accelerator/writeback/receipts.ts`
- new `src/lib/accelerator/reconciliation/`

### Recovery Actions

Add operator-grade commands:

```text
replay_source_event
replay_primitive_run
rebuild_projection_target
reconcile_writeback_receipt
quarantine_stale_output
rotate_policy_and_recheck_access
```

### Tests

Add:

```text
tests/integration/accelerator-external-data-plane-replay.test.ts
tests/integration/accelerator-external-data-plane-chaos.test.ts
tests/integration/accelerator-output-rebuild-determinism.test.ts
tests/integration/accelerator-policy-rotation-replay.test.ts
```

Chaos scenarios:

```text
duplicate webhook
worker crash after source event
worker crash after proposal before writeback
stale connector
policy rotation during run
failed writeback
schema migration
deleted projections
```

### Exit Gate

An operator can intentionally delete all derived projections and rebuild:

```text
portal/app output
MCP resource
report/workflow output
external writeback receipt state
```

from source refs, primitive runs, release graph, and external ACKs.

## Stage 8: Live Pilot Hardening

**Backend score after stage:** 9/10 for first market.

Do not broaden the market yet. Prove one program-ops pilot end to end.

### Pilot Acceptance

The pilot must show:

```text
Airtable/CRM event
-> customer-side or scoped connector event
-> data-minimized source event
-> external object binding
-> primitive execution
-> AI/MCP context with citations
-> portal/app view
-> report/workflow output
-> external writeback ACK
-> replay/rebuild drill
```

### Production Gates

- No hidden full-payload storage in embedded mode.
- No direct UI writes to canonical state.
- No service-role normal member/customer reads.
- No AI/MCP output without citations.
- No external writeback without ACK/failure receipt.
- No live pilot without replay drill.

### Exit Gate

Customer says:

> CoArray is the governed runtime behind this workflow.

not:

> CoArray is our portal.

## Suggested PR Sequence

### PR 1: Runtime Scope Contracts

Adds runtime/data-plane scope types and tests without changing existing behavior.

### PR 2: Portal-Optional Local Runtime Proof

Makes local state-engine path work with `portalId: null` behind a compatibility adapter.

### PR 3: External Authority Tables

Adds external systems, object bindings, field authority rules, and source payload storage policies.

### PR 4: Data-Minimized Source Event Mode

Adds `hash_ref_only` mode and tests that full payload storage is not required.

### PR 5: Output Plane Contracts

Adds durable output route/materialization/receipt types and in-memory materializers.

### PR 6: Output Plane Supabase Persistence

Adds output route and receipt migrations plus store adapters.

### PR 7: Writeback Lifecycle

Adds propose/validate/dispatch/ACK/compensation primitives with fake external adapter.

### PR 8: MCP Output Proposal Tool

Adds safe MCP tool for proposing materialization while preserving read-context restrictions.

### PR 9: Customer Gateway Harness

Adds local customer-side data plane fixture with raw store, IAM, event bus, and writeback API.

### PR 10: Replay And Chaos

Adds replay/rebuild/reconcile commands and chaos tests.

### PR 11: Pilot Integration

Connects the program-ops pilot flow and produces the demo/proof artifact.

## What Not To Build Yet

Do not start with:

- a generic enterprise connector marketplace,
- a full customer-side deployable agent before the harness proves the protocol,
- a new large UI surface,
- broad multi-industry ontology,
- direct AI write tools,
- data warehouse synchronization,
- heavy compliance posture before custody boundaries are real.

The next value is not breadth. It is one undeniable closed loop.

## Resource Estimate

With one strong backend engineer:

```text
Stage 0: 1-2 days
Stage 1: 4-7 days
Stage 2: 5-8 days
Stage 3: 6-10 days
Stage 4: 6-10 days
Stage 5: 4-7 days
Stage 6: 6-10 days
Stage 7: 6-12 days
Stage 8: 5-10 days
```

Realistic total for a credible pilot: **6-10 weeks**.

With two engineers, the work can compress only after Stage 2:

- Engineer A: runtime scope, state engine, migrations.
- Engineer B: output plane, MCP, writeback, gateway harness.

Do not parallelize Stage 1 and Stage 2 too aggressively. Those define the contracts everything else rests on.

## Metrics

Track progress by proof, not by files shipped:

```text
4/10: internal headless runtime exists
5/10: runtime scope separated from portal
6/10: external authority + data-minimized source events
7/10: output plane + writeback lifecycle
8/10: customer gateway + governed MCP output bus
9/10: replayable live pilot with external ACKs
10/10: repeatable deployments across multiple customers with customer IAM/storage options
```

## Final Recommendation

Build in this order:

```text
runtime scope
-> external authority
-> data minimization
-> output plane
-> writeback receipts
-> MCP proposal tools
-> customer gateway harness
-> replay/chaos
-> live pilot
```

This is the shortest path from impressive backend substrate to credible embedded runtime.
