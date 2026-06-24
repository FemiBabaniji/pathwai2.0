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

#### Superadmin Control Details

The Superadmin builder has two jobs: let an operator describe the app they want, and make release dangerous enough that it cannot happen accidentally. A next developer should treat the UI as a thin command surface over a set of backend invariants, not as the source of truth.

**Tenant and domain controls**

- Tenant selection determines the active `tenantSlug` and scopes every solution list, draft mutation, portal create request, and publish request.
- Demo tenant creation exists for local and demo readiness. It is useful for producing a tenant namespace with predictable settings before testing the solution builder.
- Domain verification is a readiness check, not app publication. It refreshes the tenant domain provisioning summary so the operator can see whether a branded portal URL is safe to use.
- If tenant switching behaves strangely, inspect the tenant options model first, then route context, then the backing tenant lookup. Most downstream bugs are caused by stale tenant identity, not by the publish endpoint itself.

**Solution creation controls**

- Create solution starts a `ClientPortalSolutionDraft` and immediately routes the operator into the design workspace for that draft.
- The draft owns title, slug, solution design session id, connector bindings, widget requirements, metric contracts, metadata, status, timestamps, and later `portalId`.
- Draft saves must preserve `updatedAt` because later portal and publish requests pass `expectedUpdatedAt` for concurrency protection.
- The design workspace should remain draft-oriented. Avoid letting UI-only preview state become release state unless the state is validated and persisted through the solution service.

**Design workspace controls**

- Object class chooses the app's primary runtime object, for example member/community/profile-like records.
- Widget selection determines what surfaces the generated app will expose and what shared widget sync jobs may need to be queued at publish time.
- Source setup describes how the app receives data. The current handoff most often points at Airtable-style intake, document inputs, connector bindings, or primitive-backed routes.
- Metric contracts define the release promises. They are not just decorative labels; they should be used by preflight and by later QA to prove the generated app matches the operator's intent.
- Access/member settings control who can activate or view the generated app and whether activation creates a tenant membership.

**Portal creation controls**

- Create portal is an idempotent binding step. The request includes the solution design session id as the portal create idempotency key.
- A successful create returns the updated solution with `portalId`, plus portal identity that later appears in signed publish evidence.
- Portal creation should happen before signed intent generation. If a portal is created after the signed intent, the evidence has changed and the intent should be regenerated.

**Signed publish controls**

- Prepare signed intent creates a release envelope. It captures tenant id/slug/name, operator evidence, draft identity, portal identity, connector bindings, access policy, generated app URL, release id, release hash, and expiry.
- The confirmation phrase is derived from the signed evidence. Operators are intentionally forced to copy the exact phrase so the publish action proves they reviewed the current release target.
- Publish release re-computes expected evidence, verifies the signature, verifies the phrase, checks expiry, claims the draft for publish, and only then starts provisioning.
- If publish fails, do not bypass the intent layer. Fix the evidence mismatch, stale draft, expired intent, missing portal binding, or missing publish secret.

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

#### What Gets Created When An App Is Published

Publishing through Superadmin can produce several durable artifacts, depending on environment and configured adapters:

- Updated solution draft status and release metadata.
- Tenant portal identity and generated app URL.
- Portal app package/runtime snapshot.
- Source intake plan and source mapping records.
- Member access activation jobs when the access policy requires them.
- Shared widget sync jobs for widgets that need runtime persistence.
- Primitive run records and audit records for operator traceability.
- Temporal workflow execution metadata when `TEMPORAL_ADDRESS`, namespace, and task queue are configured.
- Object-store artifacts under `ACCELERATOR_PORTAL_APP_OBJECT_STORE_DIR` for generated portal packages.

#### Temporal Boundary

Superadmin is the control plane. Temporal is the durable execution boundary. The UI should not try to perform long-running release work directly. It should ask the publish route to validate and enqueue work, then display the resulting workflow, provisioning, and app-runtime facts.

```text
publish route
  -> signed-intent verification
  -> draft claim / stale-write guard
  -> publisher preflight
  -> publisher-temporal adapter
  -> accelerator Temporal task queue
  -> portal app provisioning / state-engine writes
  -> release response with app URL and audit facts
```

Local development can run without Temporal for some paths, but the handoff target is a Temporal-backed release path. When debugging, verify the route payload first, then the signed intent evidence, then Temporal worker connectivity, then state-engine persistence.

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
- `src/lib/accelerator/solutions/client-portal/publisher-preflight.ts`
- `src/lib/accelerator/solutions/client-portal/publisher-provisioning-gate.ts`
- `src/lib/accelerator/solutions/client-portal/publisher.ts`
- `src/lib/accelerator/solutions/client-portal/publisher-finalize.ts`
- `src/lib/accelerator/solutions/client-portal/publisher-temporal.ts`
- `src/lib/accelerator/state-engine/portal-app-package.ts`
- `src/lib/accelerator/state-engine/portal-app-provisioning.ts`
- `src/lib/accelerator/state-engine/release-graph.ts`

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

#### What BFN Means In This Codebase

BFN is the Black Founders Network accelerator tenant implementation. It is both a real tenant experience and a reference product pattern for future network apps.

The BFN implementation answers questions that the Superadmin app factory is meant to generalize:

- What pages does a founder-network tenant need?
- What data source shape should founder intake normalize into?
- What widgets belong on a founder or venture portfolio?
- What directory access policy should protect member records?
- Which roles are operator roles versus member/viewer roles?
- How should public directory pages differ from authenticated workspace pages?
- How should a tenant-specific brand sit on top of shared accelerator primitives?

The important handoff point: BFN is not only a route. It is a bundle of product decisions encoded as presets, page renderers, access checks, seed scripts, design tokens, widget contracts, and data loaders.

#### BFN Preset Anatomy

The `bfn_networking` preset currently declares:

- enabled pages: `directory`, `solutions`, `fleet`, `requests`, `results`, `campaigns`, `questionnaires`, `records`, `ask`, `rollout`, and `settings`;
- theme and shell presets for the editorial accelerator workspace;
- workspace structure and widget set keys for founder portfolio editing;
- document filtering capability preset;
- BFN founder intake mapping and Airtable source mapping profiles;
- notification preset;
- standard security profile;
- directory access policy of `member_or_portal_holder`;
- BFN logo metadata and default AI highlight color;
- RBAC defaults, including platform-level Superadmin emails and operator tenant roles.

When a next developer adds a new accelerator tenant, they should first decide whether it can be expressed as another preset using the same schema. Only add custom tenant branches when the preset model cannot represent the behavior.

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

#### BFN Page And Runtime Map

The BFN surface has several route families:

- `/bfn-uoft/directory` renders the network directory, with tenant resolution, access policy checks, saved search context, founder profile hydration, and public/private render models.
- `/bfn-uoft/dashboard/*` renders operator workspace pages such as directory, fleet, campaigns, questionnaires, rollout, settings, requests, results, records, ask, and solutions.
- Founder and venture workspace pages render portfolio/editorial shells using BFN-specific view models and shared accelerator shell components.
- Demo admin routes support local/demo access paths. They must stay clearly separated from production authorization.
- Generated portal routes such as `/app/portal/[portalId]`, `/i/portal/[slug]`, and `/t/portal/[slug]` are the direction Superadmin-published apps move toward.

At render time, most BFN pages follow this pattern:

```text
tenant slug
  -> tenant record
  -> tenant vertical must be accelerator
  -> product config/preset
  -> page enabled check
  -> auth and role resolution
  -> tenant/member/portal data loaders
  -> BFN or shared accelerator component tree
```

#### BFN Data And Access Model

- Tenant identity comes from the `bfn-uoft` slug and should resolve to an accelerator vertical.
- Product config is loaded from persisted tenant config with preset fallback.
- Operator roles are owner/admin/editor style roles; they unlock dashboard surfaces.
- Directory access is more permissive than tenant-members-only because `member_or_portal_holder` allows known portal holders into the network experience.
- Demo admin access is a local/demo convenience and should never become the production authorization model.
- Founder data can come from seeded demo records, Airtable intake mappings, tenant portfolio index records, and persisted portal/member state.
- Directory rendering works from normalized directory profiles and match/search models rather than raw source rows.

#### BFN Components By Responsibility

- Product definition: preset, tenant product config, terminology, source mapping, intake mapping, capability presets.
- Access: BFN role guards, demo admin access, page role requirements, directory access policy.
- Directory: route loader, directory data hydration, result paging, match cards, filters, saved searches, drawer/detail views.
- Portfolio: founder/venture shells, widget picker, editable demo composition, view model, widget metadata.
- Operator workspace: dashboard shell, fleet, campaigns, questionnaires, rollout, settings, records, ask, requests, results.
- Seed and sync: demo founder seeding, tenant product config sync, Airtable intake automation.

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

#### Practical Product Relationship

Think of the two systems this way:

- BFN proves the product shape in code: network directory, founder profile, workspace pages, access model, data normalization, and tenant-branded experience.
- Superadmin is the emerging factory: it should let an operator create those same classes of apps for new tenants without asking an engineer to add a bespoke BFN-style branch.
- Temporal is the execution substrate: it makes app creation and primitive provisioning durable, inspectable, retryable, and auditable.
- The state engine is the runtime contract: it records packages, releases, portal instances, source events, snapshots, and access state.

If a future feature is useful for BFN and also useful for generated apps, put the core behavior into shared accelerator modules first. Then let BFN consume it as a preset/reference tenant and let Superadmin expose it as an operator control.

## Verification

Start with the handoff structural gate:

```bash
npm run handoff:verify
npm run handoff:typecheck
npm run handoff:lint
npm run handoff:smoke
```

Promotion gates:

```bash
npm run typecheck
npm run lint
npm run test:accelerator:platform
npm run test:temporal:worker
npm audit --audit-level=high
```

At this handoff point, `npm run handoff:verify`, `npm run handoff:typecheck`, `npm run handoff:lint`, and `npm run handoff:smoke` are expected to pass. Full-repo typecheck, full lint, broad tests, and audit are intentionally documented as promotion gates because the extracted snapshot still has known cross-product issues. See [docs/KNOWN_LIMITATIONS.md](./docs/KNOWN_LIMITATIONS.md).

## Handoff Documentation

Read these in order:

1. [HANDOFF.md](./HANDOFF.md): first-day checklist, env groups, warnings, and definition of done.
2. [ARCHITECTURE.md](./ARCHITECTURE.md): map of Superadmin, Temporal, primitive, BFN, and data layers.
3. [docs/HANDOFF_DEMO_SCRIPT.md](./docs/HANDOFF_DEMO_SCRIPT.md): reproducible demo path for the next developer.
4. [docs/NEXT_DEVELOPER_MAP.md](./docs/NEXT_DEVELOPER_MAP.md): which folders to touch first and which product families to avoid.
5. [docs/QUALITY_GATES.md](./docs/QUALITY_GATES.md): required green gate, promotion gates, and ownership gates.
6. [docs/RELEASE_READINESS_CHECKLIST.md](./docs/RELEASE_READINESS_CHECKLIST.md): release-candidate checklist for Superadmin, Temporal, primitives, BFN, and handoff evidence.
7. [docs/KNOWN_LIMITATIONS.md](./docs/KNOWN_LIMITATIONS.md): current blockers, validation log, and dependency/security notes.

## Current Readiness

This repo is ready for an internal developer to continue the Pathwai/BFN handoff work. It is not yet ready to claim full production handoff quality because:

- Full-repo typecheck currently fails after extraction.
- Full-repo lint currently fails after extraction.
- High/critical dependency audit is green after package-lock remediation; low/moderate audit advisories remain for review.
- Supabase-backed flows need credentials, migrated schema, and seeded tenant state.
- Temporal publish must be verified with the worker and database running together.

The intended path to 9/10 readiness is to keep the focused handoff quality gates green while cleaning up full-repo typecheck, full lint, accelerator platform tests, full Temporal worker tests, and remaining low/moderate audit findings.

## GitHub

Standalone repository:

[github.com/FemiBabaniji/pathwai-handoff](https://github.com/FemiBabaniji/pathwai-handoff)

The standalone repo intentionally excludes bulky generated Python dependency folders and large temporary immigration form artifacts from the source snapshot. They are not required for the Pathwai accelerator/BFN handoff path.
