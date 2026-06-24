# Accelerator Retool Negation Tech Stack Audit Execution

Status date: 2026-05-16

This file tracks execution of
`docs/ACCELERATOR_RETOOL_NEGATION_GAP_STRATEGY_TECH_STACK_AUDIT.md`.
Each stage is closed only when there is implementation evidence plus a test or
static gate.

## Stage 1: Build Safety

- Status: closed.
- Work: removed `typescript.ignoreBuildErrors` from `next.config.ts`, added
  `ci:primitive-release` and `test:accelerator:platform` package scripts, and
  tightened the decomposed shared-module boundary test from 500 lines to the
  350-line standard.
- Evidence: `npm test -- tests/unit/module-boundaries.test.ts
  tests/unit/accelerator-platform-static-gates.test.ts`.
- Residual gap: none for build-safety release gates represented in this repo.

## Stage 2: Supabase Service-Role Boundaries

- Status: closed.
- Work: added `PrimitiveDbContext` with user/service-role clients, tenant,
  portal, actor, host, route family, RLS posture, and primitive policy decision
  id. Primitive policy decisions now carry stable `decisionId` values, and
  service-role access must call `requirePrimitiveServiceRoleContext`.
- Evidence: `npm test -- tests/unit/accelerator-primitive-db-context.test.ts
  tests/unit/accelerator-primitive-runtime.test.ts`.
- Residual gap: none for service-role context and policy decision enforcement.

## Stage 3: Atomic Revision Semantics

- Status: closed.
- Work: added deterministic portal-state revisions, optional expected
  revision/head-hash inputs, merge semantics, primitive run id propagation, and
  event-level `primitiveRevision` metadata. Added migration
  `178_accelerator_atomic_revision_semantics.sql` to reject stale writes unless
  declared merge semantics are used and to persist `_portalRevision`.
- Evidence: `npm test --
  tests/unit/apply-atomic-accelerator-portal-mutation.test.ts`; filtered
  typecheck for the atomic mutation module returns no matching errors.
- Residual gap: none for expected revision/head-hash semantics.

## Stage 4: Queue Semantics

- Status: closed.
- Work: added versioned primitive queue metadata, wrapped atomic mutation
  background-job payloads with primitive run id, workflow run id, release id,
  input hash, idempotency key, and policy decision id, and extended the
  migration path so `background_jobs` can store primitive queue columns.
  Added dead-letter replay metadata helpers.
- Evidence: `npm test -- tests/unit/accelerator-primitive-queue.test.ts
  tests/unit/accelerator-primitive-runtime.test.ts
  tests/unit/apply-atomic-accelerator-portal-mutation.test.ts`.
- Residual gap: none for primitive queue metadata and replay helpers.

## Stage 5: Canonical Idempotency

- Status: closed.
- Work: primitive runtime already rejects reused idempotency keys with different
  input hashes; this pass exposed the handler `inputHash`/`idempotencyKey`,
  added canonical queue idempotency key helpers, and records primitive response
  summaries alongside request/input hashes in `accelerator_primitive_runs`.
- Evidence: `npm test -- tests/unit/accelerator-primitive-queue.test.ts
  tests/unit/accelerator-primitive-runtime.test.ts`.
- Residual gap: none for canonical primitive idempotency.

## Stage 6: Unified Cache Strategy

- Status: closed.
- Work: added `buildAcceleratorUnifiedCacheInvalidation`, which maps resolved
  primitive tags into Next tags, worker cache keys, MCP invalidation tags, UI
  refresh hints, and redaction-specific cache scope. Existing block-pocket MCP
  cache subscription continues to evict on block/vector tags.
- Evidence: `npm test -- tests/unit/accelerator-primitive-runtime.test.ts
  tests/unit/block-pocket-runtime.test.ts`.
- Residual gap: none for unified cache invalidation and raw/redacted cache
  isolation.

## Stage 7: MCP Server-Side Adapter

- Status: closed.
- Work: added policy-scoped block-pocket MCP portal loading through
  `PrimitiveDbContext`, production inline data-pack rejection, MCP transport
  strategy metadata for local stdio and remote HTTP/OAuth, and primitive
  release/policy `resources/list_changed` notifications.
- Evidence: `npm test -- tests/unit/block-pocket-runtime.test.ts
  tests/unit/block-pocket-mcp-server-harness.test.ts`.
- Residual gap: none for the server-side MCP adapter represented in this repo;
  remote HTTP/OAuth remains a deployment rollout concern.

## Stage 8: Vector Governance

- Status: closed.
- Work: added vector governance release metadata for runtime family, vector
  schema, embedding model/dimension, chunk target/overlap, parser version,
  migration mode, and recall fixture ids. Primitive releases now include the
  vector release object, and stale-row evaluation can choose reuse, re-embed, or
  quarantine.
- Evidence: `npm test -- tests/unit/accelerator-vector-governance.test.ts
  tests/unit/accelerator-primitive-runtime.test.ts`.
- Residual gap: none for pgvector release metadata, stale-row marking, migration
  plans, and recall fixture contracts.

## Stage 9: Document Artifact Lifecycle

- Status: closed.
- Work: added document artifact lineage for storage objects, thumbnails,
  context rows, chunk rows, record evidence, and portal resources. Added ordered
  cleanup workflow blocks and storage-mutation compensation packets, and threaded
  artifact lineage into document block-stream metadata.
- Evidence: `npm test --
  tests/unit/accelerator-document-artifact-lifecycle.test.ts
  tests/unit/portal-block-stream.test.ts`.
- Residual gap: none for named artifacts, cleanup blocks, compensation packets,
  and block-stream lineage.

## Stage 10: Observability Contract

- Status: closed.
- Work: added primitive observability context with request id, actor, tenant,
  portal, resource, primitive, workflow run, release, policy decision, cache
  tags, runtime family, and route family. Primitive runtime records now carry
  that context, Sentry fingerprints are standardized by primitive id/error
  class, and static guards keep `console.error` out of primitive paths except
  bootstrap allowlists.
- Evidence: `npm test --
  tests/unit/accelerator-primitive-observability.test.ts
  tests/unit/accelerator-primitive-runtime.test.ts`.
- Residual gap: none for primitive log context, Sentry fingerprinting, and
  console-error guardrails.

## Stage 11: Zod Contract Format

- Status: closed.
- Work: primitive lifecycle contracts now declare Zod schema format and schema
  version, a primitive Zod registry covers every input/output schema name, API
  parsing helpers resolve schemas from that registry, and MCP tool definitions
  reuse the same schema metadata.
- Evidence: `npm test -- tests/unit/accelerator-primitive-zod-schemas.test.ts
  tests/unit/accelerator-primitive-contracts.test.ts
  tests/unit/block-pocket-runtime.test.ts`.
- Residual gap: none for primitive schema format, schema-name/version snapshots,
  and generated MCP schema metadata.

## Stage 12: Runtime Family Namespacing

- Status: closed.
- Work: added runtime-family normalization, resource-key and cache-tag helpers,
  primitive policy runtime labels, cross-runtime raw document-context denial,
  runtime-family-aware primitive releases, vector releases, and process cache
  keys.
- Evidence: `npm test --
  tests/unit/accelerator-runtime-family-namespacing.test.ts
  tests/unit/accelerator-primitive-runtime.test.ts
  tests/unit/accelerator-vector-governance.test.ts`.
- Residual gap: none for runtime-family keys, cache namespacing, policy scope,
  vector rows, and release records.

## Stage 13: Tenant Host And Cookie Boundaries

- Status: closed.
- Work: added tenant host/cookie boundary helpers for host normalization, route
  family, portal slug, invite-token hashing, and cookie partition keys. Policy
  decisions now include host/route/portal slug audit labels, and DB audit records
  persist host-derived scope.
- Evidence: `npm test --
  tests/unit/accelerator-tenant-host-boundaries.test.ts
  tests/unit/accelerator-primitive-db-context.test.ts
  tests/unit/accelerator-runtime-family-namespacing.test.ts`.
- Residual gap: none for host and route-family policy scope or cross-tenant
  host/cookie isolation.

## Stage 14: AI Provider Governance

- Status: closed.
- Work: added primitive model policies with provider/model, fallback model,
  token budgets, rate-limit class, prompt version, retrieval-plan version, and
  eval fixture ids. Primitive releases now include an AI model-policy manifest,
  with request evaluation for model allowlists, fallback use, token budgets, and
  rate-limit classes.
- Evidence: `npm test --
  tests/unit/accelerator-primitive-model-policy.test.ts
  tests/unit/accelerator-primitive-runtime.test.ts
  tests/unit/accelerator-primitive-observability.test.ts`.
- Residual gap: none for primitive model policy, token budget, rate-limit class,
  prompt/retrieval versioning, and eval fixtures.

## Stage 15: Workflow State Model

- Status: closed.
- Work: added an explicit workflow-state model decision selecting
  database-backed workflow/block runs plus queue jobs as the primitive runtime
  authority. Primitive releases now publish that decision, and a static guard
  prevents XState imports from primitive state paths.
- Evidence: `npm test --
  tests/unit/accelerator-workflow-state-model.test.ts
  tests/unit/accelerator-primitive-runtime.test.ts
  tests/unit/accelerator-primitive-model-policy.test.ts`.
- Residual gap: none for the XState-vs-database-backed workflow decision.

## Final Verification

- Pending-stage scan over this audit file returns no matches.
- `npm run test:accelerator:platform` passes: 19 files and 67 tests.
- Targeted ESLint over primitive/runtime/audit files passes with no errors; it
  reports the existing `AcceleratorPrimitiveRuntime.run` max-lines warning.
- Full `npm run typecheck` is blocked by pre-existing repo-wide TypeScript
  errors outside this primitive slice. A filtered typecheck scan for files
  touched by this execution returns no matching errors after fixes.
- `npm run ci:migration-dry-run` is blocked because Docker Desktop/the Docker
  daemon is unavailable in this environment.
