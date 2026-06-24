# Accelerator Primitive Data Architecture Strategy

## Goal

Decouple accelerator data, primitive functions, ingestion, AI context, vector search, and MCP from the portal page. A portal page becomes one renderer over an accelerator pack, not the source of truth.

The target shape is closer to Retool/Airtable/Notion:

- Retool-style: resources, queries, workflows, and apps are separate layers.
- Airtable-style: records are canonical, views/interfaces are projections.
- Notion-style: content is a typed block tree that can render many surfaces.
- MCP-style: AI receives tools/resources/prompts over a typed context boundary.

## Research Anchors

- Retool separates data resources, workflows, apps, and agents; accelerator primitives should similarly separate operations from interfaces.
- Airtable separates records from views, interfaces, automations, and scripts; accelerator widgets should be projections over canonical pack data.
- Notion exposes page content as block objects with parent/child structure; accelerator block streams and pockets should preserve hierarchy independent of UI.
- MCP uses servers to expose tools, resources, and prompts; accelerator MCP should expose primitive contracts and scoped context, not portal render models.
- Next.js Data Cache belongs in App Router/server boundaries; spawned MCP and worker runtimes need separate process/runtime caches.

## Current Reading

The repo already has strong pieces:

- `AcceleratorDataPack` is the canonical founder/startup/program/document object.
- `portfolio/widget-system` registers widget wiring and data bindings.
- `portfolio/module-contract` describes widget IO, visibility, surfaces, provenance, and versioning.
- `portal-block-stream` and `block-pocket-*` now provide a hierarchy for AI-readable context.
- `portal-ai/core/document-context` already chunks and searches document vector context.

The weak point is architectural direction: portal UI, widget render models, ingestion, document context, and AI/MCP surfaces still risk learning different shapes unless the pack primitive layer becomes the hard boundary.

## North Star

Every accelerator capability should be expressible as a primitive that can run without a page:

```text
ingestion event -> primitive operation -> accelerator pack mutation
  -> block stream / pocket index -> vector chunks / MCP resource / AI memory
  -> optional UI projection
```

The portal page should only choose:

- which widget set to display
- which projection mode to use
- which user permissions apply
- which interactions to dispatch

The portal page must not own:

- canonical data shape
- ingestion mapping
- AI retrieval hierarchy
- vector indexing contracts
- mutation semantics
- widget availability semantics

## Layered Architecture

### 1. Pack Core

Owns canonical normalized data:

- `AcceleratorDataPack`
- pack identity: tenant, portal, startup, founder
- schema version
- source watermarks
- freshness timestamps
- conflict markers

The pack core is UI-free. It can be loaded by page render, background worker, MCP server, document ingestion job, or AI route.

### 2. Primitive Operation Layer

Owns reusable functions:

- ingest questionnaire answer
- ingest document upload/delete/chunk
- apply founder/operator edit
- apply AI proposal
- normalize pack
- build block stream
- build vector chunks
- build MCP resource payload
- build render model

Each primitive must declare:

- input contract
- output contract
- read paths
- write paths
- emitted events
- cache tags to invalidate
- security class
- vector/MCP exposure policy

### 3. Block Stream And Ledger Layer

Owns append-only semantics:

- block token stream for every ingestion/mutation
- parent hierarchy: community -> portal -> widget -> stream -> block
- time anchor
- source refs
- hash/head/version metadata
- proposal and conflict latches

This is the durable audit layer that AI can reason over.

### 4. Retrieval Layer

Owns machine context:

- block pocket routing
- vector chunks
- source context summaries
- MCP resource/tool projections
- assistant memory packet rendering

This layer reads the pack and streams. It does not render React.

### 5. Widget Contract Layer

Owns product semantics:

- module contracts
- widget IO
- visibility
- surfaces
- edit rules
- provenance
- dependencies
- default state policy

Widget contracts should be reusable across:

- founder portal
- operator workspace
- public directory
- investor share view
- MCP resource discovery
- AI routing and proposal generation

### 6. Interface Projection Layer

Owns UI only:

- page layout
- widget arrangement
- display components
- interactions and menus
- responsive behavior
- client state

It reads a projection. It does not construct canonical knowledge.

## Required Primitive Contract

Every primitive should satisfy this shape:

```ts
type AcceleratorPrimitiveContract = {
  primitiveId: string;
  kind: "ingest" | "mutate" | "project" | "index" | "route" | "render";
  reads: string[];
  writes: string[];
  emits: string[];
  cacheTags: string[];
  surfaces: ("portal" | "operator" | "mcp" | "ai" | "vector" | "worker")[];
  security: {
    tenantScoped: boolean;
    founderScoped: boolean;
    exposesRawContent: boolean;
    redactionRequired: boolean;
  };
};
```

The contract is intentionally backend-first. UI controls can consume it, but it must not import UI.

## Ingestion Without Interface

The ingestion engine should be able to run with no portal page mounted:

```text
document uploaded
  -> document ingestion primitive
  -> storage metadata + document resource mutation
  -> document block stream
  -> document context chunking
  -> vector upsert
  -> block pocket index invalidation
  -> MCP/AI can retrieve the new knowledge
```

Same for questionnaire:

```text
questionnaire response submitted
  -> questionnaire block sequence primitive
  -> pack mutation
  -> response block stream
  -> answer pockets
  -> cache invalidation
  -> AI/MCP route can answer from new context
```

Same for operator edit:

```text
operator edits field
  -> mutation primitive
  -> ledger event
  -> conflict/provenance update
  -> block stream
  -> cache/vector/MCP invalidation
  -> optional UI refresh
```

## MCP Strategy

MCP is an adapter, not the architecture.

Expose:

- resources: schemas, pack summaries, block pocket hierarchy
- tools: route context, audit hierarchy, fetch scoped evidence, propose mutation
- prompts: reusable assistant workflows, not business logic

Do not expose:

- raw tenant-wide data without scope
- unredacted document content by default
- arbitrary SQL/storage/fetch tools
- UI-specific widget render state as source truth

Production remote MCP should use HTTP/OAuth. Local adjacent MCP may use stdio. In both cases, the same primitive runtime must be used.

## Vector Strategy

Vector space should index evidence, not UI:

- document chunks
- questionnaire answers
- ledger notes
- proposal summaries
- selected normalized pack fields
- block pocket search text

Each vector record should include:

- tenantId
- portalId
- widgetId
- streamId
- blockId or chunkId
- occurredAt
- source kind
- visibility scope
- redaction/security class

The vector record should point back to the block-pocket hierarchy so AI can escalate from chunk -> document stream -> widget -> portal.

## Next.js Caching Strategy

Because this repo does not enable `cacheComponents`, keep using the existing previous-model cache approach:

- use `unstable_cache` for server-side pack/projection loads
- tag cache entries by tenant and portal
- invalidate with `revalidateTag(..., "max")` after mutation/ingestion
- keep MCP process-local cache separate from Next Data Cache

Required tags:

- tenant product config
- workspace shell
- pack core
- widget projection
- block pocket index
- vector source context

The primitive operation should declare which tags it invalidates.

## Migration Plan

### Phase 1: Contract Inventory

Create a primitive manifest generated from existing widget registrations, module contracts, block streams, and ingestion services.

Initial typed anchor: `src/lib/accelerator/packet/primitive-contracts.ts`.

### Phase 2: Runtime Boundary

Move all pack mutation and ingestion calls through primitive operations. UI actions call primitives instead of editing pack-shaped state directly.

### Phase 3: Headless Retrieval

Make AI memory, MCP, and vector indexing read from the same runtime output. No React render model imports in retrieval code.

### Phase 4: Widget Redesign Freedom

Allow widget sets to change layout, visual design, and surface behavior without changing ingestion, block streams, vector indexing, or MCP exposure.

### Phase 5: Remote MCP / Worker Ready

Promote adjacent stdio MCP to optional remote HTTP MCP only after auth, tenant scoping, audit logging, rate limiting, and consent are in place.

## Acceptance Criteria

- A document upload can update pack, block stream, vector context, and MCP route without rendering a portal page.
- A questionnaire response can become AI-readable answer pockets without opening the questionnaire workspace.
- A widget can be redesigned or replaced without changing ingestion contracts.
- MCP and assistant memory return the same pocket hierarchy for the same query.
- Every primitive declares read/write paths and invalidation tags.
- Full portal UI becomes a consumer of primitive projections, not the owner of state.

## Engineering Rule

If a function needs React to create canonical accelerator knowledge, it is in the wrong layer.
