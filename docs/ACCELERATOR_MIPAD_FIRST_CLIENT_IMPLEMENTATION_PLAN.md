# Accelerator MIPAD First Client Implementation Plan

## Purpose

This plan turns MIPAD into the first concrete client implementation for the
Accelerator portal-object architecture.

It follows:

- `ACCELERATOR_FULL_TECH_STACK_INTRODUCTION_PLAN.md`
- `ACCELERATOR_WIDGET_TO_SOFTR_PORTAL_BUILDER_PLAN.md`
- `ACCELERATOR_CLIENT_PORTAL_DESIGN_INGESTION_FLOW_STRATEGY.md`
- `ACCELERATOR_OPERATOR_PRODUCTION_SOLUTION_BUILDER_PLAN.md`
- `ACCELERATOR_UI_WORKFLOW_BACKEND_MCP_VALIDATION_PLAN.md`

The goal is not to create a custom MIPAD page. The goal is to prove the reusable
system: an operator can create a MIPAD portal solution inside the Accelerator
workspace, instantiate honoree/member objects, collect updates and documents,
run primitive backend functions, and expose structured AI/MCP context.

```text
MIPAD tenant
  -> honoree/member portfolio solution
  -> portal blueprint release
  -> honoree PortalObject
  -> update/document/event source events
  -> primitive backend functions
  -> projections for dashboard, MCP, vector, and operator workflows
```

## Public Client Context

Official MIPAD pages establish the first scope:

- MIPAD recognizes high achievers of African descent globally and supports the
  United Nations International Decade for People of African Descent:
  https://m.mipad.org/
- MIPAD lists Class of 2026 Global Top Editions and promotes honorees across
  Under 25, Under 40, Tourism, Solid Minerals, AI, Telecommunications, Fintech,
  Real Estate, and Agriculture categories: https://m.mipad.org/
- MIPAD's upcoming Recognition Week is September 23-25, 2026 in New York City:
  https://m.mipad.org/events/
- MIPAD has a speaker bureau path where people can enquire about MIPAD honorees
  as speakers: https://m.mipad.org/speakers/

These facts make MIPAD a strong first client because the system needs profiles,
honoree context, event readiness, documents, nominations, speaker availability,
and relationship intelligence.

## First Solution

The first production slice should be:

```text
solution_type: mipad_honoree_portfolio
portal_mode: portfolio_space
tenant: mipad
primary_object_class: honoree_member
secondary_modes: event_readiness, speaker_bureau, sponsor_sales_room
```

This is a member portfolio with sales-room behavior. It should help MIPAD keep
honoree context fresh, prepare honorees for events, collect required assets, and
route structured context to AI tools and operator workflows.

## Workspace Placement

Everything lives inside the current Accelerator workspace UI:

```text
Accelerator workspace
  -> Solutions
  -> MIPAD
  -> Honoree Portfolio
  -> Builder
  -> Sources
  -> Nudges
  -> Functions
  -> AI/MCP Outputs
  -> Preview
  -> Release
  -> Monitor
```

Use the same workspace styling, shell, table primitives, filter tabs, search
controls, drawers, widgets, cards, status markers, action menus, release panels,
and review queues already required by the parent plans.

## Object Model

### Primary Objects

| Object | Purpose | First fields |
| --- | --- | --- |
| `honoree_member` | Living profile for each MIPAD honoree or member. | name, category, cohort year, location, bio, headshot, role, organization, links, open-to, readiness |
| `event` | Recognition Week or related event. | title, city, start date, end date, registration status, travel needs |
| `speaker_profile` | Speaker bureau readiness and booking context. | topics, bio, fee band, availability, media kit, enquiry status |
| `nomination` | Intake or review record for nominees. | nominee, category, evidence, status, reviewer notes |
| `document_asset` | Uploaded or requested files. | type, owner, freshness, classification, extraction status |
| `sponsor_client` | Sponsor, partner, or buyer-side relationship. | organization, contacts, interests, stage, next action |

### Object Identity Rules

Identity resolution should start conservatively:

- `honoree_member`: email when present, then normalized name plus cohort year.
- `speaker_profile`: linked honoree id plus speaker bureau enquiry id.
- `event`: event slug plus date range.
- `nomination`: nomination source id plus nominee normalized name.
- `document_asset`: content hash plus owner object id.
- `sponsor_client`: normalized organization domain plus contact email.

No dashboard block should decide canonical identity. Identity belongs to the
source-event and object-resolution primitives.

## First Dashboard Blocks

Use reusable builder blocks, not MIPAD-only UI code.

| Block | Widget projection | Canonical source |
| --- | --- | --- |
| `profile_summary` | Profile card with category, cohort, location, links. | `honoree_member` projection |
| `freshness_status` | Readiness and missing context status. | primitive run projection |
| `document_requests` | Required assets, uploads, classifications. | `document_asset` projection |
| `speaker_readiness` | Topics, availability, media kit, enquiry readiness. | `speaker_profile` projection |
| `event_readiness` | Recognition Week checklist and travel/event status. | `event` plus honoree relation |
| `open_to_signals` | Speaking, partnerships, mentoring, investment, press. | honoree/member update events |
| `latest_activity` | Timeline of source events and primitive runs. | ledger projection |
| `operator_notes` | Internal notes and next actions. | permissioned operator projection |

The first release can ship without drag-and-drop. It should use a curated
blueprint assembled by the operator, then add layout editing after the data flow
is proven.

## Source Ingestion

MIPAD should prove multiple source paths while keeping one canonical substrate:

```text
source input
  -> source_event.accepted
  -> accelerator.source.normalize
  -> accelerator.object.resolve_identity
  -> accelerator.object.instantiate_or_patch
  -> accelerator.function.execute
  -> dashboard/MCP/vector projections
```

### First Source Types

| Source | Purpose | Priority |
| --- | --- | --- |
| Manual operator edit | Seed first honoree records and corrections. | P0 |
| CSV or Airtable roster | Import honoree lists and cohort data. | P0 |
| Portal form update | Honoree updates bio, links, open-to signals, speaker info. | P0 |
| Document upload | Headshot, bio, media kit, travel/event documents. | P0 |
| Speaker enquiry | Capture external speaker bureau demand. | P1 |
| Nomination form | Capture nominee context and review state. | P1 |
| Event RSVP/travel update | Recognition Week readiness. | P1 |
| Portal activity | Track stale profile, incomplete checklist, engagement. | P1 |

Direct Airtable or form writes should be treated as inputs to source events, not
as the application database.

## Primitive Backend Functions

### Required Primitives

| Primitive | Role |
| --- | --- |
| `mipad.source.capture` | Accept source payload and attach tenant/source metadata. |
| `mipad.source.normalize_honoree` | Normalize honoree, nomination, roster, and form fields. |
| `mipad.object.resolve_honoree_identity` | Match or create honoree/member object id. |
| `mipad.object.patch_profile` | Apply versioned profile updates through contracts. |
| `mipad.document.classify_asset` | Classify uploaded files and attach extraction state. |
| `mipad.readiness.compute_honoree` | Compute profile, document, speaker, and event readiness. |
| `mipad.nudge.plan_missing_context` | Determine missing or stale fields and next nudge. |
| `mipad.speaker.compute_readiness` | Decide whether a honoree is speaker-bureau ready. |
| `mipad.context.refresh_ai_projection` | Refresh dashboard, MCP, vector, and operator outputs. |

The primitive names can later be generalized into accelerator namespace
families. For the first client plan, keep the MIPAD prefix so the implementation
can be audited without guessing which business behavior is being tested.

## Nudge Loops

Start with nudges that create immediate value:

| Nudge | Trigger | Action |
| --- | --- | --- |
| `missing_headshot` | No approved headshot. | Request upload. |
| `stale_bio` | Bio absent or older than freshness threshold. | Request profile update. |
| `speaker_availability_missing` | Speaker profile incomplete. | Ask for topics and availability. |
| `event_readiness_incomplete` | Recognition Week checklist missing items. | Ask for RSVP/travel/session details. |
| `open_to_missing` | No relationship goals captured. | Ask what the honoree is open to. |

Every nudge response becomes a source event. The nudge system should never patch
the object directly.

## MCP And AI Context Hierarchy

MIPAD should validate the hierarchy required by the parent plans:

```text
community: accelerator
  -> tenant: mipad
  -> solution: mipad_honoree_portfolio
  -> portal: honoree_dashboard
  -> release: published blueprint version
  -> object: honoree_member
  -> source_event: roster/update/upload/enquiry
  -> primitive_run: normalize/patch/readiness/context_refresh
  -> block_pocket: profile/documents/speaker/event/open_to/activity
  -> vector_chunk: labelled extract with time and provenance
```

### First MCP Resources

| Resource | Purpose |
| --- | --- |
| `mcp://accelerator/mipad/solution/honoree-portfolio` | Solution-level summary and release state. |
| `mcp://accelerator/mipad/honorees/{honoreeId}` | Canonical honoree/member context. |
| `mcp://accelerator/mipad/honorees/{honoreeId}/timeline` | Time-ordered source events and primitive runs. |
| `mcp://accelerator/mipad/honorees/{honoreeId}/readiness` | Computed readiness and missing context. |
| `mcp://accelerator/mipad/honorees/{honoreeId}/documents` | Document assets, chunks, and extraction status. |
| `mcp://accelerator/mipad/events/recognition-week-2026` | Event readiness context. |
| `mcp://accelerator/mipad/speaker-bureau/{honoreeId}` | Speaker profile and booking readiness. |

MCP tools should be policy-gated and server-loaded. External callers should not
provide arbitrary data packs as trusted context.

## Time Model

MIPAD needs time-aware context because Recognition Week has fixed dates and
profile freshness matters.

Track:

- event date range: September 23-25, 2026
- source event creation time
- original external source time when available
- primitive run time
- profile field last-confirmed time
- document uploaded and classified time
- nudge sent, opened, responded, and expired time
- projection freshness time

AI context should prefer the newest confirmed field while preserving provenance
and older conflicting values in the timeline.

## MVP Build Path

### Phase 1: Fixture-Backed Blueprint

- Add a MIPAD solution fixture with one `mipad_honoree_portfolio` blueprint.
- Define the honoree/member object contract and source mappings.
- Seed 3-5 representative honoree records from synthetic fixture data.
- Render the dashboard preview using existing workspace widget projections.
- Keep all new files under 350 lines.

### Phase 2: Source Events And Primitives

- Implement manual edit, CSV/Airtable-style roster, form update, and document
  upload source event fixtures.
- Route each source through primitive runtime contracts.
- Record primitive run ids, idempotency keys, cache tags, and projection status.
- Add readiness computation and missing-context nudge planning.

### Phase 3: MCP Harness

- Add MIPAD fixture routes to the MCP harness.
- Verify solution, honoree, timeline, readiness, documents, and event resources.
- Ensure MCP output includes tenant, solution, portal, object, block pocket,
  source event, primitive run, time, and provenance labels.

### Phase 4: Browser Workflow

- Add the Accelerator workspace route slice for MIPAD Solutions.
- Validate in browser:
  - operator creates or opens MIPAD solution
  - operator previews honoree dashboard
  - operator sees source wiring and nudge status
  - honoree update changes source event and projection status
  - MCP status shows refreshed context

## Production Acceptance Gates

- No source or code file over 350 lines.
- MIPAD code uses reusable solution, object, source, primitive, widget, and MCP
  contracts.
- No MIPAD-only dashboard component bypasses the widget projection layer.
- No dashboard block writes canonical records directly.
- All ingestion enters as source events.
- Primitive runs are idempotent, policy-gated, observed, and cache-tagged.
- MCP resources are server-loaded, release-aware, tenant-scoped, and
  permission-gated.
- Time and provenance are attached to every AI-facing fact.
- Browser validation covers the operator workflow once UI routes are added.

## First Implementation Target

The first concrete deliverable should be a fixture-backed MIPAD solution slice:

```text
MIPAD honoree roster fixture
  -> source event fixture
  -> honoree PortalObject fixture
  -> readiness primitive fixture
  -> dashboard projection fixture
  -> MCP hierarchy fixture
  -> tests proving the full path
```

That is the smallest useful proof that MIPAD can be managed as a tenant in the
Accelerator system, while keeping the architecture reusable for the next client.
