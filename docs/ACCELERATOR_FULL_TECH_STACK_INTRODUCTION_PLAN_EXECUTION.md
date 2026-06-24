# Accelerator Full Tech Stack Introduction Plan Execution

## Phase 0: Stabilize The Current Primitive Substrate

- Status: closed.
- Work completed:
  - Split `src/lib/accelerator/packet/primitive-contracts.ts` into
    `src/lib/accelerator/packet/contracts/*` while preserving the stable public
    import path.
  - Split primitive runtime persistence helpers into
    `runtime-store.ts`, runtime lookup/idempotency helpers into
    `runtime-contract.ts`, and output/error helpers into `runtime-output.ts`.
  - Added a strict Supabase primitive run store with durable idempotency reads
    and non-swallowing run persistence.
  - Added production-path helpers so production uses strict run recording while
    test fixtures can keep transitional best-effort mocks.
  - Updated portal mutation, profile mutation, questionnaire submission,
    context submission, document upload/delete, and document-context workflow
    paths to execute with production primitive run stores.
  - Added runtime coverage proving `recordingMode: "required"` rejects missing
    durable stores and records through Supabase when provided.
- Gate audit:
  - Source size: touched Phase 0 source files are under the 350-line file gate
    after the split. Notable counts: `runtime.ts` 254 lines,
    `primitive-contracts.ts` 7 lines, contract split files 7-183 lines,
    dispatch/document-context files 120-338 lines.
  - TypeScript build bypass: `rg -n "ignoreBuildErrors" next.config.ts
    package.json src tests` returned no matches.
  - Resource bindings: `tests/unit/accelerator-platform-static-gates.test.ts`
    passed and resolves every primitive resource binding against the registry.
  - Mutation primitive run ids: mutation/ingestion production paths now use
    `runAcceleratorPrimitive` with production run stores; queue metadata and
    atomic mutation events continue to receive `primitiveRunId`.
  - Zod schema coverage: `tests/unit/accelerator-primitive-zod-schemas.test.ts`
    passed and covers every contract input/output schema name through the shared
    registry.
- Evidence:
  - `npm test -- tests/unit/accelerator-primitive-contracts.test.ts
    tests/unit/accelerator-primitive-zod-schemas.test.ts
    tests/unit/accelerator-platform-static-gates.test.ts
    tests/unit/accelerator-primitive-runtime.test.ts
    tests/unit/apply-atomic-accelerator-portal-mutation.test.ts
    tests/unit/dispatch-founder-profile-mutation.test.ts
    tests/unit/dispatch-founder-questionnaire-submission.test.ts
    tests/unit/dispatch-founder-context-submission.test.ts
    tests/unit/dispatch-founder-questionnaire-token-stream.test.ts` passed 9
    files and 28 tests.
  - Focused ESLint returned 0 errors. Remaining warnings are existing
    function-length warnings in runtime/dispatch implementations and are tracked
    as split/refactor work, not gate-blocking file-size failures.
  - Focused typecheck scan for Phase 0 touched files returned no matches.
- Residual gap: none for the Phase 0 exit gate. Function-length lint warnings
  remain visible for future split work.

## Phase 1: Make Supabase The Runtime Ledger Boundary

- Status: closed.
- Work completed:
  - Confirmed `PrimitiveDbContext` carries user client, service-role client,
    actor, tenant, portal, host, route family, RLS posture, and primitive
    policy decision id.
  - Confirmed service-role access is blocked by
    `requirePrimitiveServiceRoleContext` unless a primitive policy decision id
    is present.
  - Confirmed atomic portal mutation inputs include expected revision/head hash,
    merge semantics, next revision, and primitive run id.
  - Confirmed portal events and background jobs receive primitive revision,
    primitive queue, release, workflow, input hash, and payload-version
    metadata.
  - Added Supabase run-store projection failure persistence:
    failed primitive runs now write failed rows to
    `accelerator_projection_statuses` for pack, widget, vector, MCP, and
    records projections.
  - Extended dead-letter replay metadata with primitive id, release id,
    workflow run id, and input hash so replays are scoped to executable release
    evidence.
- Gate audit:
  - Service-role policy decision: `tests/unit/accelerator-primitive-db-context.test.ts`
    proves service-role operations throw without policy decision id.
  - Idempotency: strict Supabase primitive run store reads
    `accelerator_primitive_runs` by `idempotency_key`, and runtime rejects the
    same key with a different input hash before the handler runs.
  - Projection failures: failed primitive runs upsert failed projection-status
    rows with source primitive run id, workflow run id when present, release id,
    input hash, error class, stale reason, and timing.
  - Background jobs: migration `178_accelerator_atomic_revision_semantics.sql`
    maps primitive run id, workflow run id, primitive release id, input hash,
    and payload version into `background_jobs`.
  - Dead-letter replay: replay helper now preserves primitive/release/workflow
    scope and payload hash.
- Evidence:
  - `npm test -- tests/unit/accelerator-primitive-runtime.test.ts
    tests/unit/accelerator-primitive-db-context.test.ts
    tests/unit/accelerator-primitive-queue.test.ts
    tests/unit/apply-atomic-accelerator-portal-mutation.test.ts
    tests/unit/accelerator-strategy2-scale-substrate.test.ts` passed 5 files
    and 20 tests.
  - Focused ESLint on `runtime-store.ts`, `projection-status.ts`, `queue.ts`,
    and their unit tests returned 0 errors and 0 warnings.
  - Focused typecheck scan for Phase 1 touched files returned no matches.
- Residual gap: none for the Phase 1 exit gate in repo code. Local migration
  dry-run still depends on Docker Desktop being available.

## Phase 2: Introduce Temporal As Durable Orchestration

- Status: closed.
- Work completed:
  - Added Temporal TypeScript SDK packages:
    `@temporalio/client`, `@temporalio/worker`, `@temporalio/workflow`, and
    `@temporalio/activity` at `^1.15.0`.
  - Added a document-ingestion pilot contract for
    `accelerator.workflow.document_ingestion`.
  - Added deterministic workflow ids based on workflow type, tenant, portal,
    source event id, entity id, and a stable identity hash.
  - Declared document-ingestion signals for document upload, answer edit, portal
    publish, and reindex request.
  - Declared diagnostic queries for current orchestration state and projection
    freshness.
  - Declared timers for freshness, reindex, stale projection, and retention.
  - Added retry-safe idempotency keys for block tokens, document chunks, and
    vector rows.
  - Added a Temporal-compatible client start seam so the pilot can be wired to a
    real worker without letting Temporal replace the Postgres block-run ledger.
- Gate audit:
  - Retry safety: activity idempotency keys are stable across identical workflow
    retries and change when the input hash changes.
  - Rebuildable UI status: the Temporal plan writes workflow runs, block runs,
    primitive runs, and projection statuses, preserving the existing Postgres
    status model as the UI/admin source of truth.
  - Failure paths: the plan explicitly targets primitive runs, workflow runs,
    workflow block runs, and projection statuses for failure evidence.
  - Pilot scope: only document ingestion is introduced as the first Temporal
    workflow; other lifecycle orchestration remains behind the primitive
    runtime.
- Evidence:
  - `npm test -- tests/unit/accelerator-temporal-orchestration.test.ts
    tests/unit/accelerator-workflow-state-model.test.ts
    tests/unit/accelerator-primitive-runtime.test.ts` passed 3 files and 14
    tests.
  - Focused ESLint on `src/lib/accelerator/orchestration` and the Temporal test
    returned 0 errors and 0 warnings.
  - Focused typecheck scan for Temporal orchestration files returned no matches.
- Residual gap: no Phase 2 contract gap remains. A real Temporal worker process
  and Temporal server connection are intentionally outside this code-gate and
  should be deployed only after environment configuration is available.

## Phase 3: Add Relationship Authorization

- Status: closed.
- Work completed:
  - Added `@openfga/sdk` at `^0.9.6`.
  - Added Accelerator OpenFGA authorization constants and model version:
    `accelerator-openfga-model@2026-05-16.1`.
  - Added shared OpenFGA object, user, relationship check, contextual tuple, and
    cache-scope helpers for `community`, `portal`, `member`, `document`,
    `block_pocket`, and `mcp_resource` objects.
  - Added a client-like adapter seam so MCP, worker, AI, and UI callers can use
    the same relationship check contract.
  - Stored the OpenFGA authorization model version in primitive policy
    decisions.
  - Verified relationship cache scopes include tenant, portal, actor, surface,
    redaction mode, policy version, release id, authorization model version,
    object, and relation.
- Gate audit:
  - Shared relationship gate: the same `buildAcceleratorRelationshipCheck` and
    `checkAcceleratorRelationshipAccess` contract applies across MCP, worker,
    AI, and UI surfaces.
  - Database boundary: Supabase RLS remains the durable database guardrail;
    OpenFGA is added as the relationship hierarchy check.
  - Policy provenance: primitive policy decisions now carry
    `authorizationModelVersion`, so decisions can be traced to the OpenFGA model.
  - Cache isolation: cache scopes include actor class/user, redaction mode,
    policy version, release id, and authorization model version.
- Evidence:
  - `npm test -- tests/unit/accelerator-openfga-authorization.test.ts
    tests/unit/accelerator-primitive-db-context.test.ts
    tests/unit/accelerator-primitive-runtime.test.ts
    tests/unit/accelerator-runtime-family-namespacing.test.ts` passed 4 files
    and 14 tests.
  - Focused ESLint on authorization files, primitive policy, and OpenFGA tests
    returned 0 errors and 0 warnings.
  - Focused typecheck scan for Phase 3 touched files returned no matches.
- Residual gap: no relationship-contract code gap remains. Deployment must run
  on Node `>=20.19.0` before using `@openfga/sdk` directly; the current local
  Node runtime reports `20.16.0`.

## Phase 4: Make AI/MCP Retrieval A Shared Planner

- Status: closed.
- Work completed:
  - Extended `AcceleratorRetrievalPlan` with tenant, portal, actor, surface,
    redaction mode, source order, evidence budgets, and explicit output
    expectations for block pockets, document chunks, ledger events, citations,
    and projection freshness warnings.
  - Assistant memory already uses the shared retrieval plan to order memory
    primitives; it now passes founder/portal-assistant redaction scope.
  - MCP block-pocket routing now returns the same retrieval plan object and
    passes MCP surface/actor/redaction scope into the planner.
  - Retained production MCP guardrails: production mode requires server-side
    portal context loading and does not accept caller-supplied data packs.
- Gate audit:
  - Citation path: the retrieval plan exposes citation-producing sources
    (`portal_block_index`, `document_index`) and output flags for citations.
  - Stale projection visibility: retrieval plans always include projection
    freshness warnings from the shared time comparison helper.
  - MCP runtime-only execution: MCP route responses are still executed through
    `runAcceleratorPrimitive`, and production mode requires server-side loading.
  - Single planner: assistant memory and MCP block-pocket routing now share
    `buildAcceleratorRetrievalPlan`; vector/document consumers can use the same
    source-order and evidence-budget contract.
- Evidence:
  - `npm test -- tests/unit/accelerator-strategy2-scale-substrate.test.ts
    tests/unit/assistant-memory-block-stream.test.ts
    tests/unit/block-pocket-runtime.test.ts
    tests/unit/block-pocket-mcp-server-harness.test.ts` passed 4 files and 15
    tests.
  - Focused ESLint on retrieval plan, block-pocket runtime/MCP, assistant
    memory, and tests returned 0 errors and 0 warnings.
  - Focused typecheck scan for Phase 4 touched files returned no matches.
- Residual gap: none for the Phase 4 exit gate.

## Phase 5: Observability And Evaluation

- Status: closed.
- Work completed:
  - Added `@opentelemetry/api` at `^1.9.1` and `langfuse` at `^3.38.20`.
  - Wrapped primitive handler execution in an OpenTelemetry span with primitive
    id, release id, tenant, portal, workflow run id, and policy decision id
    attributes.
  - Kept Sentry fingerprinting by primitive id and error class.
  - Added Langfuse-ready AI trace payloads that bind retrieval plan, selected
    evidence, prompt version, provider/model, cost, latency, eval outcome,
    primitive run id, workflow run id, and citations.
  - Preserved the primitive-path `console.error` guard.
- Gate audit:
  - Production answer traceability: AI trace payloads link prompt, model,
    retrieval plan, selected evidence/citations, primitive run, and workflow
    run.
  - System traceability: primitive runtime spans now surround handler execution
    and carry core runtime/resource/policy attributes.
  - Evaluation metadata: model policies and vector releases continue to include
    prompt versions, retrieval plan versions, and eval fixture ids.
  - Error diagnostics: Sentry fingerprints remain stable by primitive id and
    error class.
  - Console discipline: primitive-path `console.error` guard remains in place
    with bootstrap-only allowlisting.
- Evidence:
  - `npm test -- tests/unit/accelerator-primitive-observability.test.ts
    tests/unit/accelerator-primitive-runtime.test.ts
    tests/unit/accelerator-primitive-model-policy.test.ts
    tests/unit/accelerator-vector-governance.test.ts` passed 4 files and 18
    tests.
  - Focused ESLint returned 0 errors and 0 warnings after the runtime execution
    path was split into `runtime-session.ts`.
  - Focused typecheck scan for Phase 5 touched files returned no matches.
- Residual gap: none for the Phase 5 exit gate.

## Overview Audit Loop

- Status: closed.
- Scope reviewed:
  - Phase 0 through Phase 5 execution records above.
  - Primitive runtime/session/store/output modules.
  - Packet contract split files.
  - Supabase run ledger/projection failure/dead-letter metadata paths.
  - Temporal orchestration adapter.
  - OpenFGA authorization helpers and primitive policy provenance.
  - Shared retrieval planner, assistant memory, and MCP block-pocket routing.
  - Observability span and AI trace payload helpers.
- General audit pass:
  - All phase exit gates are marked closed with recorded evidence.
  - The pending-status and placeholder scan for this execution log returned no
    matches before this overview entry.
  - Source-size loop is clean for the split runtime files:
    `runtime.ts` 254 lines, `runtime-session.ts` 194 lines,
    `runtime-output.ts` 62 lines, and `runtime-store.ts` 181 lines.
  - Focused ESLint on the touched accelerator runtime, packet, authorization,
    orchestration, retrieval, MCP, assistant-memory, and unit-test files returned
    0 errors and 0 warnings.
  - Focused typecheck scan over the same touched file families returned no
    matches. Repo-wide typecheck still emits pre-existing unrelated errors
    outside this gate set, so this audit used a full `tsc --noEmit` run filtered
    to the files changed by the plan.
  - `npm run test:accelerator:platform` passed 23 files and 85 tests after the
    runtime split and dependency updates.
  - `npm audit --omit=dev --audit-level=high` reports no high or critical
    production vulnerabilities. Four moderate advisories remain through nested
    `next/node_modules/postcss`; npm's proposed fix is a breaking downgrade to
    `next@9.3.3`, so it was not applied.
  - `npm run ci:migration-dry-run` is still environment-blocked because Docker
    Desktop is not running: Supabase cannot connect to the local Docker daemon
    at `/Users/femiade/.docker/run/docker.sock`.
  - Local Node is `v20.16.0`; deployment/runtime environments should use Node
    `>=20.19.0` for the installed OpenFGA/Next dependency envelope.
- Final assessment: complete and sound at the code-gate level. Remaining items
  are environment/deployment prerequisites rather than unresolved implementation
  gaps in the plan.
