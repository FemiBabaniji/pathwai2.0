# Accelerator Portal Object Orchestration Next Steps Execution

## Phase 1: Split The Existing Primitive Surface

- Status: closed.
- Work completed:
  - Confirmed `src/lib/accelerator/packet/primitive-contracts.ts` is a stable
    barrel export over split contract modules.
  - Confirmed primitive runtime concerns are split across runtime, session,
    store, contract, output, workflow, and resource modules.
  - Preserved stable imports through existing barrel exports.
- Gate audit:
  - `primitive-contracts.ts` is 7 lines.
  - `primitives/runtime.ts` is 254 lines.
  - `primitives/runtime-session.ts` is 194 lines.
  - `primitives/runtime-store.ts` is 181 lines.
  - `primitives/resources.ts` is 198 lines before object-resource additions.
- Evidence:
  - Existing primitive runtime tests passed in the prior overview audit and will
    be rerun after object contracts are wired into the manifest.
- Residual gap: none for the Phase 1 split gate.

## Phase 2: Add Source Event Contracts

- Status: closed.
- Work completed:
  - Added `src/lib/accelerator/object-system/source-events.ts`.
  - Added source-event and normalized-payload Zod schemas.
  - Added source connector registry entries for Airtable, Tally, portal upload,
    document workspace, Discord, manual operator, webhook, CSV, and MCP import.
  - Added stable payload hashing and source-event idempotency key generation.
  - Added a source-event store interface plus `persistAcceleratorSourceEvent`
    so callers can record a source event before object mutation.
- Gate audit:
  - Every built source event includes `sourceEventId`, `occurredAt`,
    `acceptedAt`, `payloadHash`, `idempotencyKey`, and
    `sourceConnectorVersion`.
  - The connector registry includes versioned connector metadata and
    idempotency key parts for every planned source kind.
  - Source-event construction validates through Zod before returning the event.
- Evidence:
  - `tests/unit/accelerator-object-orchestration.test.ts` covers stable
    source-event identity, source connector coverage, and persistence-before-
    mutation ordering.
  - Focused ESLint on object-system source files returned 0 errors and 0
    warnings.
- Residual gap: none for the Phase 2 exit gate.

## Phase 3: Add Portal Object Contracts

- Status: closed.
- Work completed:
  - Added `src/lib/accelerator/object-system/portal-objects.ts`.
  - Defined object classes for member, client, company, request, document, and
    evidence.
  - Added source identity rules for Airtable record id, email, domain, portal
    participant id, document content hash, questionnaire response id, and
    external webhook id.
  - Added object event types for instantiated, patched, merged, linked, and
    archived.
  - Added candidate object construction, exact/candidate/conflict/review-
    required identity resolution, and source-linked object patch events.
- Gate audit:
  - A source event can create a candidate object without importing or touching
    UI code.
  - Identity resolution returns all required statuses.
  - Object events carry source event id, primitive run id, release id, previous
    and next head hash, and patch payload.
- Evidence:
  - `tests/unit/accelerator-object-orchestration.test.ts` covers identity
    derivation, candidate construction, exact match, candidate creation,
    conflict, review-required, and source-linked patching.
  - No object contract file is over 350 lines.
- Residual gap: none for the Phase 3 exit gate.

## Phase 4: Add Object Business Functions

- Status: closed.
- Work completed:
  - Added `src/lib/accelerator/object-system/business-functions.ts`.
  - Registered primitive-backed business functions for member readiness, mentor
    match, client pipeline stage, portal context refresh, document evidence
    extraction, and request questionnaire materialization.
  - Each function declares allowed object classes, input/output schema names,
    state transition, projection effects, cache tags, idempotency, MCP
    exposure, and `projection_effects_only` write boundary.
- Gate audit:
  - Business functions bind to `accelerator.function.execute`.
  - Business functions declare no direct write resource ids.
  - Projection effects include source event, portal object, primitive run, and
    release lineage requirements.
- Evidence:
  - `tests/unit/accelerator-object-orchestration.test.ts` asserts registry
    coverage and projection-only write boundaries.
  - Focused ESLint returned 0 errors and 0 warnings.
- Residual gap: none for the Phase 4 exit gate.

## Phase 5: Add Object Workflow Definitions

- Status: closed.
- Work completed:
  - Added `src/lib/accelerator/object-system/workflows.ts`.
  - Registered member object lifecycle, client object lifecycle, source event
    ingestion, and object projection refresh workflow definitions.
  - Each workflow block is expressed as a primitive id and requires input and
    output hashes.
  - Added stable source-event replay key construction.
- Gate audit:
  - Replay keys include tenant, portal, source event, connector version, and
    payload hash so source events can be replayed without duplicating object
    state.
  - Workflow history entries explain the workflow, object, primitive run,
    release, source event, and reason.
  - Temporal is marked as future durable engine readiness while execution uses
    existing primitive workflow store semantics.
- Evidence:
  - `tests/unit/accelerator-object-orchestration.test.ts` covers replay keys,
    workflow block hash requirements, and workflow history lineage.
- Residual gap: none for the Phase 5 exit gate.

## Phase 6: Add Projection Channels

- Status: closed.
- Work completed:
  - Added `src/lib/accelerator/object-system/projections.ts`.
  - Added projection channels for pack, widget, MCP resource, vector chunk,
    block pocket, records, and notification outputs.
  - Added projection records with source event id, object id, primitive run id,
    release id, status, freshness time, stale/failure time, stale reason, and
    output reference.
  - Added citation builder for source event -> object -> primitive run ->
    release -> projection lineage.
- Gate audit:
  - UI-facing channels are represented by pack/widget/records consumers.
  - MCP-facing channels are represented by MCP resource/block pocket consumers.
  - AI/vector-facing channels expose vector and citation lineage.
  - Freshness, stale, and failure state are first-class projection record
    fields.
- Evidence:
  - `tests/unit/accelerator-object-orchestration.test.ts` covers projection
    consumers, status/freshness fields, and citation lineage.
- Residual gap: none for the Phase 6 exit gate.

## Phase 7: Add Object-Aware MCP

- Status: closed.
- Work completed:
  - Added `src/lib/accelerator/object-system/object-aware-mcp.ts`.
  - Exposed resource templates for object, timeline, portal objects, portal
    context, source event, and business functions.
  - Exposed runtime-only tools for object search, object context, business
    function execution, and projection freshness inspection.
  - Re-exported object-aware MCP definitions through
    `src/lib/accelerator/primitives/mcp.ts`.
- Gate audit:
  - Object MCP resources/tools are filtered by actor permission class, tenant,
    release, and policy version.
  - Production object-aware MCP rejects caller-supplied packs and requires
    server-loaded context.
- Evidence:
  - `tests/unit/accelerator-object-orchestration.test.ts` covers filtered
    resources/tools, object URI building, and production input-policy rejection.
- Residual gap: none for the Phase 7 exit gate.

## Primitive And Resource Manifest Wiring

- Status: closed.
- Work completed:
  - Added `src/lib/accelerator/packet/contracts/object-primitives.ts` with all
    planned object primitive families.
  - Wired object primitive contracts into the primitive manifest.
  - Extended `AcceleratorResourceRegistry` with source event, source connector,
    portal object, identity index, business function, and projection store
    resources.
  - Added `tests/unit/accelerator-object-orchestration.test.ts` to
    `test:accelerator:platform`.
- Gate audit:
  - All new primitive resource bindings resolve through the shared resource
    registry.
  - New object/resource modules are each under 350 lines.
  - Business function execution and object projection avoid direct pack/widget/
    vector/MCP store writes; they emit projection effects and projection records.
- Evidence:
  - `npm test -- tests/unit/accelerator-object-orchestration.test.ts
    tests/unit/accelerator-primitive-contracts.test.ts
    tests/unit/accelerator-platform-static-gates.test.ts
    tests/unit/accelerator-primitive-zod-schemas.test.ts` passed 4 files and
    19 tests.
  - Focused ESLint on object-system, object primitive contracts, resources,
    MCP, and the object orchestration test returned 0 errors and 0 warnings.
- Residual gap: none for manifest wiring.

## First End-To-End Proof

- Status: closed.
- Flow proven:
  - Airtable founder row normalized into a source event.
  - Source event persisted before member object mutation.
  - Member object candidate created with Airtable record id, email, and domain
    identities.
  - `function.member.compute_readiness` selected through the business function
    registry.
  - Source-linked object patch records primitive run id and release id.
  - Widget projection record stores source event, object, primitive run,
    release, status, and freshness lineage.
  - MCP object resource URI resolves to
    `accelerator://objects/member/{objectId}`.
  - Projection citation points back through source event, object, primitive
    run, release, and projection id.
- Evidence:
  - `tests/unit/accelerator-object-orchestration.test.ts` contains the
    end-to-end fixture and passed.
- Residual gap: none for the end-to-end proof.

## Overview Audit Loop

- Status: closed.
- Scope reviewed:
  - All seven phase audits above.
  - Source event, portal object, business function, workflow, projection, and
    object-aware MCP modules.
  - Object primitive manifest wiring.
  - Accelerator resource registry additions.
  - Platform test script inclusion.
- General audit pass:
  - The pending-status and placeholder scan for this execution log returned no
    matches before this overview entry.
  - No new object contract/source file is over 350 lines. Largest new source
    files are `portal-objects.ts` at 300 lines, `object-primitives.ts` at 243
    lines, `source-events.ts` at 232 lines, and `resources.ts` at 297 lines.
  - Focused ESLint on object-system, object primitive contracts, resources,
    MCP, and object orchestration tests returned 0 errors and 0 warnings.
  - Focused typecheck scan over the touched object-orchestration files returned
    no matches.
  - `npm run test:accelerator:platform` passed 24 files and 93 tests.
  - `npm audit --omit=dev --audit-level=high` reports no high or critical
    production vulnerabilities. The remaining report is the known moderate
    nested `next/node_modules/postcss` advisory; npm suggests a breaking
    downgrade to `next@9.3.3`, so it was not applied.
  - `npm run ci:migration-dry-run` remains blocked by the local environment:
    Supabase cannot connect to the Docker daemon at
    `/Users/femiade/.docker/run/docker.sock`.
- Final assessment: complete and sound at the code-gate level. The only
  remaining blockers are local environment/dependency-policy constraints already
  recorded above, not unresolved object-orchestration implementation gaps.
