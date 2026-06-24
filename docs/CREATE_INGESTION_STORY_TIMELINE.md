# `/create` Ingestion Story Timeline

This document defines the `/create` ingestion page as a customer workflow over time, always in direct relation to the backend truth model and the FDE workflow.

It exists to prevent the page from drifting into either:

- a generic settings dashboard
- a visual mockup with no durable system meaning

The page should mirror how an FDE actually works:

1. choose the first useful source
2. define what the system should pay attention to
3. decide how that source is allowed to affect canonical state
4. connect and sync it
5. review what enters the system
6. understand what downstream outputs are now affected

## Backend alignment

This page is not just UI.
Each visible state must correspond to real backend objects and transitions.

Core backend layers:

- `engagement_integrations`
- source policy settings inside integration configuration
- `evidence`
- `candidate`
- canonical workflow objects such as `decision`, `risk`, `action`, `deliverable`
- revisions
- render dependencies
- published renders

Related docs:

- [FDE_WORKFLOW.md](/Users/femiade/my-next-app/docs/FDE_WORKFLOW.md)
- [CANONICAL_WORKFLOW_TRUTH_MODEL.md](/Users/femiade/my-next-app/docs/CANONICAL_WORKFLOW_TRUTH_MODEL.md)
- [SOURCE_POLICY_MODEL.md](/Users/femiade/my-next-app/docs/SOURCE_POLICY_MODEL.md)

## Main principle

The page must tell a story of legitimacy:

```text
source chosen
  -> source policy defined
  -> source connected
  -> evidence synced
  -> candidates created
  -> candidates reviewed
  -> canonical state updated
  -> outputs affected
```

The UI should follow this sequence.

## User story timeline

### Stage 1. Choose the first useful source

User intent:

- "Where should this engagement start pulling context from?"

FDE meaning:

- identify the source that best matches the client's real operating center

Backend state involved:

- existing `engagement_integrations`
- available integration providers
- saved connection state

UI should show:

- a compact source chooser
- one selected source at a time
- connection state
- queue count from that source

UI should not show yet:

- deep configuration
- output template controls
- advanced routing fields

Why:

- source choice is the first branch in the workflow
- it is not the entire page

### Stage 2. Define what counts

User intent:

- "Before I turn this on, what will it actually pull and what will it ignore?"

FDE meaning:

- define source trust
- define source role
- define review threshold
- define routing constraints

Backend state involved:

- source policy settings
- ingestion config
- allowed / blocked object types
- review policy
- suggested room and block type

UI should show:

- source role
- trust
- review policy
- publication scope
- focus topics
- ignore topics
- source-specific filters

UI should also show:

- a plain-English policy summary
- a short effect preview:
  - route
  - review rule
  - candidate type bias

Why:

- this is the trust boundary
- if this is unclear, the source should not be connected yet

### Stage 3. Commit: connect or sync

User intent:

- "I am ready to turn this source on."

FDE meaning:

- move from planned policy to live evidence ingestion

Backend transition:

- draft policy persisted
- integration enabled
- provider OAuth connection established
- sync lifecycle can begin

UI should show one dominant action:

- `Connect <provider>`
- `Enable integration`
- `Sync now`

The dominant action should depend on backend state:

- no integration row yet -> save draft then connect
- integration disabled -> enable
- connected + enabled -> sync

Why:

- this is the commitment moment
- it should be visually stronger than all secondary controls

### Stage 4. Observe what happened

User intent:

- "What did the system do once I turned this on?"

FDE meaning:

- confirm the source is functioning
- confirm the policy is shaping intake correctly

Backend state involved:

- last sync time
- sync summary
- errors
- queue counts
- health status

UI should show:

- latest sync status
- queued item count
- errors if present
- basic health

UI should not bury this beneath fields.

Why:

- the user needs fast feedback after commitment
- otherwise trust drops immediately

### Stage 5. Review system consequences

User intent:

- "What does this source now affect?"

FDE meaning:

- understand downstream consequences of source policy

Backend state involved:

- pending candidates
- candidate policy applications
- routing target
- render dependencies
- output targets

UI should show:

- pending review count
- room target
- candidate bias
- outputs affected

This belongs in a side rail or compact effect panel, not mixed into the main form.

Why:

- it helps the FDE understand system consequence without overwhelming the primary setup path

### Stage 6. Refine only if needed

User intent:

- "The source works. Now I need to make it more precise."

FDE meaning:

- tighten filters
- change review thresholds
- constrain publication
- adjust output formatting

Backend state involved:

- updated source policy
- updated output template selection
- updated automation flags

UI should show these as advanced or secondary controls.

Why:

- most users should not hit deep controls before the source is working
- advanced configuration is refinement, not onboarding

## Screen architecture

The page should have three layers.

### 1. Top: source chooser

Purpose:

- choose the current source path

Contains:

- source cards
- state badge
- queue count

Does not contain:

- heavy explanation
- deep controls

### 2. Center: dominant setup flow

Purpose:

- configure one selected source through the trust -> connect -> observe sequence

Contains:

- selected source title
- current state
- dominant action
- progressive setup sections

This is the main page.

### 3. Side rail: effects and downstream status

Purpose:

- show what the selected source affects

Contains:

- queue count
- route target
- last sync
- outputs affected
- templates in use

This rail is not a second workspace.

## What to remove from the page

The page should not default to:

- mirrored `inputs` and `outputs` sections
- equal-weight columns
- repeated helper copy describing the same state
- advanced fields before the commitment action
- output configuration as a peer to source setup

Those patterns describe the backend too early.

## What the page governs in backend terms

Every visible action should map cleanly to backend truth:

- choose source
  - selects an `engagement_integration`

- edit policy
  - updates source policy + ingestion config

- connect
  - creates or enables integration + OAuth state

- sync
  - creates evidence revisions
  - runs policy evaluation
  - creates candidates

- observe result
  - reads sync summary and queue deltas

- review effect
  - reads candidate count and downstream route/output impact

This is the required juxtaposition:

- UI step == backend stage

If a UI section does not map to a backend transition or observable state, it should not be prominent.

## How this supports the FDE workflow

From [FDE_WORKFLOW.md](/Users/femiade/my-next-app/docs/FDE_WORKFLOW.md), the FDE is doing:

- defining system boundaries
- designing the input model
- deciding source trust and source role
- defining what the system must capture
- shaping outputs for different audiences

This page only needs to support the slice of that work that belongs to ingestion setup:

- choose source
- define trust
- define what counts
- activate source
- observe intake
- understand downstream impact

It should not try to expose the entire Artefact operating model at once.

## Implementation priority

### Phase 1

- top chooser becomes the main entry
- center becomes one selected-source setup flow
- side rail becomes effect summary

### Phase 2

- convert tabs into step-based sections
- add explicit state labels:
  - draft
  - connected
  - syncing
  - attention needed

### Phase 3

- show live queue preview for the selected source
- show exact outputs affected by selected source policy
- connect candidate explanations to the rail

## Success criteria

The page is successful when a new FDE can answer, in order:

1. What source am I setting up?
2. What will this source pull?
3. How is it trusted?
4. What should I do next?
5. What happened after I did it?
6. What now depends on this source?

If they cannot answer those six questions quickly, the page is still describing configuration instead of guiding workflow.
