# Accelerator UI Workflow Backend MCP Validation Plan

## Purpose

This plan follows:

- `ACCELERATOR_FULL_TECH_STACK_INTRODUCTION_PLAN.md`
- `ACCELERATOR_WIDGET_TO_SOFTR_PORTAL_BUILDER_PLAN.md`
- `ACCELERATOR_CLIENT_PORTAL_DESIGN_INGESTION_FLOW_STRATEGY.md`
- `ACCELERATOR_OPERATOR_PRODUCTION_SOLUTION_BUILDER_PLAN.md`

The goal is to implement and validate the production workflow where an operator
creates a client/member portal inside the Accelerator workspace UI, wires
ingestion points, publishes the dashboard, confirms primitive and Temporal data
flow, and verifies that MCP captures context in a structured hierarchy.

```text
workspace UI
  -> solution design session
  -> portal blueprint release
  -> source event ingestion
  -> PortalObject update
  -> primitive run
  -> Temporal/workflow block run
  -> projections
  -> MCP hierarchy
  -> browser + backend validation
```

## Non-Negotiable Constraints

- The UI lives inside the current Accelerator workspace shell.
- Styling, tables, filter tabs, search bars, drawers, cards, action menus, tabs,
  review queues, and widget chrome reuse existing Accelerator UI primitives.
- No detached builder product, alternate visual system, or one-off page shell.
- No dashboard block writes canonical data directly.
- No source, nudge, upload, primitive, workflow, vector, or MCP path bypasses
  the runtime contracts from the parent plans.
- Every source/code file created or completed stays under 350 lines.

## UI Workflow To Build

Add an Accelerator workspace route family:

```text
Solutions
  -> New solution
  -> Blueprint
  -> Builder
  -> Sources
  -> Nudges
  -> Functions
  -> AI/MCP Outputs
  -> Preview
  -> Release
  -> Monitor
```

The first production slice should be `member_portfolio`.

```text
operator opens Solutions
  -> creates member_portfolio solution
  -> selects member object class
  -> selects profile, documents, open-to, requests, latest activity blocks
  -> maps Airtable or manual fixture source
  -> configures stale profile and missing document nudges
  -> binds compute_readiness and refresh_ai_context primitives
  -> previews as operator and member
  -> publishes dashboard release
  -> invites member or opens member portal
  -> member updates context or uploads document
  -> operator sees freshness, primitive runs, and MCP context status
```

## Backend Flow To Prove

```text
portal_design_session.created
  -> portal_blueprint.drafted
  -> portal_dashboard_release.published
  -> source_event.accepted
  -> accelerator.source.normalize
  -> accelerator.object.resolve_identity
  -> PortalObject instantiated or patched
  -> accelerator.function.execute
  -> Temporal/workflow block run recorded
  -> projection_statuses updated
  -> MCP resource hierarchy refreshed
```

The first backend proof can use the existing workflow store before a full
Temporal worker is live. Once Temporal is enabled, the same test should assert
Temporal workflow identity, idempotency keys, signals, queries, timers, and
failure records.

## MCP Hierarchy To Capture

MCP must expose server-loaded resources, not caller-supplied packs.

Required hierarchy:

```text
community / tenant
  -> solution
  -> portal
  -> dashboard release
  -> PortalObject: member or client
  -> source event
  -> primitive run
  -> workflow block run
  -> projection status
  -> block pocket / document chunk / vector row
```

MCP resources:

```text
accelerator://solutions/{solutionId}
accelerator://portals/{portalId}/dashboard
accelerator://objects/member/{objectId}
accelerator://objects/{objectId}/timeline
accelerator://objects/{objectId}/documents
accelerator://objects/{objectId}/nudges
accelerator://source-events/{sourceEventId}
accelerator://primitive-runs/{runId}
accelerator://workflow-runs/{workflowRunId}
accelerator://projection-status/{portalId}
```

MCP tools:

```text
create_solution_from_blueprint
publish_portal_dashboard_release
capture_source_event
request_missing_context
request_document_upload
apply_reviewed_object_update
inspect_solution_freshness
route_external_ai_context
```

Every tool must route through primitive runtime, policy, release scope, and
structured audit logging.

## Browser Validation

Use Playwright and, for manual verification after significant UI changes, the
Codex Browser plugin against the local dev server.

Required browser scenarios:

1. Workspace opens `Solutions` within the existing Accelerator shell.
2. New solution flow uses existing table/filter/search/action primitives.
3. Operator creates `member_portfolio` from a blueprint.
4. Builder renders selected widgets using current widget chrome.
5. Source wiring step maps Airtable/manual fixture fields.
6. Nudge step configures missing document and stale profile nudges.
7. Function step binds approved primitives only.
8. Preview switches between operator and member views.
9. Publish creates a release and shows release/freshness metadata.
10. Member portal update/upload creates visible operator monitor state.
11. Monitor shows source event, primitive run, workflow run, projection, and MCP
    freshness without visual overflow on desktop and mobile.

Browser checks:

- no text overlap at desktop and mobile breakpoints
- no standalone builder shell
- no cards inside cards for page sections
- table and filter controls match current workspace primitives
- every action has visible pending, success, and failure states

## Backend Test Matrix

Unit and contract tests:

```text
portal-builder contracts
solution archetype registry
source mapping schemas
PortalObject identity resolution
primitive action binding
nudge lifecycle
dashboard release manifest
projection status writer
MCP resource hierarchy
Temporal/workflow identity and idempotency
static gate: no UI imports in data modules
static gate: no over-350-line files
```

Integration tests:

```text
source event -> PortalObject -> primitive run -> projection status
document upload -> source event -> workflow block -> MCP document resource
nudge request -> completion -> source event -> object patch
release publish -> cache tags -> workspace refresh
MCP tool call -> primitive runtime -> policy decision -> audit log
```

Existing tests to extend:

```text
tests/unit/accelerator-primitive-runtime.test.ts
tests/unit/accelerator-temporal-orchestration.test.ts
tests/unit/accelerator-platform-static-gates.test.ts
tests/unit/accelerator-widget-projection-contracts.test.ts
tests/unit/block-pocket-mcp-server-harness.test.ts
tests/unit/block-pocket-index.test.ts
tests/e2e/accelerator-preview-smoke.spec.ts
tests/e2e/accelerator-founder-journey-release.spec.ts
```

## Data Assertions

After the end-to-end flow, assert:

- one solution design session exists
- one dashboard release exists and references primitive/widget/object/MCP schema
- every source input has a source event with hash and occurred/accepted time
- every object mutation has source event, primitive run, policy, release, and
  head hash
- every workflow block has input hash, output hash, parent, status, and time
- every projection has freshness status
- every MCP resource includes release id, policy/redaction mode, and lineage
- every vector/document/block-pocket result cites a source event or document
  chunk

## Runtime And Cache Assertions

- Primitive run creates started/succeeded/failed records.
- Idempotency rejects same key with different input hash.
- Temporal retry identity is stable for same logical input.
- Cache tags include tenant, portal, actor class, policy, release, and runtime
  family.
- Raw and redacted resources never share cache keys.
- Failed projections create visible stale or failed monitor states.

## Implementation Order

1. Add solution UI route scaffold in Accelerator workspace.
2. Add portal-builder and solution contracts.
3. Add fixture-backed `member_portfolio` blueprint.
4. Add source mapping fixture and source event writer.
5. Add PortalObject fixture store and identity resolver.
6. Bind two primitives: `compute_readiness`, `refresh_ai_context`.
7. Add dashboard release manifest and projection status writer.
8. Add object-aware MCP resources and hierarchy tests.
9. Add Playwright journey for create -> preview -> publish -> update/upload.
10. Add monitor view for primitive/workflow/projection/MCP freshness.

## Acceptance Gates

- Operator can create, preview, publish, and monitor a portal from the workspace
  UI.
- Browser tests prove the flow works in current Accelerator styling on desktop
  and mobile.
- Backend tests prove source events, PortalObjects, primitive runs, workflow
  blocks, projections, cache tags, and MCP hierarchy.
- MCP captures context in a structured lineage from tenant to source event to
  primitive/workflow/projection.
- Temporal or workflow orchestration proves idempotent retries and failure
  recording.
- No generated or completed source file exceeds 350 lines.
