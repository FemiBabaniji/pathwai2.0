# Accelerator Retool Negation Gap Strategy

## Purpose

This document studies Retool as a reference platform and then argues in
negation: if Accelerator wants Retool-like modularity, what in the current
engineering prevents it from working?

The answer is not "add a builder." The answer is to make primitive resources,
queries, workflows, permissions, versions, cache invalidation, and AI/MCP
context first-class platform objects that can run without the portal page.

## Research Anchors

- Retool Docs: https://docs.retool.com/
- Retool Apps and Quickstart: https://docs.retool.com/apps, https://docs.retool.com/apps/quickstart
- Retool Queries and Data Sources: https://docs.retool.com/queries, https://docs.retool.com/data-sources
- Retool Workflows and Quickstart: https://docs.retool.com/workflows, https://docs.retool.com/workflows/quickstart
- Retool Source Control and Quickstart: https://docs.retool.com/source-control, https://docs.retool.com/source-control/quickstart
- Retool Permissions: https://docs.retool.com/permissions
- MCP Architecture: https://modelcontextprotocol.io/docs/learn/architecture

## Retool Standard

Retool is useful here because it refuses to make the app canvas the whole
system.

- Apps are UI compositions over data and code.
- Components/pages/frames have local state and scopes.
- Queries are functional code that power apps and workflows.
- Data sources are configured resources separate from UI.
- Workflows are connected blocks that can run by schedule or webhook.
- Workflow blocks can reference prior block outputs and branch execution.
- Source control and permissions protect platform objects, not component props.

This is the bar Accelerator should use: UI is one consumer. The platform objects
must be reusable by the portal, operator workspace, worker, vector indexer, and
MCP surface.

## Current Strong Pieces

The repo has the right ingredients, but they are not yet a hard platform.

- `src/lib/accelerator/packet/primitive-contracts.ts` declares primitive
  contracts for ingestion, indexing, routing, and widget projections.
- `src/lib/accelerator/portfolio/widget-projection-contracts.ts` creates a
  UI projection contract derived from backend primitive contracts.
- `src/lib/accelerator/portfolio/widget-system/registry.ts` centralizes widget
  data bindings, wiring, and backend flags.
- `src/lib/accelerator/documents/document-block-model.ts` defines document
  block records and chunking modes.
- `src/lib/accelerator/block-pocket-*` provides hierarchy for AI and MCP.
- `src/lib/server/next-data-cache.ts` starts cache tag utilities for tenant and
  block-pocket reads.

These are scaffolding, not enforcement. The gap is that product behavior can
still bypass them.

## Negation Findings

### 1. The Render Model Is Still A Portal-Coupled Monolith

Failure point: `src/lib/accelerator/portfolio/render-model/shared-impl.ts` is
3770 lines.

Why this will not work:

- It mixes quality scoring, document preview logic, packet projection,
  legacy view-model compatibility, widget entry building, and model assembly.
- A Retool-like platform needs query/resource/workflow boundaries; this file is
  a giant page projection factory.
- Widget redesigns still risk touching canonical projection behavior.
- It violates the user rule that no file should exceed 350 lines.

Gap fill:

- Split it into primitive query modules:
  - `render-model/document-query.ts`
  - `render-model/widget-entry-builders/*.ts`
  - `render-model/quality/*.ts`
  - `render-model/legacy-adapters/*.ts`
  - `render-model/build-model.ts`
- Make each exported builder declare the primitive contract it satisfies.
- Treat render model output as a projection query, not as canonical knowledge.

### 2. Document Context Is A Workflow Hidden Inside One File

Failure point: `src/lib/portal-ai/core/document-context.ts` is 836 lines.

Why this will not work:

- It combines env config, hashing, DB IO, chunking, embedding, vector storage,
  reusable-document lookup, search, and processing orchestration.
- Retool would model this as data source + query + workflow blocks.
- AI/MCP/document workspace ingestion cannot be reasoned about as independent
  steps while the workflow is embedded in one module.
- Retry, logging, cache invalidation, permissions, and redaction are not
  separately enforceable per step.

Gap fill:

- Split into:
  - `document-context/config.ts`
  - `document-context/repository.ts`
  - `document-context/chunking.ts`
  - `document-context/embedding.ts`
  - `document-context/search.ts`
  - `document-context/workflow.ts`
- Register document upload, delete, reindex, search, and reuse as primitive
  operations with typed inputs and outputs.
- Make the workflow emit block-stream and cache invalidation events after each
  material step.

### 3. Primitive Contracts Are Descriptive, Not Executable

Failure point: `primitive-contracts.ts` describes reads/writes/emits/cache tags,
but there is no runtime that forces operations through those contracts.

Why this will not work:

- UI, API routes, and workers can still call lower-level functions directly.
- Security metadata is declared but not checked at execution time.
- Cache tags are declared but not systematically invalidated by primitive run.
- MCP can discover context tools, but the primitive manifest is not the single
  execution registry.

Gap fill:

- Add `AcceleratorPrimitiveRuntime`.
- Runtime accepts `primitiveId`, actor scope, tenant scope, input, and options.
- Runtime resolves the contract, enforces scope/security, executes a registered
  handler, emits ledger events, and invalidates declared cache tags.
- No mutation, ingestion, indexing, or MCP tool may bypass runtime.

### 4. Widgets Are Projected, But Still Not Retool-Like Queries

Failure point: widget projection contracts exist, but component renderers still
receive render-model entries built by the monolith.

Why this will not work:

- The UI registry proves every widget has a projection, but not that every UI
  interaction dispatches through a primitive query/mutation.
- Styling can be changed, but data behavior remains coupled to model builders.
- Widget contracts are not yet runnable from MCP, worker, or CLI without the
  portal projection path.

Gap fill:

- Convert each widget projection into a registered query:
  - `accelerator.query.widget.documents`
  - `accelerator.query.widget.founder_identity`
  - `accelerator.query.widget.latest_activity`
- UI consumes query outputs only.
- Widget actions dispatch mutation primitives only.
- Add a static harness that fails if a widget has UI but no primitive query,
  mutation policy, cache tag, and permission class.

### 5. Retool Resources Are Missing As A Named Layer

Failure point: resources are implicit imports and database/storage helpers.

Why this will not work:

- Retool can change resources independently of app canvases; Accelerator cannot
  yet name pack store, document store, vector store, MCP adapter, and tenant
  config as platform resources.
- Security and environment concerns are scattered across callers.
- Workers and MCP cannot discover resource capabilities before execution.

Gap fill:

- Introduce `AcceleratorResourceRegistry`.
- Initial resources:
  - `resource.pack_store`
  - `resource.document_store`
  - `resource.document_context_store`
  - `resource.vector_store`
  - `resource.block_stream_store`
  - `resource.mcp_adapter`
  - `resource.next_data_cache`
- Each resource declares auth mode, tenant scoping, cache policy, and allowed
  primitive kinds.

### 6. Workflow Blocks Exist Conceptually, Not As A Stateful Engine

Failure point: questionnaire and document flows are represented by functions and
data models, not a reusable block execution engine.

Why this will not work:

- Retool Workflows make block outputs addressable by later blocks. Accelerator
  needs this for AI context routing: question -> answer latch -> block pocket ->
  widget -> portal -> community.
- Without a block-run record, AI cannot confidently reconstruct what happened,
  when it happened, and which downstream indexes are current.
- Time-based retrieval cannot be trusted unless every block has occurred-at,
  source, version, and parent metadata.

Gap fill:

- Add `AcceleratorWorkflowRun` and `AcceleratorWorkflowBlockRun`.
- Every ingestion is a sequence of primitive blocks.
- Block output references are addressable:
  - `workflowRunId`
  - `blockRunId`
  - `blockType`
  - `occurredAt`
  - `parentPocketRef`
  - `outputHash`
- Store workflow runs in the ledger/block-stream layer.

### 7. Permissions Are Not A Primitive Gate

Failure point: contracts mark `tenantScoped` and `founderScoped`, but do not
enforce who can execute or read.

Why this will not work:

- Retool permissions are a platform feature.
- Accelerator cannot expose MCP tools or headless ingestion safely if policy is
  only implied by route-level checks.
- AI listeners need explicit redaction and visibility decisions per primitive.

Gap fill:

- Add `AcceleratorPrimitivePolicy`.
- Policy input: actor, tenant, portal, primitive, resource, requested surface.
- Policy output: allow/deny, redaction mode, audit labels, allowed cache tags.
- MCP tools must route through policy before reading resource context.

### 8. Versioning Exists In Module Contracts, Not Platform Releases

Failure point: module contracts include version fields, but primitive changes do
not have release semantics.

Why this will not work:

- Retool source control protects apps, workflows, queries, resources, and themes.
- Accelerator needs equivalent release records for primitive manifests,
  resources, workflow definitions, vector schemas, MCP surfaces, and UI widgets.
- Without this, AI context can be generated from one version while UI displays
  another.

Gap fill:

- Add `AcceleratorPrimitiveRelease`.
- Release includes manifest hash, resource versions, workflow versions, widget
  projection versions, vector schema version, and migration notes.
- Portal page stores which release it is rendering.
- MCP server advertises its release in initialization/resource metadata.

### 9. Cache Tags Are Not Connected To Execution

Failure point: `next-data-cache.ts` has useful helpers, but primitive cache tags
use template strings and are not resolved by runtime execution.

Why this will not work:

- A mutation can update pack/block/vector state without invalidating every
  dependent projection.
- MCP process cache and Next Data Cache can diverge.
- Time-based AI retrieval can return stale pockets after ingestion.

Gap fill:

- Add `resolveAcceleratorPrimitiveCacheTags(contract, scope)`.
- Runtime invalidates all resolved tags after successful mutation/ingestion.
- MCP has a process-local invalidation event keyed by the same resolved tags.
- Tests prove each primitive declares at least one cache tag unless it is pure.

### 10. MCP Is Adjacent, But Not The Platform Boundary

Failure point: current MCP/block-pocket work is useful, but MCP is still an
adapter over pieces of the system instead of the same primitive runtime.

Why this will not work:

- MCP official architecture is discovery-first: tools/resources/prompts are
  listed, then called/read by schema.
- If MCP exposes a different shape than UI or AI routes, the assistant will
  learn inconsistent context.
- MCP cannot safely be remote until tools are policy-gated and versioned.

Gap fill:

- Expose the primitive manifest as MCP resources.
- Expose primitive operations as MCP tools only through runtime.
- Emit list-changed notifications when primitive releases change.
- Keep local stdio MCP for development; promote remote HTTP only after auth,
  rate limits, redaction, audit logs, and release metadata exist.

## Target Platform Shape

```text
resources
  -> primitive queries
  -> primitive workflows
  -> block stream and ledger
  -> retrieval indexes
  -> MCP/tools/resources
  -> UI projections
```

Retool analogy:

- Resource: database/API/storage/vector/block store.
- Query: typed read/projection/search.
- Workflow: ordered primitive blocks with outputs and retries.
- App: portal/operator/document workspace consuming projections.
- Permission: policy gate applied before read/write/tool execution.
- Source control: release record for every platform object.

## Priority Build Order

1. Create `AcceleratorPrimitiveRuntime` and handler registry.
2. Add static audit tests for primitive coverage, cache tags, security classes,
   UI-to-projection coverage, and forbidden UI imports in data modules.
3. Split `render-model/shared-impl.ts` below 350 lines by query responsibility.
4. Split `portal-ai/core/document-context.ts` below 350 lines by workflow step.
5. Add `AcceleratorResourceRegistry`.
6. Convert document upload/delete and questionnaire response into workflow block
   sequences.
7. Resolve primitive cache tags at runtime and invalidate Next/MCP caches.
8. Add primitive policy enforcement for portal, operator, AI, worker, and MCP.
9. Add primitive release records and manifest hashes.
10. Make MCP expose primitive resources/tools from the runtime only.

## Acceptance Gates

- No accelerator source file over 350 lines unless grandfathered with a ticketed split plan.
- No canonical accelerator knowledge is built by React components.
- No ingestion or mutation bypasses primitive runtime.
- Every primitive has read/write paths, security policy, cache tags, and events.
- Every workflow block has time, source, version, parent, and output hash.
- Every AI/MCP answer can cite community -> portal -> widget -> stream -> block/chunk.
- Every UI widget consumes a primitive query projection and dispatches primitive mutation events.
- Document workspace and questionnaire ingestion use the same block-stream
  architecture.
## Engineering Conclusion

The current direction is promising but not yet Retool-like. It is still too easy
for the portal render model, document AI context, and UI widgets to become
parallel systems.

The next serious move is enforcement: a primitive runtime, resource registry,
workflow block ledger, policy gate, and release manifest. Once those exist,
Accelerator can change portal styling, expose MCP, feed vector indexes, and run
headless ingestion without the UI becoming the source of truth.
