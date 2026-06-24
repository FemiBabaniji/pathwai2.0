# Room System Integration Plan

## Purpose

This document turns the current room-system thinking into one integrated implementation plan.

It combines:

- room hierarchy
- route hierarchy
- room surfaces
- workspace ingestion setup
- intake queue
- triage
- typed fleets
- room-level fix/review/publish flow
- room-type configuration

The goal is to define one coherent product system so engineering, UX, and data modeling all move in the same direction.

## Canonical Vocabulary

These terms are locked.

### Room Type

The kind of room.

Examples:

- Sales Room
- Onboarding Room
- Engagement Room
- Renewal Room

Room type is the design and governance layer.

### Room

The actual client-connected room instance.

Examples:

- Nike Sales Room
- Acme Engagement Room

The room is the client portal.

### Fleet

The operating surface for live rooms of one room type.

Examples:

- Sales Fleet
- Onboarding Fleet
- Engagement Fleet
- Renewal Fleet

Fleet contains only live rooms.

### Intake Queue

The runtime ingestion layer between source events and room creation.

It receives source events, performs identity matching and routing, and decides whether a record can become a room or must be sent to triage.

Intake queue should be treated as a real product object, not only a backend implementation detail.

It should explicitly model:

- source
- source record id
- normalized payload
- identity match
- candidate room type
- required data status
- triage status
- resolution

### Triage

The human review surface for intake records that are not yet safe enough to become live rooms.

### Draft

Unpublished internal changes to a room.

### Room Surfaces

These live inside one room:

- Studio
- Truth
- Draft
- Live
- Documents

They are not top-level product objects.

## System Model

The full system should be understood like this:

```text
Workspace setup
-> connect sources
-> define mappings

Source events
-> intake queue
-> identity match
-> room-type routing
-> required-data validation
-> auto-create/update room OR send to triage

Triage
-> accept / hold / merge / reject

Room
-> studio
-> truth
-> draft review
-> live portal
-> document generation

Fleet
-> operate live rooms of one room type

Dashboard
-> choose which fleet needs attention
```

## Product Hierarchy

This is the intended hierarchy:

```text
Workspace
-> source connections
-> mappings

Room Types
-> define how rooms are created and governed

Intake Queue
-> process source records before room creation

Triage
-> human review for incoming records

Fleet
-> operate live rooms of one room type

Room
-> studio
-> truth
-> draft
-> live
-> documents
```

## Route Hierarchy

## Global Entry

- `/dashboard`
- `/dashboard/fleets`
- `/dashboard/intake`
- `/workspace`

## Fleet Layer

- `/dashboard/fleet/sales`
- `/dashboard/fleet/onboarding`
- `/dashboard/fleet/engagement`
- `/dashboard/fleet/renewal`

## Triage Layer

- `/dashboard/fleet/sales/triage`
- `/dashboard/fleet/onboarding/triage`
- `/dashboard/fleet/engagement/triage`
- `/dashboard/fleet/renewal/triage`

## Room Layer

- `/dashboard/rooms/[id]`

Room-level internal surfaces can be implemented as tabs, segments, or query-mode states:

- `/dashboard/rooms/[id]?view=studio`
- `/dashboard/rooms/[id]?view=truth`
- `/dashboard/rooms/[id]?view=draft`
- `/dashboard/rooms/[id]?view=live`
- `/dashboard/rooms/[id]?view=documents`

## Design / Config Layer

- `/dashboard/room-types`
- `/dashboard/room-types/[type]`

## Workspace Setup Layer

- `/workspace/sources`
- `/workspace/mappings`

## Markdown Sketches

These sketches are reference layouts for the hierarchy. They are not pixel specs.
They exist to keep route responsibilities and page intent concrete.

### Homepage Sketch

The homepage should be a room-type selector plus risk summary.

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ DASHBOARD                                                    [Open fleets]  │
│ Operate live client rooms across the full lifecycle.                        │
└──────────────────────────────────────────────────────────────────────────────┘

┌────────────────────┬────────────────────┬────────────────────┬──────────────┐
│ At Risk            │ Needs Update       │ Ready              │ Live         │
│ 6                  │ 14                 │ 5                  │ 42           │
└────────────────────┴────────────────────┴────────────────────┴──────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│ ROOM TYPES                                                                   │
│ Choose the kind of live rooms you want to operate.                           │
└──────────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────┬────────────────────────────┐
│ SALES ROOMS                │ ONBOARDING ROOMS           │
│ 12 live                    │ 4 live                     │
│ 3 at risk                  │ 1 blocked                  │
│ [Open sales fleet]         │ [Open onboarding fleet]    │
└────────────────────────────┴────────────────────────────┘

┌────────────────────────────┬────────────────────────────┐
│ ENGAGEMENT ROOMS           │ RENEWAL ROOMS              │
│ 28 live                    │ 7 live                     │
│ 5 need update              │ 2 at risk                  │
│ [Open engagement fleet]    │ [Open renewal fleet]       │
└────────────────────────────┴────────────────────────────┘

┌──────────────────────────────────────────────┬───────────────────────────────┐
│ WHAT TO FIX NEXT                             │ SYSTEM CONTEXT                │
│ Fix 3 at-risk engagement rooms               │ CRM issues: 4                 │
│ [Open engagement fleet]                      │ Triage items: 6               │
└──────────────────────────────────────────────┴───────────────────────────────┘
```

### Fleets Directory Sketch

The fleets directory is the selector page for fleets and triage entry points.

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ FLEETS                                                         [Room types] │
│ Choose a fleet to operate or configure.                                      │
└──────────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────┬────────────────────────────┐
│ Sales Fleet                │ Onboarding Fleet           │
│ 12 live rooms              │ 4 live rooms              │
│ 3 at risk · 2 triage       │ 1 blocked · 1 triage      │
│ [Open] [Triage]            │ [Open] [Triage]           │
└────────────────────────────┴────────────────────────────┘

┌────────────────────────────┬────────────────────────────┐
│ Engagement Fleet           │ Renewal Fleet              │
│ 28 live rooms              │ 7 live rooms              │
│ 5 need update · 3 triage   │ 2 at risk · 0 triage      │
│ [Open] [Triage]            │ [Open] [Triage]           │
└────────────────────────────┴────────────────────────────┘
```

### Fleet Page Sketch

Fleet pages are only for live rooms.

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ ENGAGEMENT FLEET                                          [Triage] [Views]  │
│ Operate live engagement rooms.                                             │
└──────────────────────────────────────────────────────────────────────────────┘

Views: [All] [At Risk] [Needs Update] [Ready] [Live]
Filters: [Owner] [Objective] [Client Activity] [Source Health]

┌──────────────┬──────────────┬──────────────┬──────────────┬───────────┐
│ Client       │ Objective    │ Client state │ Last update  │ Action    │
├──────────────┼──────────────┼──────────────┼──────────────┼───────────┤
│ Nike         │ Review draft │ Needs Update │ 5d ago       │ Review    │
│ RF           │ Confirm step │ At Risk      │ 8d ago       │ Fix       │
│ Lotus        │ Milestone 2  │ Live         │ Today        │ Monitor   │
└──────────────┴──────────────┴──────────────┴──────────────┴───────────┘
```

Rule:

- a fleet page should never be full of raw CRM junk
- only real live rooms belong here

### Triage Page Sketch

Triage handles incoming records before room creation.

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ ENGAGEMENT TRIAGE                                                            │
│ Review incoming records before they become live engagement rooms.           │
└──────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│ Acme Health  ,                                                                │
│ Source: HubSpot                                                              │
│ Proposed room type: Engagement Room                                          │
│ Trigger: Closed Won                                                          │
│ Missing: kickoff owner                                                       │
│ [Accept] [Hold] [Merge] [Reject]                                             │
└──────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│ Vertex Labs                                                                  │
│ Source: Funnel form                                                          │
│ Proposed room type: Sales Room                                               │
│ Possible duplicate found                                                     │
│ [Merge] [Accept] [Hold] [Reject]                                             │
└──────────────────────────────────────────────────────────────────────────────┘
```

Rule:

- triage handles intake, duplicates, blocked records, and missing required data
- triage does not operate live rooms

### Room Page Sketch

The room page is the single-room workflow.

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ NIKE ENGAGEMENT ROOM                                    [Draft] [Live]      │
│ Objective: Review milestone 2                                              │
└──────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────┬───────────────────────────────────────┐
│ ISSUES                               │ ROOM PREVIEW                          │
│ - Missing next step                  │ client-facing room body               │
│ - Source data stale                  │ calm, not builder-like                │
│ - Draft not published                │                                       │
│ [Fix]                                │                                       │
└──────────────────────────────────────┴───────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│ DRAFT SUMMARY                                                                 │
│ Updated progress summary                                                      │
│ Added next step                                                               │
│ Ready to publish                                                              │
│ [Publish]                                                                     │
└──────────────────────────────────────────────────────────────────────────────┘
```

This page contains:

- fix
- review
- publish

But the room body itself should stay calm.

### Room Types Page Sketch

This page defines the room types that fleets are built around.

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ ROOM TYPES                                                   [Add room type]│
│ Define how each type of room is created and enters a live fleet.            │
└──────────────────────────────────────────────────────────────────────────────┘
```

Room type cards:

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ SALES ROOM                                                        [Edit]     │
│ Enters from: qualified lead, proposal stage                                  │
│ Default objective: book call / approve proposal                              │
│ Fleet: Sales Fleet                                                           │
│ Required before live: client, owner, contact                                 │
└──────────────────────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────────────────────────┐
│ ENGAGEMENT ROOM                                                   [Edit]     │
│ Enters from: kickoff complete, active delivery                               │
│ Default objective: review next milestone                                     │
│ Fleet: Engagement Fleet                                                      │
│ Required before live: owner, next step, source health                        │
└──────────────────────────────────────────────────────────────────────────────┘
```

### Room Type Detail Sketch

When editing a room type, keep it structured.

Tabs:

- General
- Entry rules
- Required data
- Defaults
- Automation
- Exceptions

Example:

```text
ENGAGEMENT ROOM

General
- Name: Engagement Room
- Fleet: Engagement Fleet

Entry rules
- Closed Won + kickoff complete
- Manual create allowed

Required data
- Client
- Owner
- Next step
- Template selected

Defaults
- Objective: review next milestone
- Default layout: delivery room

Automation
- Move to Needs Update when stale > 5 days
- Move to At Risk when required field missing

Exceptions
- Duplicate client match
- Missing owner
- No delivery source linked
```

## Route Responsibilities

### `/dashboard`

Purpose:

- show overall room health
- show which room type needs attention
- direct the operator into the right fleet
- show one clear next move

It should not behave like a working table.

### `/dashboard/fleets`

Purpose:

- show all fleets
- show how many live rooms are in each
- show where risk exists
- allow entry into fleets or triage

### `/dashboard/fleet/[type]`

Purpose:

- operate live rooms of one room type
- show which rooms need action
- show what the client is experiencing
- route the operator into room-level action

### `/dashboard/fleet/[type]/triage`

Purpose:

- review intake records that are not yet valid rooms
- resolve duplicates
- fill missing requirements
- accept, hold, merge, or reject records

### `/dashboard/rooms/[id]`

Purpose:

- fix issues inside a room
- review unpublished draft changes
- view truth dependencies
- view live portal
- publish changes
- generate room-scoped artifacts

### `/dashboard/room-types`

Purpose:

- define room types
- define entry rules
- define required data
- define defaults
- define automation rules
- define exceptions

### `/workspace/sources`

Purpose:

- connect CRM
- connect calendar
- connect billing
- connect forms
- manage auth and webhook setup

### `/workspace/mappings`

Purpose:

- map source fields
- map source stages/events
- map routing rules to room types
- define source-to-room logic

### `/dashboard/intake`

Purpose:

- show the current intake queue across sources
- show how incoming records are being matched and normalized
- show candidate room types
- show which records are being auto-routed vs held for triage

This route may not be the first UI shipped, but intake queue must still be modeled as a first-class object in the system.

## Status Model

Room state must be split into three distinct layers.

Do not collapse these into one generic `status`.

### Operational Status

Used by Fleet.

This answers:

- what should the operator do next
- which live rooms are at risk
- which live rooms need action

Suggested values:

- `at_risk`
- `needs_update`
- `ready`
- `live`

### Publish Status

Used by Draft and Live room surfaces.

This answers:

- does the room have unpublished changes
- does draft match live
- is the room ready to publish

Suggested values:

- `draft_only`
- `draft_matches_live`
- `ready_to_publish`
- `published`

### Truth Health

Used by the Truth surface.

This answers:

- are the room’s source dependencies healthy
- is required source data missing
- is the room stale
- are there override conflicts

Suggested values:

- `healthy`
- `stale`
- `missing_required_source`
- `override_conflict`
- `blocked`

### Status Rule

These layers must remain separate:

- Fleet uses operational status
- Draft and Live use publish status
- Truth uses truth health

They should never be collapsed into one overloaded state field.

## Room Type Definitions

These are the initial canonical room types.

### Sales Room

Purpose:

- move a prospect or buyer toward a commercial decision

Typical signals:

- proposal viewed
- CTA clicked
- pricing ready
- blocker to close

### Onboarding Room

Purpose:

- convert a newly won relationship into a clean kickoff and valid live room

Typical signals:

- kickoff readiness
- setup gaps
- missing ownership
- blocked handoff

### Engagement Room

Purpose:

- run active delivery and keep the client-facing room current

Typical signals:

- stale update
- missing next step
- ready draft
- source health issues

### Renewal Room

Purpose:

- run end-of-cycle renewal, extension, or expansion conversations

Typical signals:

- renewal window approaching
- no recent client activity
- outcome summary missing
- expansion opportunity

## Fleet Design

Fleet pages should not all be identical.

They can share one shell, but they must differ in:

- metrics
- row emphasis
- filters
- drawer copy

### Shared Fleet Shell

Each fleet page should include:

- title
- one-line explanation
- top metrics
- saved views
- filters
- table of live rooms
- quick row drawer

### Sales Fleet

Should emphasize:

- objective
- buyer activity
- source health
- commercial readiness

### Onboarding Fleet

Should emphasize:

- kickoff state
- missing requirements
- owner readiness
- handoff blockers

### Engagement Fleet

Should emphasize:

- objective
- client-facing state
- update freshness
- next action

### Renewal Fleet

Should emphasize:

- renewal timing
- recent activity
- outcome summary completeness
- readiness to re-engage

## Fleet Rules

- Fleets contain only live rooms.
- Fleets do not show raw source ingestion.
- Fleets do not operate unresolved triage items.
- Fleets expose one primary action per room.
- Fleets can expose quick context via drawer, but not full editing chrome.

## Triage Design

Triage exists for records that intake queue could not safely turn into rooms.

### Triage Inputs

- unmatched records
- duplicate candidates
- incomplete records
- blocked transitions
- missing required data

### Triage Actions

- Accept
- Hold
- Merge
- Reject

### Triage Rules

- Triage never operates live rooms.
- Triage never pretends to be fleet.
- Triage should explain why a record is blocked.
- Triage should clearly show what is missing before room creation.

## Room Design

The room is the client portal.

Inside a room, the system should expose these surfaces:

### Studio

Internal editing and arrangement surface.

Use for:

- editing slides
- adjusting content
- shaping the client portal

### Truth

Source and authority surface.

Use for:

- source bindings
- freshness
- approvals
- overrides
- evidence visibility

### Draft

Unpublished internal room state.

Use for:

- reviewing pending changes
- preparing updates
- understanding publish readiness

### Live

Current published client-facing portal.

Use for:

- verifying what the client sees now
- comparing draft vs live

### Documents

Room-scoped artifact generation.

Use for:

- proposals
- summaries
- milestone reports
- renewal briefs

## Room Rules

- Studio, Truth, Draft, Live, and Documents are room-level surfaces.
- They are not top-level product objects.
- Slides are internal structure inside the room.
- Draft belongs to the room, not to fleet or room type.
- Publish happens at the room level.

## Room Type Configuration

Room types define how rooms are created and governed.

Each room type should support:

- general information
- entry rules
- required data
- defaults
- automation
- exceptions

### Example Tabs

- General
- Entry Rules
- Required Data
- Defaults
- Automation
- Exceptions

### Example Rules

For an Engagement Room:

- enters from `closed_won + kickoff_complete`
- requires:
  - client
  - owner
  - next step
  - template
- defaults:
  - objective = review next milestone
- automation:
  - mark `needs_update` when stale > 5 days
  - mark `at_risk` when required field missing

## Workspace Setup

Workspace setup owns source connections and mappings.

### Sources

Should configure:

- CRM auth
- webhook setup
- billing integration
- calendar integration
- forms integration

### Mappings

Should configure:

- field mappings
- stage mappings
- routing rules to room types
- validation requirements from source data

## Data Model Direction

This is the conceptual model to support the system.

### Room Type

Defines:

- `id`
- `name`
- `fleet`
- `entryRules`
- `requiredData`
- `defaults`
- `automationRules`
- `exceptionRules`

### Intake Record

Defines:

- `source`
- `sourceRecordId`
- `normalizedPayload`
- `candidateRoomType`
- `matchStatus`
- `identityMatch`
- `requiredDataStatus`
- `triageStatus`
- `resolution`

### Room

Defines:

- `id`
- `roomType`
- `client`
- `operationalStatus`
- `publishStatus`
- `truthHealth`
- `objective`
- `draftState`
- `publishedState`
- `truthState`

### Fleet Row

Defines:

- `roomId`
- `roomType`
- `client`
- `objective`
- `clientState`
- `sourceHealth`
- `lastUpdated`
- `recommendedAction`

## Integration Sequence

This is the recommended order for implementation.

### Phase 1

Lock vocabulary and route structure.

Deliver:

- hierarchy docs
- typed fleet routing
- room-type summary on dashboard

### Phase 2

Split fleet from triage at the IA and routing layer.

Deliver:

- typed fleet pages
- triage routes
- remove mixed-language drift

### Phase 3

Normalize room page as the object-level workspace.

Deliver:

- room route
- room-level surfaces:
  - studio
  - truth
  - draft
  - live
  - documents

### Phase 4

Build intake queue and triage integration.

Deliver:

- ingestion runtime
- triage queue
- accept/hold/merge/reject flow
- room creation from triage

### Phase 5

Build room-type configuration.

Deliver:

- room type directory
- room type detail page
- entry rules
- required data
- automation and exception rules

## Non-Negotiable Rules

### Rule 1

Do not call raw incoming records “rooms”.

### Rule 2

Do not call a mixed collection “fleet”.

Fleet means live rooms of one room type.

### Rule 3

Do not mix intake queue, triage, and fleet on the same primary page.

### Rule 4

Do not make studio, truth, live portal, or documents into top-level systems.

They are room-level surfaces.

### Rule 5

Do not route raw CRM ingestion directly into fleet.

Source records must pass through intake queue and, if needed, triage.

### Rule 6

Do not make dashboard behave like a mini fleet.

Dashboard should direct the operator into the correct fleet.

## Final Product Model

```text
Workspace
-> configure sources and mappings

Room Types
-> define how rooms are created and governed

Intake Queue
-> process source records before room creation

Triage
-> review incoming records that are not yet valid rooms

Fleet
-> operate live rooms of one room type

Room
-> studio
-> truth
-> draft
-> live
-> documents
```

This is the integrated system that should now be treated as canonical.
