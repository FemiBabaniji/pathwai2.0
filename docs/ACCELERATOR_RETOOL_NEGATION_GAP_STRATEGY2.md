# Accelerator Retool Negation Gap Strategy 2

## Purpose

This is a second-pass audit. The first pass identified missing platform layers.
This pass focuses on scale decisions: what breaks when the same primitive system
serves many tenants, concurrent portal edits, background workers, MCP clients,
vector indexes, AI listeners, and redesigned UI surfaces.

## Source Anchors

- Retool apps separate interface objects and scopes.
- Retool workflows have blocks, releases, run logs, and error handlers.
- Retool source control protects apps, workflows, queries, resources, and themes.
- Retool data sources are named resources, not imports hidden inside app code.
- MCP discovers tools/resources before calling them and supports list-changed
  notifications when capabilities change.

References:

- https://docs.retool.com/apps/quickstart
- https://docs.retool.com/workflows/quickstart
- https://docs.retool.com/source-control/quickstart
- https://docs.retool.com/data-sources
- https://modelcontextprotocol.io/docs/learn/architecture

## Second-Pass Thesis

Accelerator is moving toward primitives, but still treats primitive contracts as
metadata around existing behavior. At scale, metadata is not enough.

The system needs a real execution substrate:

```text
resource registry -> primitive runtime -> workflow run ledger
  -> transactional outbox -> materialized views
  -> cache/vector/MCP/UI projections
```

If that substrate does not exist, the portal page remains the accidental
application server.

## Current Evidence

- `primitive-contracts.ts` declares reads/writes/emits/cache/security, but no
  handler lifecycle, input/output schemas, idempotency policy, retry policy,
  compensation path, or runtime execution record.
- `apply-atomic-accelerator-portal-mutation.ts` writes portal state, events, and
  background jobs through one RPC, but primitive-level side effects still happen
  before and after that call.
- `dispatch-founder-questionnaire-submission.ts`,
  `dispatch-founder-context-submission.ts`, and
  `dispatch-founder-profile-mutation.ts` each encode workflow behavior directly.
- Several record/evidence/index side effects are wrapped in `try/catch` and log
  failures without producing a durable block-level failed state.
- `block-pocket-runtime.ts` caches by hashing caller-provided data, not by a
  server-owned release/scope/resource version.
- MCP route/audit tools accept a full `dataPack` payload from the caller instead
  of loading scoped server resources behind a policy gate.
- `portal-block-stream.ts` creates hash-linked tokens, but stream identity and
  run identity are not yet strong enough for repeated submissions, replay, or
  cross-index reconciliation.
- `memory-context.ts` builds parallel AI memory primitives that can drift from
  block-pocket routing because there is no single retrieval planner.

## Scale Negation Findings

### 1. Contract Metadata Will Not Survive Production Traffic

Current contracts describe what a primitive does. Production needs contracts that
decide whether a primitive may run, how it runs, and how failures are observed.

Required fields:

- `inputSchema`
- `outputSchema`
- `idempotency`
- `consistency`
- `retryPolicy`
- `compensationPolicy`
- `resourceBindings`
- `policyBinding`
- `observability`
- `releaseCompatibility`

Without these, every caller re-implements lifecycle rules.

### 2. Primitive Runtime Must Own The Boundary

Today, dispatch functions can call reducers, RPCs, records sync, queue jobs, and
block-stream builders directly. That is flexible, but it cannot scale as a
platform.

Negation: if a mutation can happen outside the runtime, the runtime is advisory.

Decision:

- All writes enter through `runAcceleratorPrimitive`.
- Runtime validates input, actor, resource access, release compatibility, and
  idempotency before invoking a handler.
- Runtime emits `primitive_run.started`, `primitive_run.succeeded`, or
  `primitive_run.failed`.
- Runtime owns cache invalidation and outbox scheduling.

### 3. Pack Snapshot Should Become A Materialized View

The pack is currently treated as canonical application state. At scale, the pack
should be a materialized view over resource events and block streams.

Why:

- Replays need to rebuild pack state from durable facts.
- AI/MCP needs citations back to block/run/event records.
- Conflicts need old and new source lineage, not only latest field values.

Decision:

- Canonical write: primitive run ledger + resource event.
- Derived write: pack snapshot, widget projection, vector rows, MCP resources.
- UI reads derived projections but can inspect canonical provenance.

### 4. The Atomic RPC Is Necessary But Not Sufficient

`accelerator_apply_portal_mutation` is good: state, events, and queue jobs are
committed together. But the dispatchers still perform non-atomic side effects
afterward.

Negation:

- A records sync failure should not disappear into `console.error`.
- A vector index failure should not leave AI believing context is fresh.
- A background job duplicate should be tied to primitive idempotency, not a
  timestamp string.

Decision:

- Use a transactional outbox for every secondary effect.
- Side effects are workers over outbox records, never inline best-effort calls.
- Projection status is visible: `pending`, `applied`, `failed`, `stale`.

### 5. Idempotency Keys Need Semantic Inputs

Several keys include `updatedAt`. Retrying the same logical user action with a
new timestamp can become duplicate work.

Decision:

- Idempotency key = primitive id + tenant + portal + actor + source event id or
  normalized input hash.
- Time belongs in metadata, not as the uniqueness source.
- Runtime rejects key reuse with a different input hash.

### 6. Workflow Blocks Need Durable Run Records

Retool workflows expose block-level execution, logs, releases, and error
handlers. Accelerator currently has block streams, but not workflow runs.

Required records:

- `workflowDefinitionId`
- `workflowReleaseId`
- `workflowRunId`
- `blockRunId`
- `primitiveId`
- `inputHash`
- `outputHash`
- `startedAt`
- `completedAt`
- `status`
- `error`
- `parentBlockRunIds`

Without this, AI cannot distinguish "not indexed yet" from "not present."

### 7. Time Needs More Than `generatedAt`

There are multiple time concepts:

- user occurred time
- server accepted time
- primitive started time
- primitive completed time
- projection indexed time
- vector embedded time
- MCP resource advertised time

Decision:

- Use `occurredAt`, `acceptedAt`, `startedAt`, `completedAt`, `indexedAt`, and
  `advertisedAt` explicitly.
- Retrieval ranks by `occurredAt` for user history and `indexedAt` for freshness.
- AI answers expose freshness warnings when projections lag the ledger.

### 8. Stream Identity Is Too Weak For Repeated Runs

Questionnaire stream ids are based on questionnaire/request/status. A founder
can submit, revise, resubmit, or submit over Discord and portal.

Decision:

- Stream id includes stable source event id or workflow run id.
- Token hash includes stream id, token payload, prior hash, actor, occurred time,
  and primitive release.
- Head hash is used for integrity, not as the only freshness signal.

### 9. MCP Must Stop Trusting Caller-Supplied Packs

The current MCP tool shape accepts `dataPack` and optional `sourceContext`. That
is fine for harnesses, but not for production.

Production MCP should accept:

- tenant/portal scope
- query
- desired evidence budget
- requested surface

Then the server loads resources, applies policy, builds context, and returns
tool output. MCP resources expose manifests and schemas; tools execute
runtime-gated primitives only.

### 10. MCP Discovery Needs Release And Policy Awareness

MCP clients discover tools/resources before use. Accelerator should not list a
tool the actor cannot call.

Decision:

- Tool list is filtered by actor, tenant, release, and policy.
- `tools/list_changed` is emitted when primitive releases or permissions change.
- Tool names include stable namespaces, not implementation names.
- Tool output includes release id and context freshness.

### 11. Cache Keys Need Scope, Release, And Security Class

`block-pocket-runtime.ts` hashes the data pack and source context. At scale,
process-local cache must include actor scope, redaction mode, policy version,
primitive release, and resource version.

Decision:

- Cache key = tenant + portal + actor class + visibility scope + release +
  resource version + query hash.
- Never cache raw and redacted context under the same key family.
- Primitive cache tags are resolved and invalidated by runtime, not callers.

### 12. AI Memory Needs One Planner

`memory-context.ts` assembles several memory primitives in parallel. That makes
it easy for questionnaire memory, block-pocket memory, document memory, and
recent activity to disagree.

Decision:

- Introduce `AcceleratorRetrievalPlan`.
- The plan chooses pockets/chunks/ledger events by query intent, time window,
  visibility, and evidence budget.
- Assistant memory, MCP, and vector context use the same plan output.

### 13. Resource Registry Must Replace Import-Based Resources

Retool data sources are named platform objects. Accelerator resources are still
mostly implicit imports and helper functions.

Decision:

- Register pack store, portal state store, block stream store, document store,
  document context store, vector store, queue, cache, and MCP adapter.
- Each resource declares auth, tenant isolation, rate limits, environment, and
  observability labels.
- Primitive handlers may only access resources passed by runtime.

### 14. Error Handling Needs Product Semantics

Retool workflows distinguish local block errors and global error handlers.
Accelerator currently lacks a durable failure vocabulary.

Decision:

- Define error classes: validation, policy, conflict, resource, timeout,
  projection, vector, MCP, unknown.
- Each workflow block declares retryable/non-retryable errors.
- Failed derived projections create visible stale markers, not silent logs.

### 15. Releases Must Cover More Than Widget Modules

Module contracts have versioning. Primitive manifests have a version. But scale
requires release records that tie all executable objects together.

Release should include:

- primitive manifest hash
- workflow definition hashes
- resource binding versions
- policy version
- widget projection version
- block-stream schema version
- vector schema version
- MCP tool/resource schema version

No worker, MCP server, or UI should run against an unknown release.

## Engineering Decisions To Make Now

1. Is the ledger canonical and the pack derived? Choose yes.
2. Are primitive handlers allowed to call Supabase directly? Choose no; use
   runtime-provided resources.
3. Are side effects allowed after a mutation returns? Choose no; use outbox.
4. Can MCP receive raw data packs from clients? Choose no; load server-side.
5. Can cache invalidation be caller-owned? Choose no; runtime owns it.
6. Can timestamps create idempotency? Choose no; use semantic input hashes.
7. Can AI memory have parallel planners? Choose no; one retrieval plan.
8. Can releases be implicit git state? Choose no; persist release records.

## Build Order

1. Define `AcceleratorPrimitiveRun`, `AcceleratorWorkflowRun`, and
   `AcceleratorWorkflowBlockRun`.
2. Implement `runAcceleratorPrimitive` with policy, idempotency, resources, and
   outbox scheduling.
3. Move questionnaire submission into workflow blocks.
4. Move document upload/delete/context indexing into workflow blocks.
5. Add projection status records for pack, widget, vector, MCP, and records.
6. Replace MCP data-pack input with scoped server-side resource loading.
7. Add retrieval planner used by assistant memory, MCP, and ask routes.
8. Split over-cap files as migration work, not cosmetic cleanup.
9. Add release records and release-aware cache keys.
10. Add tests that fail when primitives bypass runtime.

## Acceptance Gates

- Every write has a primitive run id.
- Every derived projection points to a source run id and release id.
- Every MCP tool is listed from runtime metadata and policy-filtered.
- Every AI answer can report context freshness and cited pocket lineage.
- Every workflow block has durable status and error state.
- Every idempotent primitive rejects changed input under the same key.
- Every cache entry is scoped by tenant, actor class, policy, and release.
- Every over-350-line accelerator file has a split plan or is split.

## Conclusion

Retool's real lesson is lifecycle discipline. It separates resources, queries,
apps, workflow runs, releases, scopes, and permissions so that complexity has
places to live.

Accelerator has the right vocabulary now, but not yet the execution machinery.
The next build should make primitives executable, auditable, replayable,
policy-gated, release-bound, and cache-coherent. After that, UI modularity and
AI/MCP modularity can share the same backend instead of imitating each other.
