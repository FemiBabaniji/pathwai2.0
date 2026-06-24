# Accelerator PR1-PR7 Build Slice Gap Execution

## Scope

Target slice:

```text
Operator opens Accelerator workspace
-> Solutions
-> New solution
-> selects member_portfolio
-> chooses member object class
-> selects profile/documents/open-to/latest activity widgets
-> maps manual or Airtable fixture source
-> publishes dashboard release
-> creates PortalObject
-> runs primitive function
-> exposes MCP context
```

## PR 1: Split Oversized Primitive/Widget Files

- Status: closed after repair.
- Audit finding:
  - `src/components/accelerator/portfolio/widgets/shared.tsx` was 434 lines,
    over the 350-line source limit for completed files.
- Repair:
  - Split `DetailSections` into
    `src/components/accelerator/portfolio/widgets/shared-detail-sections.tsx`.
  - Kept the existing public import path by re-exporting `DetailSections` from
    `shared.tsx`.
- Size audit:
  - `shared.tsx`: 180 lines.
  - `shared-detail-sections.tsx`: 273 lines.
- Residual gap: none for this gate.

## PR 2: Solution And Portal-Builder Contracts

- Status: closed from prior implementation and re-audited.
- Evidence:
  - Operator solution design session, archetype registry, blueprint template,
    source wiring, nudge loop, primitive binding, release monitor, and output
    router contracts are covered by
    `tests/unit/accelerator-operator-production-solution-builder.test.ts`.
- Residual gap: none for this gate.

## PR 3: Accelerator Workspace UI Scaffold For Solutions

- Status: closed from prior implementation and re-audited.
- Evidence:
  - `/[tenantSlug]/dashboard/solutions` route exists.
  - Sidebar/workspace route registry includes `solutions`.
  - Static render test verifies the Solutions surface is mounted and gate rows
    are closed.
- Residual gap: none for this gate.

## PR 4: Fixture-Backed Member Portfolio Flow

- Status: closed after UI trace expansion.
- Audit finding:
  - The contracts proved `member_portfolio`, but the Solutions workspace did
    not explicitly display the first build-slice path as written.
- Repair:
  - Added a Build Slice panel showing New solution, selected
    `member_portfolio`, member object class, selected widgets, manual/Airtable
    fixture sources, release publication, PortalObject creation, primitive run,
    and MCP context exposure.
- Residual gap: none for this gate.

## PR 5: Source Event To PortalObject To Primitive Run To Projection

- Status: closed from prior implementation and re-audited.
- Evidence:
  - Focused unit tests prove source event capture before member object write,
    member readiness primitive binding, projection record, release id, and
    citation lineage.
- Residual gap: none for this gate.

## PR 6: MCP Hierarchy Resources

- Status: closed from prior implementation and re-audited.
- Evidence:
  - Real stdio MCP harness lists workflow resources/tools, reads a single portal
    hierarchy, reads a tenant portal group hierarchy, calls
    `capture_source_event`, and rejects caller-supplied packs.
  - Docker MCP validation runs that same harness inside
    `coarray-mcp-validation:local`.
- Residual gap: none for this gate.

## PR 7: Playwright Browser Journey

- Status: closed after repair.
- Audit finding:
  - No Playwright journey existed for the Solutions/member_portfolio build
    slice.
- Repair:
  - Added `tests/e2e/accelerator-solutions-build-slice.spec.ts`.
  - Added `scripts/render-accelerator-solutions-build-slice.ts` so Playwright
    tests the real rendered Solutions component without importing application
    modules through Playwright's loader.
  - Added `npm run test:e2e:accelerator-solutions`.
- Browser journey proves:
  - Operator sees the Solutions workspace build slice.
  - `member_portfolio` is selected.
  - Member object class is visible.
  - Profile, documents, open-to, and latest activity widgets are selected.
  - Manual and Airtable fixture source paths are visible.
  - Dashboard release, PortalObject creation, primitive run, and MCP context are
    visible.
  - Desktop and mobile browser viewports have no horizontal overflow.
- Residual gap: none for this gate.

## Verification

- Focused lint passed for the split widget files, Solutions data/view files,
  Playwright spec, and render script.
- Filtered typecheck for touched files returned no matching errors.
- Focused unit tests passed: 4 files, 17 tests.
- `PLAYWRIGHT_BASE_URL=http://127.0.0.1:9 npm run test:e2e:accelerator-solutions`
  passed: 1 Chromium test.
- `npm run test:accelerator:platform` passed: 28 files, 112 tests.
- Docker MCP validation passed: 1 file, 1 test inside
  `coarray-mcp-validation:local`.
- `npm audit --omit=dev --audit-level=high` reports no high or critical
  production vulnerabilities. It still reports the known 4 moderate nested
  Next/PostCSS advisories; the force fix would install `next@9.3.3`, so it was
  not applied.

## Final Overview Audit

- Status: complete.
- PR1 and PR7 were the active gaps and are now closed.
- PR2 through PR6 were already implemented from the parent plan work and passed
  re-audit through focused tests, full platform tests, and Docker MCP
  validation.
- The first real build slice is now represented in contracts, workspace UI,
  browser coverage, backend flow tests, and MCP hierarchy tests.
- No unresolved gap remains for the PR1-PR7 build-slice execution.
