# Accelerator Solutions UI Backend Prep Audit

Date: 2026-05-16

Objective: prepare the app for a production-ready Solutions UI that designs, configures, and instantiates client portals, while the design team owns the final visual shell.

## Gate 1 - Existing System Audit

Status: complete

Findings:
- The root primitive already exists: `accelerator.portal.instantiate_solution`.
- The state engine already persists portal instances, release graphs, runtime transitions, source events, portal objects, projection outbox items, and object projections.
- The gap was the Solutions UI contract: there was no durable solution draft API between the workspace page and the portal-builder/state-engine runtime.

Audit result:
- No new mock UI state was added.
- Backend work was scoped to durable drafts, API routes, validation, publish, and instantiate flow.

## Gate 2 - Draft Contract

Status: complete

Implemented:
- Added `accelerator_solution_design_sessions` migration for durable client-portal design sessions.
- Added a client portal solution service that builds `client_portal` blueprints with `client` object-class mappings.
- Validation checks now assert:
  - solution type is `client_portal`
  - object class is `client`
  - selected blocks are render-only
  - source mappings are blueprint-referenced
  - function bindings are runtime-only
  - publish route tiers to `accelerator.portal.instantiate_solution`
  - live runtime reads do not read drafts

Audit result:
- The UI can store design/configuration server-side without owning business logic.
- Designer-selected widget order is preserved by the backend.

## Gate 3 - Publish And Instantiate

Status: complete

Implemented:
- Added `/api/accelerator/solutions`.
- Added `/api/accelerator/solutions/[solutionSlug]`.
- Added `/api/accelerator/solutions/[solutionSlug]/publish`.
- Publish can bind an existing tenant portal or create a tenant portal before runtime instantiation.
- Publish records:
  - portal instance
  - release graph
  - primitive run
  - solution release
  - connector bindings
  - updated solution design session

Audit result:
- The publish path goes through `accelerator.portal.instantiate_solution`.
- Portal id binding happens before live runtime release.
- The frontend shell remains chrome; the product logic is held in the state engine and primitive runtime.

## Gate 4 - Verification

Status: complete

Passed:
- `npx vitest run tests/unit/accelerator-client-portal-solution-service.test.ts tests/api/accelerator-solutions.route.test.ts`

Covered:
- Client portal drafts are client-scoped, not member-portal mocks.
- Drafts persist to `accelerator_solution_design_sessions`.
- API creation returns a design-team-ready solution contract.
- Publish creates a tenant portal when needed.
- Publish instantiates through primitive runtime and writes state-engine records.

Additional audit:
- Filtered TypeScript check found no errors in:
  - `src/lib/accelerator/solutions`
  - `src/app/api/accelerator/solutions`
  - new Solutions tests
- Full `npx tsc --noEmit --pretty false` still fails on existing unrelated repo issues, including `.next/dev/types` incompatibilities and older missing hospitality/portal-engine modules.

## Handoff Contract For Design Merge

The design UI should bind to these backend surfaces:

- `GET /api/accelerator/solutions?tenantSlug=...`
- `POST /api/accelerator/solutions`
- `GET /api/accelerator/solutions/[solutionSlug]?tenantSlug=...`
- `PATCH /api/accelerator/solutions/[solutionSlug]`
- `POST /api/accelerator/solutions/[solutionSlug]/publish`

The UI should treat returned `validation`, `selectedWidgetIds`, `sourceKinds`, `connectorBindings`, `portalId`, `blueprintReleaseId`, and `primitiveRunId` as the source of truth.

Do not reimplement publish state in the page.
