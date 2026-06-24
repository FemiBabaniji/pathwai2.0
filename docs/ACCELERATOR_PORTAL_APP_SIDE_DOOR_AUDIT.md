# Accelerator Portal App Side-Door Audit

Date: 2026-05-17  
Scope: real Superadmin Solutions publish flow, generated portal app runtime, Temporal provisioning, package artifact, member access, and shared widget sync.

## Verdict

The current system has a real operator publish route, real state-engine records, real Temporal workflow definitions, and real generated-app entrypoint work. It is still not production-clean because several paths can make the app look created without proving the full chain:

`operator publish -> Temporal workflow -> state-engine app runtime -> zip/object-store artifact -> member access activation -> shared widget sync -> user-facing app URL`

Every side door below either bypasses part of that chain, lets fake data masquerade as live data, or lets a development/test path sit too close to the production mental model.

## Side Doors

### 0. Data Sources Could Be Auto-Generated And Treated As Real

File: `src/lib/accelerator/solutions/client-portal-service.ts`  
File: `src/lib/accelerator/solutions/source-intake-contracts.ts`  
File: `src/lib/accelerator/platform/super-admin-solutions-ui-model.ts`  
File: `src/components/dashboard/accelerator/portal-builder/PortalWidgetLibraryRail.tsx`  
File: `src/lib/accelerator/workspace-pages/solution-release-model.ts`

Severity: critical  
Action: convert  
Status after pass: converted with one remaining live-event proof blocker

The solution draft builder silently fell back to `["manual"]`, and generated connector bindings could appear connected for manual sources without operator proof. The portal builder rail also used labels like `Airtable fixture` and `Manual fixture`.

Why this is a side door: data source wiring is the heart of the app. If the system can invent a manual source and call it connected, publish can create an app that is only a shell.

Fix applied in this pass:
- no implicit source kind fallback for new solution drafts
- generated connector bindings now default to `needs_credentials`, including manual sources
- production publish calls `source.bindings.live` and refuses unconfigured/generated connector metadata
- publish response now returns `dataSources` with mapping, connector, auth mode, state, and credential/source refs
- release UI displays returned data-source state
- builder rail no longer says fixture
- every solution draft now carries a `accelerator.solution.source_intake_plan` generated from portal-builder widget data contracts
- source intake is expressed as the same questionnaire primitive language as the questionnaire builder: a string/token stream of `request` blocks and `request_field` blocks, not a one-off form blob
- every source mapping must have a request-block intake contract, mapped object fields, widget data requirements, and a source-event instantiation requirement
- release readiness now blocks on `Widget data contracts mapped` and `Source intake questionnaire`
- publish refuses source mappings that are not consumed by widget contracts, lack an intake request block, bypass `accelerator.source.capture`, or lack explicit source provenance

Residual blocker: this now proves connector configuration, intake contract coverage, and widget consumption, but it still does not prove that a recent source-event payload was submitted and persisted into the app data plane. Production publish should require a recent successful `accelerator.source.capture` event or health check per required source mapping before it can call the app data plane live.

### 1. Publish Route Uses Local Harness Instantiation

File: `src/app/api/admin/accelerator/solutions/[solutionSlug]/publish/route.ts`  
File: `src/lib/accelerator/solutions/client-portal-service.ts`

Severity: critical  
Action: convert
Status after pass: production publish converted, local harness remains

The previous real `Publish release v1` API called `publishClientPortalSolutionDraft`, and that service called `instantiateTenantPortalAppForLocalHarnessOnly`. This bypassed the Temporal portal-app provisioning workflow, package promotion, durable member access activation, and shared-widget sync output.

Why this is a side door: the UI can say the solution is instantiated even when no Temporal app provisioning run produced the app.

Fix applied in this pass: the admin and tenant publish routes now call `publishClientPortalSolutionDraftWithTemporalProvisioning`, wait for the Temporal workflow result, and return app URL, artifact, member access, shared sync, and negation audit summaries.

Residual blocker: `publishClientPortalSolutionDraft` and `instantiateTenantPortalAppForLocalHarnessOnly` still exist for tests/local harnesses. They must stay quarantined and must not be imported by production routes.

### 2. `createTenantPortalApp` Starts Temporal But Does Not Return App Outputs

File: `src/lib/accelerator/app-runtime/create-app.ts`

Severity: high  
Action: convert

`createTenantPortalApp` is the correct conceptual entrypoint, but it only starts the Temporal workflow and returns the start handle. It does not wait for or return the provisioned portal runtime, artifact, member access state, or sync state.

Why this is a side door: callers can claim they used Temporal even though all they have is a workflow id.

Required fix: add a publish/provision service that executes or starts-and-awaits `accelerator.workflow.portal_app_provisioning` and normalizes the completed workflow result into the publish API response.

### 3. In-Memory Object Store Is The Default Artifact Store

File: `src/lib/accelerator/orchestration/temporal/portal-app-activities.ts`  
File: `src/lib/accelerator/app-runtime/archive-promotion.ts`

Severity: critical  
Action: gate
Status after pass: gated for DB-backed portal app activity

The portal app activity factory defaults to `createInMemoryTenantPortalAppObjectStore`. Even with a DB-backed state engine, the zip bytes can be promoted to memory unless the worker passes a real object store.

Why this is a side door: the DB can contain an artifact row with a `memory://` URI, which is not a durable app artifact.

Fix applied in this pass: DB-backed activity creation now requires `ACCELERATOR_PORTAL_APP_OBJECT_STORE_DIR`; compose mounts `portal_app_artifacts`.

Residual blocker: filesystem object-store is durable enough for Docker proof, not enough for production binary promotion. External object-store promotion and signed artifact download URLs are still required.

### 4. Temporal Activities Fall Back To In-Memory State Store

File: `src/lib/accelerator/orchestration/temporal/portal-app-activities.ts`  
File: `src/lib/accelerator/orchestration/temporal/source-event-activities.ts`

Severity: high  
Action: gate

When no DB is supplied, Temporal activity factories create in-memory state-engine stores.

Why this is a side door: a workflow can appear to complete without producing durable tenant runtime state.

Required fix: production worker creation must fail if DB configuration is missing. In-memory stores should be test-only injection, not a default in runtime paths.

### 5. Generated App Entrypoint Uses Admin DB Directly

File: `src/app/app/portal/[portalId]/page.tsx`

Severity: high  
Action: convert

The generated app page uses `getDemoAdminClient()` and then resolves member access in app code. That is useful for proving the flow, but it bypasses normal tenant DB scoping patterns and makes the member app depend on service-role access from a public page.

Why this is a side door: public runtime reads can become admin reads with application-level filtering instead of DB/RLS-enforced isolation.

Required fix: use a tenant-scoped runtime boundary and RLS-backed access queries for generated apps. Admin DB should only be used in worker/admin server contexts.

### 6. Dev Superadmin Factory Route Can Produce A Convincing App Without Production Writes

File: `src/app/dev/accelerator-superadmin-app-factory/page.tsx`  
File: `src/app/api/dev/accelerator/superadmin-app-factory/route.ts`  
File: `src/lib/accelerator/platform/super-admin-portal-app-test-route.ts`

Severity: critical  
Action: kill or quarantine

The dev route builds a tenant, solution, Temporal plan, app package, member access jobs, and shared widget sync jobs entirely through an in-memory dry run.

Why this is a side door: it looks like the app factory works while bypassing the real tenant table, solution table, publish route, Temporal worker, durable object store, and member auth/session path.

Required fix: keep this behind dev-only tests or remove the UI route. It must never be used as proof that the real Superadmin publish flow works.

### 7. Real Superadmin UI Still Has “Create Demo Tenant”

File: `src/components/dashboard/accelerator/solutions-builder/SuperAdminSolutionsDashboard.tsx`  
File: `src/components/dashboard/accelerator/solutions-builder/CreateSolutionDialog.tsx`  
File: `src/app/api/admin/accelerator/tenants/route.ts`

Severity: medium  
Action: rename or convert

The real Superadmin flow exposes `createDemoTenant` language and an endpoint backed by `createDemoAcceleratorTenant`.

Why this is a side door: operators are supposed to create real tenants for real portal apps, but the UI teaches them this is a demo action.

Required fix: rename and harden this as real tenant creation, or move demo tenant creation out of the production operator route.

### 8. Development Platform Admin Bypass Grants Real Superadmin Access On `lvh.me`

File: `src/lib/platform-admin.ts`  
File: `src/lib/platform-admin-dev-bypass.ts`

Severity: high  
Action: gate

Local `lvh.me` can resolve a synthetic platform admin without real auth unless disabled by env.

Why this is a side door: it is appropriate for local development, but it can hide missing auth, membership, and platform-admin table setup in the flow being tested.

Required fix: every production proof must be run with the bypass disabled and a real platform admin identity.

### 9. Dev Platform Admin Writes `updatedBy` As Null

File: `src/lib/accelerator/solutions/admin-route-helpers.ts`

Severity: medium  
Action: gate

`resolvePlatformAdminWriteUserId` returns `null` for the synthetic `coarray_dev_super_admin` provider.

Why this is a side door: audit trails can be missing on exactly the publish path we need to prove.

Required fix: require a real actor id for publish in non-test environments and mark dev bypass writes explicitly in metadata when allowed locally.

### 10. Member Access Activation Can Be “Production Ready” With Partial Skips

File: `src/lib/accelerator/app-runtime/member-access-activation.ts`

Severity: high  
Action: harden
Status after pass: tightened, still needs UI detail

`productionReady` is true when there are no failed jobs and at least one job completed. Skipped invite/membership/relationship jobs do not necessarily fail readiness.

Why this is a side door: a portal can report activation success while selected members with non-UUID target ids still have skipped membership/relationship jobs.

Fix applied in this pass: readiness now requires invite completion or membership plus relationship tuple completion, and no failed jobs.

Residual blocker: publish UI currently summarizes member access counts. It should show per-selected-user job results before calling member access production-ready.

### 11. Access Policy Allows Tenant Admin Bypass

File: `src/lib/accelerator/app-runtime/member-access-activation.ts`
File: `src/lib/accelerator/platform/super-admin-portal-app-test-route.ts`

Severity: medium  
Action: keep but expose

Generated app sessions allow tenant admins through when `allowTenantAdmins` is true.

Why this is a side door: admins can verify the app while real selected members cannot.

Required fix: publish UI must show separate admin access status and selected-member access status.

### 12. Shared Widget Sync Is Queued, Not Processed

File: `src/lib/accelerator/orchestration/temporal/portal-app-activities.ts`  
File: `src/lib/accelerator/app-runtime/shared-widget-sync.ts`

Severity: high  
Action: convert

The current workflow persists shared widget sync jobs and returns a sync result, but there is no downstream processor shown here that applies those jobs across portal projections.

Why this is a side door: the publish response can say sync jobs exist, while shared announcements/resources may not actually propagate.

Required fix: add worker activity or background processor that consumes `accelerator_shared_widget_sync_jobs`, writes completion/failure, and surfaces per-widget sync status.

### 13. Negation Audit Still Declares Known Production Blockers

File: `src/lib/accelerator/state-engine/portal-app-package.ts`

Severity: critical  
Action: obey

The built-in negation audit still flags `rollback_not_modeled`, `no_real_temporal_integration_gate`, and `subblock_health_missing`.

Why this is a side door: if the publish UI ignores this audit, it can present a release as complete while the runtime itself says it is not production-ready.

Required fix: publish response and UI must display this audit and block or clearly degrade production readiness.

## Kill / Gate / Convert Summary

Kill or quarantine:
- `/dev/accelerator-superadmin-app-factory`
- `/api/dev/accelerator/superadmin-app-factory`
- any use of the dry-run factory as acceptance proof

Gate:
- development platform admin bypass
- in-memory state-engine store defaults
- in-memory object store defaults
- null actor ids from dev superadmin provider

Convert:
- publish route from local harness to Temporal provisioning
- `createTenantPortalApp` from start-only to completed result service
- generated app entrypoint from admin DB read to tenant-scoped runtime access
- demo tenant route language and behavior to real tenant creation
- member access readiness from “some completed” to per-user required completion
- shared widget sync from queued records to executed sync processor

## Acceptance Rule For The Next Implementation

`Publish release v1` is only allowed to report “app created” when the response includes all of these:

- `temporal.workflowId`
- `temporal.runId`
- `portalInstance.portalInstanceId`
- `generatedAppUrl`
- `dataSources[*].connectionState === "connected"`
- `dataSources[*]` must include explicit source/credential/manual provenance, not generated defaults
- `packageArtifact.objectStoreKey`
- `packageArtifact.archiveSha256`
- `memberAccess.productionReady`
- per-selected-user access job results
- `sharedWidgetSync.persistedCounts`
- per-widget sync job status
- `negationAudit.productionReady` or explicit degraded reason

Anything less is still a side door.
