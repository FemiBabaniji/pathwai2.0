# Accelerator First-Class Control Primitives Plan Execution

Date: 2026-05-16

## Gate 1: Manifest Contracts

Implemented:
- Added `src/lib/accelerator/packet/contracts/control-plane.ts` with the eight first-class control primitives.
- Added the contracts to the core primitive manifest and primitive-contract barrel.
- Added the six new control-plane resource definitions.
- Extended contract tests to require the eight IDs, resource bindings, raw-content marking, and non-mutating query policies.

Audit:
- Passed targeted contract/runtime tests and lint.
- Later final audit found the shared resource registry exceeded the plan's 350-line file limit. Fixed by splitting control-plane resources into `src/lib/accelerator/primitives/control-plane-resources.ts`.

## Gate 2: Stores And Schemas

Implemented:
- Added concrete Zod schemas for all eight primitive inputs and outputs.
- Added `AcceleratorControlPlaneStore` with release graph, projection outbox, runtime snapshot, lineage, and request lifecycle methods.
- Added in-memory store for deterministic tests.
- Wired the primitive schema registry to the new concrete schemas.

Audit:
- Initial lint audit found the in-memory store factory was too large.
- Fixed by splitting store methods into release/runtime, lineage, and request method groups.
- Passed schema tests, repository-boundary tests, lint, and touched-file typecheck scan.

## Gate 3: Runtime Handlers

Implemented:
- Added default runtime handlers for release binding, projection outbox materialization, runtime snapshot reads, lineage timeline reads, and request lifecycle primitives.
- Added handler registration via `registerAcceleratorControlPlanePrimitiveHandlers`.
- Added success, policy denial, missing-store failure recording, lineage, and run-record tests.

Audit loops:
- Found ingest/resource mismatch: `accelerator.request.capture_response` inherited `resource.portal_object_store`, which does not allow `ingest`. Fixed the request resource helper so dispatch/capture do not bind that optional portal-object read.
- Found project/resource mismatch: projection primitives emitted queue work, but `resource.queue` did not allow `project`. Fixed queue resource allowed kinds.
- Found file-size breach: runtime and resource files exceeded 350 lines. Split request handlers to `request-runtime.ts` and control resources to `control-plane-resources.ts`.
- Passed lint, 16 targeted tests, touched-file typecheck scan, file-size audit, and UI-import audit.

## Gate 4: Request System Migration Path

Implemented:
- Added `runAcceleratorRequestLifecyclePrimitives` as a reusable headless lifecycle runner.
- The runner routes create, dispatch, response capture, completion evaluation, and lineage through primitives.
- Added proof tests for completed request flow and stale/missing evidence nudge flow.

Audit:
- Verified response capture produces a source event before completion evaluation.
- Verified missing/stale evidence remains explicit for nudges.
- Passed lint, request lifecycle tests, touched-file typecheck scan, file-size audit, and UI-import audit.

## Gate 5: MIPAD Proof

Implemented:
- Added `buildMipadControlPlaneProof`.
- The proof builds a MIPAD honoree portal flow, binds a release graph, creates and dispatches a honoree document request, captures portal-upload response payload as a source event, evaluates completion, materializes projection outbox, reads runtime snapshot, and reads MCP lineage.
- Added unit proof that the operator-managed flow is complete and MCP can cite request response/completion lineage.

Audit loops:
- Found connector release-graph nodes used non-existent `connectorId` and `checkedAt` fields. Fixed to use `sourceKind` and `healthCheck.checkedAt`.
- Found proof orchestration function exceeded lint line budget. Split context creation, primitive runner, release binding, request execution, MCP timeline, and result assembly.
- Passed MIPAD proof test, lint, and touched-file typecheck scan.

## Final Overview Audit

Verification passed:
- `npx eslint src/lib/accelerator/control-plane src/lib/accelerator/mipad/control-plane-proof.ts src/lib/accelerator/primitives/resources.ts src/lib/accelerator/primitives/control-plane-resources.ts tests/unit/accelerator-control-primitives.test.ts tests/unit/accelerator-request-lifecycle-primitives.test.ts tests/unit/accelerator-mipad-control-plane-proof.test.ts`
- `npm test -- tests/unit/accelerator-mipad-control-plane-proof.test.ts tests/unit/accelerator-request-lifecycle-primitives.test.ts tests/unit/accelerator-control-primitives.test.ts tests/unit/accelerator-primitive-runtime.test.ts tests/unit/accelerator-primitive-contracts.test.ts`
- `npm run typecheck 2>&1 | rg -n "mipad/control-plane-proof|mipad-control-plane|request-lifecycle|control-plane|control-primitives|primitives/resources|control-plane-resources|packet/contracts/control-plane" || true`
- `docker compose run --rm app npm test -- tests/unit/accelerator-mipad-control-plane-proof.test.ts tests/unit/accelerator-request-lifecycle-primitives.test.ts tests/unit/accelerator-control-primitives.test.ts tests/unit/accelerator-primitive-runtime.test.ts tests/unit/accelerator-primitive-contracts.test.ts`

Final results:
- Host tests: 5 files passed, 19 tests passed.
- Docker tests: 5 files passed, 19 tests passed.
- Touched-file typecheck scan: clean.
- UI import audit for control-plane substrate: no React, Next, TSX, or component imports.
- File-size audit: all touched control-plane/resource/proof/test files are under 350 lines.

Production-readiness notes:
- The control-plane primitive layer is now usable without the frontend shell.
- The request lifecycle has a source-event-first response path.
- MIPAD has a headless proof that the operator workflow, projection outbox, runtime snapshot, and MCP lineage can run as platform logic.
