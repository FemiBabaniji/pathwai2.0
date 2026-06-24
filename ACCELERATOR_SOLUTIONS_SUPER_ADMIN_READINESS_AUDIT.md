# Accelerator Solutions Super-Admin Readiness Audit

Date: 2026-05-16

Scope: readiness for the design team to merge a real Super Admin Solutions UI onto the current Solutions backend.

## Linked Builder Plan

Design-team UI work must follow `docs/ACCELERATOR_SUPERADMIN_SOLUTIONS_BUILDER_PLAN.md`.

That plan is now wired to this audit as the backend source of truth:
- Super Admin API routes below are ready for list/create/detail/update/validate/connectors/publish.
- Raw walkthrough HTML is not authoritative for implementation, styling, routes, or state behavior.
- Production UI surfaces must be backend-fed. They cannot mount sample walkthrough data.
- Styling standards are enforced through `src/lib/accelerator/solutions-builder/ui-contract.ts` and `tests/unit/accelerator-solutions-builder-primitives.test.ts`.
- Metric-contract authoring remains a backend gap unless it is modeled in typed design-session state and tested before release-panel editing is built.

Current focused verification:

```bash
npx vitest run tests/unit/accelerator-solutions-builder-primitives.test.ts tests/api/admin-accelerator-solutions.route.test.ts
```

Result:
- 2 test files passed
- 22 tests passed

## Verdict

Ready for the design team to merge a real Super Admin Solutions UI onto the backend contract.

Execution update: the original audit gaps below were closed in this pass. The Super Admin UI now has platform-admin wrapper routes, full editor-grade draft payloads, full draft update support, non-destructive validation, connector binding updates, and guarded publish.

Remaining caveat: connector setup stores connector binding state and credential references. It does not collect raw credentials directly; raw secret capture should stay in the credential/connection service.

## Execution Results

## Second Readiness Audit

Date: 2026-05-16

Verdict: ready for design-team merge into Super Admin.

Audit checks:
- Super Admin routes exist for list/create/detail/update/validate/publish/connectors.
- Platform-admin auth is required before Super Admin publish confirmation returns.
- `tenantSlug` remains required on Super Admin routes so every action is explicitly tenant-scoped.
- Detail responses return the full editor payload, not only summaries.
- PATCH can persist layout, block instances, source mappings, connector bindings, and metadata.
- Validate is non-destructive and does not save, create portals, publish releases, or run primitives.
- Publish is guarded by `confirmPublish: true`.
- Existing portal publish path validates portal ownership before instantiation.
- Runtime publish still writes through `accelerator.portal.instantiate_solution`.

Residual caveat:
- Connector secret entry is still deliberately outside this API. The UI can save connector readiness and credential references; credential capture should remain in the credential service.

Verification:

```bash
npx vitest run tests/unit/accelerator-portal-builder-instantiation.test.ts tests/unit/accelerator-state-engine.test.ts tests/unit/accelerator-client-portal-solution-service.test.ts tests/api/accelerator-solutions.route.test.ts tests/api/admin-accelerator-solutions.route.test.ts
```

Result:
- 5 test files passed
- 14 tests passed

Filtered TypeScript audit:
- No errors were reported for the changed Solutions service, tenant Solutions routes, Super Admin Solutions routes, or Solutions tests.

### Gap 1 - First-Class Super Admin Solutions API

Status: closed

Implemented:
- `src/app/api/admin/accelerator/solutions/route.ts`
- `src/app/api/admin/accelerator/solutions/[solutionSlug]/route.ts`
- `src/app/api/admin/accelerator/solutions/[solutionSlug]/validate/route.ts`
- `src/app/api/admin/accelerator/solutions/[solutionSlug]/publish/route.ts`
- `src/app/api/admin/accelerator/solutions/[solutionSlug]/connectors/route.ts`
- `src/lib/accelerator/solutions/admin-route-helpers.ts`

Audit:
- Every Super Admin route requires `requirePlatformAdminRequest`.
- Every Super Admin route requires explicit `tenantSlug`.
- Routes resolve the tenant and build an operator-compatible tenant context without making the UI call tenant-scoped Accelerator routes directly.

### Gap 2 - Full Editor Detail Payload

Status: closed

Implemented:
- `serializeClientPortalSolutionDraftForEditor`.

Audit:
- Detail responses now include summary fields plus full `blueprint`, `sourceMappings`, `functionBindings`, `connectorBindings`, release/runtime records, metadata, and audit actor fields.
- The design team can reload an editable draft after refresh.

### Gap 3 - Full Draft PATCH

Status: closed

Implemented:
- `updateClientPortalSolutionDraftFromEditor`.

Audit:
- PATCH supports title, selected widget ids, full `blockInstances`, `sourceMappings`, `connectorBindings`, first-page `layout`, and metadata.
- Updates re-run validation.
- Published/instantiated solutions remain immutable.

### Gap 4 - Non-Destructive Validate/Preview

Status: closed

Implemented:
- `POST /api/admin/accelerator/solutions/[solutionSlug]/validate`.

Audit:
- Validation does not save drafts.
- Validation does not create portals.
- Validation does not publish releases.
- Validation does not run primitives.

### Gap 5 - Connector Binding Management

Status: closed for UI merge readiness

Implemented:
- `PATCH /api/admin/accelerator/solutions/[solutionSlug]/connectors`.
- Connector bindings are also accepted by full draft PATCH.

Audit:
- The UI can persist connector readiness and `credentialsRef` metadata.
- Raw credentials are intentionally not accepted here.

### Gap 6 - Test Coverage

Status: closed

Added:
- `tests/api/admin-accelerator-solutions.route.test.ts`

Covered:
- platform-admin wrapper behavior
- full editor payload
- full draft update
- non-destructive validate
- dedicated connector binding update
- guarded publish with existing portal id
- primitive/runtime state write path still intact

## Findings

### P1 - No First-Class Super Admin Solutions API

Current Solutions routes live at:
- `src/app/api/accelerator/solutions/route.ts`
- `src/app/api/accelerator/solutions/[solutionSlug]/route.ts`
- `src/app/api/accelerator/solutions/[solutionSlug]/publish/route.ts`

They authorize through tenant-scoped Accelerator request helpers, not `requirePlatformAdminRequest`.

Impact:
- A Super Admin UI cannot call a platform-native endpoint such as `/api/admin/accelerator/solutions`.
- The UI must know the target tenant slug and call `/api/accelerator/solutions?tenantSlug=...`.
- This is workable, but it is an adapter pattern, not a first-class Super Admin contract.

Recommended fix before merge:
- Add `/api/admin/accelerator/solutions` wrapper routes that require platform admin auth, require explicit `tenantSlug`, resolve tenant context, and delegate to the same service layer.

### P1 - Detail Read Returns A Summary, Not The Editable Draft

`summarizeClientPortalSolution` returns ids, selected widgets, source kinds, connector summaries, validation, and publish state. It does not return the full editable `blueprint`, `sourceMappings`, `functionBindings`, or connector metadata.

Impact:
- A serious design/configuration UI cannot reload the full draft state after refresh.
- The design team can build a wizard-style shell, but not a complete builder/editor from the current read response alone.

Recommended fix before merge:
- Add a detail payload shape such as `serializeClientPortalSolutionDraftForEditor`.
- Return full draft internals only to write-capable operators/platform admins.

### P1 - PATCH Cannot Persist Full Builder Configuration

PATCH currently rebuilds from:
- `title`
- `selectedWidgetIds`
- `sourceKinds`
- `metadata`

It carries existing connector bindings and does not accept updated connector bindings, widget config, layout, visibility rules, data binding edits, or source field mappings.

Impact:
- A real design UI can select widgets and source kinds, but cannot save deeper configuration.
- This is not enough for a production builder surface.

Recommended fix before merge:
- Extend PATCH to accept a typed draft update payload for:
  - `blockInstances`
  - `sourceMappings`
  - `connectorBindings`
  - `layout`
  - `metadata`
- Re-run validation after applying those edits.

### P2 - Publish Is Real But Too Destructive For Early UI Iteration

Publish creates a tenant portal when `portalId` is missing, then instantiates the runtime through `accelerator.portal.instantiate_solution`.

Impact:
- Good for production publish.
- Risky for a design team preview flow because accidental publish creates durable tenant/client/portal state.

Recommended fix before merge:
- Add an explicit validation/preview endpoint that does not create a portal.
- Keep publish behind an explicit final confirmation in the Super Admin UI.

### P2 - Connector Configuration Is Readiness-Only

Default connector bindings mark manual as `connected`; non-manual sources become `needs_credentials`. There is no credential capture or external connection flow in the Solutions API.

Impact:
- The UI can represent connection readiness.
- The UI cannot actually connect Airtable or other sources through this contract yet.

Recommended fix before merge:
- Wire connector configuration to the existing connection/credential service or add a dedicated connector-binding endpoint.

### P2 - Test Coverage Misses Super Admin And Editor Details

Passing tests prove:
- draft creation
- durable draft persistence
- publish creates portal/runtime state
- primitive route is `accelerator.portal.instantiate_solution`

Missing tests:
- platform-admin wrapper behavior
- GET detail editor payload
- PATCH full draft update
- publish existing portal id path
- invalid connector/source-kind rejection in route tests
- preview/validate without publish

## What Is Ready

- Durable design-session table exists.
- Client portal drafts are database-backed.
- Drafts are explicitly `client_portal` and `client` object-class scoped.
- Widget order selected by the designer is preserved.
- Publish binds a real portal id before runtime release.
- Publish writes portal instance, release graph, primitive run, solution release, connector bindings, and final draft state.
- Runtime tiering goes through `accelerator.portal.instantiate_solution`.

## Verification

Passed:

```bash
npx vitest run tests/unit/accelerator-portal-builder-instantiation.test.ts tests/unit/accelerator-state-engine.test.ts tests/unit/accelerator-client-portal-solution-service.test.ts tests/api/accelerator-solutions.route.test.ts tests/api/admin-accelerator-solutions.route.test.ts
```

Result:
- 5 test files passed
- 14 tests passed

Filtered TypeScript audit:
- No TypeScript errors were reported for `src/lib/accelerator/solutions`, `src/app/api/accelerator/solutions`, `src/app/api/admin/accelerator/solutions`, or the new Solutions tests.

Full repo typecheck still fails on unrelated pre-existing `.next/dev/types` and legacy module issues.

## Merge Readiness Call

Safe for design team:
- They can build against `/api/admin/accelerator/solutions`.
- They must include `tenantSlug` so Super Admin actions remain explicitly tenant-scoped.
- They can use validate before publish for non-destructive preview.
- They can persist full draft editor data and connector binding readiness.

Still out of scope:
- Raw credential entry. The Solutions API accepts `credentialsRef` metadata; secret capture should stay in a dedicated credential service.
