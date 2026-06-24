# Pathwai Handoff

Pathwai Handoff is a standalone continuation package for the accelerator/BFN product line. It preserves the working surface area needed to continue Superadmin solution creation, Temporal-backed primitive execution, generated portal/network app provisioning, and the BFN founder directory experience without depending on the original CoArray checkout.

This repository is intentionally production-adjacent rather than polished-production. It contains real application code, migrations, Docker runtime wiring, Temporal workflows, primitive runtime surfaces, and tests, plus explicit handoff documentation about what is ready, what needs cleanup, and how a next developer should take ownership.

## At A Glance

| Area | Status | Notes |
| --- | --- | --- |
| Superadmin solutions | Present | Create solution drafts, review release readiness, prepare signed publish intents. |
| Temporal runtime | Present | Local Temporal server, UI, and accelerator worker are wired through Docker. |
| Primitive system | Present | Primitive runtime, registry, MCP surfaces, and superadmin inspection pages are included. |
| BFN directory | Present | Tenant routes, BFN demo config, founder directory, and workspace surfaces are included. |
| Supabase migrations | Present | Migration history is included for accelerator and related runtime tables. |
| Handoff verification | Green | `npm run handoff:verify` checks structure, docs, scripts, env shape, and key files. |
| Full static gates | Needs cleanup | Typecheck/lint currently expose extracted-snapshot issues documented in `docs/KNOWN_LIMITATIONS.md`. |

## Core Capabilities

- Build and inspect network-app/portal solution drafts from `/admin/accelerator/solutions`.
- Inspect primitive modules, runtime connections, and primitive runs from `/admin/accelerator/primitives`.
- Run Temporal-backed portal-app provisioning on the `accelerator-primitives` task queue.
- Package generated app artifacts into `ACCELERATOR_PORTAL_APP_OBJECT_STORE_DIR`.
- Render and operate BFN tenant workspace routes such as `/bfn-uoft/directory` and `/bfn-uoft/dashboard/*`.
- Seed and repair BFN demo founder data using the included scripts.

## Repository Shape

```text
src/app/admin/accelerator                 Superadmin pages
src/app/api/admin/accelerator             Superadmin APIs
src/components/dashboard/accelerator      Superadmin and workspace UI
src/components/accelerator                BFN/accelerator user-facing surfaces
src/lib/accelerator                       Runtime, state, Temporal, primitive, BFN logic
scripts/start-accelerator-temporal-worker Temporal worker entrypoint
scripts/seed-bfn-*                        BFN seed and sync helpers
supabase/migrations                       Database schema history
tests                                     Unit, API, integration, and E2E coverage
docs                                     Handoff, demo, design, and architecture notes
```

For a deeper map, read [ARCHITECTURE.md](./ARCHITECTURE.md).

## Prerequisites

- Node 22, pinned by [.nvmrc](./.nvmrc)
- npm
- Docker Desktop or compatible Docker engine
- Supabase credentials for database-backed flows
- Optional provider credentials for AI, Airtable, Discord, Resend, Composio, and MCP integrations

Recommended shell setup:

```bash
nvm use
npm ci
```

If you are not using `nvm`, use Node 22 or at least Node `>=20.19.0`.

## First Run

```bash
npm ci
cp .env.example .env.local
npm run handoff:verify
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The default environment keeps `USE_SUPABASE=false`. That is useful for structural checks and some local UI/runtime inspection. Real tenant lookup, solution persistence, BFN data, primitive runs, and signed publish flows require Supabase credentials and a migrated schema.

## Local Runtime With Temporal

Start the app, Temporal database, Temporal server, and Temporal UI:

```bash
docker compose up --build
```

Start the accelerator Temporal worker:

```bash
docker compose --profile workers up --build temporal-worker
```

Useful endpoints:

- App: [http://localhost:3000](http://localhost:3000)
- Temporal UI: [http://localhost:8233](http://localhost:8233)

Runtime defaults:

```text
TEMPORAL_ADDRESS=localhost:7233
TEMPORAL_NAMESPACE=default
TEMPORAL_TASK_QUEUE=accelerator-primitives
ACCELERATOR_PORTAL_APP_OBJECT_STORE_DIR=.data/accelerator-portal-app-artifacts
```

## Environment Modes

### Minimal Local Mode

Use this for docs, structural verification, and basic UI startup:

```text
USE_SUPABASE=false
NEXT_PUBLIC_APP_URL=http://localhost:3000
BFN_DEMO_ADMIN_DEV_BYPASS=true
```

### Database-Backed Accelerator Mode

Use this for real tenant, solution, directory, and primitive persistence:

```text
USE_SUPABASE=true
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
```

### Signed Publish Mode

Use this for Superadmin release publish through Temporal:

```text
USE_SUPABASE=true
TEMPORAL_ADDRESS=localhost:7233
TEMPORAL_NAMESPACE=default
TEMPORAL_TASK_QUEUE=accelerator-primitives
ACCELERATOR_PORTAL_APP_OBJECT_STORE_DIR=.data/accelerator-portal-app-artifacts
```

Signed production publish also requires a real platform admin identity and the publish-intent secret used by the client portal publish-intent module.

## Primary Workflows

### Superadmin Solution Builder

1. Open `/admin/accelerator/solutions`.
2. Select or create a tenant.
3. Create a solution draft.
4. Configure design, source setup, metric contracts, and release review.
5. Create or bind a portal.
6. Prepare signed publish intent.
7. Publish release through Temporal.

Key files:

- `src/components/dashboard/accelerator/solutions-builder/SuperAdminSolutionsDashboard.tsx`
- `src/components/dashboard/accelerator/solutions-builder/SolutionReleaseReviewWorkspace.tsx`
- `src/app/api/admin/accelerator/solutions/[solutionSlug]/publish/route.ts`
- `src/lib/accelerator/solutions/client-portal-service.ts`

### Primitive Runtime

1. Open `/admin/accelerator/primitives`.
2. Inspect modules and runtime connection state.
3. Execute or review primitive function runs where configured.
4. Use Temporal UI to inspect workflow execution where a primitive routes through Temporal.

Key files:

- `src/components/dashboard/accelerator/super-admin-primitives/*`
- `src/lib/accelerator/platform/super-admin-primitives.ts`
- `scripts/accelerator-block-pocket-mcp-server.ts`
- `src/lib/accelerator/orchestration/temporal/primitive-function-workflows.ts`

### BFN Directory

1. Seed or configure the `bfn-uoft` tenant.
2. Open `/bfn-uoft/directory`.
3. Inspect founder profiles, directory filters, and workspace routes.
4. Use BFN demo admin bypass locally only when explicitly intended.

Key files:

- `src/app/[tenantSlug]/directory/page.tsx`
- `src/lib/accelerator/network-directory/*`
- `src/lib/accelerator/bfn/*`
- `scripts/seed-bfn-demo-founders.ts`
- `scripts/sync-bfn-tenant-product-config.ts`

## Verification

Start with the handoff structural gate:

```bash
npm run handoff:verify
```

Promotion gates:

```bash
npm run typecheck
npm run lint
npm run test:accelerator:platform
npm run test:temporal:worker
npm audit --audit-level=high
```

At this handoff point, `npm run handoff:verify` is expected to pass. Full typecheck, lint, tests, and audit are intentionally documented as promotion gates because the extracted snapshot still has known cross-product issues. See [docs/KNOWN_LIMITATIONS.md](./docs/KNOWN_LIMITATIONS.md).

## Handoff Documentation

Read these in order:

1. [HANDOFF.md](./HANDOFF.md): first-day checklist, env groups, warnings, and definition of done.
2. [ARCHITECTURE.md](./ARCHITECTURE.md): map of Superadmin, Temporal, primitive, BFN, and data layers.
3. [docs/HANDOFF_DEMO_SCRIPT.md](./docs/HANDOFF_DEMO_SCRIPT.md): reproducible demo path for the next developer.
4. [docs/NEXT_DEVELOPER_MAP.md](./docs/NEXT_DEVELOPER_MAP.md): which folders to touch first and which product families to avoid.
5. [docs/KNOWN_LIMITATIONS.md](./docs/KNOWN_LIMITATIONS.md): current blockers, validation log, and dependency/security notes.

## Current Readiness

This repo is ready for an internal developer to continue the Pathwai/BFN handoff work. It is not yet ready to claim full production handoff quality because:

- Full-repo typecheck currently fails after extraction.
- Full-repo lint currently fails after extraction.
- Dependency audit currently reports high/critical advisories.
- Supabase-backed flows need credentials, migrated schema, and seeded tenant state.
- Temporal publish must be verified with the worker and database running together.

The intended path to 9/10 readiness is to keep `handoff:verify` green while cleaning up typecheck, lint, accelerator platform tests, Temporal worker tests, and audit findings.

## GitHub

Standalone repository:

[github.com/FemiBabaniji/pathwai-handoff](https://github.com/FemiBabaniji/pathwai-handoff)

The standalone repo intentionally excludes bulky generated Python dependency folders and large temporary immigration form artifacts from the source snapshot. They are not required for the Pathwai accelerator/BFN handoff path.
