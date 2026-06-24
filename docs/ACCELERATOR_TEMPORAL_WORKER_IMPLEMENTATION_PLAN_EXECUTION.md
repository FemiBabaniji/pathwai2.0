# Accelerator Temporal Worker Implementation Execution Audit

Date: 2026-05-16

## Gate 1: Worker Skeleton

Status: closed

Implemented:

- Split the Temporal scaffold into worker-ready modules under `src/lib/accelerator/orchestration/temporal/`.
- Preserved old imports through `src/lib/accelerator/orchestration/temporal.ts` and `temporal-adapter.ts` re-exports.
- Added config, client, worker factory, worker health, workflow, activities, package scripts, worker script, and Docker `temporal-worker` target.

Engineer criticism:

- A fake worker seam would not prove poller registration, workflow bundling, or task queue ownership.
- Worker config must fail closed for missing production Supabase/Temporal context.
- Worker modules must stay split enough that future workflow families do not hide inside one oversized file.

Loop/fix:

- Added `assertAcceleratorTemporalWorkerConfig`.
- Tested worker factory registration with explicit task queue and workflow path.
- Verified worker files are under the plan gate: largest Temporal file is `activities.ts` at 328 lines.

Evidence:

- `npm run test:temporal:worker` passed, 6 tests.
- Docker Temporal smoke bundled the workflow and started the worker on `accelerator-primitives`.

## Gate 2: Real Document Workflow

Status: closed

Implemented:

- Added `accelerator.workflow.document_ingestion` workflow using `@temporalio/workflow`.
- Added signal handlers for document upload, answer edit, portal publish, and reindex request.
- Added query handlers for current orchestration state and projection freshness.
- Moved side effects to activities only.

Engineer criticism:

- Workflow code cannot import DB, network, React, clocks, or random sources.
- Activities must be true Temporal activity functions, not sync helpers that pass runtime tests but fail SDK typing.
- Activity state transitions must write primitive, block, and projection evidence.

Loop/fix:

- Typecheck caught sync activity typing and `schedule_next_step` argument drift; fixed activities to be async and typed with the context/projection call shape.
- Rechecked workflow import boundary.

Evidence:

- Filtered TypeScript check for Temporal/MiPad touched files is empty.
- `tests/integration/accelerator-temporal-worker.test.ts` verifies primitive, workflow run, block run, MCP projection, and workflow id metadata writes.

## Gate 3: Runtime Integration

Status: closed

Implemented:

- Added real Temporal client factory and idempotent workflow start helpers.
- Runtime primitive records now accept caller-provided run ids and metadata.
- Temporal activities pass workflow id/run metadata into primitive observability.
- Added worker-side document ingestion primitive execution through the shared primitive runtime.

Engineer criticism:

- Primitive execution must not be a parallel non-runtime path.
- Workflow ids must be visible in primitive/block/projection records for replay and audit.
- Type and lint checks must cover the new runtime bridge, not only the worker modules.

Loop/fix:

- Added runtime metadata persistence and test coverage.
- Split MiPad runtime execution into `runtime-execution.ts` after lint revealed the runtime file had grown beyond the maintainability gate.

Evidence:

- `npm test -- tests/unit/accelerator-mipad-first-client.test.ts tests/unit/accelerator-temporal-orchestration.test.ts tests/unit/accelerator-temporal-worker-contracts.test.ts tests/integration/accelerator-temporal-worker.test.ts` passed, 15 tests.
- Touched-file ESLint passed with no warnings.

## Gate 4: MIPAD Pilot

Status: closed

Implemented:

- Added actual MiPad solution workspace data and view.
- Added route path for `/[tenantSlug]/dashboard/solutions/[solutionSlug]`.
- MiPad workspace shows tenant-backed portal creation, connector readiness, primitive runtime state, Temporal document workflow plan, MCP context, and management actions.
- MiPad tenant/portal provisioning remains database-backed and primitive runs now go through the shared runtime.
- External connector readiness is persisted through `readiness_json`.

Engineer criticism:

- A UI mock that is not tied to the generated flow would not prove the system.
- Connector readiness in code without a database column would fail in production.
- MCP primitive execution must use the MCP surface, not the worker surface.
- Portal UI must stay decoupled from MiPad data/build logic.

Loop/fix:

- Added `supabase/migrations/181_accelerator_mipad_connector_readiness.sql`.
- Fixed MiPad runtime surface selection for `accelerator.route.object_mcp_context`.
- Kept UI rendering in a component and data assembly in `workspace-pages/mipad-data.ts`; tests assert the decoupling boundary.

Evidence:

- `npm run ci:migration-dry-run` passed through migration 181.
- `PLAYWRIGHT_BASE_URL=http://127.0.0.1:9 npm run test:e2e:accelerator-mipad` passed.
- Browser journey verifies the operator can inspect tenant-backed portal creation, source wiring, runtime, and MCP context.

## Gate 5: Production Hardening

Status: closed

Implemented:

- Added `worker:temporal:accelerator`, `worker:temporal:accelerator:dev`, and `test:temporal:worker`.
- Added worker health helper that reports namespace, task queue, worker identity, TLS, Supabase URL presence, and service-role presence without leaking secrets.
- Added Docker worker target.
- Ran live Docker Temporal smoke against `temporalio/server:1.27.2`.

Engineer criticism:

- Unit tests alone do not prove Temporal SDK bundling or polling.
- Smoke must use the real workflow type and matching task queue.
- Dev containers must be cleaned up after the gate.

Loop/fix:

- First smoke attempt exposed a task queue mismatch; reran with the worker and client both using `accelerator-primitives`.
- Repeated smoke after TypeScript fixes.
- Removed `coarray-temporal-dev` and verified no matching container remained.

Evidence:

- Live smoke result completed:
  - workflow type: `accelerator.workflow.document_ingestion`
  - task queue: `accelerator-primitives`
  - status: `completed`
  - primitive run id returned
  - 5 projection ids returned
  - projection freshness: `2026-05-16T00:00:00.000Z`

## General Audit

Closed:

- Worker process exists and can run outside Next.js.
- Workflow code is deterministic and side-effect-free.
- Activities own DB/runtime/projection effects.
- Activities now reload tenant, portal, and source-event rows before executing worker-side document ingestion.
- Missing worker config fails closed.
- Missing authoritative source-event context fails closed.
- Document upload paths can require Temporal and return a retryable operational error when the workflow cannot start.
- Document upload paths persist `accelerator_source_events` before starting the Temporal document ingestion workflow.
- Primitive/block/projection records carry workflow metadata.
- Primitive and block run ids are deterministic for the workflow/input pair.
- MiPad uses the generic document ingestion workflow before any MiPad-specific Temporal workflow.
- Connector readiness schema drift is fixed.
- Touched-file lint and focused tests are green.

## Gap Loop: 2026-05-16 Follow-Up

Status: closed

Gaps found after rereading the plan:

- Phase 3 said source-event/document-upload paths must start workflows; the previous pass only exposed a client seam and MiPad plan summary.
- The load activity validated input but did not reload authoritative tenant, portal, and source-event rows.
- Activity ids still used random ids for workflow/block records, which made retry idempotency weaker than the plan requires.
- The live smoke completed the worker with `db: null`; it proved Temporal polling but not DB write intent.

Fixes applied:

- Added `src/lib/public-runtime/accelerator/documents/upload-temporal.ts`.
- `persistFounderDocumentUploadMutation` now records an `accelerator_source_events` row and starts `accelerator.workflow.document_ingestion` when document Temporal mode is required.
- Production defaults to required Temporal document ingestion unless explicitly disabled; tests/dev remain disabled unless enabled.
- Temporal start failures throw `AcceleratorDocumentUploadTemporalStartError` with `retryable: true` and `status: 503`.
- Added `activity-context.ts` and made `load_resource_through_primitive_db_context` reload tenant, portal, and source-event rows via the worker service-role DB.
- Added deterministic Temporal UUID generation for workflow-run, primitive-run, and block-run records.
- Added activity heartbeat calls around primitive/block/projection phases.
- Extended workflow run/block run metadata persistence for Temporal workflow ids, policy version, relationship model version, and requested surface.

Evidence:

- `npm run test:temporal:worker` passed, 10 tests.
- Focused unit/integration bundle passed, 19 tests.
- MiPad Playwright journey passed.
- Narrowed typecheck filter for Temporal, Accelerator upload, and MiPad touched paths returned no errors.
- Live Docker Temporal smoke with DB mock completed:
  - `tenants:select`: 1
  - `engagements:select`: 1
  - `accelerator_source_events:select`: 1
  - `accelerator_primitive_runs:upsert`: 2
  - `accelerator_workflow_runs:upsert`: 1
  - `accelerator_workflow_block_runs:upsert`: 1
  - `accelerator_projection_statuses:upsert`: 5
- Removed `coarray-temporal-dev` after smoke and verified no matching container remained.

Known repo-wide caveat:

- `npm run typecheck` still fails on pre-existing full-repo issues, mostly generated `.next/dev` type files, missing hospitality/portal modules, and older unrelated Accelerator type drift.
- A filtered `npm run typecheck` pass over the Temporal/MiPad touched paths returns no errors after the fixes in this execution.

Verification commands run:

- `npm run test:temporal:worker`
- `npm test -- tests/unit/accelerator-document-upload-temporal.test.ts tests/unit/accelerator-mipad-first-client.test.ts tests/unit/accelerator-temporal-orchestration.test.ts tests/unit/accelerator-temporal-worker-contracts.test.ts tests/integration/accelerator-temporal-worker.test.ts`
- `npm test -- tests/unit/accelerator-mipad-first-client.test.ts tests/unit/accelerator-temporal-orchestration.test.ts tests/unit/accelerator-temporal-worker-contracts.test.ts tests/integration/accelerator-temporal-worker.test.ts`
- `PLAYWRIGHT_BASE_URL=http://127.0.0.1:9 npm run test:e2e:accelerator-mipad`
- `npm run ci:migration-dry-run`
- `npm run typecheck`
- `npm run typecheck 2>&1 | rg -n "temporal|mipad|Mipad|MiPad|AcceleratorMipad|solutions/\\[solutionSlug\\]|start-accelerator-temporal-worker|orchestration/temporal|workspace-pages/mipad-data|accelerator-temporal|accelerator-mipad" || true`
- `npm run typecheck 2>&1 | rg -n "src/lib/accelerator/orchestration/temporal|src/lib/public-runtime/accelerator/documents|tests/unit/accelerator-document-upload-temporal|tests/integration/accelerator-temporal-worker|tests/unit/accelerator-temporal-worker|tests/unit/accelerator-mipad|src/lib/accelerator/mipad|src/lib/accelerator/workspace-pages/mipad-data|AcceleratorMipad" || true`
- Touched-file `npx eslint`
- Docker Temporal live smoke with cleanup
