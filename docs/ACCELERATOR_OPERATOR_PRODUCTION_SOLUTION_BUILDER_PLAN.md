# Accelerator Operator Production Solution Builder Plan

## Purpose

This plan follows:

- `ACCELERATOR_FULL_TECH_STACK_INTRODUCTION_PLAN.md`
- `ACCELERATOR_WIDGET_TO_SOFTR_PORTAL_BUILDER_PLAN.md`
- `ACCELERATOR_CLIENT_PORTAL_DESIGN_INGESTION_FLOW_STRATEGY.md`

The goal is to reach production level where an operator can build real client
solutions inside the Accelerator workspace UI. The operator should be able to
turn a client/member problem into a live portal dashboard with ingestion,
nudges, documents, primitive backend functions, AI/MCP outputs, monitoring, and
repeatable templates.

```text
client problem
  -> operator solution design
  -> portal blueprint
  -> source mappings
  -> primitive functions
  -> published dashboard
  -> client/member activity
  -> AI/MCP/external outputs
  -> monitored production solution
```

## Production Definition

Production level means the operator can safely create a solution from a
blueprint, choose client/member object classes, configure dashboard blocks, map
ingestion sources, define nudges, bind primitives, preview, publish, invite
users, monitor health, route AI/MCP outputs, and clone the result into a
reusable template without an engineer editing code for each client.

The operator does not get arbitrary backend code execution. The operator gets a
curated builder over versioned primitives.

## Workspace Placement

Everything lives inside the Accelerator workspace UI:

```text
Accelerator workspace
  -> Solutions
  -> Blueprints
  -> Portal Builder
  -> Source Wiring
  -> Nudge Studio
  -> AI/MCP Outputs
  -> Release Center
  -> Operations Monitor
```

Client/member dashboards are launched from the workspace and remain connected to
operator review, source event history, object projection status, and primitive
run logs.

The builder must use the same styling, shell, UI primitives, and structured
elements as the current Accelerator workspace. Reuse existing workspace
navigation, table/filter/search controls, widget chrome, drawers, cards,
status markers, tabs, review queues, and action menus rather than introducing a
separate builder visual system.

## Operator Flow

```text
intake problem -> choose archetype -> select portal mode -> choose object model
  -> select blocks -> wire sources -> configure nudges/documents
  -> bind primitive functions -> configure AI/MCP outputs
  -> preview -> publish -> invite -> monitor -> clone template
```

## Solution Archetypes

| Archetype | Use case | Portal mode |
| --- | --- | --- |
| `sales_room` | Convert prospect, founder, applicant, sponsor, or client. | `sales_room` |
| `client_delivery_room` | Run an active services relationship. | `delivery` |
| `member_portfolio` | Keep member profile, documents, open-to signals, and requests current. | `portfolio_space` |
| `onboarding_room` | Collect setup context, forms, documents, and approvals. | `onboarding` |
| `network_match_room` | Manage profiles, matching, intros, and follow-up context. | `member_dashboard` |
| `document_collection_room` | Ask for, track, classify, and index required documents. | `onboarding` |

Each archetype becomes a blueprint family, not one-off client code.

## Builder Modules

### 1. Solution Intake

Captures audience, relationship stage, business goal, required context,
required documents, source systems, AI/external consumers, privacy constraints,
and success metrics. Output: `solution_design_session`.

### 2. Portal Builder

Lets the operator choose blocks from the widget-derived builder catalog:
summary, profile, next steps, required documents, update request,
questionnaire, resources, proposal, documents, matches, activity feed,
AI summary, and notifications. Output: `portal_blueprint`.

### 3. Source Wiring

Maps Airtable, Tally, CSV, webhook/API, manual edit, portal form, document
upload, Slack/Discord/email, and portal activity into source events and portal
objects. Output: `portal_source_mappings`.

### 4. Nudge Studio

Defines requests such as upload missing document, update stale profile, answer
questionnaire, confirm stage change, review resource, book time, provide
evidence, and respond to match request. Output: `portal_nudge_rules`.

### 5. Function Binding Studio

Binds approved primitives such as compute readiness, detect missing documents,
prepare next nudge, extract document evidence, refresh AI context, update
pipeline stage, match member/mentor, and publish reviewed update. Output:
`portal_function_bindings`.

### 6. AI/MCP Output Router

Configures governed output to MCP resources/tools, vector retrieval, operator
ask, external assistants, CRM/webhooks, reports, exports, and notifications.
Output: `portal_external_output_routes`.

### 7. Release Center

Publishes `portal_dashboard_release` with blueprint hash, widget projection
version, object schema version, source mapping hash, primitive release id, MCP
schema version, visibility policy, and rollback pointer.

### 8. Operations Monitor

Shows source events, primitive runs, nudge completion, document processing,
projection freshness, MCP freshness, vector status, policy denials, failed jobs,
and replay controls. Output: operator action queue and support diagnostics.

## Production Data Flow

```text
dashboard interaction
  -> source event
  -> object identity resolver
  -> PortalObject update
  -> primitive function run
  -> workflow/block ledger
  -> projection effects
  -> UI dashboard
  -> MCP/vector/records/external route
```

No production dashboard block writes canonical data directly.

## Required Contracts

```text
solution_design_sessions
solution_archetypes
solution_blueprint_templates
portal_dashboard_releases
portal_source_mappings
portal_nudge_rules
portal_required_inputs
portal_function_bindings
portal_external_output_routes
operator_solution_runbooks
operator_solution_monitors
```

These connect to:

```text
source_events
portal_objects
portal_object_events
primitive_runs
workflow_runs
workflow_block_runs
projection_statuses
```

## Build Sequence

### Phase 1: Production Scaffold

- Add `solution_design_session` contract.
- Add solution archetype registry.
- Add workspace route plan for `Solutions`.
- Add static gates that no solution config bypasses primitives.

Exit gate: an operator can save a design session without rendering a dashboard.

### Phase 2: Blueprint Builder

- Create default blueprint templates for sales room, member portfolio,
  onboarding room, delivery room, and document collection room.
- Derive blocks from widget projection contracts.
- Store block configuration as blueprint data.

Exit gate: a blueprint can be previewed from stored configuration.

### Phase 3: Source Wiring

- Add source mapping UI and contracts.
- Start with Airtable, portal form, document upload, and manual edit.
- Require source event creation before object mutation.

Exit gate: an Airtable row or portal form creates a `PortalObject`.

### Phase 4: Nudge And Document Loops

- Add nudge rules and document request rules.
- Connect them to notifications and portal tasks.
- Completion creates source events and primitive runs.

Exit gate: a missing document nudge can be sent, completed, and indexed.

### Phase 5: Primitive Function Binding

- Expose approved primitive functions to operators.
- Bind functions to blocks, source events, and nudge completions.
- Add review gates for client-visible or high-impact writes.

Exit gate: an operator can configure a function without backend code changes.

### Phase 6: AI/MCP Output Routing

- Add MCP resources for solution, portal, object, nudge, document, and
  projection status.
- Add output routes to vector retrieval, ask surface, webhook/CRM, and reports.
- Add freshness warnings.

Exit gate: external AI can read governed client/member context with citations.

### Phase 7: Release And Monitor

- Add publish, rollback, and clone-template flow.
- Add production health monitor.
- Add replay controls for failed source events, primitive runs, and projections.

Exit gate: a live client solution can be operated without code edits.

## First Production Slice

```text
operator creates member_portfolio solution
  -> selects member object class
  -> uses profile, documents, open-to, requests, latest activity blocks
  -> maps Airtable founder/member row
  -> configures stale profile and missing document nudges
  -> binds compute_readiness and refresh_ai_context functions
  -> publishes dashboard release
  -> invites member
  -> member uploads document and updates open-to signals
  -> source events update PortalObject
  -> vector and MCP resources refresh
  -> operator sees health and freshness in workspace
```

## Acceptance Gates

- Operator can build a solution inside Accelerator workspace UI.
- No client solution requires new custom React or backend code.
- Every dashboard block is backed by projection and primitive contracts.
- Every ingestion path creates source events before object mutation.
- Every nudge and document request has lifecycle state.
- Every AI/MCP output is policy-gated, release-aware, and citation-ready.
- Every release has preview, publish, rollback, and clone-template paths.
- Every production failure is visible in the operations monitor.
- Every generated source or code file stays under 350 lines.
