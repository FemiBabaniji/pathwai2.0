# Accelerator Portal App File Structure Negation Audit

Status date: 2026-05-17

Scope: how easy it is for the next engineer to understand the portal app
runtime, add their own app, and reason about Temporal provisioning, hierarchy,
shared widgets, member login, and package generation.

## Verdict

This codebase can now express a generic portal app runtime, but it is not yet a
pleasant or obvious system for a new engineer to extend. The runtime idea is
stronger than the file structure around it.

The worst developer-experience failure is that "create your own app" is not a
single path. It is a hunt across `state-engine`, `portal-builder`,
`portfolio`, `solutions`, `solutions-builder`, `orchestration/temporal`, tests,
and Supabase migrations. That means the implementation is still primarily
understandable to the engineer who just wrote it. That is not scalable.

If a new engineer had to create a tenant app tomorrow, they would need to infer:

- which files define widget identity versus render contract versus app contract
- which files create a portal app runtime versus merely preview one
- which registry is authoritative
- which path is local/direct and which path is production/Temporal
- which MIPAD names are examples and which names are accidental dependencies
- which database fields make the app login-able versus just serialized
- which tests prove the contract and which tests are only UI smoke tests

That is too much hidden structure.

## Execution Loop

Status date: 2026-05-17

The first remediation pass executed the smallest structural gates that give the
next engineer a front door without pretending the deeper reorganization is
finished.

### Gate 1: App Runtime Front Door

- Status: executed.
- Work: added `src/lib/accelerator/app-runtime`.
- Files:
  - `src/lib/accelerator/app-runtime/README.md`
  - `src/lib/accelerator/app-runtime/contracts.ts`
  - `src/lib/accelerator/app-runtime/create-app.ts`
  - `src/lib/accelerator/app-runtime/index.ts`
- Result: new app authors can start from `createTenantPortalApp` for Temporal
  orchestration and `instantiateTenantPortalAppForLocalHarnessOnly` for explicit
  unit/local harnesses.
- Test loop: `npm run test -- tests/unit/accelerator-portal-builder-instantiation.test.ts tests/unit/accelerator-client-portal-solution-service.test.ts`
  passed.

### Gate 2: Widget Platform Registry Facade

- Status: executed.
- Work: added `src/lib/accelerator/widget-platform`.
- Files:
  - `src/lib/accelerator/widget-platform/README.md`
  - `src/lib/accelerator/widget-platform/registry.ts`
  - `src/lib/accelerator/widget-platform/index.ts`
- Result: app authors can call one registry facade that joins widget app
  manifests, projection contracts, and portal-builder blocks.
- Test loop: `npm run test -- tests/unit/accelerator-widget-projection-contracts.test.ts tests/unit/accelerator-portal-builder.test.ts`
  passed.

### Gate 3: Create-Your-Own-App Tutorial Test

- Status: executed.
- Work: added `tests/unit/accelerator-create-your-own-app.test.ts`.
- Result: the test reads like the app-author journey: assert registry health,
  choose widgets, publish a blueprint, start Temporal, instantiate a local
  harness, build the package manifest, and inspect the negation audit.
- Test loop: `npm run test -- tests/unit/accelerator-create-your-own-app.test.ts`
  passed.

### Gate 4: Direct Instantiation Import Guard

- Status: executed.
- Work: renamed the direct path to
  `publishAndInstantiatePortalRuntimeForLocalHarnessOnly`, kept the old name as
  a deprecated compatibility wrapper, and moved the client-portal service onto
  the explicit app-runtime local harness facade.
- Result: a static test now scans `src` and fails if production code imports the
  deprecated direct shortcut again.
- Test loop: `npm run test -- tests/unit/accelerator-create-your-own-app.test.ts`
  passed.

### Residual Negation

This pass improves discoverability; it does not make the system fully clean.
The deeper blockers remain:

- generic widget definitions still physically live under `portfolio`
- the package is still a logical manifest, not a stored zip/artifact
- member invite/session issuance is still not a first-class provisioning lane
- shared-widget sync is still not backed by a durable outbox table
- MIPAD example code is still not physically moved under an example namespace
- operator UI still has shadow registries that should be collapsed behind the
  widget-platform facade

## Actual Implementation Loop

Status date: 2026-05-17

The second pass turned the facade into a real app-runtime implementation path.

### Gate 5: App Definition API

- Status: executed.
- Work: added `src/lib/accelerator/app-runtime/definition.ts`.
- Result: app authors can now call `defineTenantPortalApp` with tenant,
  solution, portal kind, portal id, object class, source kinds, and widget IDs.
  The function selects widget-platform entries, validates object-class support,
  builds the blueprint, creates source mappings, and creates function bindings.
- Negation result: this removes hand-built tutorial blueprint code, but the
  implementation still depends on existing portal-builder and portfolio-era
  widget metadata.
- Test loop: `npm run test -- tests/unit/accelerator-create-your-own-app.test.ts`
  passed.

### Gate 6: Runtime Bundle Artifact

- Status: executed.
- Work: added `src/lib/accelerator/app-runtime/package-artifact.ts`.
- Result: package generation now emits concrete JSON runtime bundle files:
  `app.runtime.json`, `app.hierarchy.json`, `app.login-policy.json`,
  `app.shared-widgets.json`, `app.release-graph.json`, and
  `app.member-setup.json`, each with a stable content hash and bundle hash.
- Negation result: this is still not a persisted zip/object-store artifact, so
  storage truthfully remains `artifact_store_pending`.
- Test loop: `npm run test -- tests/unit/accelerator-create-your-own-app.test.ts`
  passed.

### Gate 7: Member Access And Shared Widget Work Plans

- Status: executed.
- Work:
  - added `src/lib/accelerator/app-runtime/member-access.ts`
  - added `src/lib/accelerator/app-runtime/shared-widget-sync.ts`
- Result: app-runtime now emits explicit pending work for invite jobs,
  membership jobs, relationship tuples, and shared-widget sync jobs with
  idempotency keys.
- Negation result: these are concrete plans, not yet durable DB-backed Temporal
  activities. The plans intentionally report `productionReady: false`.
- Test loop: `npm run test -- tests/unit/accelerator-create-your-own-app.test.ts`
  passed.

### Gate 8: App Runtime Owns Creation

- Status: executed.
- Work: rewired `src/lib/accelerator/app-runtime/create-app.ts` so
  `createTenantPortalApp` owns blueprint publishing and starts
  `startAcceleratorPortalAppProvisioningTemporalWorkflow` directly. Local
  harness instantiation now publishes and calls `instantiatePortalSolution`
  directly from app-runtime.
- Result: app-runtime is no longer a thin facade over
  `portal-builder/instantiation.ts`. The portal-builder functions remain as
  compatibility wrappers.
- Negation result: production still needs durable member-access and
  shared-widget-sync activities inside the Temporal worker.
- Test loop: `npm run test -- tests/unit/accelerator-create-your-own-app.test.ts tests/unit/accelerator-portal-builder-instantiation.test.ts tests/unit/accelerator-client-portal-solution-service.test.ts`
  passed.

## Measured Sprawl

Relevant app-runtime work is currently spread across these areas:

- `src/lib/accelerator/state-engine`: 16 files, 2539 lines
- `src/lib/accelerator/portal-builder`: 12 files, 2014 lines
- `src/lib/accelerator/orchestration/temporal`: 13 files, 2278 lines
- `src/lib/accelerator/portfolio`: 119 files, 15143 lines
- `src/lib/accelerator/solutions`: 4 files, 1600 lines
- `src/components/dashboard/accelerator/solutions-builder`: 28 files, 5453 lines
- `src/components/dashboard/accelerator/portal-builder`: 10 files, 602 lines

The numbers are not automatically bad. The problem is that the ownership model
is not visible. A new app developer cannot tell which directory is the app SDK,
which directory is legacy portfolio runtime, which directory is operator UI,
and which directory is durable production orchestration.

## Current Mental Path For Creating An App

Today, a competent engineer likely has to touch or inspect this chain:

1. Define or update widget app metadata in
   `src/lib/accelerator/portfolio/widget-app-manifest.ts`.
2. Check widget schemas and render contracts through
   `src/lib/accelerator/portfolio/schema.ts`,
   `schema-render.ts`, `widget-definitions.ts`, and
   `widget-projection-contracts.ts`.
3. Register or reuse portal-builder blocks in
   `src/lib/accelerator/portal-builder/blocks.ts`.
4. Ensure block runtime language exists in
   `src/lib/accelerator/portal-builder/block-runtime-language.ts`.
5. Publish a blueprint in `src/lib/accelerator/portal-builder/runtime.ts`.
6. Instantiate a runtime in
   `src/lib/accelerator/state-engine/portal-instantiation.ts`.
7. Verify hierarchy, shared widgets, login policy, and member setup in
   `src/lib/accelerator/state-engine/contracts.ts`.
8. Start Temporal through
   `src/lib/accelerator/portal-builder/instantiation.ts` and
   `src/lib/accelerator/orchestration/temporal/client.ts`.
9. Add or inspect activities in
   `src/lib/accelerator/orchestration/temporal/portal-app-activities.ts`.
10. Validate workflow sequencing in
    `src/lib/accelerator/orchestration/temporal/workflows.ts`.
11. Persist/read runtime in
    `src/lib/accelerator/state-engine/supabase-store.ts` and
    `supabase-store-mappers.ts`.
12. Update SQL in
    `supabase/migrations/182_accelerator_state_engine_runtime.sql`.
13. Update operator UI under
    `src/components/dashboard/accelerator/solutions-builder`.
14. Find the correct test among
    `accelerator-widget-projection-contracts`,
    `accelerator-portal-builder`,
    `accelerator-state-engine`,
    `accelerator-temporal-orchestration`,
    `accelerator-temporal-worker-contracts`,
    `accelerator-client-portal-solution-service`,
    and `accelerator-operator-solution-workspace-ui`.

That is not an app SDK. That is archaeology.

## Blocking Weaknesses

### 1. No Obvious App Runtime Boundary

The runtime concept is split between:

- `state-engine/contracts.ts`
- `state-engine/portal-instantiation.ts`
- `state-engine/portal-app-package.ts`
- `state-engine/portal-app-provisioning.ts`
- `portal-builder/instantiation.ts`
- `orchestration/temporal/*`
- `portfolio/widget-app-manifest.ts`

This makes the system hard to teach. The next engineer should be able to open
one folder named something like `app-runtime` and understand the contract. They
cannot.

Required fix: create a first-class app-runtime module:

```text
src/lib/accelerator/app-runtime/
  README.md
  define-app.ts
  contracts.ts
  package.ts
  hierarchy.ts
  shared-widgets.ts
  provisioning.ts
  temporal.ts
  adapters/supabase.ts
  examples/basic-member-app.ts
```

The existing files can remain as compatibility wrappers, but the next app
author should not start in `portfolio`.

### 2. `portfolio` Is Carrying Generic Widget Platform Responsibility

`src/lib/accelerator/portfolio` reads like a founder/member portfolio feature,
but it now owns generic widget app manifests and projection contracts. That is
a naming trap.

The next engineer will reasonably ask: "Why do I add an insurance claims app,
events app, or sponsor portal widget under portfolio?"

Required fix: extract generic widget platform contracts to:

```text
src/lib/accelerator/widget-platform/
  app-manifest.ts
  projection-contracts.ts
  definitions/
  registry.ts
```

Keep `portfolio` as one consumer or compatibility namespace, not as the generic
platform.

### 3. The Registry Story Is Too Diffuse

There are multiple registry-like files:

- `portfolio/widget-app-manifest.ts`
- `portfolio/widget-definitions.ts`
- `portfolio/widget-system/registry.ts`
- `portal-builder/blocks.ts`
- `components/.../SolutionDesignPortalWidgetRegistry.ts`
- `components/.../SolutionDesignMipadMemberWidgetDefinitions.ts`

This creates a real risk that a widget appears in one surface but not another.
The code may pass unit tests while the operator UI fails to expose the app, or
the app runtime exposes a block that the preview renderer cannot understand.

Required fix: one canonical registry should produce:

- widget app manifest
- projection contract
- portal-builder block option
- operator design palette item
- runtime render adapter key
- test fixture

No hand-maintained shadow registry should be allowed without a static gate.

### 4. MIPAD Is Still Too Easy To Mistake For Core

The user intent is clear: MIPAD is an example. The repository still contains
MIPAD-specific names in active discovery paths:

- `src/lib/accelerator/mipad`
- `SolutionDesignMipadMemberWidgetDefinitions.ts`
- `acceleratorWorkflowMipadPortalObject`
- tests like `accelerator-mipad-*`

Some of this can remain for compatibility, but the next engineer needs a
bright line between generic platform and example app. Right now the line is
understood by context, not encoded by structure.

Required fix: move MIPAD-specific material under:

```text
src/lib/accelerator/examples/mipad/
src/components/dashboard/accelerator/examples/mipad/
tests/examples/accelerator-mipad/
```

or mark every MIPAD compatibility export with a deprecation comment and expose
generic replacements beside it.

### 5. Temporal Is Present, But Not Discoverable As The Production Path

There are two paths:

- direct/local: `publishAndInstantiatePortalRuntime`
- orchestration: `publishAndStartPortalRuntimeProvisioningWorkflow`

The direct path is useful, but dangerous. A new engineer may use it because it
is simpler and accidentally bypass package visibility, workflow history, retry,
and production audit output.

Required fix: rename the direct path so the danger is impossible to miss:

```ts
publishAndInstantiatePortalRuntimeForLocalHarnessOnly
```

Then make the production app creation entrypoint live under the proposed
`app-runtime` module as:

```ts
createTenantPortalApp(...)
```

That function should always start Temporal unless explicitly passed a test
harness.

### 6. The "Zip That Expands To A Working App" Is Still Only A Manifest

`portal-app-package.ts` correctly admits this with
`archiveKind: "logical_zip_manifest"`. That honesty is good, but from a next
engineer perspective the name "package" can still mislead. There is no artifact
writer, checksum, physical archive, install command, local preview boot, or
rollback pointer.

Required fix: add an explicit package lifecycle:

```text
draft_manifest -> rendered_artifact -> stored_artifact -> installable_release -> active_release
```

and store:

- artifact URI
- sha256 checksum
- build log
- created by workflow run
- install target
- rollback parent
- required environment variables

Until then, the package is a useful contract, not a portable app.

### 7. Login Is A Declared Policy, Not A Complete Member Access System

The runtime declares `registered_member_portal`, `selected_users`,
`relationship_tuples`, and member setup steps. But the files do not yet make it
obvious where invite creation, membership creation, session issuance, and RLS
enforcement happen.

This is severe because the app can look provisioned while selected users still
cannot actually log in.

Required fix: create a visible auth/member provisioning lane:

```text
src/lib/accelerator/app-runtime/member-access/
  invitations.ts
  memberships.ts
  relationship-tuples.ts
  rls-policy.ts
  temporal-activities.ts
```

Temporal app provisioning should not be considered complete until this lane
runs and emits audit rows.

### 8. Shared Widgets Are Conceptually Right But Operationally Thin

Shared synced widgets are currently a policy and activity result. They are not
yet a durable outbox with per-tenant, per-release, per-widget, per-audience,
per-portal idempotency keys.

This makes the file structure deceptively clean: the app runtime says shared
widgets exist, but the operational machinery is not visible as a first-class
module.

Required fix:

```text
src/lib/accelerator/app-runtime/shared-widget-sync/
  contracts.ts
  outbox.ts
  projector.ts
  audience.ts
  temporal-activities.ts
```

and a migration for durable sync jobs.

### 9. Tests Prove Behavior, But They Do Not Teach The System

The tests are valuable, but a next engineer has to know which test represents
which layer. The test names are implementation-centric rather than journey-
centric.

Required fix: add one golden-path test file:

```text
tests/unit/accelerator-create-your-own-app.test.ts
```

It should read like a tutorial:

1. define app
2. register widgets
3. publish blueprint
4. start Temporal provisioning
5. inspect package manifest
6. inspect hierarchy
7. inspect shared widget jobs
8. inspect member access policy

If this test is hard to write, the API is not good enough.

### 10. There Is No App Author README

There are many docs, but not the one a new engineer needs:

```text
docs/ACCELERATOR_CREATE_A_PORTAL_APP.md
```

It should include:

- the single entrypoint for app creation
- the file ownership map
- what to edit for a new widget
- how to declare shared synced widgets
- how to declare request-based widgets
- how to wire data contracts
- how to run the app locally
- how to run Temporal locally
- how to know if the output is production-ready

Without that, the code is institutional memory wearing TypeScript syntax.

## File Organization Target

Recommended end-state:

```text
src/lib/accelerator/
  app-runtime/
    README.md
    define-app.ts
    contracts.ts
    create-app.ts
    hierarchy.ts
    package.ts
    provisioning.ts
    member-access/
    shared-widget-sync/
    temporal/
    adapters/
    examples/

  widget-platform/
    app-manifest.ts
    projection-contracts.ts
    registry.ts
    definitions/
    render-adapters/

  portal-builder/
    blueprints.ts
    layout.ts
    operator-draft.ts
    compatibility.ts

  state-engine/
    object-lifecycle.ts
    source-event-ingestion.ts
    projection-outbox.ts
    release-graph.ts
    store.ts
    supabase-store.ts

  examples/
    mipad/
```

Principle: app authors should live in `app-runtime` and `widget-platform`.
They should not need to understand internal state-engine persistence or legacy
portfolio modules to create a working app.

## Required Static Gates

Add static tests that fail when structure regresses:

- `app-runtime` must expose a single public `createTenantPortalApp` entrypoint.
- No new generic widget manifest may be added under `portfolio`.
- Every widget in the canonical registry must produce a portal-builder block.
- Every portal-builder block must resolve to a widget app manifest.
- Every app manifest must declare compact, sidebar, and workspace surfaces.
- Every shared widget must declare audience filtering and sync semantics.
- No example-specific package name, including MIPAD, may be imported by generic
  runtime modules.
- Direct local instantiation may only be imported by tests or local harnesses.
- App package build must produce either a physical artifact or an explicit
  `productionReady: false` audit.

## Suggested First Refactor

Do not start by moving every file. Start by making the next engineer's path
obvious:

1. Add `src/lib/accelerator/app-runtime/README.md`.
2. Add `src/lib/accelerator/app-runtime/create-app.ts` as a facade over the
   current portal-builder, state-engine, and Temporal functions.
3. Add `src/lib/accelerator/widget-platform/registry.ts` as the canonical
   registry facade over existing portfolio files.
4. Add `tests/unit/accelerator-create-your-own-app.test.ts`.
5. Mark `publishAndInstantiatePortalRuntime` as local-harness-only in name or
   documentation.
6. Move MIPAD-only definitions behind an example namespace.

This gives the next engineer a stable front door before doing the deeper
physical reorganization.

## Bottom Line

The runtime is heading in the right direction, but the code layout still tells
the story of how the system evolved, not how the next engineer should use it.
That is the central scaling problem.

The next engineer should not need to reverse-engineer seven directories to
create one portal app. Until there is a first-class `app-runtime` facade, a
canonical widget registry, a create-your-own-app tutorial test, and a physical
package/artifact path, the system is not yet easy to understand or safe to
extend at scale.

## Execution Loop 2: Durability Pass

### Gadget: Runtime Bundle Artifact

Status: improved, still needs external object-store promotion.

What changed:

- Added durable `accelerator_portal_app_artifacts` storage.
- Added app-runtime record builder for deterministic artifact IDs and object
  store keys.
- Added Temporal persistence through `persist_portal_app_durable_outputs`.

Negation:

- This now survives worker replay and DB inspection.
- It is still a JSON runtime bundle record, not a binary zip upload to Supabase
  Storage/S3 with retention policies.
- The next production hardening pass should move `objectStoreKey` from a
  deterministic locator to a verified external object write with checksum read
  back.

### Gadget: Member Access

Status: no longer just a plan.

What changed:

- Added durable `accelerator_portal_member_access_jobs` storage.
- Added replay-safe invite, membership, and relationship tuple job records.
- Added per-job idempotency keys.

Negation:

- This closes the biggest "member can log in" facade gap.
- The jobs are persisted, but the execution workers that consume the invite,
  tenant membership, and relationship tuple rows still need end-to-end
  acceptance tests against real auth/RLS.

### Gadget: Shared Widget Sync

Status: no longer just a workflow return value.

What changed:

- Added durable `accelerator_shared_widget_sync_jobs` storage.
- Added per-widget, per-instance, per-release idempotency.
- Added Docker-verified Temporal worker contracts for this path.

Negation:

- Shared announcements/resources can now be requeued from the DB after worker
  failure.
- The sync consumer still needs a dead-letter strategy, operator replay UI, and
  freshness alarms per shared widget instance.

### Verification

- Focused local suite: 9 files, 46 tests passing.
- Docker Compose worker profile renders successfully.
- Docker built `coarray-temporal-worker:latest`.
- Docker ran Temporal orchestration and worker contract tests inside the worker
  image: 2 files, 13 tests passing.

## Execution Loop 3: ZIP/Object-Store Promotion Pass

### Gadget: Binary App Archive

Status: materially improved.

What changed:

- Added deterministic ZIP archive generation for tenant portal app packages.
- Added an archive manifest that maps logical runtime files to emitted,
  content-addressed paths, following the same production shape as webpack-style
  output manifests.
- Added object-store promotion metadata: bucket, key, URI, media type, byte
  length, SHA-256, promoted timestamp, and rollback pointer.
- Added a Temporal activity boundary:
  `promote_portal_app_archive_to_object_store`.

Negation:

- The app package now has a real binary artifact path instead of only a DB JSON
  record.
- The default test store is still in-memory; production must inject Supabase
  Storage, S3, or another external object-store adapter.
- The generated ZIP is a runtime bundle, not a fully compiled Next standalone
  deployment. It proves package portability, not hosting readiness.
- Rollback metadata exists, but there is still no active release-channel state
  machine that atomically flips a tenant from one archive to another.

### Gadget: Webpack-Inspired Artifact Semantics

Status: useful reference imported, not a bundler clone.

What changed:

- Runtime files are emitted under hash-bearing paths so unchanged files retain
  stable names.
- `manifest.json` becomes the install map from logical app files to emitted
  archive files.
- The DB artifact row stores the content address and object-store pointer, not
  the binary payload.

Negation:

- There is no JavaScript module graph, chunk splitting, tree-shaking, or loader
  pipeline here.
- That is intentional for now: these portal apps are contract/runtime bundles,
  not compiled frontend bundles.
- If the portal app eventually generates deployable React/Next code, this layer
  should hand off to a real bundler instead of growing a homemade compiler.
