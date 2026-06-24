# Accelerator Retool Negation Gap Audit

Status date: 2026-05-16

This audit tracks each gap from `docs/ACCELERATOR_RETOOL_NEGATION_GAP_STRATEGY.md`
as implementation work lands. A stage is only marked closed when there is code,
schema, and a test or static gate behind it.

## Stage 1: Render Model Monolith

- Status: closed.
- Work: reduced `src/lib/accelerator/portfolio/render-model/shared-impl.ts`
  from 3,770 lines to a four-line compatibility barrel and moved the render
  projection into focused modules:
  `build-model.ts`, `document-query.ts`, `asset-query.ts`,
  `latest-activity-query.ts`, `quality/*.ts`,
  `widget-entry-builders/*`, `legacy-adapters/*`, and split type modules under
  `render-model/types/*`.
- Evidence: `npm test -- tests/unit/portfolio-render-model.test.ts
  tests/unit/bfn-portfolio-widget-system.test.ts
  tests/unit/portfolio-runtime-parity.test.ts
  tests/unit/accelerator-platform-static-gates.test.ts`; filtered typecheck
  `npm run typecheck 2>&1 | rg "src/lib/accelerator/portfolio/render-model"`
  returns no render-model errors.
- Residual gap: none for the monolith split; future work can continue moving
  individual query handlers behind runtime-injected resources.

## Stage 2: Document Context Workflow

- Status: closed.
- Work: `processPortalDocumentContext` now enters through
  `accelerator.index.document_context` in the primitive runtime before
  extraction, chunking, embedding, and storage workflow steps run. The former
  885-line `src/lib/portal-ai/core/document-context.ts` has been split into
  `document-context/config.ts`, `repository.ts`, `chunking.ts`, `embedding.ts`,
  `search.ts`, `reuse.ts`, `workflow.ts`, and workflow step/type modules.
  Upload, delete, reindex, search, and reusable-context lookup are now
  separately addressable primitives:
  `accelerator.ingest.document_upload`,
  `accelerator.ingest.document_delete`,
  `accelerator.index.document_context`,
  `accelerator.query.document_context_search`, and
  `accelerator.query.document_context_reuse`.
- Evidence: runtime tests cover primitive execution and cache invalidation;
  existing document-context tests continue to exercise extraction/chunk storage,
  search, re-embedding, processing jobs, workflow/block-run persistence, and
  the static over-350-line gate.
- Residual gap: none for the workflow split and primitive registration.

## Stage 3: Executable Primitive Contracts

- Status: closed.
- Work: primitive contracts now include lifecycle schemas, idempotency,
  consistency, retry, compensation, resource bindings, policy binding,
  observability, and release compatibility. Added `AcceleratorPrimitiveRuntime`
  and routed shared atomic mutations, document upload/delete, document context,
  questionnaire submission, context submission, widget projections, and MCP
  routing through runtime-visible primitive IDs.
- Evidence: `tests/unit/accelerator-primitive-runtime.test.ts` and
  `tests/unit/accelerator-platform-static-gates.test.ts`.
- Residual gap: none for the runtime enforcement path.

## Stage 4: Widget Queries

- Status: closed.
- Work: widget projections now register as `accelerator.query.widget.*`
  primitives with explicit cache tags and mutation policy `none`. The render
  model also declares `accelerator.query.portfolio_render_model`, and every
  render-model widget builder is mapped to the primitive query it satisfies.
- Evidence: widget projection and static gate tests.
- Residual gap: none for projection/query coverage.

## Stage 5: Named Resources

- Status: closed.
- Work: added `AcceleratorResourceRegistry` for pack, portal state, document,
  document context, vector, block stream, queue, MCP adapter, and Next cache.
- Evidence: runtime tests assert resource registry and primitive bindings.
- Residual gap: none for resource naming, capability discovery, and contract
  binding.

## Stage 6: Workflow Runs

- Status: closed.
- Work: added workflow and block-run types plus SQL tables for workflow runs,
  block runs, primitive runs, releases, and projection statuses. Document
  context processing records material block runs for source resolution,
  processing marks, chunk version reads, embeddings, chunk replacement, and
  ready/unsupported persistence. Runtime now also supports top-level workflow
  block recording for ingestion wrappers, and document upload/delete,
  questionnaire submission, and context submission pass workflow stores.
- Evidence: migration `177_accelerator_primitive_runtime.sql`,
  `tests/unit/accelerator-primitive-runtime.test.ts`, and
  `tests/unit/accelerator-document-context.test.ts`.
- Residual gap: none for durable workflow/block-run records.

## Stage 7: Primitive Policy Gate

- Status: closed.
- Work: added `AcceleratorPrimitivePolicy`, actor/scope checks, surface checks,
  route permission-class grants, redaction mode, audit labels, and cache-tag
  authorization.
- Evidence: runtime tests reject tenant-policy violations before handler calls.
- Residual gap: none for primitive policy gating.

## Stage 8: Release Records

- Status: closed.
- Work: added release manifest hashing and SQL release table covering primitive
  manifest, resources, workflows, widget projections, vector schema, MCP schema,
  and policy version. Added runtime boot persistence via
  `ensureAcceleratorPrimitiveRuntimeRelease` and MCP release advertisement via
  `accelerator://primitives/release`.
- Evidence: runtime tests assert release upsert and MCP release-advertisement
  metadata.
- Residual gap: none for release records and advertised release metadata.

## Stage 9: Cache Tags Connected To Execution

- Status: closed.
- Work: added `resolveAcceleratorPrimitiveCacheTags`, process-local
  invalidation notifications, Next cache invalidation hook, and block-pocket MCP
  process-cache subscription for block/vector invalidation tags.
- Evidence: runtime tests assert resolved tags and invalidation notifications.
- Residual gap: none for runtime and MCP process cache invalidation.

## Stage 10: MCP As Platform Boundary

- Status: closed.
- Work: added primitive manifest MCP resource and policy-filtered primitive MCP
  tool metadata generated from runtime contracts. The local block-pocket MCP
  route/audit tools now execute through `accelerator.route.mcp_context`.
  Production block-pocket MCP calls can require a scoped server-side portal
  loader and reject inline data packs; inline data remains available only as a
  development harness path.
- Evidence: runtime tests assert MCP resource JSON and tool filtering; block
  pocket MCP tests assert the stdio server still lists/runs tools and that
  production mode requires server-side scoped loading.
- Residual gap: none for the platform-boundary behavior in this repo; remote
  HTTP promotion remains a deployment rollout decision.
