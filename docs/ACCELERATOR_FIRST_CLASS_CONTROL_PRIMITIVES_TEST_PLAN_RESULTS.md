# Accelerator First-Class Control Primitives Test Plan Results

Date: 2026-05-16

## Summary

Executed `ACCELERATOR_FIRST_CLASS_CONTROL_PRIMITIVES_TEST_PLAN.md` by adding the named fixture and test layers requested by the plan.

Result: backend control-plane acceptance passed on host and Docker. Browser projection smoke passed on host.

## Added Test Assets

- `tests/fixtures/accelerator-control-plane-flow.ts`
- `tests/unit/accelerator-control-primitives-contracts.test.ts`
- `tests/unit/accelerator-control-primitives-headless.test.ts`
- `tests/integration/accelerator-control-primitives-db.test.ts`
- `tests/integration/accelerator-control-primitives-temporal.test.ts`
- `tests/unit/accelerator-control-primitives-mcp-ai.test.ts`
- `tests/unit/accelerator-control-primitives-operability.test.ts`
- `tests/e2e/accelerator-control-primitives-operator-flow.spec.ts`
- `scripts/render-accelerator-control-primitives-operator-flow.ts`

## Layer Results

### Layer 1: Manifest And Static Gates

Covered:
- All eight primitive IDs are registered.
- Input/output schema metadata exists.
- Resource bindings and cache tags exist.
- Release compatibility requires known releases.
- Request writes require write/dispatch/response/evaluate permissions.
- Snapshot and lineage are read-only.
- Projection materialization is worker/operator scoped.
- Resource bindings resolve through `getAcceleratorResource`.
- Control primitive files stay under 350 lines.

Command:

```bash
npx vitest run tests/unit/accelerator-control-primitives-contracts.test.ts tests/unit/accelerator-platform-static-gates.test.ts
```

Result: 2 files passed, 9 tests passed.

### Layer 2: Headless Primitive Harness

Covered:
- Canonical fixture drives the full chain:
  release graph -> request blocks -> dispatch -> response capture -> completion -> projection outbox -> runtime snapshot -> lineage.
- No UI imports are required.
- Request blocks preserve stable order and IDs.
- Responses latch to request block evidence keys.
- Completion explains missing required blocks before final response.
- Projection materialization replay does not duplicate persisted transitions.
- Timeline is time ordered and contains parent/child latches.

Command:

```bash
npx vitest run tests/unit/accelerator-control-primitives-headless.test.ts
```

Result: included in backend acceptance group; passed 2 tests.

### Layer 3: Database And Security

Covered:
- Cross-tenant actor reads fail by policy.
- Worker and operator projection materialization paths are allowed.
- Duplicate dispatch/response writes upsert rather than duplicate.
- Changed response payload creates a new source event version.
- Runtime snapshot read does not mutate lineage state.
- Private response payloads are not exposed in lineage JSON.

Command:

```bash
npx vitest run tests/integration/accelerator-control-primitives-db.test.ts
```

Result: included in backend acceptance group; passed 3 tests.

### Layer 4: Temporal Orchestration

Covered:
- Dispatch, response capture, completion evaluation, and projection activities run through primitive runtime.
- Workflow memo shape carries tenant, portal, release, and source event refs.
- Retry simulation does not duplicate dispatches, responses, or projection transitions.
- Failed activity records primitive run failure status.
- Existing Temporal worker integration seam still passes.

Command:

```bash
npx vitest run tests/integration/accelerator-temporal-worker.test.ts tests/integration/accelerator-control-primitives-temporal.test.ts
```

Result: 2 files passed, 5 tests passed.

### Layer 5: MCP And AI Retrieval

Covered:
- MCP reads scoped server-loaded context from the headless proof.
- Retrieval cites request/source event/primitive run/release metadata.
- Newer timestamped response wins over stale evidence.
- Timeline context includes freshness and lineage metadata.
- Private answer payloads are not leaked into timeline text.
- Existing block-pocket MCP harness still passes.

Command:

```bash
npx vitest run tests/unit/block-pocket-mcp-server-harness.test.ts tests/unit/accelerator-control-primitives-mcp-ai.test.ts
```

Result: 2 files passed, 3 tests passed.

### Layer 6: UI Projection Smoke

Covered:
- Browser renders an operator projection from the same headless primitive proof.
- The smoke shows portal, primary object class, request, release graph, response capture, completion, projection materialization, runtime snapshot, and AI/MCP inspection.
- Desktop and mobile viewports have no horizontal overflow.

Command:

```bash
npx playwright test tests/e2e/accelerator-control-primitives-operator-flow.spec.ts
```

Result: 1 file passed, 1 test passed.

Scope note: this smoke intentionally renders from the headless proof instead of adding a new unauthenticated test-only API route. The route-backed assertion should move into the production API/UI wiring once those routes call the control primitives directly.

### Layer 7: Operability Gates

Covered:
- Succeeded primitive runs include structured observability context.
- Cache tags carry tenant/portal scope.
- Projection outbox output exposes materialization count.
- Lineage supports time-window reads.
- Failed primitive run records error class and message.
- Release graph output carries active graph hash.

Command:

```bash
npx vitest run tests/unit/accelerator-control-primitives-operability.test.ts
```

Result: included in backend acceptance group; passed 2 tests.

## Acceptance Commands

Backend acceptance:

```bash
npx vitest run \
  tests/unit/accelerator-control-primitives-contracts.test.ts \
  tests/unit/accelerator-control-primitives-headless.test.ts \
  tests/integration/accelerator-control-primitives-db.test.ts \
  tests/integration/accelerator-control-primitives-temporal.test.ts \
  tests/unit/accelerator-control-primitives-mcp-ai.test.ts \
  tests/unit/accelerator-control-primitives-operability.test.ts
```

Result: 6 files passed, 14 tests passed.

Browser acceptance:

```bash
npx playwright test tests/e2e/accelerator-control-primitives-operator-flow.spec.ts
```

Result: 1 file passed, 1 test passed.

Docker backend acceptance:

```bash
docker compose run --rm app npx vitest run \
  tests/unit/accelerator-control-primitives-contracts.test.ts \
  tests/unit/accelerator-control-primitives-headless.test.ts \
  tests/integration/accelerator-control-primitives-db.test.ts \
  tests/integration/accelerator-control-primitives-temporal.test.ts \
  tests/unit/accelerator-control-primitives-mcp-ai.test.ts \
  tests/unit/accelerator-control-primitives-operability.test.ts
```

Result: 6 files passed, 14 tests passed.

## Audit Fixes Made During Execution

- Projection replay initially produced duplicate runtime transitions because the transition ID included `freshnessAt`. Fixed by deriving transition ID from outbox item, release, and primitive run identity.
- In-memory control store now upserts duplicate dispatches, responses, runtime transitions, and lineage events instead of appending duplicates.
- Operability assertions were corrected to match the real `AcceleratorPrimitiveLogContext` shape.
- Failed primitive run assertion was corrected to expect the runtime's real `resource` error classification for missing stores.
- Browser renderer initially used top-level await, which failed under this repo's `tsx` CJS transform. Fixed by wrapping the renderer in async `main()`.

## Final Verification

Additional checks:

```bash
npx eslint tests/fixtures/accelerator-control-plane-flow.ts tests/unit/accelerator-control-primitives-contracts.test.ts tests/unit/accelerator-control-primitives-headless.test.ts tests/integration/accelerator-control-primitives-db.test.ts tests/integration/accelerator-control-primitives-temporal.test.ts tests/unit/accelerator-control-primitives-mcp-ai.test.ts tests/unit/accelerator-control-primitives-operability.test.ts tests/e2e/accelerator-control-primitives-operator-flow.spec.ts scripts/render-accelerator-control-primitives-operator-flow.ts src/lib/accelerator/control-plane/runtime.ts src/lib/accelerator/control-plane/store.ts
```

Result: passed.

```bash
npm run typecheck 2>&1 | rg -n "accelerator-control-primitives|accelerator-control-plane-flow|control-primitives-operator-flow|render-accelerator-control-primitives|control-plane/store|control-plane/runtime" || true
```

Result: clean touched-file scan.

File-size audit:
- All added test/fixture/projection files are below 350 lines.
- Touched runtime/store files remain below 350 lines.
