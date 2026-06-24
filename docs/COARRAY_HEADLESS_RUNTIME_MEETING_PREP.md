# CoArray Headless Runtime Meeting Prep

## Purpose

Prepare for a discussion with a strategic investor and a Palantir-style head of
engineering about why CoArray is more valuable as a minimal-interface,
interface-less runtime embedded inside customer data systems than as a new
standalone UI.

This memo is grounded in the current CoArray worktree. It separates proven
architecture from the next proof that should be built before claiming a deep
Palantir-style integration.

## One-Sentence Thesis

CoArray should be positioned as an auditable runtime for operational data:
source events enter from existing systems, policy-gated primitives execute close
to the tenant's data boundary, and projections flow back into whatever surface
the customer already uses.

## Meeting Opening

Use this:

> CoArray is not trying to win by replacing the customer's interface. The
> interface should be the least important part of the system. The valuable part
> is the runtime underneath: source event ingestion, object resolution,
> policy-gated primitive execution, Temporal-backed orchestration, audit trails,
> and projections into UI, MCP, vector, worker, notification, and record
> channels. If the customer already has Palantir, Salesforce, Airtable, internal
> tools, or a warehouse-backed workflow, CoArray should work inside that system
> rather than pull users out of it.

## What The Codebase Already Proves

### 1. The product direction is already headless

Evidence:

- `docs/ACCELERATOR_PRIMITIVE_DATA_ARCHITECTURE_STRATEGY.md` says the goal is to
  decouple accelerator data, primitive functions, ingestion, AI context, vector
  search, and MCP from the portal page.
- The same doc states that every capability should be expressible as a primitive
  that can run without a page, and that the interface projection layer owns UI
  only.

Meeting point:

> The repo already rejects the idea that the portal page is the product. The
> portal is a renderer over runtime facts.

### 2. Primitive contracts are surface-agnostic

Evidence:

- `src/lib/accelerator/packet/contracts/types.ts` defines primitive surfaces as
  `portal`, `operator`, `mcp`, `ai`, `vector`, and `worker`.
- `src/lib/accelerator/packet/contracts/object-primitives.ts` defines source,
  object, function, projection, and MCP-route primitives without UI ownership.

Meeting point:

> The primitive layer is already designed to serve many consumers. UI is just
> one consumer beside MCP, AI, vector indexing, workers, and operator workflows.

### 3. The runtime records durable execution facts

Evidence:

- `src/lib/accelerator/primitives/runtime.ts` records primitive run ids,
  primitive ids, tenant and portal scope, actor class, release id, input and
  output hashes, idempotency key, status, errors, cache tags, resource handles,
  policy decision, observability, and metadata.
- The runtime rejects idempotency key reuse with a different input hash.
- It records workflow runs and block runs when a workflow store is attached.

Meeting point:

> The unit of value is not a screen. The unit of value is a policy-scoped,
> replayable, idempotent primitive run with lineage.

### 4. Source ingestion is connector-shaped

Evidence:

- `src/lib/accelerator/object-system/source-events.ts` recognizes source kinds
  including Airtable, Tally, portal upload, document workspace, Discord,
  message, manual, portal form, portal activity, webhook, CSV, and MCP import.
- Every source event has tenant, portal, external id, occurred/accepted time,
  payload hash, idempotency key, raw payload reference, and normalized payload.

Meeting point:

> CoArray can treat external systems as sources of operational events instead
> of forcing them to become CoArray screens.

### 5. Object state is source-linked and projection-backed

Evidence:

- `src/lib/accelerator/object-system/portal-objects.ts` builds portal objects
  from source identities and patches them through object events.
- `src/lib/accelerator/object-system/projections.ts` emits projection channels
  for pack, widget, MCP resource, vector chunk, block pocket, records, and
  notification.
- Projection records cite source event id, object id, primitive run id, release
  id, projection id, and channel.

Meeting point:

> CoArray is not only rendering a dashboard. It is building a lineage-preserving
> object graph and projecting it into the surfaces that need it.

### 6. MCP is an adapter, not the source of truth

Evidence:

- `src/lib/accelerator/block-pocket-mcp-primitives.ts` explicitly says the MCP
  server is an adapter over the internal hierarchy contract and not the source
  of truth.
- Scoped MCP calls require server-side data pack loading, server-side source
  context loading, caller authorization, and signed scope authorization.
- `src/lib/accelerator/object-system/object-aware-mcp.ts` marks production
  object MCP input policy as `server_loaded_context_only`.

Meeting point:

> This matters for Palantir: CoArray should expose governed context outward, not
> accept arbitrary caller-supplied context inward as trusted truth.

### 7. Temporal is used as orchestration, not decoration

Evidence:

- `src/lib/accelerator/orchestration/temporal/workflows.ts` contains workflows
  for document ingestion, source event ingestion, portal app provisioning, and
  MIPAD portal object execution.
- Source event ingestion runs the chain: load runtime context, ingest source
  event, advance portal object state, run business functions, materialize
  projection outbox, read runtime snapshot, write metric snapshot.
- Portal app provisioning performs runtime instantiation, hierarchy
  materialization, package build, archive promotion and verification, durable
  output persistence, member access, shared widget sync, negation audit, and
  runtime publishing.

Meeting point:

> CoArray is already moving toward durable orchestration and replayable runtime
> history. That is the architecture needed for enterprise integration.

## The Strategic Investor Lens

### Core framing

The contrarian insight is that enterprise software usually overvalues the
visible interface and undervalues the execution substrate. In high-trust
operational systems, the scarce asset is not another dashboard. The scarce asset
is a runtime that can safely transform messy operational inputs into governed,
auditable, machine-readable work.

### Why minimal interface can be more valuable

- Lower adoption friction: customer teams can keep their existing system of
  work.
- Higher integration depth: CoArray can become infrastructure rather than a tab
  users must remember to open.
- Better wedge: start as runtime inside one workflow, then expand across source
  events, objects, and projections.
- Better defensibility: lineage, policy, primitives, and orchestration become
  hard to replace once embedded.
- Better AI leverage: AI agents need governed context and tools more than they
  need another visual workspace.

### The investor punchline

> If CoArray is a portal builder, it competes with many UI tools. If CoArray is
> the runtime that turns enterprise data exhaust into governed operational
> objects and projections, it can become a control layer.

## The Palantir Engineering Lens

### What they will care about

- Does CoArray respect the customer's existing canonical model?
- Can it run without copying sensitive data into an uncontrolled store?
- Does every mutation have source lineage, policy, release, and actor scope?
- Can projections be rebuilt from durable facts?
- Can failed projections, stale indexes, and partial workflows be observed and
  replayed?
- Is MCP server-loaded and policy-gated, or is it trusting arbitrary client
  payloads?
- Can the interface be removed without losing business function?

### Best technical answer

> CoArray should integrate as a runtime beside the system of record. The
> customer's ontology or canonical data model remains authoritative. CoArray
> consumes source events, resolves or references customer objects, executes
> approved primitives, and emits projections back into the customer's data,
> workflow, AI, and interface layers. Where CoArray stores state, it should store
> execution lineage, projection status, and runtime metadata, not become an
> accidental replacement for the customer's system of record.

### Do not overclaim

The current codebase supports the architecture, but it does not yet prove a
real Palantir/Foundry adapter. Position that as the next proof:

```text
customer system event
  -> CoArray source_event.accepted
  -> object identity resolution against customer canonical ids
  -> primitive runtime execution
  -> projection outbox
  -> customer-system projection/writeback
  -> MCP/vector/context refresh
  -> observable lineage and replay path
```

## Hard Questions And Strong Answers

### Q: Why not just build this inside Palantir?

Answer:

> If the customer can fully build it inside Palantir and maintain it forever,
> they should. CoArray is valuable where the workflow crosses systems, where the
> customer needs a reusable primitive runtime, or where AI/MCP context needs
> governed lineage across sources. We are not arguing against Palantir as the
> data operating system. We are arguing CoArray can be a specialized execution
> and projection layer that respects it.

### Q: What is the system of record?

Answer:

> The customer's canonical system should remain the system of record for its
> domain entities. CoArray should be system of record for primitive runs,
> source-event lineage, projection state, policy decisions, release bindings,
> and workflow execution metadata.

### Q: What happens if the UI disappears?

Answer:

> The runtime should still ingest source events, resolve objects, execute
> primitives, update projection status, expose MCP resources, and emit
> notifications or writebacks. The UI is a control and inspection surface, not
> the business engine.

### Q: How do you prevent CoArray from becoming another data silo?

Answer:

> By making source references, external ids, object identity, and projection
> output explicit. CoArray should store just enough normalized state and lineage
> to execute and audit. Long-term, the strongest version of the product writes
> projections back to the customer's environment and treats external object ids
> as first-class identities.

### Q: Can AI trust the context?

Answer:

> AI context should come from server-loaded resources with citations to source
> events, object events, primitive runs, releases, projection ids, and policy
> decisions. The MCP layer should not trust caller-supplied packs as production
> truth.

### Q: What is defensible?

Answer:

> The defensible asset is the runtime graph: connector-normalized source events,
> policy-bound primitive contracts, execution logs, object identity and lineage,
> projection channels, Temporal history, MCP resources, and operational replay.
> A UI can be copied. A trusted runtime embedded into a customer's data flow is
> much harder to displace.

## What To Show In The Meeting

Show the system as a flow, not as screens:

```text
Existing customer systems
  Airtable / warehouse / Palantir / forms / docs / messages / webhooks
    -> source events
    -> object identity
    -> primitive runtime
    -> Temporal workflow
    -> projection outbox
    -> UI / MCP / vector / worker / records / notifications
```

Then make the UI small:

```text
UI = inspect, configure, approve, monitor
Runtime = ingest, resolve, execute, audit, project, replay
```

## What Not To Say

- Do not say CoArray already integrates deeply with Palantir unless a real
  adapter exists.
- Do not say interface-less means no interface. Say the interface is minimal,
  optional, and projection-based.
- Do not call this just a portal builder.
- Do not frame MCP as the architecture. MCP is one governed adapter over the
  runtime.
- Do not imply CoArray should own the customer's canonical data model.

## Strategic Positioning

Best phrase:

> CoArray is a runtime for operational context, not a destination app.

Alternative phrases:

- "A governed primitive runtime for customer data systems."
- "An execution and projection layer for operational AI."
- "A source-event to object-graph runtime with UI as an optional projection."
- "A control layer that can live inside the customer's existing data operating
  system."

## Near-Term Proof To Build

The highest-leverage next proof is a customer-system adapter that avoids UI
ownership:

1. Accept an external source event with customer object ids.
2. Resolve or bind to a canonical customer object.
3. Run one policy-gated primitive.
4. Materialize projections to MCP and one external writeback target.
5. Show projection freshness, primitive run, source event, and replay status in
   the operator monitor.

Acceptance bar:

- The flow still works when no CoArray portal page is open.
- Every output cites source event id, object id, primitive run id, release id,
  policy decision, and projection id.
- A failed projection is visible and replayable.

## Final Meeting Close

Use this:

> The interface-light strategy is not about having less product. It is about
> putting the product where enterprise value compounds: inside the runtime,
> inside the data boundary, and inside the customer's existing operating system.
> CoArray becomes more valuable as the UI becomes less central.
