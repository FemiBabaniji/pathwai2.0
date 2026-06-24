# Hospitality Portal Gap Closure And Widget Spec

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-19

Primary references:

- [HOSPITALITY_ACQUISITION_ENGINE_PORTAL_RESEARCH.md](./HOSPITALITY_ACQUISITION_ENGINE_PORTAL_RESEARCH.md)
- [HOSPITALITY_ACQUISITION_ENGINE_PORTAL_REDESIGN_SPEC.md](./HOSPITALITY_ACQUISITION_ENGINE_PORTAL_REDESIGN_SPEC.md)
- [HOSPITALITY_PORTAL_3_HOUR_EXECUTION_PLAN.md](./HOSPITALITY_PORTAL_3_HOUR_EXECUTION_PLAN.md)
- [HOSPITALITY_PORTAL_EDITOR_5_WEEK_PLAN.md](./HOSPITALITY_PORTAL_EDITOR_5_WEEK_PLAN.md)
- [HOSPITALITY_BRAND_RESEARCH_AND_OFFER.md](./HOSPITALITY_BRAND_RESEARCH_AND_OFFER.md)
- [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)
- [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
- [src/components/dashboard/RevenueRoomClientPortal.tsx](../src/components/dashboard/RevenueRoomClientPortal.tsx)
- [src/app/portal/[slug]/page.tsx](../src/app/portal/[slug]/page.tsx)

Benchmark references:

- Dock sales rooms: https://www.dock.us/solutions/sales
- Dock client portals: https://www.dock.us/solutions/client-portal
- Assembly client portal: https://assembly.com/client-portal

## 1. Purpose

This document explains how to close the gap between the current Hospitality portal and the target acquisition-room product described in the deck and benchmarked against Dock and Assembly.

The focus is practical:

- what is missing in the current system
- what new client-facing widgets are needed
- how the portal should relate to PDF deliverables
- what changes are required in the current codebase to support that model

This is the implementation bridge between research and actual portal refactor work.

## 2. Summary

The current Hospitality portal is not broken because it lacks a route, state model, or shareable link.

It is underdeveloped because:

- the room still speaks like an internal delivery workspace
- the widget set is too generic
- the PDF deliverable is treated like one more file tile instead of the center of the room
- persona differences exist in the templates, but they do not yet drive a fully different client-facing experience

The main product correction is:

- stop treating the portal as a generic seeded room
- start treating it as a live wrapper around a high-value branded deliverable

For Hospitality, the PDF is not an attachment.

It is the first commercial artifact.

The portal should be:

- the interactive frame around that artifact
- the place where evidence, decisions, and follow-up happen
- the living version of the package after the PDF is generated

## 2.1 Core system principle

The portal is not the source of truth.

The portal is the rendered version of a changing Hospitality data pack.

That means the system should be designed in this order:

1. define the canonical data pack
2. define how that data changes through the lifecycle
3. define how operators see and act on that data
4. define how customers see and act on that same data

The portal is therefore a visualization layer over structured room data.

It should not be treated as:

- a static page builder
- a set of disconnected copy blocks
- an isolated client UI with its own independent truth

It should be treated as:

- a projection of canonical room state
- a client-safe rendering of the same commercial state the operator sees
- a stage-aware visualization that changes as the package changes

## 2.2 Operator and customer projections

There should not be two unrelated systems.

There should be one underlying Hospitality data pack with at least two projections:

- `operator projection`
- `customer projection`

The operator projection can include:

- raw intake context
- enrichment output
- internal notes
- draft package versions
- automation state
- approval status
- hidden signals

The customer projection should include:

- approved package artifacts
- client-safe summaries
- visible proof
- allowed files
- allowed next actions
- current room framing

The important rule is:

- both views must derive from the same canonical state

That prevents the portal from turning into hand-written marketing copy disconnected from the real room data.

## 2.3 Data first, then visualization

Every major visual module should map back to structured data.

Examples:

- hero -> primary deliverable + room status + next action
- proof band -> metrics and evidence records
- package shelf -> deliverables and access rules
- updates widget -> version events
- decision rail -> lifecycle state + allowed actions

If a section cannot be tied back to room data, it is likely presentation filler and should be challenged.

## 3. Current Gap

## 3.1 What already exists

The current system already supports:

- public portal routes
- persisted `portalState`
- Hospitality templates and stage drafts
- generated stage configs and stage overrides
- widget rendering
- shareable room links
- intake-driven room creation

That is why this is a refactor, not a rebuild.

## 3.2 What is currently wrong

The room is still modeled as a generic revenue-room shell.

Evidence in the current code:

- generic stage framing such as `Discovery room`, `Recommendation room`, `Decision room`, `Delivery room`
- fallback first-screen copy such as `Welcome, [first name]`
- internal-summary blocks such as `Current client summary`
- internal process phrasing such as `How we're helping`
- seed widgets titled `What this workspace already knows`

This causes three visible product failures:

### Failure A: wrong first impression

The room explains your workflow instead of presenting the client's package.

### Failure B: weak document behavior

The PDF exists as a generic document widget, not as the commercial centerpiece of the room.

### Failure C: weak persona separation

Corporate, owner, and investor all still inherit the same generic room logic even when their template copy differs.

## 3.3 What this means in practice

Today the portal behaves like:

- a seeded workspace
- a project room
- a consulting status page

It needs to behave like:

- a premium response package
- a sales room
- a diligence room
- a concierge follow-up surface

## 4. Product Principle: The PDF Is The Anchor

The PDF should not be treated as one card inside the portal.

For Hospitality, the portal-PDF relationship should be:

1. the PDF is the canonical package artifact
2. the portal is the interactive surface around that artifact
3. every important room section should either:
   - explain the PDF
   - support the PDF
   - extend the PDF
   - collect feedback on the PDF
   - move the client to the next action after the PDF

In other words:

- the PDF is the static snapshot
- the portal is the live operating layer around it

## 4.1 The PDF is one projection of the data pack

The PDF should also be understood as a rendered artifact of the same system data.

That means:

- the PDF is not manually unrelated to the room
- the room is not a disconnected wrapper around a random attachment

Instead:

- the PDF is one formal projection of the commercial data pack
- the customer portal is the live interactive projection of that same pack
- the operator portal is the internal working projection of that same pack

This is the right model:

- data pack first
- PDF output second
- portal visualization third

All three should stay structurally related.

## 5. Target PDF-To-Portal Relationship

## 5.1 Required relationship model

Every Hospitality room should have a `primary deliverable`.

Examples:

- owner: `Revenue analysis PDF`
- corporate: `Matched stay proposal PDF`
- investor: `Portfolio overview PDF` or `Diligence brief PDF`

That primary deliverable should drive:

- the hero
- the first CTA
- the package shelf
- the proof widgets
- the review flow
- the update log

## 5.2 What the portal should do that the PDF cannot

The PDF is for polished packaging.

The portal should provide:

- live status
- richer navigation
- multiple supporting assets
- comments or follow-up actions
- version history
- progressive reveal
- stronger mobile viewing
- stakeholder-safe sharing
- next-step execution

## 5.3 Canonical relationship states

Each PDF should move through these states:

1. `seeded`
   - template output exists conceptually but no file yet
2. `draft_ready`
   - generated draft exists
3. `review_ready`
   - ready for internal approval
4. `client_visible`
   - shown in the portal
5. `superseded`
   - replaced by a newer version
6. `signed_off`
   - accepted, approved, or incorporated into the next phase

## 5.4 How this should appear in the portal

The room should make the PDF feel central by showing:

- a hero CTA that opens the package
- a spotlight widget for the primary PDF
- a supporting shelf for related files
- proof widgets whose numbers and claims map directly to package sections
- an update block that says what changed since the last version
- a clear next action tied to the package

## 5.5 Section-level relationship

The portal should eventually support mapping room widgets to PDF sections.

Example for corporate:

- proposal cover -> hero
- inventory shortlist -> availability widget
- pricing summary -> commercial widget
- terms / assumptions -> FAQ or terms widget
- next steps -> action widget

Example for owner:

- revenue upside summary -> hero
- comp set -> market proof widget
- management model -> offer widget
- next consultation step -> action rail

Example for investor:

- thesis / footprint -> hero
- portfolio KPIs -> metrics band
- diligence files -> secure data shelf
- NDA / next review -> gated action rail

## 6. Widget Problem

## 6.1 Current widget set is too generic

Current Hospitality widgets are mostly variations of:

- `summary`
- `data_grid`
- `documents`
- `next_steps`
- `faq`
- `timeline`
- `action_registry`
- `updates`

That is not enough for a strong acquisition room.

The problem is not only naming. The problem is interaction shape.

Current widgets are mostly text blocks with lists.

Dock- and Assembly-style rooms feel stronger because their modules behave more like:

- package viewers
- proof rails
- multi-asset shelves
- CTA-led action surfaces
- stakeholder review hubs

## 6.2 What better widgets need to do

Better widgets must:

- look like product modules, not note cards
- make the package feel tangible
- support commercial motion
- support stakeholder sharing
- translate PDF sections into interactive room blocks
- reveal the next action without exposing internal workflow language

## 7. Proposed Hospitality Widget System

The following widgets should become first-class Hospitality room types.

## 7.1 Hero package widget

Purpose:

- establish the promise of the room
- present the main package
- make the first action obvious

Required fields:

- eyebrow
- headline
- supporting sentence
- primary CTA
- secondary CTA
- package status
- trust badges

Use:

- first block of every room

## 7.2 Deliverable spotlight widget

Purpose:

- visually anchor the room around the primary PDF

Required fields:

- title
- file type
- version label
- preview summary
- open CTA
- download CTA
- last updated label
- section anchors

Use:

- owner analysis
- corporate proposal
- investor overview

## 7.3 Package shelf widget

Purpose:

- show the full room package, not just one file

Required fields:

- primary file
- supporting files
- labels
- status badges
- visibility / gated state

Use:

- proposal attachments
- market snapshots
- agreements
- diligence files

## 7.4 Proof band widget

Purpose:

- translate the strongest evidence from the PDF into immediate visual proof

Required fields:

- 3 to 5 metrics or claims
- optional source label
- optional comparison or range

Examples:

- owner: projected revenue, comp delta, occupancy range
- corporate: units matched, markets covered, response time
- investor: assets, markets, target yield, occupancy performance

## 7.5 Market evidence widget

Purpose:

- show comps, geography, inventory fit, or portfolio evidence

Possible formats:

- market cards
- unit cards
- comp tiles
- footprint view

Use:

- owner and corporate especially

## 7.6 Decision rail widget

Purpose:

- make the next decision explicit and easy

Possible actions:

- review package
- request changes
- schedule review
- approve proposal
- sign NDA
- send booking details

This should feel like a buyer-safe CTA rail, not an internal task list.

## 7.7 Stakeholder sharing widget

Purpose:

- support the fact that these rooms get forwarded

Capabilities:

- who this package is for
- safe-forward note
- recommended internal reviewers
- optional share guidance

This is especially useful for corporate and investor rooms.

## 7.8 Objection and FAQ widget

Purpose:

- answer the predictable blockers before they stop momentum

Examples:

- what happens after approval
- what is included
- how quickly units can be secured
- how access works after NDA

This should feel like objection handling, not generic FAQ filler.

## 7.9 Version and updates widget

Purpose:

- show what changed since the last package version

Needed because:

- PDF rooms lose clarity when stakeholders cannot tell whether they are reviewing the latest version

Fields:

- version label
- change summary
- timestamp
- latest editor / owner

## 7.10 Confidential access widget

Purpose:

- support investor and sensitive corporate flows

Capabilities:

- NDA state
- gated assets
- secure unlock CTA
- access scope text

## 7.11 Concierge contact widget

Purpose:

- keep the room feeling like high-touch service, not software-only self-service

Fields:

- owner / concierge name
- role
- response promise
- message CTA
- meeting CTA

## 8. Persona-Specific Widget Stacks

## 8.1 Owner room

Recommended first-screen stack:

1. Hero package widget
2. Deliverable spotlight: revenue analysis
3. Proof band: revenue upside, occupancy, comp delta
4. Market evidence: comparable properties and positioning
5. Decision rail: schedule consult, request management review
6. Package shelf: analysis PDF, management overview, agreement preview

## 8.2 Corporate room

Recommended first-screen stack:

1. Hero package widget
2. Deliverable spotlight: matched stay proposal
3. Proof band: matched units, markets, timing, coverage
4. Market evidence: unit cards / location fit / pricing bands
5. Stakeholder sharing widget
6. Decision rail: review proposal, share internally, confirm next step
7. Package shelf: proposal, rate sheet, terms, contract draft

## 8.3 Investor room

Recommended first-screen stack:

1. Hero package widget
2. Deliverable spotlight: portfolio overview
3. Confidential access widget
4. Proof band: footprint, occupancy, revenue, target yield
5. Diligence shelf: NDA-gated files
6. Decision rail: sign NDA, request diligence session, ask for full package

## 9. Required Data Contract Changes

The current widget contract is too generic for this product.

Hospitality needs a more explicit content model.

## 9.1 New widget kinds

Recommended additions:

- `hero_package`
- `deliverable_spotlight`
- `package_shelf`
- `proof_band`
- `market_evidence`
- `decision_rail`
- `stakeholder_sharing`
- `version_updates`
- `confidential_access`
- `concierge_contact`

Existing generic widgets can remain, but they should not dominate first-screen Hospitality rooms.

## 9.2 Canonical Hospitality data pack

The room should eventually be driven by an explicit Hospitality data pack instead of only stage configs and widget arrays.

Suggested top-level shape:

```ts
type HospitalityDataPack = {
  room: {
    id: string;
    template: "owner" | "corporate" | "investor";
    lifecycleStage: "intake" | "conversion" | "decision" | "post_signature";
    visibilityState: "private" | "client_visible" | "gated";
  };
  parties: {
    ownerTeam: Array<{ name: string; role: string; email?: string }>;
    customerContacts: Array<{ name: string; role?: string; email?: string }>;
    stakeholders?: Array<{ name: string; role?: string; visibility: "operator" | "customer" }>;
  };
  deliverables: HospitalityDeliverable[];
  evidence: Array<{
    id: string;
    kind: "metric" | "market_comp" | "inventory_match" | "portfolio_kpi" | "pricing_summary";
    label: string;
    value: string;
    summary?: string;
    visibility: "operator" | "customer" | "both";
  }>;
  actions: Array<{
    id: string;
    kind: "review_package" | "schedule_call" | "request_changes" | "approve" | "sign_nda" | "book";
    label: string;
    visibility: "operator" | "customer" | "both";
    enabled: boolean;
  }>;
  access: {
    ndaRequired?: boolean;
    ndaAccepted?: boolean;
    gatedSectionIds?: string[];
  };
  activity: Array<{
    id: string;
    type: "version_created" | "file_added" | "viewed" | "booked_call" | "approved" | "enrichment_applied";
    at: string;
    summary: string;
    visibility: "operator" | "customer" | "both";
  }>;
};
```

The point is not the exact interface.

The point is that Hospitality needs a canonical data object that can feed:

- the customer room
- the operator room
- PDFs
- notifications
- automation
- analytics

## 9.3 Deliverable entity

The room should have an explicit deliverable model separate from generic widget copy.

Suggested shape:

```ts
type HospitalityDeliverable = {
  id: string;
  kind: "analysis_pdf" | "proposal_pdf" | "overview_pdf" | "agreement_pdf" | "rate_sheet" | "supporting_file";
  title: string;
  summary: string;
  fileName?: string;
  previewUrl?: string;
  downloadUrl?: string;
  versionLabel?: string;
  status: "seeded" | "draft_ready" | "review_ready" | "client_visible" | "superseded" | "signed_off";
  primary: boolean;
  gated?: boolean;
  relatedStageSlug?: string;
  anchors?: Array<{
    id: string;
    label: string;
    targetWidgetId?: string;
  }>;
};
```

## 9.4 Widget-to-deliverable relation

Each widget should be able to reference one or more deliverables.

Suggested relationship fields:

- `primaryDeliverableId`
- `relatedDeliverableIds`
- `sourceAnchorIds`
- `visibilityRule`

That lets the room answer:

- what document this widget belongs to
- what section of the package it explains
- whether it should be shown yet

## 9.5 Persona-specific presets

Templates should define not just stage widgets, but widget presets per persona and stage.

That means the Hospitality template layer should eventually own:

- hero structure
- deliverable structure
- proof set
- CTA set
- gated sections

not just a generic list of widget kinds.

## 9.6 Projection model

The renderer should eventually stop thinking in terms of:

- fixed hardcoded room stages with fallback copy

and instead think in terms of:

- `canonical Hospitality data pack`
- `operator projection`
- `customer projection`
- `PDF projection`

That means a projection step should transform canonical room data into:

- operator widgets and controls
- customer widgets and copy
- document render inputs

This keeps the product coherent as the room changes through the lifecycle.

## 10. Codebase Impact

## 10.1 `src/lib/hospitality/templates.ts`

Needs to evolve from:

- generic stage schema
- generic widget-kind lists

into:

- richer Hospitality widget presets
- deliverable definitions
- persona-first stage composition
- visibility / gating metadata

## 10.2 `src/lib/hospitality/automation-room.ts`

This is where most of the content gap currently lives.

It needs to stop generating:

- `What this workspace already knows`
- generic `What happens next`
- generic workspace framing

It needs to generate:

- deliverable-first hero content
- persona-specific widget stacks
- document relations
- versioned package metadata
- projections derived from canonical Hospitality room data

It should move toward generating:

- canonical Hospitality data pack state
- customer-facing stage projections
- operator-facing stage projections
- document projection inputs

## 10.3 `src/components/dashboard/RevenueRoomClientPortal.tsx`

This file currently carries strong generic-room assumptions.

It needs to be refactored so Hospitality rooms can:

- suppress generic fallback copy
- render the new widget families
- make the package shelf and spotlight feel premium
- show stronger first-screen hierarchy
- support gated sections cleanly

This is not just a copy edit. It is a component architecture change.

The renderer should increasingly become:

- a visualization layer for projected room data

not:

- the place where Hospitality room meaning is invented via fallback copy

## 10.4 `src/app/portal/[slug]/page.tsx`

This route is mostly fine.

Its role is to:

- load portal state
- pass the right state into the renderer
- respect access gating

The main changes are upstream in state shape and downstream in presentation.

## 11. Rollout Plan

## Phase 1: Replace the first screen

Goal:

- make the room immediately feel client-facing

Build:

- new hero widget
- deliverable spotlight
- package shelf
- proof band
- persona-specific first-screen layout

Acceptance:

- a screenshot of the first screen reads like a premium package, not an internal room

## Phase 2: Add document relations

Goal:

- make the PDF truly central

Build:

- explicit deliverable entity
- version labels
- package shelf relationships
- widget-to-document references

Acceptance:

- every major first-screen widget can be traced to a package artifact

## Phase 3: Add progressive reveal and gating

Goal:

- support investor and advanced corporate flows

Build:

- NDA gate support
- hidden sections
- visibility rules
- secure unlock states

Acceptance:

- investor room can feel like a real diligence surface

## Phase 4: Add revision clarity and interaction quality

Goal:

- make the room behave like a live package, not a static upload area

Build:

- version updates widget
- package change summaries
- stronger CTA rails
- stakeholder-safe review states

Acceptance:

- the room supports iterative package review without confusion

## 12. Acceptance Criteria

The gap is meaningfully closed when all of the following are true:

- the first screen is centered on a package, not a workspace explanation
- the main CTA opens a real deliverable
- the PDF is clearly the anchor artifact of the room
- supporting widgets feel tied to the package, not random room content
- owner, corporate, and investor rooms feel visibly different
- the room is safe to forward to internal stakeholders
- the room feels closer to a premium sales room than to a consulting dashboard

## 13. Bottom Line

The current Hospitality portal is not far from the target in platform terms.

It is far in product terms because the content model and widget model are still too generic.

The fastest path is not:

- polish the existing generic widgets

The fastest path is:

- introduce Hospitality-specific widget families
- make the PDF the anchor of the room
- refactor the seeded first-screen architecture around package, proof, and next action

That is the shortest route from the current room to a real acquisition portal.
