# Accelerator Full Tech Stack Introduction Plan

## Purpose

This plan introduces the full production stack for Accelerator primitives
without letting Next.js pages, widget styling, or MCP adapters become the
source of truth.

The Retool lesson is not drag-and-drop UI. It is platform separation:
resources, queries, workflow blocks, permissions, releases, run logs, cache, and
apps all exist as distinct objects. Accelerator should follow that shape with a
block-ledger and primitive runtime suited for AI context.

## Research Anchors

- Retool docs: https://docs.retool.com/
- Retool App IDE: https://docs.retool.com/apps/concepts/ide
- Retool query caching: https://docs.retool.com/queries/concepts/caching
- Retool source control: https://docs.retool.com/source-control/quickstart
- Temporal TypeScript SDK: https://docs.temporal.io/develop/typescript
- Supabase RAG with permissions: https://supabase.com/docs/guides/ai/rag-with-permissions
- MCP architecture: https://modelcontextprotocol.io/docs/learn/architecture
- OpenFGA concepts: https://openfga.dev/docs/concepts
- OpenTelemetry: https://opentelemetry.io/docs/what-is-opentelemetry/
- Langfuse: https://langfuse.com/docs

## Source Documents Studied

- `ACCELERATOR_RETOOL_NEGATION_GAP_STRATEGY.md`
- `ACCELERATOR_RETOOL_NEGATION_GAP_STRATEGY2.md`
- `ACCELERATOR_RETOOL_NEGATION_GAP_STRATEGY_TECH_STACK_AUDIT.md`

## Current Repo Reality

The repo already has the beginning of the right substrate:

- `src/lib/accelerator/primitives/runtime.ts` records primitive runs, enforces
  current policy, computes semantic idempotency, and invalidates primitive cache
  tags.
- `src/lib/accelerator/primitives/resources.ts` names pack, portal state,
  document, vector, queue, MCP, and Next cache resources.
- `src/lib/accelerator/primitives/release.ts` binds primitive manifest,
  resource registry, widget projection, block-stream schema, vector schema, MCP
  schema, and policy version into one release hash.
- `src/lib/accelerator/primitives/workflow.ts` defines workflow run and block
  run records with occurred/accepted/started/completed time fields.
- `supabase/migrations/177_accelerator_primitive_runtime.sql` creates primitive
  releases, primitive runs, workflow runs, workflow block runs, and projection
  status tables.
- `tests/unit/accelerator-platform-static-gates.test.ts` starts enforcement for
  primitive metadata, resource binding, widget projection policy, oversized
  files, and data-module import boundaries.

Important gap: `src/lib/accelerator/packet/primitive-contracts.ts` is currently
over the 350-line cap and must be split before this layer is considered clean.

## Target Stack

| Layer | Choice | Role |
| --- | --- | --- |
| Contract language | TypeScript + Zod | Primitive input/output schemas, UI props, MCP schemas, workflow payloads, tests. |
| Web surface | Next.js + React | Portal/operator/document UI and projection cache only. |
| Canonical data | Supabase Postgres | Ledger, primitive runs, workflow runs, releases, RLS, outbox, projection status. |
| Vector/RAG | Supabase pgvector first | Permission-aware document/block retrieval near the ledger. |
| Durable orchestration | Temporal TypeScript | Long-running member/document/request lifecycles after primitive runtime hardening. |
| Authorization graph | OpenFGA | Relationship checks for community -> portal -> member -> document/block access. |
| AI observability | Langfuse | Retrieval traces, prompts, evals, costs, sessions, and agent graphs. |
| System observability | OpenTelemetry + Pino + Sentry | Cross-surface traces, structured logs, errors, runtime metrics. |
| MCP | TypeScript MCP server | Policy-filtered primitive resources/tools, never caller-supplied data packs. |
| Tests/gates | Vitest + Playwright + migration dry run | Contract, runtime, UI projection, MCP, cache, RLS, and flow checks. |

Do not introduce Python as a contract source. Python can be used later for OCR
or specialized parsing activities, but the primitive contract language stays in
TypeScript.

## Retool Mapping

| Retool object | Accelerator object |
| --- | --- |
| Resource | `AcceleratorResourceRegistry` entry. |
| Query | `AcceleratorPrimitiveContract` with `kind: "query"`. |
| Workflow block | `AcceleratorWorkflowBlockRun` backed by a primitive run. |
| Workflow run log | `accelerator_workflow_runs` and `accelerator_workflow_block_runs`. |
| App canvas | Portal/operator/document UI projection. |
| Component state | UI-only local state, never canonical knowledge. |
| Source control release | `AcceleratorPrimitiveRelease` persisted with manifest hashes. |
| Permissions | Primitive policy decision plus OpenFGA relationship check. |
| Query cache | Runtime-resolved cache tags across Next, worker, MCP, and client refresh. |
| Debug tools | Primitive run logs, projection statuses, OTel traces, Langfuse traces. |

## Architecture Shape

```text
Next route / server action / MCP tool / worker
  -> validate primitive command
  -> evaluate policy and OpenFGA relationship
  -> runAcceleratorPrimitive
  -> write primitive run + canonical ledger event
  -> schedule outbox / Temporal workflow
  -> materialize pack, widgets, vector, MCP resources
  -> invalidate cache tags
  -> expose projection freshness to UI and AI
```

The pack becomes a materialized view. The ledger, primitive runs, workflow runs,
source events, and block streams are canonical.

## Introduction Sequence

### Phase 0: Stabilize The Current Primitive Substrate

Goal: make the existing primitive runtime shippable before adding more vendors.

- Split `primitive-contracts.ts` into files under 350 lines:
  - `contracts/types.ts`
  - `contracts/cache-tags.ts`
  - `contracts/lifecycle.ts`
  - `contracts/core-ingest.ts`
  - `contracts/core-index-route.ts`
  - `contracts/widget-contracts.ts`
  - `contracts/manifest.ts`
- Add Zod schema exports for every `lifecycle.inputSchema` and
  `lifecycle.outputSchema`.
- Replace best-effort run recording with a required store in production paths.
- Persist primitive releases before a worker/MCP/UI process can claim that
  release.
- Keep `tests/unit/accelerator-platform-static-gates.test.ts` as a hard release
  gate.

Exit gate:

- No touched source file over 350 lines.
- `npm run typecheck` cannot be bypassed by `ignoreBuildErrors`.
- Every primitive resource binding resolves to a registered resource.
- Every mutation has a primitive run id.

### Phase 1: Make Supabase The Runtime Ledger Boundary

Goal: make Postgres the source of durable execution evidence.

- Add `PrimitiveDbContext` with user client, service client, actor, tenant,
  host, policy decision id, and RLS posture.
- Add expected portal revision/head hash to atomic portal mutation inputs.
- Store `previousRevision`, `nextRevision`, `primitiveRunId`, and
  `workflowRunId` in portal events.
- Map primitive outbox records to the existing `background_jobs` table with
  primitive id, release id, workflow run id, input hash, and retry class.
- Add dead-letter replay tooling scoped by primitive id and release id.

Exit gate:

- No service-role mutation can run without a primitive policy decision id.
- Same idempotency key with a different input hash is rejected.
- Derived projection failures create `accelerator_projection_statuses` rows.

### Phase 2: Introduce Temporal As Durable Orchestration

Goal: give instantiated members, documents, requests, and portal packs durable
state orchestration.

- Add Temporal only after Phase 1 proves the primitive runtime boundary.
- Start with one pilot workflow: `accelerator.workflow.document_ingestion`.
- Keep activities thin:
  - load resource through `PrimitiveDbContext`
  - run primitive
  - write block/run/projection status
  - schedule next step
- Use workflow ids based on tenant, portal, source event id, and entity id.
- Use signals for external events: document uploaded, answer edited, portal
  published, reindex requested.
- Use queries for current orchestration state exposed to UI/admin diagnostics.
- Use timers for freshness, reindex, stale projection, and retention tasks.

Exit gate:

- Retrying a workflow does not duplicate block tokens, chunks, or vector rows.
- Workflow event history can rebuild the visible status shown in UI.
- Temporal failure paths write primitive/block failure records in Postgres.

### Phase 3: Add Relationship Authorization

Goal: make hierarchy enforceable outside route-level checks.

- Introduce OpenFGA for relationship checks:
  - `community`
  - `portal`
  - `member`
  - `document`
  - `block_pocket`
  - `mcp_resource`
- Keep Supabase RLS as the database boundary.
- Store OpenFGA model version in primitive policy decisions.
- Use contextual checks for time/surface-sensitive access when needed.

Exit gate:

- MCP, worker, AI, and UI reads all pass the same relationship gate.
- Cache keys include actor class, redaction mode, policy version, and release.

### Phase 4: Make AI/MCP Retrieval A Shared Planner

Goal: stop assistant memory, MCP routing, vector search, and block-pocket lookup
from becoming parallel systems.

- Add `AcceleratorRetrievalPlan`.
- Inputs: query, tenant, portal, actor, surface, time window, evidence budget,
  desired freshness, redaction mode.
- Outputs: ordered block pockets, document chunks, ledger events, citations,
  projection freshness warnings.
- MCP resources list primitive releases, manifests, schemas, and authorized
  context pockets.
- MCP tools execute primitives through runtime only.

Exit gate:

- AI answers can cite community -> portal -> widget -> stream -> block/chunk.
- Stale projections are visible to AI and UI.
- MCP no longer accepts caller-supplied data packs in production mode.

### Phase 5: Observability And Evaluation

Goal: make every primitive run explainable across backend, AI, MCP, and UI.

- Add OpenTelemetry spans around primitive runs, workflow blocks, resource
  calls, queue jobs, cache invalidation, MCP tools, and vector searches.
- Continue Pino/Sentry for structured logs and errors.
- Add Langfuse for AI-specific traces:
  - retrieval plans
  - selected evidence
  - prompt versions
  - model versions
  - cost and latency
  - evaluation outcomes
- Ban new `console.error` in primitive paths except process bootstrap.

Exit gate:

- A production answer can be traced to prompt, model, retrieval plan, primitive
  run, workflow block, resource read, and source citation.

## Rollout Order

1. Split oversized primitive contract files and make schemas executable.
2. Turn primitive runtime persistence from optional to required in production.
3. Add `PrimitiveDbContext` and service-role policy decision logging.
4. Add expected revision/head hash to atomic portal mutations.
5. Map outbox to current queue with primitive/workflow/release metadata.
6. Pilot Temporal on document ingestion only.
7. Add OpenFGA after policy decisions are persisted consistently.
8. Build shared retrieval planner for AI, MCP, ask routes, and block pockets.
9. Add OpenTelemetry and Langfuse instrumentation.
10. Promote MCP from local stdio harness to authenticated remote transport only
    after policy, release, and trace gates pass.

## Non-Negotiable Gates

- No new or completed source file over 350 lines.
- No mutation, ingestion, indexing, or MCP tool bypasses primitive runtime.
- No canonical accelerator knowledge is owned by React components.
- No service-role write lacks tenant, actor, policy decision, and release.
- No cache entry omits tenant, portal, actor class, redaction, policy, and
  release scope.
- No AI/vector/MCP answer can hide stale projection status.
- No workflow block lacks occurred/accepted/started/completed time semantics.
- No production MCP tool accepts raw caller-supplied packs.

## Decision Summary

Use Temporal, but not first. The first move is hardening the primitive runtime,
database ledger, schemas, policy decisions, and idempotency. Temporal then
becomes the durable orchestration layer for instantiated member state rather
than a patch over weak contracts.

Use OpenFGA, but not instead of RLS. OpenFGA handles relationship hierarchy.
Supabase RLS remains the database guardrail.

Use Langfuse and OpenTelemetry together. OpenTelemetry explains system
execution. Langfuse explains AI execution and retrieval quality.

Keep pgvector first. Move to Qdrant, Weaviate, or another vector store only
after recall, latency, or operational evidence says Postgres proximity is no
longer enough.
