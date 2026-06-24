# Hospitality Acquisition Engine Portal Research

Status: Working research brief  
Owner: Product Engineering  
Last Updated: 2026-04-19

Primary source:

- Local source deck: `/Users/femiade/Downloads/The Hospitality Brand_ The Acquisition Engine.pptx.pdf`

Related implementation references:

- [docs/HOSPITALITY_PORTAL_EDITOR_5_WEEK_PLAN.md](./HOSPITALITY_PORTAL_EDITOR_5_WEEK_PLAN.md)
- [docs/HOSPITALITY_ACQUISITION_ENGINE_PORTAL_REDESIGN_SPEC.md](./HOSPITALITY_ACQUISITION_ENGINE_PORTAL_REDESIGN_SPEC.md)
- [docs/HOSPITALITY_PORTAL_GAP_CLOSURE_AND_WIDGET_SPEC.md](./HOSPITALITY_PORTAL_GAP_CLOSURE_AND_WIDGET_SPEC.md)
- [docs/HOSPITALITY_BRAND_RESEARCH_AND_OFFER.md](./HOSPITALITY_BRAND_RESEARCH_AND_OFFER.md)
- [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)
- [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
- [src/app/portal/[slug]/page.tsx](../src/app/portal/[slug]/page.tsx)
- [src/components/dashboard/RevenueRoomClientPortal.tsx](../src/components/dashboard/RevenueRoomClientPortal.tsx)

External product references:

- Dock sales rooms: https://www.dock.us/solutions/sales
- Dock client portals: https://www.dock.us/solutions/client-portal
- Assembly client portal: https://assembly.com/client-portal

## 1. Purpose

This document captures the actual portal and journey requirements implied by `The Hospitality Brand: The Acquisition Engine`, not the current CoArray implementation.

The goal is to use the deck as the design truth for:

- owner acquisition rooms
- corporate booking rooms
- investor diligence rooms
- the relationship between PDF deliverables, shared workspaces, nurture, and handoff

This is not a generic Hospitality notes file. It is the product brief for how the public-facing acquisition room should behave.

## 2. Executive Read

The deck is not pitching "a portal."

It is pitching an acquisition engine with four visible conversion surfaces:

1. branded intake
2. automated branded PDF deliverable
3. shared workspace URL
4. nurture and handoff automation

The workspace is only one step in the engine. It exists to continue momentum after the first response, not to explain internal process.

That means the current Hospitality room is strategically misframed. It behaves like an internal workspace preview. The deck demands a premium conversion room.

## 3. What The Deck Actually Says

### 3.1 Overall thesis

The deck defines the business problem as:

- premium inquiries arrive
- response is too slow
- analysis is manual
- follow-up is weak
- high-value leads are lost

The solution is an engine with three stages:

1. `Intake`
2. `Conversion`
3. `Retention`

Retention is explicitly handed off into `HB Club`, which means the portal should not try to be the forever-home for every long-term interaction. It should be the conversion surface that leads into the membership ecosystem after signature.

### 3.2 The one-engine / three-flow model

The deck defines one engine with three specialized flows:

- `Owner`
  - automated property analysis
  - branded intake
  - personalized workspace URL
  - 30-day nurture
- `Corporate`
  - group booking intake engine
  - account-tailored proposal PDF
  - shared workspace per account
  - concierge nurture
- `Investor`
  - confidential inquiry gateway
  - NDA-gated data workspace
  - portfolio overview document
  - quarterly updates

This means the portal shell can be shared, but the opening promise, content stack, and gated assets must be persona-specific.

## 4. Page-By-Page Research Notes

### Page 1

`The Hospitality Brand: The Acquisition Engine`

Interpretation:

- this is a growth system, not a room editor pitch
- the room should feel commercially sharp, fast, and premium
- the visual tone should imply a revenue engine, not a back-office dashboard

### Page 2

Problem statement:

- inquiries sit
- response is slow
- follow-up is manual

Portal implication:

- the first room screen must prove speed
- the room should feel like an immediate response artifact
- "we organized your request internally" is the wrong message

### Page 3

Strategy statement:

- intake
- conversion
- retention

Portal implication:

- the room belongs to the `conversion` layer
- it must bridge intake into commitment
- after signature, the room should either transform into a handoff state or explicitly route into HB Club / account-mode

### Page 4

Operating plan:

- one engine
- three flows
- thirty-day build

Portal implication:

- the experience should reuse the same system primitives
- but owner, corporate, and investor need visibly different hero states and information architecture

### Page 5

Owner journey:

1. branded intake
2. instant analysis
3. personal workspace
4. 30-day nurture
5. Slack alert on engagement

Portal implication:

- the owner room should open on the analysis deliverable
- the page should center projected revenue, comps, upside, and management position
- the workspace is a "personal analysis room", not a "discovery room"

### Page 6

Corporate journey:

1. structured inquiry
2. tailored proposal
3. shared workspace
4. multi-touch nurture
5. clean handoff

Portal implication:

- the corporate room should open on the proposal package
- the workspace should act as a source of truth for multiple stakeholders
- it should emphasize matched units, pricing, photos, terms, and next booking action

### Page 7

Investor journey:

1. confidential inquiry
2. NDA-gated overview
3. data workspace
4. quarterly nurture
5. direct line on high-intent signals

Portal implication:

- investor rooms must feel private and institutional
- access control is part of the product, not a side detail
- the room should lead with portfolio metrics, footprint, thesis, and controlled data access

### Page 8

Beyond phase 1:

- acquisition feeds HB Club
- signed parties become members

Portal implication:

- post-signature mode should feel like a transition, not a dead-end
- the room should clearly support handoff and provisioning

### Page 9

The close:

- real working demo
- 5-day milestone
- performance guarantee

Portal implication:

- the product promise is outcome-heavy
- the room should communicate confidence, immediacy, and proof
- it should not read like a general-purpose portal builder demo

## 5. What The Portal Must Be

The deck implies the portal must be:

- branded
- immediate
- deliverable-led
- trust-building
- action-oriented
- persona-specific
- commercially legible

The deck does not imply a portal that is:

- internal-team explanatory
- process-first
- generic across all personas
- centered on admin language like "workspace"
- framed as a status board before it proves value

## 6. Required Experience Model

### 6.1 Order of value

Every Hospitality room should present value in this order:

1. `Why this room exists`
2. `What has already been prepared`
3. `What the recipient should review now`
4. `What action to take next`
5. `What happens if they do nothing`

The current implementation over-indexes on:

1. stage label
2. internal summary
3. generic next-step checklist

That is the wrong order for an acquisition engine.

### 6.2 Core room primitives

Across all three flows, the room should be built from these client-facing primitives:

- hero promise
- primary deliverable shelf
- proof / evidence band
- next required action
- support / concierge lane
- timeline or response expectation
- stakeholder-safe sharing surface

### 6.3 Deliverable-first rule

The first major content block should be the deliverable that justifies the room:

- owner: analysis / revenue case
- corporate: proposal / inventory match
- investor: overview / diligence package

The room should not open with a generic narrative summary if a stronger commercial artifact exists.

## 7. Persona-Specific Room Requirements

### 7.1 Owner room

Primary job:

- convert owner curiosity into management agreement momentum

Opening promise:

- "Here is your property analysis and the revenue case for partnering with HB."

The room should foreground:

- property snapshot
- projected revenue or yield range
- comparable units / market comps
- management advantages
- booking or consultation CTA

The room should de-emphasize:

- generic workflow explanation
- internal phrasing like "what this workspace already knows"

### 7.2 Corporate room

Primary job:

- turn a group-stay inquiry into coordinated internal approval and booking readiness

Opening promise:

- "Here is your tailored accommodation proposal, matched units, and booking path."

The room should foreground:

- matched unit package
- pricing and duration fit
- unit photos and market coverage
- stakeholder-safe shared review
- next call / booking action

The room should support:

- multiple viewers
- one shared source of truth
- clean handoff to booking operations

### 7.3 Investor room

Primary job:

- move a private investor conversation into controlled diligence and operator conviction

Opening promise:

- "Here is the confidential portfolio overview and operator fit package."

The room should foreground:

- NDA gate or confidentiality state
- portfolio overview
- unit economics and market footprint
- pitch decks / quarterly reports
- high-trust contact path

The room should feel:

- private
- institutional
- clean
- sparse rather than decorative

## 8. Current Implementation Mismatch

### 8.1 Where the mismatch lives

The current client-facing room is driven by:

- [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)
- [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
- [src/components/dashboard/RevenueRoomClientPortal.tsx](../src/components/dashboard/RevenueRoomClientPortal.tsx)

The renderer is flexible enough. The main problem is the seeded content and stage framing.

### 8.2 Symptoms in the current room

Current screenshot language includes patterns like:

- `Welcome, Aray`
- `What this workspace already knows`
- `How we're helping`
- `What happens next`
- `Discovery room`

Why that is wrong:

- it centers CoArray's process instead of HB's offer
- it reads like an internal operating room
- it explains context before proving value
- it underplays the PDF / proposal / analysis artifact that should be carrying the sale

### 8.3 Root cause

The Hospitality seed builder currently creates:

- generic discovery / recommendation / decision / delivery stage framing
- internal-summary copy
- data-grid labels optimized for operator context
- room actions that feel like task management rather than buyer momentum

## 9. Target Information Architecture

The portal should keep the same broad frame but change the content hierarchy.

### 9.1 Hero section

The hero should answer:

- what was prepared
- why it matters
- what to open first

It should not primarily answer:

- what the workspace is
- what the internal team is doing

### 9.2 Primary content rail

The first screen should prioritize:

1. primary deliverable
2. supporting proof
3. action required

Not:

1. internal summary
2. admin data
3. general-purpose widgets

### 9.3 Support rail

The side panel should reinforce:

- response expectations
- concierge / owner contact
- open items
- share-safe status

It should not feel like a PM board.

## 10. Content Rules For The Redesign

### 10.1 Replace internal language

Avoid:

- workspace
- internal summary
- discovery room
- what this workspace already knows
- how we're helping

Prefer:

- analysis
- proposal
- overview
- portfolio
- booking path
- next decision
- shared review
- private data room
- launch plan

### 10.2 Lead with proof

If a PDF or document package exists, it should anchor the page.

Examples:

- "Revenue Analysis"
- "Matched Stay Proposal"
- "Portfolio Overview"

### 10.3 Show momentum

The room should always imply:

- fast response
- prepared materials
- a clear next move

The deck sells momentum. The room should do the same.

## 11. Concrete Product Requirements

### 11.1 Owner

Need:

- analysis shelf
- comp snapshot
- revenue upside summary
- book-a-call CTA
- nurture-aware follow-up state

### 11.2 Corporate

Need:

- proposal shelf
- matched-units gallery
- pricing summary
- stakeholder review state
- booking handoff CTA

### 11.3 Investor

Need:

- confidentiality gate
- portfolio overview shelf
- metrics band
- diligence resources
- repeated-engagement signal path for direct follow-up

## 12. Implementation Direction

### 12.1 What should change first

1. Hospitality template copy and preview model
2. Hospitality room seed builder
3. Public room hero and summary semantics
4. Persona-specific action-registry defaults

### 12.2 What does not need to change first

- the entire portal rendering engine
- the invite/access model
- the `n8n` intake flow
- the room hydration contract shape

### 12.3 Immediate design objective

Turn the Hospitality room from:

- "a seeded internal workspace"

into:

- "a branded conversion room built around the promised deliverable"

## 13. Working Design Principle

The best shorthand from this deck is:

`PDF first, room second, nurture third, handoff fourth`

The room is not the product in isolation. It is the persistent layer between:

- the initial analysis / proposal
- the follow-up sequence
- the final handoff into signed account or HB Club

That principle should drive the portal redesign.
