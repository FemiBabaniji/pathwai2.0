# Accelerator Dynamic Portal Builder UI Engineer Brief Execution

Date: 2026-05-16

## Gate 1: Blueprint Data Shape

Engineer criticism: A visual builder is useless if it stores layout as DOM state or forks a separate UI schema.

Fix:
- Added additive `grid_v1` layout contracts while preserving existing `masonry`.
- Extended `PortalBlockInstance` with operator-owned `layout`, `style`, `dataBinding`, and `visibility`.
- Added grid helpers that pack desktop, tablet, and mobile cells into serializable blueprint layout state.

Audit result: Closed.

Evidence:
- `tests/unit/accelerator-portal-builder-layout.test.ts`
- Existing `tests/unit/accelerator-portal-builder.test.ts`
- File-size check: touched builder files are under 350 lines.

## Gate 2: Reducer And UI Model

Engineer criticism: Drag, resize, and binding edits must be deterministic reducer transitions, not ad hoc component mutation.

Fix:
- Added a pure reducer with the requested actions: select, add, move, resize, duplicate, remove, config, data binding, visibility, style, breakpoint, preview role, draft save, and publish state.
- Used `@dnd-kit/sortable` `arrayMove` for reorder semantics.
- Added a UI model that exposes member, client, network, MIPAD honoree, and document room choices while keeping the active blueprint primitive-backed.

Audit result: Closed.

Evidence:
- `tests/unit/accelerator-portal-builder-reducer.test.ts`
- `tests/unit/accelerator-portal-builder-ui-model.test.ts`

## Gate 3: Primitive Publish And Instantiation Boundary

Engineer criticism: Showing primitive IDs in UI is not enough; the builder must tier into the actual state engine and root portal instantiation primitive.

Fix:
- Added a primitive route plan for publish, snapshot, lineage, projection materialization, request lifecycle, and instantiation.
- Added `publishAndInstantiatePortalRuntime`, which publishes the blueprint release and calls `instantiatePortalSolution`.
- Verified the runtime transition records `portal.instantiated` with `accelerator.portal.instantiate_solution`.

Audit result: Closed after one loop.

Loop:
- Initial test assumed primitive run ids had a `primitive_run_` prefix.
- Actual primitive runtime returns UUID run ids.
- Test was corrected to assert run-id threading into the state transition instead of asserting a fake prefix.

Evidence:
- `tests/unit/accelerator-portal-builder-instantiation.test.ts`
- `tests/unit/accelerator-state-engine.test.ts` already covers primitive and business-function registry presence.

## Gate 4: Workspace UI

Engineer criticism: A generic page editor or marketing page would violate the brief. The builder must live inside Solutions and expose rail, canvas, inspector, preview, publish, and lineage discipline.

Fix:
- Added `PortalBuilderWorkspace` inside the Accelerator Solutions workspace.
- Added top bar, widget rail, responsive grid canvas, widget frame, inspector tabs, preview mode switch, and publish panel.
- Inspector shows widget contract, object classes, projection primitive, source bindings, action bindings, visibility/binding warnings, and lineage/snapshot primitives.

Audit result: Closed.

Evidence:
- `tests/unit/accelerator-portal-builder-workspace.test.tsx`
- `tests/unit/accelerator-operator-solution-workspace-ui.test.ts`

## Gate 5: Browser And Mobile Audit

Engineer criticism: Static render passing is not enough; long release ids and primitive ids often break mobile tool surfaces.

Fix:
- Added a Playwright smoke for the dynamic builder.
- Added a static render script for deterministic browser inspection.
- Fixed mobile overflow by forcing long runtime identifiers to wrap and adding `min-w-0` to builder columns.
- Updated the existing Solutions browser test where new builder text made broad locators ambiguous.

Audit result: Closed after one loop.

Evidence:
- `tests/e2e/accelerator-portal-builder-drag-publish.spec.ts`
- `tests/e2e/accelerator-solutions-build-slice.spec.ts`

## Gate 6: Docker/System Sanity

Engineer criticism: The builder must not be a local-only artifact disconnected from the running system.

Fix:
- Confirmed Docker compose still exposes Temporal services.
- Confirmed Temporal answers a namespace workflow list.
- Rendered the dynamic portal builder through the Docker app service.

Audit result: Closed.

Evidence:
- `docker compose config --services`
- `docker compose ps`
- `docker compose exec -T temporal temporal workflow list --namespace default --address temporal:7233`
- `docker compose run --rm app node --import tsx scripts/render-accelerator-dynamic-portal-builder.ts`

## Verification Summary

Passed:
- `npx vitest run tests/unit/accelerator-portal-builder.test.ts tests/unit/accelerator-portal-builder-layout.test.ts tests/unit/accelerator-portal-builder-reducer.test.ts tests/unit/accelerator-portal-builder-ui-model.test.ts tests/unit/accelerator-portal-builder-workspace.test.tsx tests/unit/accelerator-portal-builder-instantiation.test.ts tests/unit/accelerator-operator-solution-workspace-ui.test.ts --reporter=dot`
- `npx playwright test tests/e2e/accelerator-portal-builder-drag-publish.spec.ts tests/e2e/accelerator-solutions-build-slice.spec.ts --reporter=line`
- Docker compose and Docker app render checks above.

Known external noise:
- A broad `npx tsc --noEmit --pretty false --skipLibCheck` run still reports pre-existing repo-wide `.next/dev/types`, deleted legacy import, and unrelated accelerator type errors. No new dynamic portal builder errors appeared in the targeted test gates.
