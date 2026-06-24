# ACCELERATOR_MIPAD_FIRST_CLIENT_IMPLEMENTATION_PLAN Execution

Date: 2026-05-16

## Gate 1: Reusable MiPad Contracts

Engineer criticism: A MiPad proof that only creates a custom page would not prove Accelerator can build a reusable client portal system.

Repair: Added a pure data/contracts package under `src/lib/accelerator/mipad` with `mipad_honoree_portfolio`, `honoree_member`, required MiPad primitive names, dashboard block contracts, external connector contracts, and MCP resource definitions. Extended the shared object-system object classes for honoree/event/document/sponsor object types.

Re-audit: Closed. MiPad dashboard blocks declare projection channels and `ownsCanonicalData: false`; no custom MiPad component or app route exists.

## Gate 2: Database-Backed Tenant And Portal Creation

Engineer criticism: A static fixture tenant is too weak; a real system must create tenant and portal records, then hang the object flow off database identity.

Repair: Added `provisionMipadTenantDatabaseFlow`, which calls the existing tenant provisioner, creates an `engagements` portal row, then persists solution release, connector bindings, source events, PortalObjects, object events, primitive runs, object projections, and projection statuses. Added migration `179_accelerator_mipad_object_system.sql` for durable object-system tables and RLS policies.

Re-audit: Closed. Unit tests assert `tenants`, `engagements`, solution release, source events, PortalObjects, primitive runs, and projections are written with the same tenant and portal IDs.

## Gate 3: External Source Connectivity

Engineer criticism: “External things” cannot mean live secrets in code or a vague Airtable mention.

Repair: Added explicit connector bindings for Airtable, CSV, manual, portal form, portal upload, and portal activity. Live credential modes use `secret_ref_only`; fixture/manual/native portal modes are connected without secrets. Every connector routes through `accelerator.source.capture`.

Re-audit: Closed. Tests require all six connector bindings to be connected before the flow is considered production-ready.

## Gate 4: Object, Primitive, Projection Flow

Engineer criticism: A dashboard block must not mutate canonical fields; source events and primitive runs need lineage, idempotency, cache tags, and policy records.

Repair: Built honoree source events, `honoree_member` PortalObjects, object events, all required `mipad.*` logical primitive runs, release-scoped widget/MCP/vector/block-pocket projections, and readiness computation with missing-context output.

Re-audit: Closed. Tests assert source events precede objects, primitive runs are idempotent/policy/cache tagged, and every projection is scoped to `mipad_release_2026_001`.

## Gate 5: MCP Hierarchy

Engineer criticism: MCP cannot be a side fixture; it needs server-loaded hierarchy that reads tenant/portal/release/object context.

Repair: Added MiPad MCP resources to the block-pocket MCP server:
- `mcp://accelerator/mipad/solution/honoree-portfolio`
- `mcp://accelerator/mipad/honorees/{honoreeId}`
- `mcp://accelerator/mipad/honorees/{honoreeId}/timeline`
- `mcp://accelerator/mipad/honorees/{honoreeId}/readiness`
- `mcp://accelerator/mipad/honorees/{honoreeId}/documents`
- `mcp://accelerator/mipad/events/recognition-week-2026`
- `mcp://accelerator/mipad/speaker-bureau/{honoreeId}`

Re-audit: Closed. Local and Docker MCP harnesses read MiPad resources and assert server-loaded context, permission class, source/primitive/projection lineage, and release metadata.

## Gate 6: Access Separation

Engineer criticism: Member entry, operator app access, and super-tenant administration were too easy to blur.

Repair: Added `access-control.ts` with explicit decisions for:
- member portal entry: own portal and own honoree only; no operator/super-tenant surfaces.
- tenant operator: same-tenant operator workspace/MCP only; owner/admin/editor write, viewer read-only.
- super tenant: provisioning and cross-tenant audit; tenant data-plane mutations require a break-glass reason.

Re-audit: Closed. Tests deny member infrastructure management, deny cross-honoree member reads, deny operator use of member entry, deny viewer rollback, and require super-tenant break-glass for tenant data-plane actions.

## Gate 7: UI/Data Decoupling

Engineer criticism: Portal UI must be decoupled from data logic; otherwise MiPad becomes a one-off.

Repair: Kept MiPad under `src/lib/accelerator/mipad` as `.ts` files only. The browser proof is a render harness for validation, not a production MiPad page. Added a unit gate that scans MiPad libs for React/component imports and scans `src/components` plus `src/app` for custom MiPad UI hooks.

Re-audit: Closed. No MiPad component/app route exists; all MiPad files are under 350 lines.

## Verification

- `npm test -- tests/unit/accelerator-mipad-first-client.test.ts`: passed, 4 tests.
- `npm test -- tests/unit/block-pocket-mcp-server-harness.test.ts`: passed.
- `npm run test:accelerator:platform`: passed, 29 files / 116 tests.
- `PLAYWRIGHT_BASE_URL=http://127.0.0.1:9 npm run test:e2e:accelerator-mipad`: passed.
- `npm run ci:migration-dry-run`: passed; migration 179 applied.
- `docker build -t coarray-mcp-validation:local ...`: passed.
- `docker run --rm coarray-mcp-validation:local`: passed.
- `npm run typecheck`: still exits 2 from pre-existing `.next/dev` generated type issues and unrelated component type errors; filtered scan found no MiPad/access/MCP/migration/package errors after the final fix.

## Final General Audit

Status: closed for this implementation slice.

Remaining non-MiPad risk: repository-wide typecheck is not clean because of unrelated generated Next types and existing component errors. The MiPad slice itself has focused test, lint, platform, MCP, Docker, migration, browser, and filtered typecheck coverage.
