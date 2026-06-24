# Accelerator Widget To Softr Portal Builder Plan

## Purpose

This plan follows `ACCELERATOR_FULL_TECH_STACK_INTRODUCTION_PLAN.md` and
`ACCELERATOR_PORTAL_OBJECT_ORCHESTRATION_NEXT_STEPS.md`.

The goal is to evolve the current widget system into a Softr-style portal
builder while keeping Retool-style primitive functions as the backend execution
layer. Tenants should be able to create a portal from blocks, connect sources
like Airtable, publish a portal release, and let the runtime instantiate member
or client portal objects that capture context and drive business logic.

```text
widget system
  -> builder block catalog
  -> portal blueprint
  -> portal object schema
  -> source mappings
  -> primitive business functions
  -> UI, MCP, vector, pack, records, notification outputs
```

## Research Anchors

- Softr dynamic blocks pull data from connected sources such as Airtable,
  HubSpot, and SQL: https://docs.softr.io/core-concepts-overview/visualize-data-with-building-blocks
- Softr client portals use dynamic blocks, conditional filters, and block/page
  visibility rules: https://docs.softr.io/how-to-guides/how-to-create-a-client-portal
- Airtable Interface Designer creates published interfaces over an existing
  data layer: https://support.airtable.com/docs/getting-started-with-airtable-interface-designer
- Airtable interfaces support button actions and publish semantics.
- Retool apps, resources, queries, and workflows keep UI separate from data
  resources and backend logic: https://docs.retool.com/
- MCP separates tools, resources, and prompts:
  https://modelcontextprotocol.io/docs/learn/architecture

## Current Repo Fit

Useful foundations already exist:

- `src/components/accelerator/portfolio/widgets/registry.tsx` keeps widget UI
  in a render-only registry.
- `src/lib/accelerator/portfolio/widget-projection-contracts.ts` says widgets
  do not own canonical data and can mutate style/page layout.
- `src/lib/accelerator/portfolio/widget-system/registry.ts` exposes widget data
  bindings, editable paths, ledger wiring, and emitted events.
- `src/lib/accelerator/portfolio/module-registry.ts` already has composer
  layout behavior for widget placement.
- `src/lib/accelerator/primitives/*` provides runtime, policy, resources,
  workflow runs, queue metadata, MCP metadata, and release metadata.
- `ACCELERATOR_PORTAL_OBJECT_ORCHESTRATION_NEXT_STEPS.md` defines source
  events, portal objects, business functions, object projections, and
  object-aware MCP.

Current blockers:

- `primitive-contracts.ts`, `primitives/runtime.ts`, and
  `widget-definitions.ts` are over the 350-line cap.
- Widgets are not yet declared as tenant-builder blocks.
- Widget projection contracts do not yet declare supported portal object
  classes, source mappings, visibility rules, or primitive action bindings.
- There is no portal blueprint/release contract that turns a tenant's builder
  choices into a runtime object system.

## Product Thesis

Build a constrained portal builder, not a freeform page builder.

Tenant-facing experience:

```text
choose portal type
  -> choose object model: member or client
  -> choose blocks
  -> connect Airtable/Tally/CSV/manual sources
  -> map fields
  -> configure primitive actions
  -> preview as member/client/operator
  -> publish release
```

Runtime experience:

```text
source event
  -> identity resolver
  -> PortalObject instantiated or patched
  -> primitive business function runs
  -> workflow/block ledger records outcome
  -> projections refresh
  -> UI/MCP/vector/records consume projections
```

## Retool/Softr/Airtable Mapping

| Reference | Accelerator builder equivalent |
| --- | --- |
| Softr block | `PortalBuilderBlock` derived from widget registration. |
| Softr page | `PortalBlueprintPage`. |
| Softr visibility rule | `PortalBlockVisibilityRule`. |
| Softr dynamic block filter | Source/object projection query binding. |
| Airtable base/table | `AcceleratorSourceConnector` plus field mapping. |
| Airtable interface publish | `PortalBlueprintRelease`. |
| Airtable button action | Primitive action binding on a block. |
| Retool resource | Source connector or object store resource. |
| Retool query | Primitive query projection. |
| Retool workflow block | Primitive business function run. |
| MCP resource | Server-loaded portal object or portal context resource. |
| MCP tool | Runtime-gated primitive command. |

## Core Contracts

- `PortalBuilderBlock`: widget id, supported object classes, projection
  primitive, config schema, source bindings, primitive actions, visibility
  rules, and allowed surfaces.
- `PortalBlueprint`: tenant id, portal kind, object class, pages, block
  instances, source mappings, function bindings, and `draft_preview_publish`
  release policy.
- `PortalBlueprintRelease`: blueprint hash, primitive release id, object schema
  version, widget projection version, source mapping hash, function manifest
  hash, MCP schema version, and published time.

## How Widgets Evolve

1. Keep React widget components as render-only blocks.
2. Treat `PortfolioWidgetSystemRegistration` as the base block catalog.
3. Extend projection contracts with:
   - `supportedObjectClasses`
   - `sourceBindingKinds`
   - `visibilityRuleKinds`
   - `primitiveActionBindings`
   - `builderConfigSchema`
4. Convert composer layout into `PortalBlueprintPage.layout`.
5. Store tenant choices in blueprint records, not component props.
6. Make every block action call a primitive through runtime.
7. Make every block read use object/widget projection primitives.

## Source Tooling Strategy

Use Airtable as an external data tool, not as the canonical system.

Allowed pattern:

```text
Airtable/Tally/CSV/webhook/manual
  -> source event
  -> field mapping
  -> object identity resolver
  -> PortalObject
  -> primitive functions
  -> projections
```

Rejected pattern:

```text
widget directly reads Airtable
widget writes Airtable as canonical state
MCP receives raw Airtable payloads from caller
```

Retool can be used as an operator/admin tooling surface only if it calls
runtime-gated API or MCP tools. Retool should never write pack, object, vector,
or portal state tables directly.

## Primitive Function Strategy

Each builder action binds to a primitive-backed business function:

```text
block.action.update_profile
  -> accelerator.object.apply_patch

block.action.compute_readiness
  -> accelerator.function.execute
  -> function.member.compute_readiness

block.action.refresh_context
  -> accelerator.object.project
  -> object_projection.pack/widget/mcp/vector
```

Function bindings must declare allowed object classes, schemas, policy class,
idempotency, workflow block type, projection effects, cache tags, and MCP
exposure.

## Data Model Additions

```text
portal_blueprints
portal_blueprint_releases
portal_blueprint_pages
portal_builder_blocks
portal_block_instances
portal_source_mappings
portal_function_bindings
portal_visibility_rules
portal_builder_preview_runs
portal_objects
portal_object_events
source_events
business_function_runs
object_projection_statuses
```

## Build Sequence

### Phase 1: Split Existing Oversized Files

- Split primitive contracts.
- Split primitive runtime.
- Split widget definitions.
- Keep current exports stable.

Exit gate:

- No touched source file over 350 lines.
- Existing widget, projection, primitive, and static-gate tests pass.

### Phase 2: Add Builder Block Contracts

- Add `src/lib/accelerator/portal-builder/blocks.ts`.
- Derive block catalog entries from widget-system registrations.
- Add supported object class metadata.
- Add action binding and visibility rule contracts.

Exit gate:

- Every builder block maps to a widget projection contract.
- No builder block owns canonical data.

### Phase 3: Add Blueprint Contracts

- Add blueprint, page, layout, block instance, and release types.
- Add default blueprints:
  - `member_portal_default`
  - `client_portal_default`
  - `network_portal_default`
- Use current composer defaults as the first layout source.

Exit gate:

- A blueprint can be serialized, hashed, and released without rendering React.

### Phase 4: Add Source Mapping Builder

- Add mapping contracts for Airtable, Tally, CSV, webhook, manual, document
  workspace, and MCP import.
- Map source fields to portal object fields.
- Require source event persistence before object writes.

Exit gate:

- A mapped source event can instantiate a `member` or `client` object.

### Phase 5: Add Function Binding Builder

- Let a block expose only approved primitive actions.
- Add confirmation/review requirements for risky actions.
- Bind actions to workflow block types and projection effects.

Exit gate:

- A tenant can configure an action without bypassing primitive runtime.

### Phase 6: Add Publish/Preview Runtime

- Preview renders a draft blueprint against sample object projections.
- Publish creates `PortalBlueprintRelease`.
- Release binds blueprint hash, object schema, primitive release, source mapping,
  widget projection, MCP schema, and function manifest.

Exit gate:

- Published portal reads from release-scoped projections only.
- Draft changes do not affect live member/client portals.

### Phase 7: Add Object-Aware Outputs

- UI reads widget/object projections.
- MCP exposes object and blueprint resources.
- Vector indexing cites source event and object event lineage.
- Records/evidence rows point to primitive run and release.

Exit gate:

- Same object context is available through UI, MCP, and AI with freshness status.

## First MVP Proof

Build this first:

```text
tenant creates member portal from default blueprint
  -> selects profile, documents, open-to, latest-activity widgets
  -> maps Airtable founder row to member object fields
  -> publishes blueprint release
  -> Airtable row creates PortalObject(objectClass="member")
  -> compute readiness function runs
  -> widget projection updates
  -> MCP returns member object context
  -> AI answer cites source event and object projection
```

## Acceptance Gates

- Builder config never becomes canonical knowledge.
- Widgets remain render-only blocks.
- Portal objects hold relationship state.
- Primitive functions own backend business logic.
- Airtable/Retool tooling can feed or operate the system only through source
  events, APIs, or MCP tools.
- Every published portal has blueprint, object schema, primitive, widget,
  source mapping, and MCP release metadata.
- Every block action records primitive run, workflow block run, object event,
  projection status, and cache invalidation.
- Every generated source or code file stays under 350 lines.

## Immediate PR Order

1. Split oversized primitive and widget files.
2. Add `portal-builder` contracts and tests.
3. Derive builder block catalog from widget-system registrations.
4. Add default member/client blueprint fixtures.
5. Add source mapping contracts for Airtable first.
6. Add primitive action binding contracts.
7. Add blueprint release manifest.
8. Add MCP resource definitions for blueprints and portal objects.
9. Add one source-to-member-to-widget-to-MCP fixture test.
