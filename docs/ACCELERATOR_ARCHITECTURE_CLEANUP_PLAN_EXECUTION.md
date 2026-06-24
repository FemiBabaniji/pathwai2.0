# Accelerator Architecture Cleanup Plan Execution

Date: 2026-05-16

## Execution Scope

This pass executed the safe, testable cleanup gates that could be completed
without rewriting unrelated product areas:

- Phase 0 freeze gates for completed cleanup split modules.
- Phase 1 splits for `portal-block-stream.ts`.
- Phase 1 splits for `portfolio/widget-definitions.ts`.
- Cleanup ledger update so completed splits are removed from the remaining
  grandfathered oversized-file plan.

## Gate 0: Freeze New Sprawl

Implemented:

- Added a static gate that keeps completed cleanup split modules under 350
  lines.
- Added a static gate that keeps completed cleanup split modules free of UI,
  route, and React imports.
- Kept the existing planned oversized-file gate intact for remaining
  Accelerator debt.

Audit:

- Engineer criticism: A cleanup plan that only documents size limits is too
  weak; it must fail in tests when split files regrow.
- Response: `accelerator-platform-static-gates.test.ts` now checks the completed
  split roots directly.
- Result: Passed.

## Gate 1A: Portal Block Stream Split

Implemented:

- Replaced `src/lib/accelerator/portal-block-stream.ts` with a stable public
  facade.
- Added focused modules:
  - `portal-block-stream/types.ts`
  - `portal-block-stream/core.ts`
  - `portal-block-stream/builders.ts`

Preserved behavior:

- Existing imports from `@/lib/accelerator/portal-block-stream` remain valid.
- Packet hashing, metadata reopening, questionnaire streams, context streams,
  profile mutation streams, and document streams remain covered by the same
  tests.

Line-count result:

- Facade: 3 lines.
- Types: 119 lines.
- Core: 146 lines.
- Builders: 162 lines.

Audit:

- Engineer criticism: Splitting a file can hide coupling if builders import UI
  or routes later.
- Response: Static gate blocks UI, route, React, and Next route imports in the
  split directory.
- Result: Passed.

## Gate 1B: Portfolio Widget Definition Split

Implemented:

- Replaced `src/lib/accelerator/portfolio/widget-definitions.ts` with a stable
  registry facade.
- Added focused registry slices:
  - `portfolio/widget-definitions/helpers.ts`
  - `portfolio/widget-definitions/core.ts`
  - `portfolio/widget-definitions/phase-one.ts`
  - `portfolio/widget-definitions/media.ts`

Preserved behavior:

- Existing widget registry imports remain valid.
- Phase-one widgets, phase ordering, widget IDs, and layout preset are preserved.

Line-count result:

- Facade: 60 lines.
- Helpers: 50 lines.
- Core definitions: 262 lines.
- Phase-one definitions: 194 lines.
- Media definitions: 130 lines.

Audit:

- Engineer criticism: A split registry can accidentally alter widget order or
  phase semantics.
- Response: Existing widget-system tests still assert phase-one IDs, phase
  grouping, widget IDs, and layout behavior.
- Result: Passed.

## Remaining Debt

Still intentionally grandfathered and ticketed:

- `src/lib/accelerator/records/services/shared-impl.ts`
- `src/lib/accelerator/operator-workspace/selectors.ts`
- `src/lib/accelerator/ask/retrieval.ts`
- Other entries still listed in `ACCELERATOR_SOURCE_SPLIT_PLAN`.

The two completed Phase 1 cleanup targets were removed from the remaining
oversized-file split ledger:

- `src/lib/accelerator/portal-block-stream.ts`
- `src/lib/accelerator/portfolio/widget-definitions.ts`

## Verification

Passed:

- `npx eslint tests/unit/accelerator-platform-static-gates.test.ts src/lib/accelerator/portal-block-stream.ts src/lib/accelerator/portal-block-stream/*.ts src/lib/accelerator/portfolio/widget-definitions.ts src/lib/accelerator/portfolio/widget-definitions/*.ts`
- `npm test -- tests/unit/portal-block-stream.test.ts tests/unit/bfn-portfolio-widget-system.test.ts tests/unit/accelerator-platform-static-gates.test.ts`
- `npm run test:accelerator:platform`

Typecheck audit:

- `npm run typecheck` still exits with existing repo-wide errors in generated
  `.next/dev` types and unrelated component/result workspaces.
- Filtered scan for this cleanup surface found no diagnostics matching
  `portal-block-stream`, `widget-definitions`,
  `accelerator-platform-static-gates`, or `split-plan`.
