# Accelerator Architecture Cleanup Plan

## Purpose

This plan defines how to clean up the current app architecture without a rewrite.
The app is large enough to be treated as a platform, so cleanup must happen by
boundary, contract, and golden-path migration rather than broad refactors.

The goal is:

```text
thin Next routes and UI
  -> reusable primitives and contracts
  -> tenant/security policy boundary
  -> source event and ledger boundary
  -> projection-only widgets
  -> MCP/vector/AI outputs from the same canonical data
```

## Current Size Snapshot

Latest local audit:

- `src` contains about 2,169 files.
- TypeScript/TSX source is about 344,513 lines.
- 154 TS/TSX source files are over the 350-line cap.
- 35 oversized files are inside current Accelerator/platform-gated roots.
- Biggest hotspots include browser extension, immigration services, records
  shared implementation, workspace services, large UI canvases, AI retrieval,
  operator selectors, widget definitions, and primitive contracts.

This is a normal product size for a serious multi-tenant platform. The problem
is not size alone. The problem is mixed responsibility inside large files.

## Cleanup Principles

- No rewrite.
- No new broad feature surface until the touched path has contracts and gates.
- Every touched source file must end under 350 lines.
- Routes, pages, and components are orchestration/projection only.
- Canonical data changes happen through source events, primitives, repositories,
  or approved tenant service boundaries.
- Widgets never own business logic or canonical writes.
- MCP, AI, workers, and UI use the same policy and data contracts.
- Use MIPAD as the first production golden path.

## Target Module Shape

```text
src/lib/accelerator/contracts
  -> shared TypeScript/Zod contracts
src/lib/accelerator/primitives
  -> runtime, policy, resources, workflow, release
src/lib/accelerator/source-events
  -> ingestion normalization and source metadata
src/lib/accelerator/object-system
  -> PortalObject identity, patching, relationships
src/lib/accelerator/repositories
  -> tenant-scoped persistence adapters
src/lib/accelerator/projections
  -> widget, MCP, vector, operator read models
src/app
  -> thin route handlers and server pages
src/components
  -> UI primitives, widgets, drawers, tables, forms
```

## Boundary Rules

| Layer | May import | Must not import |
| --- | --- | --- |
| Contracts | types, zod, stable helpers | React, DB clients, routes |
| Primitives | contracts, policy, repositories | UI components |
| Repositories | DB clients, contracts | React, route handlers |
| Projections | contracts, repositories | mutation UI |
| Routes | auth, validators, primitive callers | business logic blocks |
| Components | UI primitives, projections | service-role DB, primitive internals |
| MCP | contracts, policy, projections | caller-supplied trusted data packs |

Add static gates for these rules as soon as each module exists.

## Phase 0: Freeze New Sprawl

Immediate rules:

- No new source file over 350 lines.
- Any touched oversized file must get a split ticket or be split in the same PR.
- New tenant/client work must bind to primitive/source/object contracts.
- New UI tables must use the universal table primitives except directory pages.
- New auth-sensitive routes must resolve `TenantSecurityContext`.
- New data ingestion must enter through source events.

Exit gate:

- Static gate checks no unplanned oversized Accelerator files.
- Documentation names the owner and next split for every grandfathered file.

## Phase 1: Finish Accelerator Runtime Splits

Start where the architecture already has momentum:

- `src/lib/accelerator/packet/primitive-contracts.ts`
- `src/lib/accelerator/primitives/runtime.ts`
- `src/lib/accelerator/portal-block-stream.ts`
- `src/lib/accelerator/portfolio/widget-definitions.ts`
- `src/lib/accelerator/records/services/shared-impl.ts`

Split by responsibility:

- types and schemas
- manifest and registry
- idempotency
- execution
- persistence stores
- workflow binding
- widget projection contracts
- source-event/block-stream builders
- record repositories

Exit gate:

- Runtime and contracts remain import-compatible.
- Existing primitive/runtime/release tests pass.
- No split file exceeds 350 lines.

## Phase 2: Make Routes Thin

Route handlers should do five things only:

```text
parse request
  -> authenticate and authorize
  -> validate input
  -> call primitive/service boundary
  -> return typed response
```

Move out of routes:

- AI prompt assembly
- data selection
- persistence logic
- tenant business rules
- response formatting beyond API DTOs
- direct service-role authorization decisions

First route cleanup targets:

- accelerator ask actions
- portal AI note routes
- founder campaign routes
- public portal enrichment routes
- intake founder Airtable route

Exit gate:

- Route tests assert auth, validation, and response mapping.
- Service tests assert business behavior.

## Phase 3: Quarantine Legacy Feature Islands

Large non-Accelerator domains should not be allowed to leak into the platform.
Wrap them behind adapters before rewriting internals.

Priority islands:

- immigration smart-intakes
- immigration workspace
- browser extension
- Composio client
- integrations sync
- old demo/reference components

Adapter rule:

```text
legacy feature
  -> adapter contract
  -> source event or repository boundary
  -> Accelerator primitive/projection
```

This prevents MIPAD and future client portals from depending directly on old
feature-specific services.

## Phase 4: Standardize UI Primitives

Create and enforce shared UI primitives for:

- table shell
- filter tabs
- search bar
- empty/loading/error states
- action menus
- drawers
- status markers
- widget chrome

Rules:

- Request table remains the universal table reference.
- Directory page can keep its own table primitive.
- Feature pages pass data and column contracts into the primitive.
- Filters/search above tables use shared primitives.
- Component files split into shell, state hook, row renderers, and actions.

Exit gate:

- No new table variation outside approved primitives.
- Browser smoke covers desktop and mobile layout for the MIPAD flow.

## Phase 5: Unify Tenant Security

Follow `ACCELERATOR_TENANT_CONTROLLED_AUTH_SECURITY_PLAN.md`.

Work:

- Add `TenantSecurityContext`.
- Add versioned tenant access policies.
- Replace ad hoc membership checks with capability checks.
- Feed the same context into primitives, OpenFGA, MCP, workers, and cache tags.
- Add security settings UI inside the current Accelerator workspace.

Exit gate:

- Cross-tenant RLS denial tests pass.
- MCP cannot fetch another tenant's context.
- MIPAD invite-only honoree access works.

## Phase 6: Canonical Data And Projections

Make canonical ownership explicit:

| Data | Canonical owner |
| --- | --- |
| source input | source event ledger |
| questionnaire answers | block stream |
| documents | document repository plus chunks |
| portal object profile | PortalObject patch ledger |
| widget data | projection |
| AI/MCP context | policy-filtered projection |

Anything not in the owner layer is a cache, view, or adapter.

Exit gate:

- Every mutation has a primitive run id or source event id.
- Projection freshness is visible in operator UI.

## Phase 7: MIPAD Golden Path

Use MIPAD to prove cleanup creates production value.

Build only this path first:

```text
MIPAD roster fixture
  -> source event
  -> honoree PortalObject
  -> readiness primitive
  -> dashboard projection
  -> MCP hierarchy
  -> tenant-controlled auth
```

Do not implement broad drag-and-drop builder first. The builder should grow
after the data, auth, projection, and MCP path is proven.

## CI And Gate Strategy

Required gates:

- line-count gate for touched source files
- planned oversized-file gate
- import-boundary gate
- primitive metadata gate
- route-thinning tests for cleaned routes
- RLS cross-tenant tests for new tables
- MCP redaction and tenant-scope harness
- Playwright MIPAD smoke once UI is implemented

Track cleanup as tickets, not vague refactor tasks. Each ticket should name:

- file or boundary
- owner layer
- split target
- behavior preserved
- tests required
- line-count result

## First 10 Tickets

1. Split `primitive-contracts.ts`.
2. Split `primitives/runtime.ts`.
3. Split `portal-block-stream.ts`.
4. Split `widget-definitions.ts`.
5. Split `records/services/shared-impl.ts`.
6. Extract universal table/filter/search primitives from request table.
7. Add `TenantSecurityContext` contracts.
8. Add MIPAD fixture-backed source event and PortalObject contracts.
9. Add MIPAD readiness primitive and projection test.
10. Add MCP hierarchy test for MIPAD honoree context.

## Success Definition

Architecture is clean enough when:

- MIPAD can be shipped without bespoke backend code.
- New client portals use contracts, not route/component forks.
- Oversized touched files disappear instead of growing.
- Every important behavior has a primitive, source event, or repository owner.
- UI can change styling without changing canonical data flow.
- MCP/AI output is just another projection of governed tenant data.
