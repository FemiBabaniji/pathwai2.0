# CoArray Headless Runtime Dialectic

## Premise

Founder intention is not evidence. Founder language is not evidence. The only
evidence that matters here is the artifact: code, migrations, tests, runtime
behavior, and the market structure implied by those artifacts.

The question is not whether CoArray wants to be interface-less. The question is
whether CoArray can become an authority-preserving runtime inside customer data
systems.

## The Object Of Debate

The low-level thesis is weak:

> CoArray is more valuable with less UI.

The high-level thesis is stronger:

> CoArray is valuable if UI becomes a projection over a governed execution
> runtime that preserves customer data authority while transforming operational
> events into auditable objects, primitive runs, projections, and machine
> context.

Minimal interface is not the essence. It is a consequence.

The essence is authority-preserving execution.

## Round 1: Strategic Investor Position

The strategic investor does not care that CoArray has screens. Screens are easy
to copy and expensive to distribute.

The interesting claim is that CoArray could become a control layer:

```text
source event
  -> object identity
  -> primitive execution
  -> projection outbox
  -> MCP / vector / worker / records / notification / UI projection
```

That is a more interesting company than a portal builder because it can embed in
systems customers already use. If the runtime owns lineage, execution records,
projection freshness, replay, policy, and release history, then the interface
can shrink without the product shrinking.

The investor sees a possible monopoly wedge:

- Start with one painful operational workflow.
- Ingest events from existing systems.
- Bind them to an object graph.
- Execute policy-gated primitives.
- Project back into the customer's environment.
- Accumulate runtime memory and audit lineage that becomes difficult to replace.

The investor's phrase:

> The interface is not scarce. Trusted operational execution is scarce.

## Round 1: Palantir-Style Engineering Position

The engineering critic rejects the inflated version of the claim.

The current repo proves a CoArray-controlled runtime substrate. It does not yet
prove an embedded runtime inside an external customer data plane.

That distinction is severe.

Internal runtime discipline is not the same as respecting an external system of
record. A Palantir-grade review asks:

- What is the authoritative object model?
- Which system owns each field?
- How are conflicts resolved when two sources disagree?
- Can member/public reads avoid broad service-role filtering?
- Can projections be deleted and rebuilt from source events?
- Can failures be replayed by operators, not just developers?
- Can the CoArray UI disappear without changing business execution?

The engineering phrase:

> Runtime-shaped code is not the same as embedded-runtime proof.

## Evidence That The Runtime Thesis Is Real

### Headless acceptance chain

`docs/ACCELERATOR_FIRST_CLASS_CONTROL_PRIMITIVES_TEST_PLAN.md` states that the
goal is to prove control primitives as one headless data architecture, not
UI-specific behavior. Its acceptance chain is:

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

The same plan says that if this passes without rendering the portal UI, the UI
becomes one projection over the state engine.

### Test-level proof without UI state

`tests/unit/accelerator-control-primitives-headless.test.ts` has a test named:

> runs release graph to request, projection, snapshot, lineage, and MCP
> retrieval without UI state

The same file has a static check that the control-plane harness has no imports
from components, Next, or React.

This is not a philosophical claim. It is a testable architectural invariant.

### Primitive run ledger

`src/lib/accelerator/primitives/runtime.ts` defines primitive run records with:

- run id
- primitive id
- tenant and portal scope
- actor id and actor class
- requested surface
- release id
- input and output hashes
- idempotency key
- status and errors
- cache tags
- resource handles
- policy decision
- observability
- metadata

The runtime rejects idempotency key reuse with a different input hash and can
record workflow and block runs.

This supports the claim that CoArray's durable unit is not a UI interaction. It
is a policy-scoped primitive run.

### Multi-surface state engine

`src/lib/accelerator/state-engine/contracts.ts` defines state engine surfaces:

```text
operator_workspace
member_portal
mcp
worker
api
```

It also defines runtime transitions, projection outbox items, and runtime
snapshots with source events, objects, object events, projection outbox,
projections, transitions, app artifacts, access jobs, and shared widget sync
jobs.

That means the state engine is not conceptually page-bound.

### Database substrate

The migration set adds the shape expected from a runtime, not just an app:

- `177_accelerator_primitive_runtime.sql`: primitive releases, primitive runs,
  workflow runs, block runs, projection status.
- `179_accelerator_mipad_object_system.sql`: source events, portal objects,
  object events, object projections.
- `182_accelerator_state_engine_runtime.sql`: portal instances, release graphs,
  runtime state transitions, projection outbox.
- `199_accelerator_runtime_publish_service_role_writes.sql`: runtime publish
  service-role write controls.
- `201_accelerator_release_scoped_data_plane_rls.sql`: release-scoped data-plane
  RLS.

This is serious substrate, but it remains mostly CoArray-owned substrate.

## Evidence That The Stronger Claim Is Not Yet Proven

### External authority is under-proven

The runtime has source events and external ids, but the current proof is still
mostly CoArray tables, CoArray object classes, CoArray portal objects, CoArray
projection outbox, and CoArray snapshots.

The stronger claim requires an external customer object model to remain
authoritative while CoArray executes against it.

### Portal state is still part of the historical gravity

Existing docs and migrations show a long migration away from
`engagements.portal_state`. This is not automatically a flaw; it is normal
evolution. But it means the current codebase carries multiple truth-shaped
objects:

- `portal_state`
- packet/data pack
- `PortalObject`
- records/projections
- runtime snapshot
- possible customer system-of-record objects

Until field ownership is explicit, the architecture risks creating a second
system of record while claiming to be projection-only.

### Service-role posture is a real unresolved pressure point

Service-role access can be correct for workers, migrations, and trusted runtime
operations. It is dangerous if normal member/public reads depend on broad
service-role filtering plus app-level checks.

For a Palantir-style environment, the question is not whether the app checks
permissions. The question is whether unauthorized reads are impossible by
construction at the data boundary.

### Replay is not the same as recoverability

Temporal workflows, replay tests, idempotency, and projection statuses are all
strong. They still do not automatically prove operational recoverability.

Recoverability means an operator can answer:

- What failed?
- Which durable fact is canonical?
- Which projection is stale?
- Can I replay exactly once?
- Can I rebuild all derived projections after deleting them?
- Do the rebuilt hashes match?

If replay is mostly a developer fixture, it is not yet an enterprise recovery
story.

### The integration posture can collapse into import-and-own

If CoArray ingests customer data, creates its own canonical object, and only
projects into its own UI/MCP surfaces, it is not embedded infrastructure. It is
a better internal app with better lineage.

The category changes only when CoArray binds to external canonical ids and
writes governed projections back into the customer's system or workflow layer.

## Dialectical Synthesis

The investor is correct that enterprise UI is not scarce.

The engineer is correct that external authority preservation is not proven.

Therefore:

> CoArray is a credible control-layer substrate in formation, not yet a proven
> embedded customer-data-system runtime.

The right claim is neither timid nor inflated:

> CoArray has crossed out of ordinary portal-builder territory because its
> runtime path is headless, multi-surface, lineage-aware, and primitive-led. It
> has not yet earned the stronger category until it proves external canonical
> object binding, governed writeback, RLS/policy-native access, and operational
> replay in a production-like customer-system loop.

## The Real Category Test

This is the only loop that matters:

```text
external customer event
  -> signed source event accepted by CoArray
  -> external canonical object id bound
  -> primitive run executes under policy
  -> projection outbox materializes derived state
  -> projection writes back to customer system or workflow surface
  -> MCP/vector context refreshes with citations
  -> projection is deleted and rebuilt from source lineage
  -> hashes, policy, release, and object ids reconcile
```

No CoArray portal page may be required for this loop.

If this loop works, CoArray is no longer primarily an app.

If this loop does not work, CoArray remains a strong portal/control-plane system
with runtime aspirations.

## Kill Criteria

The headless embedded-runtime thesis fails if any of these remain structurally
true:

1. CoArray must be the primary system of record to function.
2. Customer object identity is copied instead of externally bound.
3. Normal member/public reads require broad service-role access.
4. Operators can mutate canonical state outside source events or primitive
   runs.
5. UI/MCP/vector outputs cannot cite durable source event, object, primitive
   run, release, policy, and projection records.
6. Projections cannot be deleted and rebuilt from raw events.
7. Replay cannot be performed as an operator recovery workflow.
8. External writeback is absent, manual, or decorative.
9. Each new workflow requires bespoke runtime code instead of primitive
   composition.
10. Customers buy it as a custom dashboard rather than runtime infrastructure.

## Proof Obligations

### Proof 1: External authority map

Create a field-level authority table for one workflow:

```text
field
  -> authoritative system
  -> source event kind
  -> allowed primitive
  -> conflict policy
  -> projection targets
  -> replay behavior
```

This proves CoArray knows what it owns and what it does not own.

### Proof 2: No-UI execution

Run the complete flow with no CoArray portal page open:

```text
external event
  -> source event
  -> object bind
  -> primitive run
  -> projection outbox
  -> external writeback
  -> MCP/vector refresh
```

The existing headless tests are the internal version. This proof must be the
external-system version.

### Proof 3: Projection deletion and rebuild

Delete derived projections, rebuild from durable source events and primitive
runs, then compare expected hashes.

This separates runtime truth from cached display state.

### Proof 4: Access without broad app trust

Prove member/public reads through tenant-scoped RLS or an equivalent policy
boundary. Service-role use should be reserved for runtime workers and explicit
trusted operations, not ordinary access paths.

### Proof 5: Failure and replay drill

Kill the worker after source capture and before projection materialization.

Then prove:

- the source event is durable
- the projection is pending or failed
- the runtime can replay exactly once
- the external writeback reconciles
- MCP/vector freshness reflects the actual state

## Final Verdict

Founder intention says: CoArray should be interface-less.

The artifact says: CoArray has a serious headless runtime substrate.

The market says: UI is not scarce.

The engineering critique says: external authority preservation is not yet
proven.

The synthesis is:

> CoArray's defensible future is not minimal interface. It is
> authority-preserving execution. Minimal interface is merely the visible
> expression of a deeper runtime strategy.

The next proof should not be another screen. It should be one external,
canonical-object, no-UI, writeback-and-replay loop.
