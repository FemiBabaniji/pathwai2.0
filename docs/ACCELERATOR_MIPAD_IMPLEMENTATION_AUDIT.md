# Accelerator MIPAD Implementation Audit

## Verdict

Status: **architecture proof, not production-ready client implementation**.

The MIPAD slice is valuable. It proves the right direction: contracts, source
events, PortalObjects, logical primitive runs, projections, MCP resources,
tenant/security contracts, database persistence, and a browser render harness.

But it should not be sold or operated as a live client portal yet. The current
implementation is still fixture-heavy, has unauthenticated MCP defaults, uses
tenant-wide RLS for object data, bypasses the primitive runtime when recording
MIPAD runs, and does not validate the actual Accelerator workspace UI.

## Public Client Context

Current official MIPAD pages support the chosen product scope:

- Homepage: MIPAD recognizes high achievers of African descent and lists 2026
  Global Top Editions.
- Events: Recognition Week 2026 is listed for September 23-25, 2026 in New York
  City.
- Speakers: MIPAD promotes honorees as speakers through an enquiry path.

Sources:

- https://m.mipad.org/
- https://m.mipad.org/events/
- https://m.mipad.org/speakers/

## What Is Solid

- MIPAD logic is kept in `src/lib/accelerator/mipad` as `.ts` data/runtime
  files, not custom React pages.
- All current MIPAD source files are under the 350-line cap.
- The implementation defines object classes, source kinds, dashboard block
  projections, logical primitive contracts, readiness computation, connector
  bindings, MCP resource definitions, and tenant access helpers.
- Unit tests cover the fixture flow, persistence calls, UI/data decoupling, and
  access separation.
- The implementation includes migration `179_accelerator_mipad_object_system.sql`
  with RLS enabled for new object-system tables.

## Critical Findings

### P0: MCP Resources Allow No-Context Reads

`buildMipadMcpResourcePayload` accepts optional `securityContext`, but the MCP
server registers MIPAD resources without passing one. Then
`authorizeMipadMcpResource` explicitly allows missing context with redaction
`none`.

Evidence:

- `scripts/accelerator-block-pocket-mcp-server.ts:131` calls
  `buildMipadMcpResourcePayload` with only `uri` and `variables`.
- `src/lib/accelerator/mipad/mcp.ts:63` makes `securityContext` optional.
- `src/lib/accelerator/mipad/mcp.ts:169` returns allowed when context is absent.

Impact: any MCP caller that can reach the server can request MIPAD honoree,
timeline, readiness, document, event, and speaker resources. This contradicts
the tenant-controlled security plan and the MCP policy-gated architecture.

Required repair:

- Make `securityContext` mandatory for every MIPAD MCP resource.
- Default missing context to deny, never allow.
- Add MCP harness tests for anonymous denial, wrong-tenant denial,
  cross-honoree denial, and raw document redaction.

### P0: RLS Is Tenant-Wide, Not Object-Scoped

The migration enables RLS, but select policies use `user_has_tenant_access` for
source events, portal objects, object events, and projections.

Evidence:

- `supabase/migrations/179_accelerator_mipad_object_system.sql:152`
- `supabase/migrations/179_accelerator_mipad_object_system.sql:163`
- `supabase/migrations/179_accelerator_mipad_object_system.sql:174`
- `supabase/migrations/179_accelerator_mipad_object_system.sql:185`

Impact: if honorees become tenant members, database policy can expose other
honorees in the same tenant. The TypeScript access-control helper denies
cross-honoree reads, but the database does not enforce the same relationship
boundary.

Required repair:

- Add object relationship tables or claims for `portal_object` access.
- Split workspace operator policies from portal member policies.
- Add live RLS tests: honoree A cannot read honoree B object, source event,
  projection, document row, or MCP projection.

### P1: Primitive Runs Are Recorded, Not Executed

MIPAD builds logical primitive run records and then upserts them into
`accelerator_primitive_runs`. It does not call the shared primitive runtime.

Evidence:

- `src/lib/accelerator/mipad/runtime.ts:281` constructs
  `accelerator.mipad.primitive_run` records directly.
- `src/lib/accelerator/mipad/runtime.ts:300` hard-codes policy as allowed.
- `src/lib/accelerator/mipad/database.ts:207` upserts primitive run rows.

Impact: the proof has lineage-shaped records, but it does not prove runtime
policy evaluation, runtime idempotency, run-store behavior, workflow binding, or
failure handling for the actual MIPAD path.

Required repair:

- Route MIPAD primitive execution through `runAcceleratorPrimitive`.
- Store logical `mipad.*` function id as metadata on the runtime primitive run.
- Add tests where policy denial, idempotency replay, and primitive failure are
  visible in projections and management state.

### P1: Fixed IDs Make The Slice Single-Instance

Core IDs are hard-coded: tenant id, portal id, solution id, and release id.
The solution release table also uses `id TEXT PRIMARY KEY`.

Evidence:

- `src/lib/accelerator/mipad/contracts.ts:3`
- `src/lib/accelerator/mipad/contracts.ts:7`
- `src/lib/accelerator/mipad/contracts.ts:8`
- `src/lib/accelerator/mipad/contracts.ts:10`
- `supabase/migrations/179_accelerator_mipad_object_system.sql:5`

Impact: this is acceptable for a fixture proof, but unsafe for production
releases, multiple environments, repeated provisioning, rollback history, or a
second client following the same pattern.

Required repair:

- Generate release ids from tenant, portal, blueprint version, and manifest hash.
- Make release uniqueness composite by tenant/portal/release or use generated
  UUID ids with release hash columns.
- Keep stable slugs as lookup metadata, not primary identity.

### P1: Connector Readiness Overstates Live Readiness

Default connector bindings mark fixture/manual/native portal sources as
connected, and Airtable is forced to fixture mode by default.

Evidence:

- `src/lib/accelerator/mipad/external-connectors.ts:92`
- `src/lib/accelerator/mipad/external-connectors.ts:101`
- `src/lib/accelerator/mipad/external-connectors.ts:121`

Impact: `assertMipadExternalConnectorsReady` can pass without live Airtable,
forms, document upload, event RSVP, or speaker enquiry wiring.

Required repair:

- Separate `fixture_ready`, `operator_ready`, and `production_connected`.
- Require secret references for live Airtable/API/OAuth sources.
- Add per-source ingestion tests that create source events from real connector
  payload shapes.

### P1: Browser Test Does Not Exercise The App

The e2e test renders generated HTML with `page.setContent`. It does not open a
Next route, authenticate, load tenant state, or exercise workspace UI.

Evidence:

- `tests/e2e/accelerator-mipad-first-client.spec.ts:4`
- `tests/e2e/accelerator-mipad-first-client.spec.ts:14`

Impact: the browser harness is useful for layout smoke, but it does not prove
the operator can create/open a MIPAD solution in the Accelerator workspace.

Required repair:

- Add a real workspace route or feature-flagged solution detail route.
- Test owner/admin login, MIPAD solution view, honoree preview, connector state,
  nudge state, MCP status, and denied member cross-object access.

### P2: MIPAD Scope Is Missing Important Official Flows

The source kinds only include manual, CSV, Airtable, portal form, upload, and
portal activity. The official surface also implies nomination, speaker enquiry,
and Recognition Week registration/travel readiness.

Evidence:

- `src/lib/accelerator/mipad/contracts.ts:30`
- Official homepage links to nomination.
- Official speakers page has a speaker enquiry path.
- Official events page lists Recognition Week 2026.

Impact: current source coverage is enough for an MVP fixture, but not enough for
the first client operating model.

Required repair:

- Add `nomination_form`, `speaker_enquiry`, and `event_rsvp` source adapters.
- Add object relationships for nomination, speaker profile, event, sponsor, and
  document assets.
- Add MCP resources and readiness fields for those flows.

### P2: Workspace Path Is Not Tenant-Resolved

The portal uses a hard-coded workspace path without tenant slug interpolation.

Evidence:

- `src/lib/accelerator/mipad/runtime.ts:131`

Impact: management state may point operators to a route that does not exist or
does not match the current tenant route structure.

Required repair:

- Build workspace paths with the tenant slug and current Accelerator route
  registry.
- Add a route existence/static registry test.

## Production Repair Order

1. Lock MCP down: missing security context must deny.
2. Add object-scoped RLS for honoree/member portal access.
3. Route MIPAD primitive runs through the shared runtime.
4. Replace fixed release identity with generated release records.
5. Split connector readiness into fixture/operator/live production states.
6. Add a real Accelerator workspace route for MIPAD solution inspection.
7. Add nomination, speaker enquiry, and event RSVP/travel source events.
8. Add live-ish ingestion fixtures for each source.
9. Add Playwright auth/tenant/member/operator flows.
10. Add migration dry-run and RLS tests to the MIPAD gate.

## Acceptance Bar

MIPAD becomes production-ready when:

- anonymous MCP requests are denied;
- member MCP requests can only read their own honoree object;
- raw document context is redacted unless policy and MFA allow it;
- honoree members cannot read other honorees through SQL, API, UI, or MCP;
- primitive runs are generated by the shared runtime;
- source connectors prove real payload ingestion;
- the operator can manage the MIPAD solution inside the Accelerator workspace;
- tests cover auth, RLS, runtime, MCP, browser, and migration behavior.
