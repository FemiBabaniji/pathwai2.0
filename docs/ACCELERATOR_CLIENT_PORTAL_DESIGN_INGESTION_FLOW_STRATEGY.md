# Accelerator Client Portal Design And Ingestion Flow Strategy

## Purpose

This strategy follows:

- `ACCELERATOR_FULL_TECH_STACK_INTRODUCTION_PLAN.md`
- `ACCELERATOR_PORTAL_OBJECT_ORCHESTRATION_NEXT_STEPS.md`
- `ACCELERATOR_WIDGET_TO_SOFTR_PORTAL_BUILDER_PLAN.md`

The goal is to define the operating flow after the Softr-style builder exists:
a tenant designs a member/client portal, publishes it as a dashboard and sales
room, invites people into it, nudges them for updates and documents, and pushes
every response into the AI/MCP/data architecture through primitive contracts.

This flow lives inside the Accelerator workspace UI. The builder, preview,
dashboard management, invitations, nudges, document requests, review queues, and
AI/MCP projection controls should be surfaced as Accelerator workspace screens,
not as a detached product or separate admin console.

```text
portal design session
  -> blueprint release
  -> client/member dashboard
  -> nudges, document requests, update requests
  -> source events
  -> PortalObject updates
  -> primitive business functions
  -> AI/MCP/vector/records/external outputs
```

## Research Anchors

- Dock client portals collect surveys, files, feedback, reports, and engagement
  signals in a shared customer workspace: https://www.dock.us/solutions/client-portal
- Dock sales portals act as shareable deal rooms that can later become
  onboarding hubs: https://www.dock.us/solutions/sales-portal
- Softr client portals use dynamic blocks, Airtable-backed filters, forms,
  roles, and visibility rules: https://docs.softr.io/how-to-guides/how-to-create-a-client-portal
- Softr block visibility gates blocks by user group, device, and custom rules:
  https://docs.softr.io/user-groups-and-permissions/block-visibility
- Retool workflows provide triggers, resources, custom logic, deploys, and
  block-level logs: https://retool.com/workflows
- MCP tools perform actions and MCP resources expose context:
  https://modelcontextprotocol.io/docs/learn/architecture

## Product Thesis

The portal is not a static page. It is the client/member dashboard where the
relationship runs.

For a new client or member, the system should create:

- a portal blueprint release
- a `PortalObject` classed as `client` or `member`
- dashboard blocks selected from the widget catalog
- source mappings for connected data tools
- nudge rules for missing or stale context
- primitive function bindings for business logic
- MCP/vector outputs for external AI use

The portal behaves like a sales room when the relationship is pre-close, and as
a delivery/member dashboard once the relationship is active. The same object and
primitive substrate should power both modes.

For BFN-style member portals, the dashboard is also a portfolio space: a living
profile, venture context, open-to signals, documents, requests, matches, and
activity stream that members keep current through nudges and guided updates.
Those updates still enter as source events and primitive runs.

## Retool-Style Backend Function Layer

Retool is the execution reference: resources are named, queries and workflow
blocks do work, runs are logged, and the app is only one surface. Accelerator
already has the beginning of this backend:

- `primitives/runtime.ts` runs primitives with policy, idempotency, cache tags,
  run records, workflow binding, and observability context.
- `primitives/resources.ts` names pack, portal state, documents, vector, queue,
  MCP, and Next cache resources.
- `primitives/workflow.ts` defines workflow and block run records.
- `primitives/queue.ts` wraps queue payloads with primitive run, release, input
  hash, and policy metadata.
- `primitives/mcp.ts` exposes primitive and release metadata to MCP.
- `packet/primitive-contracts.ts` declares primitive reads, writes, emits,
  surfaces, resource bindings, lifecycle, and policy binding.

The portal builder must not invent backend logic inside widgets. It should bind
dashboard blocks to primitive functions:

```text
dashboard block action
  -> primitive contract
  -> runtime policy/idempotency
  -> resource handler
  -> workflow/block run
  -> projection effects
  -> UI/MCP/vector/records refresh
```

Near-term primitive families:

```text
accelerator.source.capture
accelerator.source.normalize
accelerator.object.resolve_identity
accelerator.object.apply_patch
accelerator.function.execute
accelerator.nudge.request
accelerator.document.request
accelerator.object.project
accelerator.route.object_mcp_context
```

This is the Retool-like boundary: every update, nudge, document request, source
sync, and AI context refresh is a backend primitive run, not a React callback.

## Roles

- Tenant admin chooses blueprint, object class, sources, permissions, and brand.
- Operator/FDE configures workflow, capture, review, and AI outputs.
- Client/member views status, receives nudges, gives updates, uploads documents,
  answers forms, and reviews resources.
- AI/MCP consumer reads server-loaded resources and invokes approved tools.

Workspace placement:

- Operator design and review happen in the Accelerator workspace.
- Client/member dashboard views are launched from the Accelerator workspace.
- Builder state, live portal state, and AI/MCP freshness status remain visible
  to workspace operators.

## Main Flow

```text
1. Create relationship
2. Choose portal mode: sales_room, onboarding, delivery, member_dashboard
3. Choose object class: client or member
4. Select blueprint and blocks
5. Connect source inputs
6. Configure nudges and required documents
7. Preview as client/member/operator
8. Publish blueprint release
9. Invite participants
10. Capture activity, documents, answers, and updates
11. Run primitive business functions
12. Refresh UI, MCP, vector, records, and notifications
```

## Portal Modes

| Mode | Primary job | Typical blocks |
| --- | --- | --- |
| `sales_room` | Move a deal or application forward. | Proposal, intro video, value proof, next steps, required docs, FAQ. |
| `onboarding` | Collect setup context and required documents. | Checklist, forms, uploads, status, owner contact, timeline. |
| `delivery` | Keep a client current during active work. | Progress, decisions, deliverables, updates feed, documents, risks. |
| `member_dashboard` | Maintain member profile and community activity. | Profile, open-to, requests, documents, matches, latest activity. |
| `portfolio_space` | Maintain a living client/member dossier. | Summary, profile, venture/client context, evidence, documents, asks, updates. |

## Dashboard Blocks

The builder should expose workflow-aware widgets such as `status_summary`,
`next_steps`, `required_documents`, `update_request`, `questionnaire`,
`document_upload`, `proposal_or_offer`, `resources`, `deliverables`,
`activity_feed`, `notifications`, `contact_owner`, and `ai_summary`.

Each block declares:

- object classes it supports
- source mappings it can read
- update/document events it can emit
- primitive actions it can trigger
- visibility rules
- projection outputs
- freshness and stale-state behavior

## Ingestion Points

All inputs become source events before touching object state.

| Ingestion point | Source event kind | Typical target |
| --- | --- | --- |
| Portal form/questionnaire | `portal_form` | Member/client fields, request fields, readiness signals. |
| Document upload | `portal_upload` | Document object, evidence chunks, required-doc status. |
| Airtable row | `airtable` | Member/client object seed or update. |
| Tally/form tool | `tally` | Application or onboarding response. |
| CSV import | `csv` | Batch members, clients, or documents. |
| Webhook/API | `webhook` | External CRM, payment, signature, or workflow event. |
| Manual operator edit | `manual` | Reviewed object patch or source correction. |
| Email/Slack/Discord | `message` | Conversation evidence or update proposal. |
| Portal activity | `portal_activity` | Viewed, downloaded, ignored, completed, stale. |

Rejected path:

```text
block UI -> direct database write -> AI context
```

Required path:

```text
block UI -> source event -> primitive runtime -> object event -> projection
```

## Nudge System

Nudges are primitive-driven requests for missing, stale, or useful context. Store
them as objects with nudge id, tenant, portal, object id, reason, requested
action, due date, and status.

Triggers include missing documents, stale profile fields, unanswered forms,
inactive invited users, viewed resources without next action, stage changes, AI
evidence gaps, and operator-requested updates.

Outputs include in-portal tasks, email, Slack/Discord where connected, operator
queue items, and MCP freshness warnings.

## Object And Business Logic Flow

```text
source_event.accepted
  -> accelerator.source.normalize
  -> accelerator.object.resolve_identity
  -> accelerator.object.instantiate or merge_source
  -> accelerator.function.execute
  -> accelerator.object.project
  -> projection statuses updated
```

Example functions:

```text
function.client.compute_stage_health
function.client.detect_missing_documents
function.client.prepare_next_nudge
function.member.compute_readiness
function.member.match_mentor
function.document.extract_evidence
function.portal.refresh_ai_context
```

Functions never write UI directly. They emit projection effects.

## AI And MCP Output Flow

Every meaningful captured item becomes governed AI context:

```text
PortalObject -> timeline -> block pockets -> document chunks -> vector rows -> MCP resources -> retrieval plan
```

MCP resources should cover dashboard, client/member object, object nudges,
documents, timeline, source events, and projection status. MCP tools should
cover missing-context requests, document upload requests, reviewed updates,
portal summaries, freshness inspection, and external AI context routing.

Tool calls must execute through primitive runtime and policy.

## Data Contracts To Add

Add `portal_design_sessions`, `portal_dashboard_releases`,
`portal_dashboard_invites`, `portal_nudge_requests`, `portal_nudge_deliveries`,
`portal_interaction_events`, `portal_required_inputs`,
`portal_document_requests`, and `portal_external_output_routes`.

These complement `source_events`, `portal_objects`, `portal_object_events`,
`business_function_runs`, and `object_projection_statuses`.

## Build Sequence

### Phase 1: Design Session Contract

- Add contract for creating a new client/member portal.
- Bind session to tenant, actor, portal mode, object class, and blueprint.
- Record assumptions: audience, visibility, required inputs, external outputs.

Exit gate: a design session can be saved and resumed without rendering React.

### Phase 2: Dashboard Blueprint Release

- Convert selected widgets into dashboard blocks.
- Bind each block to object class, source mappings, and primitive actions.
- Publish `portal_dashboard_release`.

Exit gate: live dashboard reads from release-scoped projections only.

### Phase 3: Ingestion Wiring

- Add ingestion ports for forms, uploads, Airtable, CSV, webhook, manual edit,
  and portal activity.
- Normalize all inputs into source events.
- Route each source event to the object identity resolver.

Exit gate: no input path updates object state without a source event.

### Phase 4: Nudge Runtime

- Add nudge request and delivery contracts.
- Generate nudges from business functions and operator actions.
- Track sent, viewed, completed, expired, and stale states.

Exit gate: a nudge completion creates a source event and updates object context.

### Phase 5: AI/MCP Projection

- Update object projection effects to include dashboard, nudge, document, and
  activity context.
- Add MCP resources/tools for dashboard and nudge state.
- Add freshness warnings when required context is missing or stale.

Exit gate: external AI can retrieve current portal context with citations.

## First MVP Proof

```text
operator creates client sales_room
  -> selects required_documents, proposal, next_steps, update_request blocks
  -> maps Airtable client row
  -> publishes dashboard release
  -> client receives portal invite
  -> system sends document nudge
  -> client uploads document
  -> document becomes source event
  -> PortalObject updates
  -> missing-doc status clears
  -> MCP resource exposes updated client context
  -> AI answer cites source event, document chunk, and dashboard projection
```

## Acceptance Gates

- The dashboard is a projection, not the source of truth.
- Every update, upload, activity, and nudge response becomes a source event.
- Every object mutation has source event, primitive run, release, and policy.
- Every nudge has reason, target object, requested action, and completion state.
- Every external AI/MCP read is server-loaded, policy-gated, and freshness-aware.
- Every dashboard block declares object class, primitive actions, visibility,
  and projection outputs.
- Every generated source or code file stays under 350 lines.
