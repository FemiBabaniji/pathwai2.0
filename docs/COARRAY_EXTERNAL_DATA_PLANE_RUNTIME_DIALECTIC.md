# CoArray External Data Plane Runtime Dialectic

## Objective

Create the hard version of the thesis:

> CoArray should become a governed execution runtime that can operate inside or beside an external customer data plane. AI/MCP should funnel variable outputs into whatever deliverable is needed: CoArray portals, generated app runtimes, external writebacks, reports, workflow tasks, vector context, notifications, or operator queues. CoArray should avoid becoming the long-term owner of customer data storage and customer security risk.

This is not a UI-minimalism argument. It is a custody and authority argument.

Founder intention is not evidence. The evidence is whether the runtime can operate when:

- customer systems remain authoritative,
- raw customer data stays customer-side by default,
- CoArray stores only execution metadata, hashes, refs, policy decisions, and projection state where possible,
- every output is policy-gated, cited, replayable, and reconciled,
- portals are optional projections, not the system of record.

## Current Verdict

CoArray already has credible internal runtime primitives: source events, object identity, primitive runs, release graphs, projection outbox, MCP resources, vector governance, app runtime artifacts, and release-scoped access controls.

But the current architecture is still too portal-centered to prove the external customer data plane thesis. The strongest code paths still require `portalId` for source event ingestion, object advancement, projection materialization, SQL storage, release-scoped RLS, and app runtime durability. That proves a headless portal runtime more than it proves a customer-owned data-plane runtime.

The next category jump is not more UI. It is:

```text
customer data plane remains authoritative
-> CoArray customer-side runtime gateway receives scoped events/refs
-> signed source event envelope is created
-> external object identity is bound without copying truth
-> primitive executes under policy
-> AI/MCP consumes governed resource handles
-> projection outbox emits variable deliverables
-> external writeback receives ACK/failure
-> all outputs can be rebuilt, revoked, replayed, and cited
```

## Three-Way Discussion

### 1. Strategic Investor Position

The weak company is an AI portal builder.

The strong company is a governed runtime for operational AI inside customer data planes.

Enterprise UI is abundant. Enterprise trust is scarce. The market does not need another place to copy customer data into a prettier workspace. It needs a way to let AI perform variable operational work while preserving authority, policy, lineage, and reversibility.

The strategic asset is not customer data. Owning customer data increases security burden and makes CoArray look like a vendor silo. The strategic asset is the transformation grammar:

- source event contracts,
- external object identity binding,
- primitive execution semantics,
- policy decisions,
- projection contracts,
- AI/MCP resource handles,
- writeback acknowledgements,
- replay and reconciliation.

If customers describe CoArray as "our portal," the category collapses. If customers describe CoArray as "the runtime behind this workflow," the company is more interesting.

The investable wedge is one ugly workflow where deterministic automation fails:

- diligence or application review,
- member/profile enrichment,
- document extraction and evidence assembly,
- compliance or onboarding review,
- sponsor/client reporting,
- request triage and follow-up.

The wedge must output to multiple places: a portal view, an MCP resource, a report, and at least one external system of work. Without external writeback, CoArray is still mostly internal projection infrastructure.

### 2. Head Of Engineering Position

The architecture should stop assuming CoArray is the data plane.

Target shape:

```text
customer VPC/account
  -> customer sources: CRM, Airtable, warehouse, object store, files, IAM, vault
  -> CoArray customer-side gateway/agent
  -> local raw payload refs, field authority map, scoped connector tokens
  -> primitive execution sandbox or remote invocation boundary
  -> projection/writeback adapter

CoArray control plane
  -> release graph
  -> primitive catalog
  -> policy templates
  -> projection schemas
  -> MCP resource manifests
  -> run metadata, hashes, refs, health, replay UI
```

No raw customer data leaves the customer plane by default. If it must leave, that is an explicit deployment mode with a retention policy and customer acceptance.

The runtime needs a first-class customer data plane scope, not a portal scope pretending to be one. `portalId` should become one optional projection target under a broader `runtimeScopeId` or `dataPlaneId`.

The dangerous failure mode is service-role convenience. Service-role reads can exist for trusted provisioning and internal maintenance. Normal runtime reads must be capability-scoped, customer-policy-scoped, or customer-side-agent mediated. AI/MCP must never get ambient database access.

Every AI/MCP output needs:

- source event id or source event ref,
- external system id,
- external object id,
- primitive run id,
- policy decision id,
- release id,
- projection id,
- freshness status,
- redaction state,
- writeback proposal or ACK where applicable.

Without those, AI output is just ungoverned automation with a nice interface.

### 3. Code Evidence Position

CoArray has the right internal bones:

- `src/lib/accelerator/object-system/source-events.ts` supports source event envelopes with source kind, connector id/version, external id, payload hash, idempotency, raw payload ref, and normalized payload.
- `src/lib/accelerator/object-system/portal-objects.ts` derives source identities and handles exact/candidate/conflict/review-required object resolution.
- `src/lib/accelerator/primitives/runtime.ts` records primitive execution with tenant, portal, actor, surface, release, hashes, idempotency, policy, observability, status, and resource handles.
- `src/lib/accelerator/object-system/projections.ts` already treats pack, widget, MCP resource, vector chunk, records, block pocket, and notification as derived projection channels with required lineage.
- `src/lib/accelerator/operator-solution/output-routing.ts` already models variable output routes: MCP, vector, operator ask, webhook/CRM, report, and notification.
- `src/lib/accelerator/client-portal/ai-mcp-projection.ts` creates MCP resources/tools with citations and freshness warnings.
- `src/lib/accelerator/block-pocket-mcp-primitives.ts` requires scoped MCP calls to load context server-side and describes MCP as an adapter, not the source of truth.
- `src/lib/accelerator/block-pocket-mcp-scope-authorization.ts` adds signed scope authorization and durable access checks.
- `src/lib/accelerator/app-runtime/restore-replay.ts` has restore/replay semantics for portal app artifacts, with external state recovery proof concepts.
- `supabase/migrations/201_accelerator_release_scoped_data_plane_rls.sql` tightens release-scoped read access.

The gaps are also concrete:

- `supabase/migrations/179_accelerator_mipad_object_system.sql` and `182_accelerator_state_engine_runtime.sql` make `portal_id` `NOT NULL` across source events, objects, transitions, projections, release graphs, portal instances, and outbox.
- `src/lib/accelerator/state-engine/source-event-ingestion.ts`, `object-lifecycle.ts`, and `projection-outbox.ts` throw if `context.portalId` is missing.
- CoArray still persists meaningful customer data in `normalized_payload`, `canonical_fields`, and `derived_fields`. That is acceptable for a CoArray-owned app runtime mode, but it is not the default posture for an embedded customer data-plane runtime.
- The object model has `externalId`, `sourceIdentities`, and `rawPayloadRef`, but not a durable external authority map with field-level ownership and writeback receipts.
- Projection channels do not yet include first-class `external_writeback`, `report_artifact`, `workflow_task`, or `customer_vector_index` targets.
- Output routing has `webhook_crm`, but the writeback lifecycle is not yet typed as proposal -> dry run -> policy decision -> dispatch -> ACK/failure -> compensation/replay.
- Current RLS hardening is useful, but it is still CoArray/Supabase-owned data-plane security. It does not prove customer-side IAM, customer-side RLS, or customer-owned raw data custody.

## Synthesis

The correct thesis is not "interface-less."

The correct thesis is:

> CoArray is an authority-preserving execution runtime. It lets customer-owned data planes call governed AI/workflow primitives and receive typed outputs without making CoArray the canonical database.

Portals still matter, but only as one projection. A CoArray portal is a first-class deliverable, not the center of the architecture.

MCP still matters, but only as a governed resource/action boundary. MCP is not the platform. It is the adapter through which AI sees redacted, scoped, cited context and invokes allowed primitives.

The customer data plane is the center. CoArray should sit beside it as a control plane and runtime gateway.

## Target Architecture

```mermaid
flowchart LR
  subgraph Customer["Customer data plane"]
    CRM["CRM / Airtable / ERP"]
    WH["Warehouse / DB"]
    FS["Files / object store"]
    IAM["Customer IAM / policy"]
    Vault["Customer vault"]
  end

  subgraph Gateway["CoArray customer-side gateway"]
    Event["Signed source event envelope"]
    Bind["External object binding"]
    RawRef["Raw payload refs only"]
    LocalPolicy["Capability and field policy"]
    Writeback["Writeback adapter"]
  end

  subgraph Runtime["CoArray runtime"]
    Release["Release graph"]
    Primitive["Primitive runner"]
    MCP["AI/MCP resource handles"]
    Outbox["Projection outbox"]
    Replay["Replay / reconciliation"]
  end

  subgraph Outputs["Variable outputs"]
    Portal["CoArray portal"]
    App["Generated app runtime"]
    External["External writeback"]
    Report["Report / artifact"]
    Vector["Vector / context index"]
    Queue["Workflow task / notification"]
  end

  CRM --> Event
  WH --> Event
  FS --> RawRef
  IAM --> LocalPolicy
  Vault --> LocalPolicy
  Event --> Bind
  Bind --> Primitive
  LocalPolicy --> Primitive
  Release --> Primitive
  Primitive --> MCP
  Primitive --> Outbox
  MCP --> Outbox
  Outbox --> Portal
  Outbox --> App
  Outbox --> External
  Outbox --> Report
  Outbox --> Vector
  Outbox --> Queue
  External --> Writeback
  Writeback --> CRM
  Writeback --> WH
  Outbox --> Replay
```

## Data Custody Rule

CoArray should store by default:

- source event ids and hashes,
- external system ids,
- external object ids,
- raw payload refs,
- primitive run records,
- input/output hashes,
- policy decisions,
- release ids,
- projection status,
- writeback proposal and ACK metadata,
- redacted summaries when required,
- replay and reconciliation metadata.

CoArray should avoid storing by default:

- full canonical customer records,
- long-lived raw payloads,
- full customer documents,
- customer secrets,
- broad copied datasets for convenience,
- uncontrolled vector chunks from customer data,
- member/customer access state that can only be enforced by CoArray.

If CoArray stores raw data for a deployment, it should be a named deployment mode, not the default architecture.

## Required Invariants

1. Customer source systems remain authoritative at object and field level.
2. Every mutation enters through a signed source event, external ACK, operator decision, or primitive run.
3. UI never mutates canonical state directly.
4. MCP/AI sees resource handles and redacted context, not ambient database access.
5. Every output cites source event/ref, external object binding, primitive run, policy decision, release, projection, and freshness.
6. Every external writeback has an idempotency key, dry-run result, policy decision, dispatch result, and ACK/failure record.
7. Projections can be deleted and rebuilt from source events, external refs, and primitive runs.
8. Runtime can execute without any CoArray portal page open.
9. The same primitive output can materialize into a portal, app runtime, external system, report, vector index, or workflow task.
10. Service-role access is limited to provisioning/worker paths and is not the normal member/customer runtime read model.

## Codebase Evolution

### 1. Introduce Customer Data Plane Scope

Add first-class contracts:

```text
customer_data_planes
external_systems
external_object_bindings
runtime_scopes
runtime_scope_projection_targets
```

Then refactor:

- `AcceleratorStateEngineContext.portalId` becomes optional for runtime execution.
- New `runtimeScopeId` or `dataPlaneId` becomes required for source events, objects, transitions, projections, and primitive runs.
- `portalId` becomes a projection target id when the output is a CoArray portal.

Affected code:

- `src/lib/accelerator/state-engine/contracts.ts`
- `src/lib/accelerator/state-engine/source-event-ingestion.ts`
- `src/lib/accelerator/state-engine/object-lifecycle.ts`
- `src/lib/accelerator/state-engine/projection-outbox.ts`
- `supabase/migrations/179_accelerator_mipad_object_system.sql`
- `supabase/migrations/182_accelerator_state_engine_runtime.sql`
- `supabase/migrations/201_accelerator_release_scoped_data_plane_rls.sql`

### 2. Make External Object Binding Durable

Add an authority map:

```text
external_system_id
external_object_id
object_class
field_authority_rules
source_priority
last_seen_source_event_id
conflict_policy
writeback_policy
```

This prevents CoArray `PortalObject` from silently becoming the real system of record.

### 3. Add Projection Targets Beyond Portal

Extend projection channels and output routes:

```text
object_projection.external_writeback
object_projection.report_artifact
object_projection.workflow_task
object_projection.customer_vector_index
object_projection.customer_app_state
```

`portal` becomes one target among many.

Create a dedicated output plane package:

```text
src/lib/accelerator/output-plane/contracts.ts
src/lib/accelerator/output-plane/materializers.ts
src/lib/accelerator/output-plane/external-writeback.ts
src/lib/accelerator/output-plane/report.ts
src/lib/accelerator/output-plane/workflow.ts
src/lib/accelerator/output-plane/portal-runtime.ts
```

The current projection outbox should evolve from "create object projection rows" into "dispatch typed materialization plans and receipt records."

### 4. Add Writeback Proposal And ACK Primitives

Add primitives:

```text
accelerator.writeback.propose
accelerator.writeback.validate
accelerator.writeback.dispatch
accelerator.writeback.record_ack
accelerator.writeback.compensate
```

Minimum record:

```text
writeback_id
target_system_id
external_object_id
proposed_patch_hash
policy_decision_id
primitive_run_id
projection_id
idempotency_key
dispatch_status
external_ack_id
external_version_after
failure_class
compensation_action
```

### 5. Turn MCP Into Governed Output Bus

Keep the existing direction from `object-aware-mcp` and block-pocket MCP:

- server-loaded context only,
- signed scope authorization,
- redaction mode,
- permission classes,
- release-aware resources,
- citations required.

Add a stricter AI/MCP output rule:

```text
No AI/MCP output is valid unless it resolves to a projection target and citation packet.
```

### 6. Build Customer-Side Gateway Mode

The customer-side gateway should handle:

- connector credentials,
- raw payload refs,
- customer IAM checks,
- field authority rules,
- outbound writeback dispatch,
- local audit mirror,
- redaction before SaaS boundary,
- optional local primitive execution for high-sensitivity deployments.

CoArray SaaS can still coordinate release graphs, primitive catalogs, policy manifests, and replay metadata.

### 7. Minimize CoArray-Owned Customer Data

Add source-event storage policies:

```text
payload_storage_policy: "hash_ref_only" | "redacted_summary" | "coarray_managed_copy"
external_authority_ref
raw_payload_ref
redacted_payload_preview
```

For embedded mode, `hash_ref_only` should be the default. CoArray can store enough to execute and audit, but not enough to become the customer database accidentally.

The existing CoArray-managed mode can remain for customers who explicitly want CoArray-hosted apps and accept the storage/security tradeoff.

### 8. Add Output Receipts

Add migrations after the current runtime series:

```text
203_accelerator_output_routes.sql
204_accelerator_output_materialization_receipts.sql
205_accelerator_external_authority_refs.sql
```

The receipt tables should prove:

- what output was proposed,
- which policy allowed or denied it,
- which materializer ran,
- which external system accepted it,
- what external version or ACK came back,
- what compensation is available if the target later diverges.

## Proof Loop

The first serious proof should not be "a better portal."

It should be:

```text
1. External Airtable or CRM row changes.
2. Customer-side gateway creates signed source event with raw payload ref.
3. CoArray binds external object id and field authority rules.
4. Primitive computes a variable AI/MCP output.
5. Output router emits four projections:
   - CoArray portal/app runtime view
   - MCP resource
   - report artifact
   - external writeback proposal
6. Operator approves writeback.
7. Writeback adapter dispatches to external system and records ACK.
8. Projections are deleted and rebuilt from source events, refs, runs, ACKs.
9. Policy is rotated and stale MCP/portal/vector access is denied.
10. Worker crash, duplicate webhook, failed writeback, and stale connector are replayed.
```

Acceptance gate:

```text
The workflow works with no CoArray portal open, raw payloads stay customer-side,
every output has citations, and the external system receives a governed writeback ACK.
```

## Tests To Add

1. `accelerator-external-data-plane-contracts.test.ts`
   - validates data-plane scope, external systems, external object bindings, field authority rules.

2. `accelerator-source-event-raw-ref-boundary.test.ts`
   - proves raw payload refs are enough for runtime metadata and raw payload bodies are not required in CoArray storage.

3. `accelerator-output-plane-materialization.test.ts`
   - proves one outbox item can materialize to portal/app, MCP/vector, report, workflow, and external writeback targets through typed materializers.

4. `accelerator-external-writeback-lifecycle.test.ts`
   - covers propose, validate, dispatch, ACK, failure, compensation, idempotency.

5. `accelerator-runtime-without-portal.test.ts`
   - proves source event -> object binding -> primitive -> projection outbox runs without `portalId`.

6. `accelerator-mcp-output-citation-policy.test.ts`
   - rejects AI/MCP outputs without source/ref/object/run/policy/release/projection/freshness citations.

7. `accelerator-customer-side-gateway-boundary.test.ts`
   - proves connector credentials, raw payloads, and customer IAM checks remain behind the gateway boundary.

8. `accelerator-external-data-plane-replay.test.ts`
   - deletes projections and rebuilds portal/app/MCP/report/writeback state from source events, primitive runs, and external ACK refs.

9. `accelerator-external-data-plane-chaos.test.ts`
   - duplicate event, worker crash, partial writeback, stale connector, policy rotation, schema migration.

10. `accelerator-mcp-output-materialization-tool.test.ts`
   - allows a safe `propose_output_materialization` MCP tool while continuing to block direct unreviewed writes.

## Roadmap

### Phase 0: Rename The Center

Stop saying "portal runtime" when the runtime does not require a portal.

Use:

```text
runtime scope
customer data plane
projection target
external object binding
writeback receipt
```

### Phase 1: Local Contract Proof

Keep implementation local/in-memory if needed, but prove:

- `runtimeScopeId` exists,
- `portalId` is optional,
- at least one projection target is not a portal,
- external object id is durable,
- writeback ACK is typed.

### Phase 2: Supabase/Data Model Migration

Add data-plane/runtime-scope tables and migrate portal-scoped runtime tables to include the new scope. Keep portal columns for portal projections, but stop making them the authority key.

### Phase 3: Customer-Side Gateway Harness

Build a local harness that simulates the customer plane:

- source system,
- raw object store,
- IAM/policy,
- vault,
- event bus,
- writeback API.

Then make CoArray interact through refs and ACKs.

### Phase 4: First Live Pilot

Pick one high-friction workflow and require:

- no raw data in CoArray by default,
- no portal requirement,
- external writeback,
- MCP/report/portal outputs,
- replay drill,
- policy rotation drill.

## Kill Criteria

Kill the stronger thesis if:

1. CoArray must store canonical customer data to function.
2. `portalId` remains the required runtime authority key.
3. External writeback remains weaker than internal portal projection.
4. Service-role reads are the normal customer/member runtime path.
5. AI/MCP outputs can exist without citations and freshness state.
6. Raw payload storage becomes the default convenience path.
7. Replay cannot rebuild outputs after deleting projections.
8. Security cannot be delegated to customer IAM, customer RLS, or customer-side capability checks.
9. Each new workflow requires bespoke runtime code rather than composed primitives.
10. Customers buy the UI but do not depend on the runtime behind their systems of work.

## Final Advice

The product direction should be:

> CoArray is a governed runtime for variable operational outputs. It embeds beside external customer data planes, uses AI/MCP as a scoped action and context layer, and materializes outputs into portals, apps, writebacks, reports, vectors, and workflows without becoming the customer database by default.

The next technical move is to break the hidden equivalence:

```text
runtime scope != portal id
portal != authority
MCP != source of truth
projection != storage ownership
AI output != valid output until cited, policy-checked, and routed
```

If CoArray proves that, the company escapes portal-builder gravity.

If it does not, the architecture remains impressive but strategically ordinary.
