# Room System 6-Day Plan

## Goal

Implement the room system end to end using the locked hierarchy:

- Room Type
- Intake Queue
- Triage
- Fleet
- Room
- Draft
- Room Surfaces

This plan assumes the room is the client portal, and slides are internal structure inside the room.

## End State

At the end of this plan, the product should behave like this:

```text
Workspace
-> configure sources and mappings

Dashboard
-> choose which fleet needs attention

Fleet
-> operate live rooms of one room type

Triage
-> resolve incoming records before room creation

Room
-> studio
-> truth
-> draft
-> live
-> documents

Room Types
-> define how rooms are created and governed
```

## Non-Negotiable Rules

- Fleet contains only live rooms.
- Triage contains only incoming records not yet valid as live rooms.
- Intake Queue is a real system object, not just backend glue.
- Dashboard is a selector, not a working table.
- Studio, Truth, Draft, Live, and Documents are room-level surfaces, not top-level systems.
- Room statuses must stay split into:
  - operational status
  - publish status
  - truth health

## Day 1

### Objective

Lock the information architecture and route scaffolding.

### Deliver

1. Route structure
- `/dashboard`
- `/dashboard/fleets`
- `/dashboard/fleet/[type]`
- `/dashboard/fleet/[type]/triage`
- `/dashboard/rooms/[id]`
- `/dashboard/room-types`
- `/workspace/sources`
- `/workspace/mappings`
- optional `/dashboard/intake`

2. Typed fleet routing
- `sales`
- `onboarding`
- `engagement`
- `renewal`

3. Dashboard as room-type selector
- top risk summary
- room type cards
- best next move
- direct room browsing demoted

### Likely Files

- `src/app/dashboard/page.tsx`
- `src/app/dashboard/fleet/[type]/page.tsx`
- `src/lib/control-plane/home.ts`
- `src/lib/control-plane/fleet.ts`
- `src/lib/control-plane/types.ts`

### Done Criteria

- dashboard no longer behaves like a mini fleet
- room-type selector is the primary hierarchy
- typed fleet routes exist and resolve

## Day 2

### Objective

Make fleets the real operating surfaces.

### Deliver

1. Shared fleet shell
- title
- subtitle
- metrics strip
- saved views
- filters
- table
- quick drawer

2. Typed fleet specialization
- different titles/subtitles
- different metric emphasis
- different row emphasis by type

3. One-primary-action model per room
- `Fix`
- `Review`
- `Publish`
- `Monitor`

### Likely Files

- `src/app/dashboard/fleet/page.tsx`
- `src/app/dashboard/fleet/[type]/page.tsx`
- shared fleet UI extraction if useful

### Done Criteria

- each typed fleet feels real, not decorative
- fleet contains only live rooms
- quick drawer supports fast triage without becoming a mini room page

## Day 3

### Objective

Build triage as a separate human review surface.

### Deliver

1. Triage routes
- `/dashboard/fleet/sales/triage`
- `/dashboard/fleet/onboarding/triage`
- `/dashboard/fleet/engagement/triage`
- `/dashboard/fleet/renewal/triage`

2. Triage page model
- source
- candidate room type
- identity match
- required data status
- triage status
- actions:
  - accept
  - hold
  - merge
  - reject

3. Clear separation from fleet
- no live rooms shown in triage
- no mixed intake/fleet table

### Likely Files

- `src/app/dashboard/fleet/[type]/triage/page.tsx`
- intake/triage read-model helpers
- lightweight mock or real queue adapter

### Done Criteria

- triage exists as its own operator surface
- incoming records can be reviewed before room creation
- fleet and triage are now separate product objects

## Day 4

### Objective

Normalize the room page as the single-room operating workspace.

### Deliver

1. Room route
- `/dashboard/rooms/[id]`

2. Room-level surfaces
- `studio`
- `truth`
- `draft`
- `live`
- `documents`

3. Room shell
- title
- objective
- issue summary
- mode switch / tabs

4. Fix/review/publish flow kept inside the room

### Likely Files

- new room route
- adapt existing portal/editor components into room surfaces
- move or wrap current portal preview behavior under room mode

### Done Criteria

- room is now the clear object-level workspace
- studio/truth/draft/live/documents are room surfaces, not top-level systems
- room body stays calm and client-portal-oriented

## Day 5

### Objective

Add intake queue and connect it to triage and room creation.

### Deliver

1. Intake queue model
- source
- source record id
- normalized payload
- identity match
- candidate room type
- required data status
- triage status
- resolution

2. Intake routing
- source event
- normalization
- identity match
- room-type routing
- if valid:
  - create/update room
- if invalid:
  - send to triage

3. Optional operator surface
- `/dashboard/intake`
or keep queue operator access embedded in triage for now

### Likely Files

- ingestion/runtime layer
- queue adapter / normalizer
- triage integration logic

### Done Criteria

- intake is a first-class object in the model
- source events no longer conceptually jump straight into fleets
- triage and room creation both consume intake output

## Day 6

### Objective

Build room-type configuration and governance.

### Deliver

1. Room types directory
- list all room types
- show fleet
- show entry source/rules
- show required data

2. Room type detail page
- General
- Entry Rules
- Required Data
- Defaults
- Automation
- Exceptions

3. Connect room-type rules into:
- intake routing
- triage validation
- room defaults
- fleet categorization

### Likely Files

- `src/app/dashboard/room-types/page.tsx`
- `src/app/dashboard/room-types/[type]/page.tsx`
- rule storage / config model

### Done Criteria

- room types are now real product objects
- intake, triage, and room creation all depend on room-type rules
- the full system hierarchy is represented in product structure

## Status Model To Keep Separate

Do not collapse these.

### Operational Status

Used by Fleet:

- `at_risk`
- `needs_update`
- `ready`
- `live`

### Publish Status

Used by Draft/Live:

- `draft_only`
- `draft_matches_live`
- `ready_to_publish`
- `published`

### Truth Health

Used by Truth:

- `healthy`
- `stale`
- `missing_required_source`
- `override_conflict`
- `blocked`

## Suggested Build Order By Risk

1. IA and route scaffolding
2. typed fleet operation
3. triage separation
4. room normalization
5. intake runtime
6. room-type governance

This order reduces risk because:

- routes and hierarchy settle first
- live-room operations stay usable while intake/triage are added
- room page becomes stable before deeper ingestion work
- room types become real configuration only after the rest of the hierarchy exists

## Success Condition

By the end of Day 6:

- dashboard selects fleets
- fleets operate live rooms
- triage handles non-live intake records
- rooms contain studio/truth/draft/live/documents
- intake queue exists as a real object
- room types govern creation and behavior

That is the full room system end to end.
