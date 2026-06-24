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

The Superadmin solution builder is the operator-facing control plane for creating reusable accelerator apps. In this handoff, "app" means a tenant-scoped portal/network experience backed by a solution draft, a portal binding, release metadata, primitive run records, and optionally a Temporal provisioning workflow that packages durable artifacts.

1. Open `/admin/accelerator/solutions`.
2. Select or create a tenant.
3. Create a solution draft.
4. Configure design, source setup, metric contracts, and release review.
5. Create or bind a portal.
6. Prepare signed publish intent.
7. Publish release through Temporal.

#### Controls And What They Do

| Control | User-facing purpose | Backend/runtime effect |
| --- | --- | --- |
| Tenant selector | Choose which accelerator tenant owns the solution. | Passes `tenantSlug` through Superadmin route context and tenant auth checks. |
| Create demo tenant | Create a test tenant from the Superadmin surface. | Calls admin tenant APIs, adds tenant option state, and prepares a tenant namespace for solution drafts. |
| Verify domain | Confirm a custom tenant domain is ready. | Calls domain verification API and updates tenant domain readiness in the UI model. |
| Create solution | Start a new app/portal solution draft. | `POST /api/admin/accelerator/solutions` builds and persists a `ClientPortalSolutionDraft`. |
| Design workspace | Configure portal object class, widgets, source setup, questionnaire/design surfaces, and runtime copy. | Mutates solution draft state through `src/lib/accelerator/solutions/client-portal/*`. |
| Source setup | Declare expected data sources such as Airtable, documents, or connector-backed inputs. | Produces connector/source summaries used by validation and publish preflight. |
| Metric contracts | Define what the generated app must satisfy before release. | Saves solution metric contract state and feeds release readiness. |
| Create portal | Bind the solution draft to an actual tenant portal. | Calls `/portal` route, creates or claims a portal create intent, then binds the draft to `portalId`. |
| Prepare signed intent | Generate release-scoped evidence and required confirmation phrase. | Calls `/publish-intent`, builds signed evidence over tenant, operator, portal, connectors, access policy, and release metadata. |
| Publish release | Execute signed publish through the accelerator runtime. | Calls `/publish`, verifies the signed intent, claims the draft, starts Temporal provisioning, persists release/runtime outputs, and returns generated app details. |

#### Superadmin Request Flow

```text
Superadmin UI
  -> workspace page loader
  -> admin route context
  -> solution draft service
  -> validation / portal binding / publish intent
  -> Temporal client
  -> accelerator Temporal worker
  -> state engine + artifact persistence
  -> generated app / portal runtime outputs
```

The important safety feature is that production publish does not accept a loose boolean confirmation. The publish endpoint requires a signed publish intent whose evidence must match the current draft, portal, tenant, connector bindings, operator identity, access policy, and release hash. If any of that evidence drifts, publish fails before provisioning.

Key files:

- `src/components/dashboard/accelerator/solutions-builder/SuperAdminSolutionsDashboard.tsx`
- `src/components/dashboard/accelerator/solutions-builder/SolutionReleaseReviewWorkspace.tsx`
- `src/components/dashboard/accelerator/solutions-builder/SolutionReleaseProvisioning.ts`
- `src/app/api/admin/accelerator/solutions/route.ts`
- `src/app/api/admin/accelerator/solutions/[solutionSlug]/portal/route.ts`
- `src/app/api/admin/accelerator/solutions/[solutionSlug]/publish-intent/route.ts`
- `src/app/api/admin/accelerator/solutions/[solutionSlug]/publish/route.ts`
- `src/lib/accelerator/solutions/client-portal-service.ts`
- `src/lib/accelerator/solutions/client-portal/publish-intent.ts`
- `src/lib/accelerator/solutions/client-portal/publisher.ts`
- `src/lib/accelerator/solutions/client-portal/publisher-temporal.ts`

#### What To Improve Next

- Extract release-review network mutations into a controller hook/client module.
- Add component tests for disabled publish states and signed-intent confirmation matching.
- Make portal create and publish error states easier to distinguish in the UI.
- Add a fully scripted seeded demo that proves the create-draft to Temporal-publish path.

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

### In-Code Accelerator BFN System

The BFN accelerator is not just content in the database. A large part of the product behavior is encoded in TypeScript as tenant presets, widget contracts, directory renderers, RBAC rules, productization config, seed data, demo admin access, and BFN-specific runtime adapters. That in-code layer is what makes the `bfn-uoft` tenant behave like a polished accelerator workspace rather than a generic portal.

#### Main Concepts

| Concept | What it means | Where to look |
| --- | --- | --- |
| Tenant preset | Defines BFN as a specific accelerator product shape: pages, labels, widgets, source profiles, notification presets, and branding. | `src/lib/accelerator/productization/tenant-presets.ts` |
| Product config | Resolves tenant-specific behavior from database config plus preset defaults. | `src/lib/accelerator/productization/tenant-product-config.ts` |
| BFN access/RBAC | Controls demo admin, mentor/member scope, and accessible portal/member relationships. | `src/lib/accelerator/bfn/rbac.ts`, `src/lib/accelerator/bfn/demo-admin-access.ts` |
| Directory renderer | Turns tenant/member/portal state into the public/private BFN directory surface. | `src/lib/accelerator/network-directory/*` |
| Portfolio shell | Renders founder/member profiles with BFN widget layout and editable surfaces. | `src/components/accelerator/shell/*`, `src/lib/accelerator/portfolio/*` |
| Widget registry | Defines the BFN widgets and their render modules. | `src/lib/widgets/registry.ts`, `src/components/accelerator/portfolio/*` |
| Demo founders | Provides synthetic BFN founder/member data for local demos and tests. | `src/lib/accelerator/demo/bfn-demo-founders.ts`, `scripts/seed-bfn-demo-founders.ts` |
| Tenant automation | Handles Airtable tenant intake and portal provisioning support. | `src/lib/accelerator/bfn/tenant-intake-automation.ts` |

#### BFN Request Flow

```text
Route: /bfn-uoft/directory
  -> tenant slug resolution
  -> product preset/config resolution
  -> auth/RBAC and demo-admin checks
  -> tenant portfolio index / portal data
  -> directory render model
  -> BFN directory React components
```

Dashboard routes follow the same tenant/product config idea, but render operator/admin workspace pages under `/bfn-uoft/dashboard/*`. The pages are enabled by the accelerator tenant preset rather than hard-coded one-off routes for BFN.

#### Why BFN Is In Code

The BFN path is encoded in code for three reasons:

1. **Repeatability:** the same preset can seed or rehydrate a tenant consistently.
2. **Runtime safety:** RBAC, widget visibility, page availability, and source mappings are reviewed in code and covered by tests.
3. **Productization:** BFN acts as the reference implementation for generalized accelerator/network apps. The Superadmin solution builder should eventually create more BFN-like apps without adding BFN-specific forks.

#### BFN Files To Read First

- `src/lib/accelerator/productization/tenant-presets.ts`
- `src/lib/accelerator/productization/bfn-tenant-config.ts`
- `src/lib/accelerator/productization/tenant-product-config.ts`
- `src/lib/accelerator/bfn/pages.tsx`
- `src/lib/accelerator/bfn/rbac.ts`
- `src/lib/accelerator/bfn/demo-admin-access.ts`
- `src/lib/accelerator/network-directory/render-workspace-directory-page.tsx`
- `src/components/accelerator/network/BfnNetworkDirectory.tsx`
- `src/components/accelerator/shell/bfn-view-model.ts`
- `src/lib/accelerator/demo/bfn-demo-founders.ts`
- `scripts/seed-bfn-demo-founders.ts`
- `scripts/sync-bfn-tenant-product-config.ts`

#### BFN Tests To Run First

- `tests/unit/bfn-tenant-config.test.ts`
- `tests/unit/bfn-directory-access.test.ts`
- `tests/unit/bfn-network-directory-render.test.ts`
- `tests/unit/bfn-demo-founders.test.ts`
- `tests/unit/accelerator-directory-public-renderer.test.ts`
- `tests/api/bfn-uoft-smoke.test.ts`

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

### How Superadmin And BFN Connect

The long-term product idea is that Superadmin creates reusable app primitives that can reproduce BFN-like network experiences for other communities. BFN is the in-code reference implementation; Superadmin solutions are the operator tool for turning that reference architecture into configurable tenant apps.

```text
BFN in-code preset
  -> proves pages, widgets, directory, RBAC, and data model
  -> informs available Superadmin widgets/source kinds/object classes
  -> Superadmin creates solution draft
  -> signed publish creates portal app runtime
  -> Temporal packages durable app artifacts
  -> primitive/runtime records make the generated app inspectable
```

When extending the product, prefer making a concept generic in `src/lib/accelerator/productization`, `src/lib/accelerator/solutions`, or `src/lib/accelerator/state-engine` before adding another BFN-only branch. BFN-specific code should remain a reference preset and compatibility layer, not the only place new platform behavior lives.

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
