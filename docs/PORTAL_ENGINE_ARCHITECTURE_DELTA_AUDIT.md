# Portal Engine Architecture Delta Audit

## Purpose

This document compares the intended architecture for the portal, inspector, engine, n8n, and Composio against the codebase as it exists today.

It is not a product brief. It is an implementation delta:

- what already matches the target architecture
- what is implemented differently
- what is still missing
- what should be built next, in order

The goal is to turn the current system into the architecture described in the inspector and flow writeups without losing momentum or rewriting working parts unnecessarily.

---

## Executive Summary

The repo is not at zero. The strongest parts of the target architecture already exist:

- the engine is the API boundary for internal and external automation callers
- observations, signals, events, and document runs already have real ledger tables
- outbound automation delivery is engine-owned through webhook subscriptions
- public portal access is gated through published state plus token or participant access
- published room snapshots exist and direct room access is no longer reading live draft room data by default

The biggest gaps are:

1. ingestion still exists in two architectures
2. client activity is not a first-class ledger table yet
3. portal automations are not a first-class persisted rule model yet
4. portal activity does not currently participate in the automation projection path
5. the inspector is still partly fixture-driven, especially for activity and side panels

That means the current system is directionally aligned with the target architecture, but not yet a single coherent ledger.

---

## What Already Matches The Target Architecture

### 1. The engine is the integration boundary

The codebase already enforces the right external boundary:

- n8n-style callers use `/api/automation/v1/*`
- the portal uses engine APIs
- public portal access is resolved inside the engine
- automation webhook subscriptions are stored in the engine

Relevant implementation:

- [src/app/api/automation/v1/rooms/[roomId]/observations/route.ts](/Users/femiade/CoArray/src/app/api/automation/v1/rooms/[roomId]/observations/route.ts)
- [src/app/api/automation/v1/rooms/[roomId]/signals/route.ts](/Users/femiade/CoArray/src/app/api/automation/v1/rooms/[roomId]/signals/route.ts)
- [src/app/api/automation/v1/rooms/[roomId]/documents/route.ts](/Users/femiade/CoArray/src/app/api/automation/v1/rooms/[roomId]/documents/route.ts)
- [src/app/api/automation/v1/webhook-subscriptions/route.ts](/Users/femiade/CoArray/src/app/api/automation/v1/webhook-subscriptions/route.ts)

This part is structurally correct.

### 2. Core ledger tables exist for observations, signals, events, and document runs

Implemented tables:

- `engagement_events`
- `raw_observations`
- `intelligence_signals`
- `document_generation_runs`

Relevant migrations:

- [014_consulting_os.sql](/Users/femiade/CoArray/supabase/migrations/014_consulting_os.sql)
- [045_live_deal_room_observation_foundation.sql](/Users/femiade/CoArray/supabase/migrations/045_live_deal_room_observation_foundation.sql)
- [046_live_deal_room_signals_and_document_runs.sql](/Users/femiade/CoArray/supabase/migrations/046_live_deal_room_signals_and_document_runs.sql)

This is the foundation the architecture needs.

### 3. Outbound event delivery to automation subscribers is engine-owned

The engine already projects selected internal events into outbound webhook deliveries for subscribers.

Relevant implementation:

- [src/lib/live-deal-room/api.ts](/Users/femiade/CoArray/src/lib/live-deal-room/api.ts)
- [src/lib/automation-events/projector.ts](/Users/femiade/CoArray/src/lib/automation-events/projector.ts)
- [049_automation_auth_and_webhooks.sql](/Users/femiade/CoArray/supabase/migrations/049_automation_auth_and_webhooks.sql)
- [051_automation_event_delivery_claims.sql](/Users/femiade/CoArray/supabase/migrations/051_automation_event_delivery_claims.sql)

This matches the target model where the engine emits events sideways and automation runners react.

### 4. Public portal access is published-gated

The public portal now resolves through published revenue-room state and published room snapshots.

Relevant implementation:

- [src/lib/portal/access.ts](/Users/femiade/CoArray/src/lib/portal/access.ts)
- [src/app/api/portal/[slug]/route.ts](/Users/femiade/CoArray/src/app/api/portal/[slug]/route.ts)
- [src/lib/portal/published-room-snapshot.ts](/Users/femiade/CoArray/src/lib/portal/published-room-snapshot.ts)

This is a major step toward the desired “published shell, not draft shell” model.

### 5. Customer-authenticated portal access exists

Portal access already supports:

- share token access
- invite token resolution
- authenticated participant access
- invite acceptance into `engagement_participants`

Relevant implementation:

- [src/lib/portal/access.ts](/Users/femiade/CoArray/src/lib/portal/access.ts)
- [src/app/api/engagements/[id]/portal-invites/route.ts](/Users/femiade/CoArray/src/app/api/engagements/[id]/portal-invites/route.ts)

This is aligned with the target architecture.

---

## Where The Current Code Diverges

### 1. There are still two ingestion architectures

This is the single biggest architectural mismatch.

The newer live-deal-room path writes directly to:

- `raw_observations`
- `intelligence_signals`
- `engagement_events`

But Composio webhook ingestion still goes through the older queue-based flow:

- `webhook_events`
- `enqueue_ingestion_item`
- `background_jobs`

Relevant implementation:

- [src/app/api/webhooks/composio/route.ts](/Users/femiade/CoArray/src/app/api/webhooks/composio/route.ts)
- [src/app/api/engagements/[id]/observations/route.ts](/Users/femiade/CoArray/src/app/api/engagements/[id]/observations/route.ts)
- [src/app/api/automation/v1/rooms/[roomId]/observations/route.ts](/Users/femiade/CoArray/src/app/api/automation/v1/rooms/[roomId]/observations/route.ts)

Implication:

- the system does not yet have one canonical “observation received” path
- provenance and debugging are split
- the inspector cannot become fully honest until all ingestion lands in the same ledger

Required decision:

- either migrate Composio ingestion into the live-deal-room observation path
- or explicitly define the queue path as the canonical ingestion layer and project it into `raw_observations`

Do not keep both as peers.

### 2. `client_activity_events` does not exist as a first-class ledger table

The intended architecture calls for a dedicated `client_activity_events` table.

That is not what the code currently does.

Current behavior:

- portal views are stored in `portal_views`
- client actions are logged into `engagement_events` as:
  - `portal_viewed`
  - `client_context_submitted`
  - `client_file_uploaded`

Relevant implementation:

- [src/app/api/portal/[slug]/route.ts](/Users/femiade/CoArray/src/app/api/portal/[slug]/route.ts)
- [src/app/api/portal/[slug]/context/route.ts](/Users/femiade/CoArray/src/app/api/portal/[slug]/context/route.ts)
- [src/app/api/portal/[slug]/upload/route.ts](/Users/femiade/CoArray/src/app/api/portal/[slug]/upload/route.ts)

Implication:

- activity is currently an inferred read model, not a first-class write model
- that is acceptable for v1, but the architecture writeup overstates what is implemented today

Recommendation:

- for v1, keep activity as a read model over `portal_views` + `engagement_events`
- for v2, introduce `client_activity_events` only if needed for volume, indexing, or cleaner semantics

### 3. `portal_automations` is not a first-class persisted table

The architecture writeup assumes a dedicated automation configuration table.

The current implementation does not show that model.

Current behavior:

- automations are still modeled inside revenue-room stage/widget config
- the inspector preview side panel uses prototype automation data

Relevant implementation:

- [src/components/dashboard/RevenueRoomClientPortal.tsx](/Users/femiade/CoArray/src/components/dashboard/RevenueRoomClientPortal.tsx)
- [src/app/portal-editor-preview/PortalEditorPreviewClient.tsx](/Users/femiade/CoArray/src/app/portal-editor-preview/PortalEditorPreviewClient.tsx)

Implication:

- the editor UX exists
- the execution substrate exists
- but the persisted rule model between them is not yet a proper domain object

Recommendation:

- introduce a real persisted automation rule model
- keep the current UI shape if it works, but persist to a first-class rules table or a normalized JSON manifest with stable IDs

### 4. Portal activity does not currently trigger automation deliveries

Your target architecture assumes portal activity can drive automation flows.

That is not true yet.

The projector only maps these internal events:

- `engagement_created`
- `observation_received`
- `signal_extracted`
- `engagement_phase_changed`
- `document_generation_queued`
- `document_generation_completed`
- `document_generation_approved`
- failure events

It does not map:

- `portal_viewed`
- `client_context_submitted`
- `client_file_uploaded`

Relevant implementation:

- [src/lib/automation-events/projector.ts](/Users/femiade/CoArray/src/lib/automation-events/projector.ts)

Implication:

- “notify Mike when Sarah opens the portal”
- “notify on client upload”
- “trigger workflow after client text response”

are not part of the actual automation delivery path yet.

### 5. Published portal state still has a fallback to current state

`extractPublishedRevenueRoomState()` falls back to current `revenueRoom` when `publishedAt` exists but `publishedRevenueRoom` does not.

Relevant implementation:

- [src/lib/portal/access.ts](/Users/femiade/CoArray/src/lib/portal/access.ts)

Implication:

- this is a practical migration aid
- but it weakens the strictness of the published-only contract

Recommendation:

- keep this only as a temporary migration compatibility path
- add telemetry
- remove the fallback after backfill + republish coverage is complete

### 6. The live observation model is narrower than the architectural model

Current supported source kinds and observation types are still very narrow.

Relevant implementation:

- [src/lib/live-deal-room/api.ts](/Users/femiade/CoArray/src/lib/live-deal-room/api.ts)
- [045_live_deal_room_observation_foundation.sql](/Users/femiade/CoArray/supabase/migrations/045_live_deal_room_observation_foundation.sql)

Implication:

- the architecture assumes forms, emails, manual notes, calendar bookings, etc.
- the code currently centers on meeting-style observations

This is not a bug, but the implementation is earlier-stage than the architecture document suggests.

### 7. The inspector is still partly a prototype

The inspector UI is reusable, but the preview route is still fixture-backed.

Relevant implementation:

- [src/app/portal-editor-preview/PortalEditorPreviewClient.tsx](/Users/femiade/CoArray/src/app/portal-editor-preview/PortalEditorPreviewClient.tsx)
- [src/components/dashboard/RevenueRoomClientPortal.tsx](/Users/femiade/CoArray/src/components/dashboard/RevenueRoomClientPortal.tsx)

What is currently prototype-only:

- activity list
- automation snapshot
- document lifecycle side panel
- cross-tab links
- filters and search

### 8. Client file uploads are not atomic

Files are uploaded to storage before the block row is created.

Relevant implementation:

- [src/app/api/portal/[slug]/upload/route.ts](/Users/femiade/CoArray/src/app/api/portal/[slug]/upload/route.ts)

Implication:

- storage objects can be orphaned if the DB write fails

This is an operational gap, not a conceptual one.

---

## What Is Strong And Should Not Be Rewritten

These parts are good and should be built on, not replaced:

### Engine-owned event recording

`recordLiveDealRoomEvent()` both records the event and projects automation deliveries.

Relevant implementation:

- [src/lib/live-deal-room/api.ts](/Users/femiade/CoArray/src/lib/live-deal-room/api.ts)

Keep this pattern.

### Automation API surface

The `/api/automation/v1/*` contract is the right long-term surface for n8n or any other orchestrator.

Do not let workflow runners write directly to DB tables.

### Published room snapshots

The published room/document snapshot model is directionally correct.

The right move is to harden it, not replace it.

### Portal invite + participant access

This is already aligned with the intended customer-auth story.

---

## Target End State

To match the desired architecture, the system should converge on this:

### Canonical write models

- `raw_observations`
- `intelligence_signals`
- `engagement_events`
- `client_activity_events` or an explicitly blessed read model over `portal_views + engagement_events`
- `automation_rules` or equivalent persisted automation rule store
- `document_generation_runs`

### Canonical command surfaces

- portal -> engine APIs
- n8n -> `/api/automation/v1/*`
- Composio -> engine-owned ingestion adapter which lands in canonical observation flow

### Canonical render surfaces

- client portal
- dashboard preview/editor
- inspector

All reading from the same ledger-derived state.

---

## Implementation Sequence

### Phase 1: Unify ingestion

Goal:

- every external observation reaches the same canonical observation ledger

Tasks:

1. Decide canonical ingestion entrypoint
2. Route Composio webhook normalization into the live observation model
3. Ensure consent, dedupe, and event emission are shared
4. Deprecate or wrap the older queue path

Exit criteria:

- all new observations create `raw_observations`
- all ingestion emits `observation_received`
- signals derive from the same source model

### Phase 2: Make portal activity an explicit automation and inspector input

Goal:

- portal behavior becomes part of the same event vocabulary

Tasks:

1. Extend automation projector to map:
   - `portal_viewed`
   - `client_context_submitted`
   - `client_file_uploaded`
2. Define payload envelopes for those event types
3. Build `GET /api/engagements/[id]/activity` as a read model over:
   - `portal_views`
   - `engagement_events`

Exit criteria:

- Sarah’s activity appears live in the inspector
- activity events can drive automation deliveries

### Phase 3: Introduce a real automation rule read/write model

Goal:

- automation configuration stops living as a prototype-only concept

Tasks:

1. Define persisted automation rule schema
2. Migrate editor saves to that schema
3. Build inspector-side “live automation snapshot” from real rules + recent execution state
4. Keep stable IDs and scope references

Exit criteria:

- rules are queryable independent of portal fixture state
- inspector side panel is live

### Phase 4: Make document lifecycle status a first-class read model

Goal:

- the document side panel reflects live widget + run state

Tasks:

1. Build `GET /api/engagements/[id]/documents/status`
2. Join:
   - published/current revenue-room document widgets
   - latest `document_generation_runs`
3. Rename UI label from `Document lifecycle coverage` to `Document status`

Exit criteria:

- inspector side panel is live and trustworthy

### Phase 5: Finish the inspector

Goal:

- inspector becomes the glass-box surface described in the architecture

Tasks:

1. Replace fixture-backed observations/signals/events/activity with live fetchers
2. Add cross-tab linking
3. Add filters and search
4. Add header counts and metadata

Exit criteria:

- the preview inspector is a real read model, not a demo harness

### Phase 6: Harden operations

Goal:

- remove avoidable production failure modes

Tasks:

1. make upload/block persistence reconciliation-safe
2. remove published-state fallback after migration period
3. add retry/dead-letter visibility for failed webhook deliveries
4. add telemetry around ingestion path usage until old path is removed

---

## Practical Recommendation

Do not start by adding more product surfaces.

Start with these three:

1. unify ingestion
2. project portal activity into automations
3. make the inspector read from live data

Those three changes do the most to make the system coherent.

Once those are done, the rest of the architecture becomes much easier to implement honestly.

---

## Bottom Line

The codebase already has the right center of gravity:

- engine-owned state
- engine-owned APIs
- engine-owned event delivery
- published portal snapshots
- customer-authenticated access

What it does not yet have is a single fully coherent ledger across all flows.

The main work now is convergence:

- one ingestion model
- one activity model
- one automation rule model
- one live inspector read model

That is the shortest path from “strong architecture direction” to “production-coherent system.”
