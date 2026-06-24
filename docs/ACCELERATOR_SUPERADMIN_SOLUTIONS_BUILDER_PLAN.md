# Accelerator Super Admin Solutions Builder Plan

Date: 2026-05-16

Purpose: give the design team a backend-first contract for a production-ready Super Admin Solutions UI that designs, configures, validates, and instantiates client portals without copying the raw walkthrough HTML or creating a mock builder.

## Source Lock

Use these files as constraints:

- `docs/ACCELERATOR_SOLUTIONS_BUILDER_AI_AGENT_UI_CONTRACT.md`
- `docs/ACCELERATOR_SOLUTIONS_BUILDER_HTML_DECONTAMINATION_AUDIT.md`
- `docs/ACCELERATOR_SOLUTIONS_BUILDER_STRICT_UI_RULES.md`
- `docs/ACCELERATOR_SOLUTIONS_BUILDER_UI_VISUAL_SYSTEM.md`
- `docs/ACCELERATOR_SOLUTIONS_BUILDER_UI_SURFACE_CONTRACTS.md`
- `docs/ACCELERATOR_SOLUTIONS_BUILDER_INCOMING_WALKTHROUGH_RAW.html`
- `ACCELERATOR_SOLUTIONS_SUPER_ADMIN_READINESS_AUDIT.md`

The raw HTML file is a journey specimen only. It can identify the product flow, but it cannot define route ownership, backend behavior, component structure, CSS, icons, colors, tables, tabs, modals, cards, canvas, tenant runtime layout, or status semantics.

## Non-Negotiable Architecture

The real product is the backend state engine and primitive graph. The UI is chrome over that system.

```text
Super Admin workspace
  -> create client_portal solution draft
  -> bind tenant explicitly
  -> configure source mappings and connector readiness
  -> configure render-only portal blocks and layout
  -> validate without persistence or primitive runs
  -> publish with explicit confirmation
  -> create or bind tenant portal
  -> call accelerator.portal.instantiate_solution
  -> record portal instance, release graph, primitive run, connector bindings, release state
  -> tenant runtime reads installed state only
```

The tenant dashboard must never own blueprint editing, connector authoring, release authoring, Temporal replay controls, primitive binding edits, or super admin builder state.

## Backend Source Of Truth

The readiness audit is the backend authority: `ACCELERATOR_SOLUTIONS_SUPER_ADMIN_READINESS_AUDIT.md`.

Current backend-ready routes:

```text
GET    /api/admin/accelerator/solutions?tenantSlug=:tenantSlug
POST   /api/admin/accelerator/solutions
GET    /api/admin/accelerator/solutions/:solutionSlug?tenantSlug=:tenantSlug
PATCH  /api/admin/accelerator/solutions/:solutionSlug
POST   /api/admin/accelerator/solutions/:solutionSlug/validate
PATCH  /api/admin/accelerator/solutions/:solutionSlug/connectors
POST   /api/admin/accelerator/solutions/:solutionSlug/publish
```

Current backend service functions:

```text
buildClientPortalSolutionDraft
listClientPortalSolutionDrafts
loadClientPortalSolutionDraft
saveClientPortalSolutionDraft
serializeClientPortalSolutionDraftForEditor
updateClientPortalSolutionDraftFromEditor
validateClientPortalSolutionDraft
normalizeClientPortalConnectorBindings
publishClientPortalSolutionDraft
buildOperatorSolutionStateEngineContext
```

Current durable writes proven by tests:

```text
accelerator_solution_design_sessions
accelerator_solution_releases
accelerator_solution_connector_bindings
accelerator_portal_instances
accelerator_release_graph
accelerator_runtime_state_transitions
accelerator_primitive_runs
```

Publish must continue to tier through:

```text
accelerator.portal.instantiate_solution
function.portal.instantiate_solution
```

## Styling And Surface Law

Production UI may only compose these roles:

```text
Index
Detail
Release
Runtime
```

Allowed visual foundation:

- Existing Accelerator workspace shell, table, toolbar, action button, badge, and status pill primitives.
- Existing Accelerator settings groups, rows, selects, toggles, and form controls.
- `lucide-react` icons only.
- Dense internal operator posture: table-first, compact, form-led, evidence-backed.
- Widths: 1120px normal, 1180px wide, 1240px absolute ceiling.
- Radius: 4px badges, 6px buttons/inputs, 8px table shells/cards, 10px maximum for drawers/panels.
- Letter spacing must stay at the default. No negative or decorative tracking utilities.

Forbidden in production builder sources:

```text
ti ti-
template-card
modal-overlay
preview-canvas
tenant-w
table.t
filter-bar
GripVertical
tracking-[
#FAFAF8
#185FA5
#534AB7
#D85A30
custom <table>
gradient styling
blur decoration
shadow decoration
radius above 10px
sample walkthrough model defaults
```

These are enforced in:

```text
src/lib/accelerator/solutions-builder/ui-contract.ts
tests/unit/accelerator-solutions-builder-primitives.test.ts
```

## Dialectic Gate Protocol

Every gate must record:

- The negation engineer's objection.
- The evidence needed to overcome it.
- The audit result.
- The loop-back fix if the objection is valid.

No gate can advance on a fallback, mock, fixture-only claim, or visual resemblance to the raw HTML.

## Gate 0: HTML Decontamination

Goal: extract only the business journey from the raw HTML.

Accepted journey signals:

- Open internal Solutions table.
- Create client portal solution draft.
- Configure tenant, object class, sources, blocks, layout, and connector readiness.
- Validate before publishing.
- Publish release with explicit confirmation.
- Instantiate runtime through a durable primitive path.
- Show installed status and tenant runtime link.
- Tenant runtime reads installed state only.

Rejected implementation signals:

- Browser chrome wrapper.
- Tabler icons and webfont.
- Custom tables, tabs, search, pills, modals, card grids, preview canvas, drag handles, inline charts, and tenant widget grid.
- Raw CSS variables, raw colors, green tenant layout, and large-radius card styling.
- Fake labels such as "passed" without persisted evidence.

Negation engineer objection: "You are laundering a static HTML mock into product code."

Overcome condition:

- The plan and production code state that HTML is non-authoritative.
- Forbidden raw patterns are test-blocked.
- UI surfaces cannot default to sample walkthrough data.

Audit record:

- Status: passed for contract and primitive source enforcement.
- Loop fix applied: production surfaces now require a backend-derived `model` prop; sample walkthrough data is no longer exported from the production barrel.
- Browser note: the Codex browser bridge reported no active pane while opening the file. This remains a visual-audit blocker before route merge, not permission to ship without browser inspection.
- Supplemental visual inspection: a local Playwright screenshot of the raw file confirmed the contaminated patterns above: modal-first creation, template-card selection, split preview canvas, drag handles, fake pass/readiness states, green installed/runtime banners, and tenant widget cards.

## Gate 1: Backend First Contract

Goal: prove that the builder can create, read, update, validate, configure connectors, and publish through Super Admin backend routes before any app route mounts UI.

Required backend behavior:

- Platform admin auth through `requirePlatformAdminRequest`.
- Explicit `tenantSlug` on every Super Admin action.
- Full editor payload for detail reads.
- Full draft PATCH for title, selected widget ids, block instances, source mappings, connector bindings, first-page layout, and metadata.
- Dedicated non-destructive validate endpoint.
- Dedicated connector binding endpoint.
- Publish guarded by `confirmPublish: true`.
- Publish creates or validates the portal binding before instantiation.
- Runtime path records primitive/state-engine evidence.

Negation engineer objection: "The UI is pretending the system exists; the backend only supports a pretty shell."

Overcome condition:

- Focused API tests prove the Super Admin contract.
- Validate response proves `createsPortal: false`, `persistsDraft: false`, `publishesRelease: false`, and `runsPrimitive: false`.
- Publish response returns `portalInstance`, `releaseGraph`, `primitiveRunId`, `release`, and validation.

Audit record:

- Status: passed.
- Evidence: `npx vitest run tests/api/admin-accelerator-solutions.route.test.ts`.
- Current result: 5 API tests passed.
- Loop fix: none required for list/create/detail/update/validate/connectors/publish.

## Gate 2: Headless Builder Model Adapter

Goal: build the model adapter before route UI.

Required adapter:

```text
Super Admin API payload
  -> SolutionBuilderModel
  -> Index/Detail/Release/Runtime surfaces
```

The adapter must map:

- `solutionSlug`, `title`, `status`, `publishedAt`, `updatedAt`.
- `tenantSlug`, tenant name, tenant id.
- `blueprint`, `blockInstances`, `layout`.
- `sourceMappings`, `functionBindings`, `connectorBindings`.
- `validation.checks` and `validation.routePlan`.
- `portalInstance`, `releaseGraph`, `primitiveRunId` where present.

Negation engineer objection: "The components still know Cedar Trust and can make a demo look real."

Overcome condition:

- Production surfaces require a `SolutionBuilderModel`.
- No production surface imports `solutionsBuilderSampleModel`.
- The production barrel does not export the primitive walkthrough.
- App route wiring cannot import sample data.

Audit record:

- Status: partially passed.
- Loop fix applied in this pass: removed sample model defaults from production surfaces and removed walkthrough export from `src/components/dashboard/accelerator/solutions-builder/index.ts`.
- Remaining work: create the real API-to-model adapter before route implementation.

## Gate 3: Metric Contracts Backend Gap

Goal: make release readiness more than validation labels.

Current backend has validation checks and release graph evidence. It does not yet expose a first-class metric-contract CRUD surface equivalent to the raw walkthrough's "Metric contracts" step.

Required before building metric-contract editing UI:

```text
GET/PATCH metric contracts for a solution draft
persist required threshold records
tie required metrics to validation and publish readiness
write metric snapshot evidence during publish/runtime
expose metric contract state in editor payload
```

Negation engineer objection: "You are designing a release panel around metric rows the backend cannot actually persist."

Overcome condition:

- Add metric-contract storage or explicitly model metrics inside the existing design-session payload with typed schema and tests.
- Validate and publish must read the same metric contract records shown in the UI.
- Tests must fail if publish ignores required metric contracts.

Audit record:

- Status: open gap.
- Loop requirement: do not build metric-contract authoring UI beyond read-only validation evidence until this backend gap is closed.

## Gate 4: Internal Route Ownership

Goal: mount the real builder only in the Super Admin/internal workspace.

Target route family:

```text
/internal/accelerator/solutions
/internal/accelerator/solutions/[solutionId]
/internal/accelerator/solution-runs/[runId]
```

Route responsibilities:

- Index route fetches `GET /api/admin/accelerator/solutions?tenantSlug=...`.
- Create action calls `POST /api/admin/accelerator/solutions`.
- Detail route fetches full editor payload.
- Save action calls PATCH detail.
- Validate action calls POST validate and updates local candidate state without saving.
- Connector action calls PATCH connectors.
- Publish action requires explicit final confirmation and calls POST publish.

Negation engineer objection: "You are hiding Super Admin product behavior inside a tenant route again."

Overcome condition:

- Builder edit components are not imported from tenant dashboard routes.
- Tenant route cannot call Super Admin draft mutation endpoints.
- Test fails if `src/app/[tenantSlug]/dashboard/(accelerator-workspace)/solutions` imports builder edit surfaces.

Audit record:

- Status: route implementation pending.
- Loop requirement: create import-boundary tests before mounting the internal route.

## Gate 5: Release And Instantiation

Goal: ensure publish is a durable state-engine operation, not a UI success state.

Publish must:

- Require platform admin and explicit tenant.
- Require `confirmPublish: true`.
- Validate or create the tenant portal through backend code.
- Bind source mappings to the final portal id.
- Record a release.
- Call `accelerator.portal.instantiate_solution`.
- Record portal instance, release graph, primitive run, runtime transition, connector binding rows, and final draft state.

Negation engineer objection: "Publish is just a button that says live."

Overcome condition:

- Publish response includes state-engine artifacts.
- Tests assert `accelerator_runtime_state_transitions` and `accelerator_primitive_runs` writes.
- UI only shows installed/live state from returned or reloaded persisted state.

Audit record:

- Status: passed for current client portal publish path.
- Evidence: `tests/api/admin-accelerator-solutions.route.test.ts` and `tests/unit/accelerator-client-portal-solution-service.test.ts`.

## Gate 6: Tenant Runtime Boundary

Goal: tenant runtime displays installed state without builder controls.

Allowed tenant runtime content:

- Installed solutions.
- Portal links.
- Open requests.
- Freshness.
- Last run summary.
- Health and support/debug if authorized.

Forbidden tenant runtime content:

- Blueprint editor.
- Connector editor.
- Block order editor.
- Release authoring.
- Temporal replay.
- Primitive binding editor.
- Super Admin draft state.

Negation engineer objection: "The end-user portal is becoming the admin builder in disguise."

Overcome condition:

- Tenant runtime components are read-only.
- Tenant runtime reads snapshots and installed releases, not drafts.
- Tests assert tenant runtime widgets cannot expose mutation controls.

Audit record:

- Status: partially passed in primitive tests.
- Remaining work: add route-level import-boundary tests when internal route lands.

## Gate 7: Visual QA And Styling Enforcement

Goal: make the design merge safe without allowing a new green/mock visual system.

Required checks:

- Browser-open the raw HTML walkthrough as a visual specimen.
- Browser-open the actual internal route once implemented.
- Compare against the decontamination audit, not against the raw styling.
- Run source scans for forbidden patterns.
- Run line-count checks; files should stay under 350 lines.
- Verify mobile, tablet, and desktop responsive states.
- Verify no text overlap, no oversized headings, no nested cards, no floating section cards, no one-off palettes, no gradients/blobs/blur decorations.

Negation engineer objection: "The design looks polished because it copied the contaminant."

Overcome condition:

- Screenshots prove the implemented UI uses Accelerator workspace surfaces.
- Source tests prove raw HTML styling did not leak.
- Design review can point every visible element to a primitive, backend state, and surface role.

Audit record:

- Status: source enforcement passed; browser visual audit is still blocked by Codex browser pane attachment.
- Evidence: `tests/unit/accelerator-solutions-builder-primitives.test.ts`.
- Current result: 17 UI contract tests passed.
- Supplemental evidence: `/tmp/solutions-builder-raw-walkthrough.png` was rendered from the raw HTML to inspect visual contamination. This does not close the Codex-browser screenshot requirement for the eventual route merge.

## Gate 8: Final Merge Readiness

Goal: design team can merge the real Super Admin UI without backend ambiguity.

Required before merge:

- Backend tests pass.
- UI contract tests pass.
- API-to-model adapter exists and is tested.
- Internal routes fetch real Super Admin API data.
- No route imports sample walkthrough data.
- No tenant route imports builder edit surfaces.
- Metric-contract backend gap is either closed or metric authoring is explicitly deferred.
- Browser screenshots are recorded for raw HTML specimen and implemented route.

Negation engineer objection: "This is still a mock wearing production clothes."

Overcome condition:

- A Super Admin can create a database-backed client portal draft, reload it, update it, validate it without side effects, configure connector readiness, publish with confirmation, and see persisted instantiation evidence.
- Tenant users can only see installed runtime state.

Audit record:

- Status: not complete until adapter, internal routes, metric-contract decision, import-boundary tests, and browser screenshots are done.

## Current Execution Audit

Completed in this pass:

- Backend-first rule added to the Solutions Builder UI contract.
- Production surfaces now require a supplied `SolutionBuilderModel`.
- Sample walkthrough data is no longer exported from the production component barrel.
- Styling enforcement now blocks drag handles, tracking utilities, raw HTML patterns, gradients, blur, decorative shadows, oversized radius, custom tables, and forbidden raw colors.
- Drag-handle UI was replaced with explicit up/down icon buttons.
- Negative/decorative tracking was removed from builder primitives.

Verification run:

```bash
npx vitest run tests/unit/accelerator-solutions-builder-primitives.test.ts tests/api/admin-accelerator-solutions.route.test.ts
```

Result:

- 2 test files passed.
- 22 tests passed.

## Next Build Slice

Do these in order:

1. Create `src/lib/accelerator/solutions-builder/api-model-adapter.ts`.
2. Add adapter tests using real Super Admin editor payload shapes.
3. Add route import-boundary tests that block tenant builder imports and sample walkthrough imports.
4. Decide and close the metric-contract backend gap.
5. Mount `/internal/accelerator/solutions` against the Super Admin API.
6. Mount detail/save/validate/connectors/publish interactions against the Super Admin API.
7. Run browser visual QA and record screenshots before design-team merge.
