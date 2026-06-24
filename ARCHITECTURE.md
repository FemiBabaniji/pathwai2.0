# Pathwai Architecture Map

This map covers the handoff-critical surfaces, not every legacy product family in the repository.

## System Shape

```mermaid
flowchart LR
  Admin["Superadmin UI"] --> Routes["Next.js admin APIs"]
  Routes --> Drafts["Solution drafts"]
  Routes --> Intent["Signed publish intent"]
  Intent --> Temporal["Temporal client"]
  Temporal --> Worker["Accelerator Temporal worker"]
  Worker --> State["State engine + Supabase"]
  Worker --> Artifacts["Portal-app artifact store"]
  State --> Directory["BFN directory/runtime pages"]
  State --> Primitives["Primitive run records"]
```

## Frontend Surfaces

Superadmin solutions:

- `src/app/admin/accelerator/solutions/page.tsx`
- `src/app/admin/accelerator/solutions/[solutionSlug]/page.tsx`
- `src/components/dashboard/accelerator/solutions-builder/*`
- `src/components/dashboard/accelerator/workspace-pages/AcceleratorSolutionsWorkspacePageView.tsx`

Superadmin primitives:

- `src/app/admin/accelerator/primitives/page.tsx`
- `src/components/dashboard/accelerator/super-admin-primitives/*`
- `src/lib/accelerator/platform/super-admin-primitives.ts`

BFN directory and workspace:

- `src/app/[tenantSlug]/directory/page.tsx`
- `src/app/[tenantSlug]/dashboard/(accelerator-workspace)/*`
- `src/lib/accelerator/network-directory/*`
- `src/lib/accelerator/bfn/*`

## Backend/API Surfaces

Superadmin solution routes:

- `src/app/api/admin/accelerator/solutions/route.ts`
- `src/app/api/admin/accelerator/solutions/[solutionSlug]/route.ts`
- `src/app/api/admin/accelerator/solutions/[solutionSlug]/portal/route.ts`
- `src/app/api/admin/accelerator/solutions/[solutionSlug]/publish-intent/route.ts`
- `src/app/api/admin/accelerator/solutions/[solutionSlug]/publish/route.ts`
- `src/app/api/admin/accelerator/solutions/[solutionSlug]/validate/route.ts`

Runtime and primitive APIs:

- `src/app/api/admin/accelerator/primitives/*`
- `src/app/api/accelerator/solutions/*`
- `src/app/api/accelerator/network-directory/*`

## Temporal Runtime

Worker entrypoint:

- `scripts/start-accelerator-temporal-worker.ts`

Worker factory:

- `src/lib/accelerator/orchestration/temporal/worker.ts`

Workflow and activity layer:

- `src/lib/accelerator/orchestration/temporal/workflows.ts`
- `src/lib/accelerator/orchestration/temporal/portal-app-workflow-model.ts`
- `src/lib/accelerator/orchestration/temporal/portal-app-activities.ts`
- `src/lib/accelerator/orchestration/temporal/portal-app-durable-output-activities.ts`
- `src/lib/accelerator/orchestration/temporal/primitive-function-workflows.ts`
- `src/lib/accelerator/orchestration/temporal/primitive-function-activities.ts`

Local infrastructure:

- `compose.yml`
- `Dockerfile`

## Data And Migrations

Supabase migrations live in `supabase/migrations`. Handoff-critical migration groups include:

- Accelerator tenant and template foundations: `104_*` through `126_*`
- Productization and BFN tenant intake: `125_*`, `176_*`
- Primitive runtime and state engine: `177_*`, `178_*`, `182_*`, `190_*`, `211_*`
- Solution builder and publish state: `183_*`, `184_*`, `185_*`, `186_*`, `197_*`, `198_*`

## Testing Map

Primary commands:

- `npm run handoff:verify`
- `npm run typecheck`
- `npm run lint`
- `npm run test:accelerator:platform`
- `npm run test:temporal:worker`
- `npm run test:e2e:accelerator-solutions`

Important test areas:

- `tests/unit/accelerator-*.test.ts`
- `tests/api/admin-accelerator-solutions.route.test.ts`
- `tests/api/accelerator-solutions.route.test.ts`
- `tests/integration/accelerator-temporal-worker.test.ts`
- `tests/integration/accelerator-control-primitives-temporal.test.ts`
- `tests/e2e/accelerator-solutions-build-slice.spec.ts`

## Ownership Guidance

When continuing Pathwai work, start in this order:

1. `HANDOFF.md`
2. `docs/HANDOFF_DEMO_SCRIPT.md`
3. `src/components/dashboard/accelerator/solutions-builder`
4. `src/lib/accelerator/solutions`
5. `src/lib/accelerator/orchestration/temporal`
6. `src/lib/accelerator/network-directory`

Avoid broad edits to hospitality and immigration modules unless tests show the handoff path depends on them.
