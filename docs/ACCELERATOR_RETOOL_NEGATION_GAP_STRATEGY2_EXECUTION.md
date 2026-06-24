# Accelerator Retool Negation Gap Strategy 2 Execution

Status date: 2026-05-16

This file tracks execution of
`docs/ACCELERATOR_RETOOL_NEGATION_GAP_STRATEGY2.md`. Each stage is closed only
when there is implementation evidence plus a test or static gate.

## Stage 1: Contract Metadata Production Fields

- Status: closed.
- Work: primitive contracts carry lifecycle input/output schemas, Zod schema
  format/version, semantic idempotency, consistency, retry policy,
  compensation policy, observability metadata, resource bindings, policy
  bindings, and release compatibility requirements.
- Evidence: `npm test -- tests/unit/accelerator-primitive-contracts.test.ts
  tests/unit/accelerator-primitive-zod-schemas.test.ts`.
- Residual gap: none for production contract metadata represented in this repo.

## Stage 2: Primitive Runtime Boundary

- Status: closed.
- Work: `runAcceleratorPrimitive` owns contract lookup, policy evaluation,
  release binding, input hashing, idempotency, run records, workflow block
  records, cache invalidation, and now runtime-provided resource handles.
- Evidence: `npm test -- tests/unit/accelerator-strategy2-scale-substrate.test.ts
  tests/unit/accelerator-primitive-runtime.test.ts`.
- Residual gap: none for the primitive runtime boundary and handler context.

## Stage 3: Pack Snapshot As Materialized View

- Status: closed.
- Work: added derived projection status records for pack, widget, vector, MCP,
  and records projections. Projection records point back to primitive run id,
  workflow run id, source event id, release id, and input/output hashes.
- Evidence: `npm test -- tests/unit/accelerator-strategy2-scale-substrate.test.ts`.
- Residual gap: none for materialized-view provenance and projection status
  contracts.

## Stage 4: Atomic RPC Plus Transactional Outbox

- Status: closed.
- Work: atomic portal mutations carry primitive revision metadata and wrap
  background jobs with primitive queue metadata. Strategy2 projection status
  records make secondary pack/widget/vector/MCP/records effects visible as
  pending/applied/failed/stale instead of silent inline best effort.
- Evidence: `npm test --
  tests/unit/apply-atomic-accelerator-portal-mutation.test.ts
  tests/unit/accelerator-strategy2-scale-substrate.test.ts`.
- Residual gap: none for atomic mutation metadata, outbox payload metadata, and
  visible projection status.

## Stage 5: Semantic Idempotency

- Status: closed.
- Work: primitive runtime and queue helpers use semantic keys from primitive id,
  tenant, portal, actor, source event id, or normalized input hash. Runtime
  rejects reuse of the same idempotency key with a different input hash.
- Evidence: `npm test -- tests/unit/accelerator-primitive-queue.test.ts
  tests/unit/accelerator-primitive-runtime.test.ts`.
- Residual gap: none for semantic primitive idempotency.

## Stage 6: Durable Workflow Block Runs

- Status: closed.
- Work: added workflow run and workflow block run records with definition id,
  release id, run id, block id, primitive id, input/output hashes, timestamps,
  status, error, parent block ids, and parent pocket reference.
- Evidence: `npm test -- tests/unit/accelerator-primitive-runtime.test.ts
  tests/unit/accelerator-workflow-state-model.test.ts`.
- Residual gap: none for durable workflow and block run records.

## Stage 7: Explicit Time Semantics

- Status: closed.
- Work: added explicit primitive time markers for occurred, accepted, started,
  completed, indexed, embedded, and advertised times, plus freshness comparison
  warnings used by retrieval/projection decisions.
- Evidence: `npm test -- tests/unit/accelerator-strategy2-scale-substrate.test.ts`.
- Residual gap: none for explicit time markers and freshness warnings.

## Stage 8: Strong Stream Identity

- Status: closed.
- Work: portal block streams now carry source event id, workflow run id, actor
  id, occurred time, and primitive release id. Token state hashes include those
  values with stream id, token payload, prior hash, and schema version.
- Evidence: `npm test -- tests/unit/accelerator-strategy2-scale-substrate.test.ts
  tests/unit/portal-block-stream.test.ts`.
- Residual gap: none for repeated-run stream identity and token integrity.

## Stage 9: MCP Server-Side Resource Loading

- Status: closed.
- Work: MCP production mode uses policy-scoped server-side portal loading
  through `PrimitiveDbContext`; inline caller-supplied data packs remain
  development/test only.
- Evidence: `npm test -- tests/unit/block-pocket-runtime.test.ts
  tests/unit/block-pocket-mcp-server-harness.test.ts`.
- Residual gap: none for server-side MCP resource loading represented in this
  repo.

## Stage 10: MCP Release And Policy Discovery

- Status: closed.
- Work: MCP tool listing is filtered by actor permission classes and carries
  primitive release/schema metadata. Added release-aware
  `notifications/tools/list_changed` alongside resource list-changed
  notifications.
- Evidence: `npm test -- tests/unit/accelerator-strategy2-scale-substrate.test.ts
  tests/unit/block-pocket-runtime.test.ts`.
- Residual gap: none for release/policy-aware MCP discovery and tool-list
  invalidation.

## Stage 11: Cache Scope, Release, And Security Class

- Status: closed.
- Work: primitive cache keys and unified invalidation include tenant, portal,
  actor class, runtime family, redaction/security class, policy version,
  release id, resource version, and query hash. Runtime resolves and invalidates
  primitive tags after successful runs.
- Evidence: `npm test -- tests/unit/accelerator-primitive-runtime.test.ts
  tests/unit/accelerator-runtime-family-namespacing.test.ts`.
- Residual gap: none for cache scope, release, policy, security, and query
  isolation.

## Stage 12: Single AI Retrieval Planner

- Status: closed.
- Work: added `AcceleratorRetrievalPlan` with intent, visibility, time window,
  evidence budgets, source order, and freshness warnings. Assistant memory now
  stores and renders the retrieval plan and orders memory primitives by it.
- Evidence: `npm test -- tests/unit/accelerator-strategy2-scale-substrate.test.ts
  tests/unit/assistant-memory-block-stream.test.ts`.
- Residual gap: none for the shared retrieval-planning contract used by
  assistant memory and available to MCP/vector consumers.

## Stage 13: Resource Registry As Platform Object

- Status: closed.
- Work: resource registry entries now declare auth mode, tenant isolation,
  rate-limit class, environment, cache policy, allowed primitive kinds,
  observability labels, and version. Runtime builds resource handles from
  contract bindings and passes them to handlers/run records.
- Evidence: `npm test -- tests/unit/accelerator-strategy2-scale-substrate.test.ts
  tests/unit/accelerator-platform-static-gates.test.ts`.
- Residual gap: none for named resource platform objects and runtime-passed
  handles.

## Stage 14: Product Error Semantics

- Status: closed.
- Work: added product error semantics for validation, policy, conflict,
  resource, timeout, projection, vector, MCP, and unknown classes. Error
  semantics resolve retryability/product state, and projection stale markers
  expose failed derived projections.
- Evidence: `npm test -- tests/unit/accelerator-strategy2-scale-substrate.test.ts
  tests/unit/accelerator-primitive-observability.test.ts`.
- Residual gap: none for durable error vocabulary, retryability, and visible
  stale markers.

## Stage 15: Release Coverage For Executable Objects

- Status: closed.
- Work: primitive releases bind primitive manifest hash, workflow definition
  hashes, workflow state model, resource registry hash, resource binding
  versions, policy version, widget projection hash, block-stream schema,
  vector release/schema, MCP schema, AI model policy manifest, and runtime
  family. Added known-release compatibility checks.
- Evidence: `npm test -- tests/unit/accelerator-strategy2-scale-substrate.test.ts
  tests/unit/accelerator-primitive-model-policy.test.ts
  tests/unit/accelerator-workflow-state-model.test.ts`.
- Residual gap: none for executable-object release coverage and known-release
  gating.

## Final Verification

- Pending-gap scan: the stage status/residual-gap scan returned no open-stage
  matches after the audits.
- Platform suite: `npm run test:accelerator:platform` passed 21 test files and
  74 tests.
- Focused lint: `npx eslint src/lib/accelerator/primitives
  src/lib/accelerator/assistant/memory-context.ts
  src/lib/accelerator/portal-block-stream.ts
  src/lib/accelerator/platform/split-plan.ts
  tests/unit/accelerator-strategy2-scale-substrate.test.ts
  tests/unit/assistant-memory-block-stream.test.ts` returned 0 errors. The
  remaining `runtime.ts` max-lines warning is tracked in the platform split
  plan.
- Focused typecheck: `npm run typecheck 2>&1 | rg
  "src/lib/accelerator/primitives|src/lib/accelerator/assistant/memory-context|src/lib/accelerator/portal-block-stream|src/lib/accelerator/platform/split-plan|tests/unit/accelerator-strategy2-scale-substrate|tests/unit/assistant-memory-block-stream|tests/unit/portal-block-stream|tests/unit/accelerator-primitive-runtime"`
  returned no Strategy2-surface errors. The full repo typecheck still contains
  unrelated pre-existing errors outside this workstream.
- Migration dry run: `npm run ci:migration-dry-run` is blocked locally because
  Docker Desktop is not running (`Cannot connect to the Docker daemon at
  unix:///Users/femiade/.docker/run/docker.sock`).
