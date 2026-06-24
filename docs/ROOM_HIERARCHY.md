# Room Hierarchy

## Purpose

This document defines the product hierarchy and vocabulary for the room system.

It exists to stop drift between:

- room types
- rooms
- fleets
- intake queue
- triage
- drafts

These terms must be used consistently in product design, engineering, and UX copy.

## Core Vocabulary

### Room Type

A room type is the kind of room.

Examples:

- Sales Room
- Onboarding Room
- Engagement Room
- Renewal Room

Room type is the design and governance layer.
It is not yet a client artifact.

It defines:

- how a room is created
- what defaults it uses
- what data is required before it can go live
- what fleet it belongs to
- what automation and exception rules apply

### Room

A room is the actual client-connected room instance.

Examples:

- Nike Engagement Room
- Acme Sales Room
- Vertex Renewal Room

A room is the client portal.

Inside a room:

- the portal is the room itself
- slides are the internal structure of that room
- drafts are unpublished changes to that room
- studio view is the internal editing surface for that room
- truth is the room-level source and authority surface
- open portal is the client-facing mode of that room
- document generator is the room-level artifact generation surface

So:

- room = client portal instance
- slides = views inside the room
- draft = unpublished internal changes inside the room

### Room-Level Surfaces

These are not top-level product objects.
They are internal surfaces inside one room.

#### Studio View

Studio view is the internal operator workspace for shaping the room.

It is where the operator:

- edits slides
- adjusts content
- reviews room structure
- prepares draft changes

#### Truth

Truth is the room-level source and authority surface.

It answers:

- what sources are driving the room
- what is stale
- what is approved
- what is manually overridden
- what the client-facing room currently depends on

Truth belongs inside the room.
It should not become a separate top-level system.

#### Open Portal

Open portal is the client-facing mode of the room.

This is still the same room.
It is simply the client-facing presentation mode.

Typical room modes are:

- studio
- draft preview
- live portal

#### Document Generator

Document generator is the room-level output surface.

It creates room-scoped artifacts such as:

- proposal PDF
- summary memo
- milestone report
- renewal brief

It is not a separate top-level product object.
It belongs inside the room because the generated artifacts are outputs of the room.

### Fleet

A fleet is the operating surface for live rooms of one room type.

Examples:

- Sales Fleet
- Onboarding Fleet
- Engagement Fleet
- Renewal Fleet

Fleet is not the room itself.
Fleet is the collection and operator surface for real live rooms.

Fleet must contain only:

- valid rooms
- live client-connected rooms
- rooms that are ready to be operated

Fleet must not contain:

- raw CRM records
- incomplete incoming records
- unresolved duplicates
- blocked intake items
- unqualified draft-only artifacts

### Triage

Triage is the intake gate before room creation or before a room becomes live.

Triage contains:

- CRM ingestions
- funnel submissions
- blocked records
- duplicates
- incomplete setups

Triage decides:

- what should become a room
- what should be held
- what should be merged
- what should be rejected

Triage does not operate live rooms.

### Intake Queue

Intake queue is the runtime ingestion layer that sits between source ingestion and triage or room creation.

It receives:

- CRM events
- funnel submissions
- billing events
- scheduling events
- other system inputs

It is responsible for:

- identity matching
- room-type routing
- required-data checks
- duplicate detection
- deciding whether a record can create or update a room automatically

Intake queue is not a fleet.
Intake queue is not a room.
Intake queue is not a room type.

It is the processing layer before a record becomes a live room or enters triage.

### Draft

A draft is the unpublished internal state of a room.

It represents:

- changes not yet published
- edits to slides/content
- client-facing updates still under review

Draft belongs to a room.
Draft is not a room type.
Draft is not triage.
Draft is not fleet.

## System Model

The room system should be understood like this:

```text
Sources
-> Intake queue
-> Triage (if needed)
-> Create room
-> Room becomes live
-> Room enters fleet
-> Operator fixes / reviews / publishes
```

That is the core product loop.

## Hierarchy

The hierarchy should be understood in this order:

### 1. Room Type

Defines the kind of room and how it behaves.

### 2. Triage
Handles records that intake queue could not safely turn into live rooms.

### 3. Room

Creates the actual client-connected room instance.

### 4. Fleet

Operates live rooms of a room type.

### 5. Draft

Represents unpublished changes inside one room.

## Route Hierarchy

The route structure should match the hierarchy.

### `/dashboard`

Cross-system entry point.

Purpose:

- show overall room health
- show which room type needs attention
- direct the operator into the correct fleet

The dashboard is not a mini fleet.

### `/dashboard/fleets`

Fleet directory.

Purpose:

- show what fleets exist
- show how many live rooms are in each
- show where risk exists by room type

### `/dashboard/fleet/[type]`

Fleet operating page.

Purpose:

- operate live rooms of one room type
- show which rooms need action
- let the operator move into fix/review/publish

Examples:

- `/dashboard/fleet/sales`
- `/dashboard/fleet/onboarding`
- `/dashboard/fleet/engagement`
- `/dashboard/fleet/renewal`

### `/dashboard/fleet/[type]/triage`

Triage page for one room type.

Purpose:

- review incoming records before they become rooms
- handle duplicates, missing data, and blocked intake

Examples:

- `/dashboard/fleet/sales/triage`
- `/dashboard/fleet/engagement/triage`

### `/dashboard/rooms/[id]`

Single room page.

Purpose:

- fix issues
- review draft changes
- preview the client-facing room
- publish the room update

This is the object-level workflow page.

Inside this page, the room can expose internal surfaces such as:

- Studio
- Truth
- Draft
- Live
- Documents

### `/dashboard/room-types`

Room type design and configuration page.

Purpose:

- define room types
- define entry rules
- define required data
- define defaults
- define automation and exception rules

### `/workspace`

Workspace-wide setup only.

Purpose:

- source connections
- CRM ingestion setup
- field mappings
- stage mappings
- workspace defaults
- branding
- shared setup

Workspace is not the main room operations surface.

Recommended sub-routes:

- `/workspace/sources`
- `/workspace/mappings`

## Page Responsibilities

### Dashboard

Dashboard should answer:

- which room type needs attention
- which fleet should be opened
- what to fix next

### Fleet

Fleet should answer:

- which live rooms need action
- what the client is experiencing
- what the operator should do next

### Triage

Triage should answer:

- which incoming records are not yet valid live rooms
- what is blocked
- what should be accepted, merged, held, or rejected

### Intake Queue

Intake queue should answer at the system level:

- what source records are entering
- how they are being matched
- what room type they route to
- whether they can create or update a room automatically
- whether they must be sent to triage

Intake queue is primarily a backend/runtime layer, not the main human operating page.

Human-facing review for failed or incomplete intake happens in triage.

### Room

Room should answer:

- what is wrong with this room
- what draft exists
- what the client will see
- whether it is ready to publish

### Room Types

Room types should answer:

- how this kind of room is created
- what makes it valid
- what defaults and automation apply

## Rules

These rules should hold everywhere in the product:

### Rule 1

Do not call raw incoming records “rooms”.

They are triage items until accepted into a real room.

### Rule 2

Do not call a mixed collection of records “fleet”.

Fleet means live rooms of one room type.

### Rule 3

Do not mix intake queue, triage, and fleet on the same primary page.

They are different jobs.

### Rule 4

Do not treat draft as its own top-level product object.

Draft is internal state inside a room.

### Rule 5

Do not treat slides as a separate product object above room.

Slides are internal structure inside the client portal room.

### Rule 6

Do not route raw CRM ingestion directly into fleet.

Source records must first pass through intake queue and, if needed, triage before becoming live rooms.

### Rule 7

Do not make studio view, truth, open portal, or document generator into top-level systems.

They are room-level surfaces inside one room.

## Product Interpretation

Using this hierarchy:

- room type = design layer
- intake queue = runtime ingestion layer
- triage = human intake gate
- room = client-connected artifact
- studio / truth / portal / documents = room-level surfaces
- fleet = operating surface for live rooms
- draft = unpublished room state

That is the correct separation.

## Final Model

```text
Dashboard
-> choose room type / fleet

Workspace
-> configure sources and mappings

Intake Queue
-> process source records before room creation

Triage
-> approve incoming records before live room creation

Fleet
-> operate live rooms

Room
-> fix / review / publish one room

Room Types
-> configure how rooms are created and governed
```

This is the hierarchy that should now be treated as canonical.
