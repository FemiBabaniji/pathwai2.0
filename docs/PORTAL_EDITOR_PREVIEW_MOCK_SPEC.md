# Portal Editor Preview Mock Spec

Version: `0.1.0`

This document governs the public mock at `/portal-editor-preview`.

## Purpose

The mock exists to do three things:

1. validate the editor and portal spec
2. rehearse Mike's key workflows end to end
3. align engineering, design, and stakeholder understanding around one concrete artifact

## Fixture Contract

The immutable source of truth lives in:

- [fixture.ts](/Users/femiade/CoArray/src/app/portal-editor-preview/fixture.ts:1)

It defines:

- one instance: Sarah Chen / Acme Financial
- pinned template lineage: `techflow-b2b-demo-v3`
- four stages mapped onto the current room runtime:
  - `discovery` -> Intake
  - `recommendation` -> Discovery
  - `decision` -> Proposal
  - `delivery` -> Onboarding
- stage and widget automations
- signal and observation history
- ledger events
- Sarah activity and contributions
- document widgets in distinct lifecycle states

The mock may mutate local copies of this fixture, but reset must always restore the original fixture exactly.

## State Machine

The mock owns these explicit top-level states:

- editor mode: viewing vs editing
- active stage
- selected target: none, stage, widget
- right panel mode: registry vs editor
- right panel tab: content, automations, display
- document tab: upload, generate, auto-generate
- inspector open/closed
- inspector tab: observations, signals, events, activity
- publish state: draft changes, publishing, published

The editor runtime owns canvas-local state; the wrapper owns inspector/publish/reset state and receives live editor snapshots through prototype callbacks.

## Required Flows

The mock is considered functional when these flows work without dead ends:

1. Mike customizes the proposal stage
2. Mike configures kickoff slides for auto-generation
3. Mike opens the inspector and drills into observations, signals, and events
4. Mike inserts a new widget into discovery and edits it
5. Mike manually generates a proposal draft, accepts it, and sees the widget state update

## Coverage Checklist

Portal structure:

- [x] hero with greeting, subtitle, stage label, banner styling
- [x] advisor information and note
- [x] task strip and action tiles
- [x] mixed widget grid
- [x] stage progress navigation
- [x] view/edit mode toggle

Widgets:

- [x] multiple widget kinds represented
- [x] widget selection and right-panel population
- [x] insertion handles and widget add flow
- [x] delete and reorder controls
- [x] customized markers on instance-specific content

Document widget:

- [x] upload tab
- [x] generate tab
- [x] auto-generate tab
- [x] current file preview/status block
- [x] generating state
- [x] preview-ready state
- [x] approved state
- [x] configured-but-not-triggered state

Stage editing:

- [x] stage selection via hero click
- [x] stage content editing
- [x] stage automations
- [x] stage display settings

Automations:

- [x] existing automation list
- [x] empty state
- [x] add automation
- [x] edit automation
- [x] delete automation
- [x] trigger catalog
- [x] action catalog

Inspector:

- [x] observations tab
- [x] signals tab
- [x] events tab
- [x] activity tab
- [x] detail drill-down
- [x] live automation snapshot
- [x] live document-lifecycle snapshot

Global:

- [x] publish button with local state
- [x] share link copy
- [x] reset to fixture
- [x] last saved / mock publish label

Deferred intentionally:

- [ ] backend persistence
- [ ] auth
- [ ] real file uploads
- [ ] real AI generation
- [ ] mobile polish
- [ ] accessibility pass

## Governance

- Changes to the mock are spec changes.
- The fixture is versioned.
- Divergence from this mock during implementation must be deliberate and documented.
- Reset behavior is part of the contract, not a convenience feature.

## Implementation Surface

Main route:

- [page.tsx](/Users/femiade/CoArray/src/app/portal-editor-preview/page.tsx:1)
- [PortalEditorPreviewClient.tsx](/Users/femiade/CoArray/src/app/portal-editor-preview/PortalEditorPreviewClient.tsx:1)

Canonical editor runtime:

- [RevenueRoomClientPortal.tsx](/Users/femiade/CoArray/src/components/dashboard/RevenueRoomClientPortal.tsx:1)

This mock is a `V0.1` product-spec artifact, not production behavior.
