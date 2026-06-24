# Hospitality Acquisition Engine Portal Redesign Spec

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-19

Primary references:

- [HOSPITALITY_ACQUISITION_ENGINE_PORTAL_RESEARCH.md](./HOSPITALITY_ACQUISITION_ENGINE_PORTAL_RESEARCH.md)
- [HOSPITALITY_PORTAL_GAP_CLOSURE_AND_WIDGET_SPEC.md](./HOSPITALITY_PORTAL_GAP_CLOSURE_AND_WIDGET_SPEC.md)
- [HOSPITALITY_PORTAL_EDITOR_ARCHITECTURE_AND_DRAG_DROP_PLAN.md](./HOSPITALITY_PORTAL_EDITOR_ARCHITECTURE_AND_DRAG_DROP_PLAN.md)
- [HOSPITALITY_BRAND_RESEARCH_AND_OFFER.md](./HOSPITALITY_BRAND_RESEARCH_AND_OFFER.md)
- [HOSPITALITY_PORTAL_EDITOR_5_WEEK_PLAN.md](./HOSPITALITY_PORTAL_EDITOR_5_WEEK_PLAN.md)
- [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)
- [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
- [src/app/portal/[slug]/page.tsx](../src/app/portal/[slug]/page.tsx)
- [src/components/dashboard/RevenueRoomClientPortal.tsx](../src/components/dashboard/RevenueRoomClientPortal.tsx)

External product references:

- Dock sales rooms: https://www.dock.us/solutions/sales
- Dock client portals: https://www.dock.us/solutions/client-portal
- Assembly client portal: https://assembly.com/client-portal
- Assembly product overview: https://assembly.com/

## 1. Purpose

This spec translates the Hospitality Brand acquisition deck into an implementation target for the public-facing room.

The deck already defines the commercial product:

- branded intake
- fast response artifact
- shared workspace
- nurture and handoff

This spec defines how the workspace portion should behave so it supports that engine instead of behaving like an internal ops room.

## 2. Design Goal

Turn the current Hospitality portal from:

- a seeded internal workspace with client-safe wording

into:

- a premium acquisition room that feels like the branded continuation of a proposal, analysis package, or diligence package

Success means:

- the room immediately communicates value
- the user knows what to review first
- the next action is obvious
- the room can be safely shared with internal stakeholders
- the room supports nurture and handoff without becoming a cluttered PM tool

For the current phase, one structural rule is explicit:

- keep the current header shell
- change the body so it feels like a Dock sales room with Apple-like widget calmness

That means:

- smooth customer rendering from the data pack
- smooth operator authoring through projection defaults and low-friction widget editing
- no fake widget chrome when real data is absent

## 3. What We Learned From The Deck

The deck requires three distinct room experiences inside one engine:

- `Owner`
  - analysis-led
  - revenue and comp proof
  - consultation / agreement momentum
- `Corporate`
  - proposal-led
  - matched inventory and pricing
  - multi-stakeholder review and booking handoff
- `Investor`
  - confidentiality-led
  - data-room trust and institutional posture
  - staged access to diligence materials

The current room fails because it opens with internal narrative structures:

- discovery room
- what this workspace already knows
- how we're helping
- what happens next

Those phrases explain process. They do not sell confidence, speed, or value.

## 4. External Product Research

This section separates direct product findings from design inference.

### 4.1 Verified patterns from Dock

From Dock's official product pages:

- one shareable link for the buyer or customer relationship
- reusable templates that auto-personalize with CRM data
- hidden sections that reveal as the deal progresses
- collaborative plans, timelines, comments, and deliverables
- white-label branding and custom domains
- rich embeds for PDFs, videos, dashboards, forms, and pricing artifacts
- buyer and client engagement analytics
- secure access controls by email, domain, magic link, or Google sign-in
- ability to keep the relationship in one workspace across sales, onboarding, and renewal

Why this matters:

- Dock treats the room as a champion-enablement surface, not a static portal
- it is designed around one link, progressive reveal, and content interaction
- it uses analytics and action plans as part of the commercial process, not just project management

### 4.2 Verified patterns from Assembly

From Assembly's official product pages:

- white-labeled branded portal shell
- one-stop shop for messaging, files, forms, contracts, billing, and onboarding
- app and sidebar customization
- custom domain and authentication customization
- passwordless / low-friction access via magic links and Google SSO
- email reply as a first-class interaction path
- emphasis on a polished, professional, unified client experience

Why this matters:

- Assembly is stronger on portal shell quality and friction reduction
- it positions the room as a branded service hub that feels operationally complete
- it treats navigation and module visibility as part of the product experience

### 4.3 Design inference from the benchmark pair

Inference:

- Dock is strongest for deal-room behavior
- Assembly is strongest for branded client-portal polish

For Hospitality, the room should borrow:

- Dock's single-link, deliverable-led, progressive-reveal, champion-enablement posture
- Assembly's white-labeled shell, module discipline, and low-friction access

The target is not to copy either product literally.

The target is:

- Dock's conversion intelligence
- Assembly's branded operational confidence
- HB's luxury / acquisition tone

## 5. Product Thesis

The Hospitality room should behave like:

- a branded conversion package
- a shareable review room
- a concierge follow-up surface

It should not behave like:

- an internal account workspace made visible to clients
- a generalized project portal before commitment
- a dashboard that explains system state before showing value

## 6. Core Experience Principles

### 6.1 Deliverable first

The first meaningful content block must be the deliverable that justified the room:

- owner: revenue analysis
- corporate: matched proposal
- investor: portfolio overview / diligence brief

### 6.2 One-link clarity

The room must feel like:

- one link
- one destination
- one current version of the truth

This aligns with Dock and with the acquisition deck.

### 6.3 Progressive reveal

Not everything should appear at once.

Some sections should unlock based on:

- persona
- stage
- signed NDA
- engagement status
- user action or internal progression

### 6.4 Buyer-safe language

All first-screen language should be safe to forward internally.

If a champion shares the room with:

- a spouse
- procurement
- an executive
- an investor committee member

the room should still read as premium and intentional.

### 6.5 Proof before process

The room should show:

- what has been prepared
- what evidence supports it
- what decision is being invited

before it shows:

- generic stage mechanics
- internal status narration

## 7. Portal Architecture

Every Hospitality room should use the same high-level architecture, with persona-specific content.

### 7.1 Hero

Purpose:

- establish the value of the room in one glance
- identify the deliverable
- make the first CTA obvious

Required content:

- persona-specific eyebrow
- outcome-oriented headline
- short promise sentence
- primary CTA
- secondary CTA
- trust markers or package status

Avoid:

- "Welcome, [first name]" as the dominant headline
- stage labels as the main value statement

### 7.2 Package shelf

Purpose:

- make the room feel anchored in real deliverables

Required content:

- primary PDF / proposal / overview tile
- supporting files or proof assets
- clear labels such as:
  - `Revenue analysis`
  - `Matched stay proposal`
  - `Portfolio overview`
  - `Management agreement`

### 7.3 Proof band

Purpose:

- summarize why the recommendation or package is credible

Examples:

- owner: yield range, comp count, launch timing
- corporate: markets covered, units matched, pricing band
- investor: geography, unit count, close timing, thesis fit

### 7.4 Action path

Purpose:

- make the next action explicit

Required:

- one primary action
- one or two secondary actions
- due-date or response-expectation framing where relevant

Examples:

- owner: `Book strategy call`
- corporate: `Review matched units`
- investor: `Request NDA access`

### 7.5 Support lane

Purpose:

- preserve the "concierge" feel from the deck

Required:

- assigned contact
- response expectation
- direct support path
- if relevant, stakeholder-sharing guidance

### 7.6 Updates and engagement

Purpose:

- maintain momentum without turning the page into a ticket board

Required:

- concise update feed
- visible recent movement
- selective activity, not exhaustive logs

## 8. Persona-Specific IA

## 8.1 Owner Room

### Primary job

Convert an owner inquiry into trust, a booked conversation, and management agreement momentum.

### Hero

Headline pattern:

- `Your property revenue analysis is ready`

Primary CTA:

- `Open analysis`

Secondary CTA:

- `Book review call`

### First-screen sections

1. analysis shelf
2. performance proof band
3. why HB management section
4. next-step action lane
5. owner questions / trust content

### Required modules

- property snapshot
- projected revenue / range
- comparable properties
- launch readiness
- management resources
- agreement handoff state

### Language direction

Prefer:

- analysis
- revenue outlook
- comparable properties
- launch plan
- management fit

Avoid:

- discovery
- workspace context
- internal summary

## 8.2 Corporate Room

### Primary job

Help a corporate buyer or coordinator review the proposal, align stakeholders, and move into booking.

### Hero

Headline pattern:

- `Your tailored stay proposal is ready`

Primary CTA:

- `Review proposal`

Secondary CTA:

- `Schedule booking review`

### First-screen sections

1. proposal shelf
2. matched inventory gallery
3. pricing and coverage proof band
4. stakeholder review section
5. booking handoff path

### Required modules

- matched unit cards
- pricing summary
- duration fit
- market / neighborhood coverage
- decision-maker share state
- booking coordination CTA

### Language direction

Prefer:

- proposal
- matched stays
- shared review
- booking path
- concierge follow-up

Avoid:

- workspace already knows
- scoping context
- current priorities before recommendation

## 8.3 Investor Room

### Primary job

Create a secure, institutional-quality room for early diligence and operator conviction.

### Hero

Headline pattern:

- `Confidential portfolio overview`

Primary CTA:

- `Open overview`

Secondary CTA:

- `Request data access`

### First-screen sections

1. confidentiality / access state
2. overview document shelf
3. market and footprint proof band
4. diligence resources
5. direct line / escalation path

### Required modules

- NDA gate or acknowledgement state
- portfolio overview
- metrics band
- city / footprint breakdown
- deck and report shelf
- quarterly update lane

### Language direction

Prefer:

- confidential
- overview
- data room
- portfolio metrics
- operator thesis

Avoid:

- salesy warmth
- generic portal language
- overly chatty concierge language on the first screen

## 9. Client-Facing Widget System

The current widget system is usable, but the default Hospitality usage is wrong.

### 9.1 Keep

- summary widget support
- documents widget
- next steps / action registry
- timeline
- updates
- structured data fields

### 9.2 Reframe

Current `summary` blocks should become:

- outcome hero
- package narrative
- proof narrative

Current `data_grid` blocks should become:

- proof metrics
- coverage summaries
- portfolio facts

Current `documents` blocks should become:

- package shelf
- proposal shelf
- diligence shelf

Current `next_steps` and `action_registry` should become:

- action path
- review checklist
- booking / signature / access request lane

### 9.3 Add semantic presets

Hospitality should gain explicit client-facing presets:

- `outcome_hero`
- `package_shelf`
- `proof_metrics`
- `share_with_stakeholders`
- `confidentiality_gate`
- `review_path`
- `concierge_lane`
- `engagement_signals`

These can still map onto the existing renderer, but the authored semantics should be explicit.

## 10. Copy System

### 10.1 Replace these phrases

Replace:

- `Discovery room`
- `What this workspace already knows`
- `How we're helping`
- `What happens next`
- `Current client summary`

With persona-appropriate equivalents like:

- `Revenue analysis`
- `Proposal overview`
- `Portfolio snapshot`
- `Why this recommendation`
- `What to review now`
- `Next decision`

### 10.2 Copy posture

The tone should be:

- premium
- concise
- commercially credible
- buyer-safe

The tone should not be:

- operationally defensive
- overly explanatory
- internally process-oriented

### 10.3 Headline rule

Every headline should answer one of these:

- what is ready
- what is being proposed
- what should be reviewed
- what is required next

Not:

- what the system is doing internally

## 11. Progressive Reveal Rules

Hospitality should adopt Dock-like reveal mechanics.

### 11.1 Reveal candidates

Examples:

- pricing section after initial review
- legal section after proposal interest
- NDA-only investor sections
- launch or onboarding sections after agreement state changes

### 11.2 Reveal logic sources

Reveals can be driven by:

- template stage
- room status
- signed document state
- internal operator toggle
- tracked user engagement

## 12. Access Model

Hospitality should combine Dock and Assembly patterns:

- branded share link
- low-friction access
- secure options by persona

### 12.1 Required modes

- public-ish owner room with controlled lead follow-up
- stakeholder-safe corporate room
- gated investor room with stricter access

### 12.2 Access controls to support

- invite
- tokenized link
- email gate
- domain gate where useful
- Google sign-in for higher-trust access

## 13. Analytics And Signals

Borrowing from Dock, Hospitality rooms should treat engagement as part of the commercial engine.

Track:

- room views
- asset opens
- PDF downloads
- repeat visits
- new stakeholder appearance
- CTA clicks
- inactivity windows

Use these signals for:

- nudge sequences
- Slack alerts
- high-intent escalation
- investor direct-line alerts

## 14. Mapping To Current Implementation

### 14.1 Files that need change first

- [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)
  - rewrite persona preview definitions
  - replace internal-feeling preview copy
  - add stronger deliverable-led preview surfaces

- [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
  - stop generating `What this workspace already knows`
  - replace internal data-grid framing with proof and package framing
  - produce persona-specific hero, actions, and document shelves

- [src/components/dashboard/RevenueRoomClientPortal.tsx](../src/components/dashboard/RevenueRoomClientPortal.tsx)
  - reduce default generic discovery/recommendation copy dominance
  - support more explicit package / proof / CTA presentation
  - keep current engine, but adjust authored semantics and default presentation priorities

- [src/app/portal/[slug]/page.tsx](../src/app/portal/[slug]/page.tsx)
  - ensure persona and presentation state are passed cleanly into the public room

### 14.2 What can stay

- the basic room rendering system
- invite and access gate infrastructure
- portal state hydration contract
- `n8n` intake and enrichment pipeline

## 15. Recommended Rollout

### Phase 1

Corporate first:

- most clearly aligned with Dock-like digital sales room behavior
- strongest fit for multi-stakeholder review
- easiest place to prove proposal-led room logic

### Phase 2

Owner:

- analysis-led variant
- stronger real-estate proof presentation

### Phase 3

Investor:

- gated access
- data-room behavior
- stricter confidentiality posture

## 16. Acceptance Criteria

The redesign is successful when:

- the room reads like an HB acquisition product, not a CoArray internal room
- the first screen is anchored by a deliverable
- the room is safe to forward to another stakeholder
- the room makes the next action obvious
- owner, corporate, and investor no longer feel like the same generic template
- post-signature transition into handoff / HB Club is clear

## 17. Working Summary

If the deck is the strategy, the portal must be:

- a premium continuation of the branded PDF
- a shared review room
- a decision accelerator
- a handoff surface

It must not be:

- a generic workspace with Hospitality labels on top

The shortest useful product rule is:

`Show the package. Prove the case. Ask for one next move. Keep the room shareable.`
