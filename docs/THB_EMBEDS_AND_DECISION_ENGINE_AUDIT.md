# THB Embeds And Decision Engine Audit

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-22

Related:

- [THB_DEMO_BASED_OWNER_FLOW.md](./THB_DEMO_BASED_OWNER_FLOW.md)
- [THB_DISCOVERY_SUMMARY_AND_STRATEGY.md](./THB_DISCOVERY_SUMMARY_AND_STRATEGY.md)

## Purpose

This document turns the current THB demo discussion into implementation truth.

It answers:

- what is already supported in the product today
- what can be shown honestly in the owner-flow demo
- what still needs backend wiring before it should be sold as real
- what to build next to make the system feel like a decision engine rather than a form

Primary framing:

> Every property gets the right checklist, the right files, the right documents, and the right next step based on its readiness.

## Executive Summary

The repo can already support a strong owner-workflow demo built around:

`intake -> qualification -> consultation booking -> agreement package -> onboarding handoff`

Current readiness by component:

- Calendly embed: effectively ready
- Dynamic checklist: supported at block/schema level, not yet wired into the owner flow by default
- Custom file request groups: supported at block/schema level, not yet wired deeply into the owner flow by default
- Document generation: real runtime exists
- DocuSign embed: possible, but not currently integrated

That means the best honest demo is:

1. premium owner intake
2. qualification / viability workspace
3. custom requested files
4. generated financial summary
5. consultation booking via embed
6. agreement package
7. onboarding / launch handoff

Do not describe live DocuSign as implemented unless the integration is added.

## Capability Audit

### 1. Calendly Embed

Current state: supported

The Hospitality block system already supports booking surfaces with provider and embed URL fields:

- `booking_status_card`
- `booking_embed`

Relevant implementation:

- `src/lib/hospitality/blocks.ts`
  - booking status card schema includes `provider` and `embedUrl`
  - booking embed schema includes `provider` and `embedUrl`
- `src/components/dashboard/hospitality/CorporateBlockTree.tsx`
  - real iframe render path exists for booking embeds
  - Calendly is inferred automatically from the embed URL when applicable

Important detail:

- owner shell already expects `{{tenant.bookingEmbedUrl}}`
- this makes the integration mostly a configuration and placement problem, not a net-new render system

Best THB use:

- qualification / revenue-fit stage
- keep the consultation booking inside the workspace so the owner does not leave the flow

Assessment:

- safe to demo as real once the THB booking URL is configured

### 2. DocuSign Embed

Current state: partially modeled, not integrated

The system already has:

- agreement-oriented widgets
- agreement preview surfaces
- a generic `agreement_signature` portal widget
- `signature_status` as a modeled Hospitality listener source

Relevant implementation:

- `src/components/portal/widgets/registry.ts`
- `src/components/portal/widgets/types.ts`
- `src/lib/hospitality/templates.ts`
- `src/lib/hospitality/context-loaders.ts`

What is missing in the audited code:

- no DocuSign SDK or API integration
- no envelope creation route
- no recipient signing session creation
- no DocuSign webhook handling
- no persisted DocuSign envelope ID / status mapping found in the Hospitality flow

Practical meaning:

- today the system supports "agreement package ready" and "signature status is a modeled source"
- it does not yet support "real embedded DocuSign signing" in the THB owner journey

Assessment:

- possible next integration
- not honest to present as already live

### 3. Dynamic Checklist

Current state: supported at schema/render level, not yet central in owner defaults

The Hospitality block model already supports a first-class checklist:

- item state
- due labels
- owner labels
- upload dependency via `requiredUploadGroupId`

Relevant implementation:

- `src/lib/hospitality/blocks.ts`
- `src/components/dashboard/hospitality/CorporateBlockTree.tsx`

Current limitation:

- the owner template is still driven mainly by `overview_card`, `documents`, `action_registry`, and `next_steps_tracker`
- checklist is available, but not currently the main owner qualification/onboarding control surface

Assessment:

- good fit for the next THB demo iteration
- requires adding checklist blocks to the owner flow and resolving checklist content from property context

### 4. Custom File Request Types

Current state: strong schema support, partial runtime enforcement

The block model already supports grouped file requests with:

- required flag
- accepted file types
- max file counts

Relevant implementation:

- `src/lib/hospitality/blocks.ts`
  - `file_request_group`
- `src/components/dashboard/hospitality/CorporateBlockTree.tsx`
  - renders upload groups with accepted types and file count limits

Current limitation:

- the portal upload API accepts files plus metadata, but the audited path does not enforce group-specific allowed file families server-side
- current owner flow uses `action_registry` uploads heavily, which feels operational, but less explicit than a typed request group

Assessment:

- the UI pattern is there
- to make this feel enterprise-grade, add runtime validation against the requested file group definitions

Best THB examples:

- proof of ownership
- condo bylaws / HOA docs
- utility bill
- floor plan
- existing revenue statements
- compliance docs
- furnishing / design inspiration photos

### 5. Document Generation

Current state: real

The live deal room runtime already supports document run creation and approval.

Relevant implementation:

- `src/lib/live-deal-room/commands/create-document-run.ts`
- `src/lib/live-deal-room/commands/approve-document-run.ts`

What this enables:

- generate a document run from current room state
- gate generation on readiness
- produce mock or template-backed outputs
- emit room events when queued / completed / approved

Assessment:

- safe to treat as real capability
- ideal for THB-generated:
  - financial viability summary
  - projected revenue analysis
  - setup budget estimate
  - onboarding summary
  - owner-facing proposal
  - internal readiness brief

## What The Current Owner Flow Already Supports

The owner workflow is already modeled as:

1. `Inquiry`
2. `Revenue Fit`
3. `Management Agreement`
4. `Unit Onboarding`

Relevant implementation:

- `src/lib/hospitality/templates.ts`
- `src/lib/hospitality/blocks.ts`
- `src/lib/hospitality/automation-room.ts`

This is the key reason the THB demo can be workflow-led rather than feature-led.

The system already understands the journey shape.

## Decision Engine Framing

The strongest story is not "we embedded Calendly and DocuSign."

The strongest story is:

> The workspace adapts based on property context and readiness.

That means the rule layer should drive:

- which checklist appears
- which files are required
- which generated documents appear
- whether the next step is booking, review, redlines, or onboarding

## Recommended Context Rules

Start with deterministic rules, not AI scoring theater.

Examples:

- if market is Toronto and property type is condo:
  - request condo bylaws
  - show compliance-specific checklist items
- if market is Colombia:
  - switch legal/compliance file requests and onboarding checklist
- if furnishings state is not ready:
  - unlock setup workflow
  - show design and sourcing checklist
- if owner is still exploring:
  - prioritize viability summary and consultation booking
- if financial upside is weak:
  - surface low-viability note and slow down the proposal path
- if agreement is approved:
  - move from agreement package to signing / onboarding handoff

## Best Demo Sequence

For the next THB demo, show this sequence:

### 1. Owner intake

Capture the owner, property, current operating model, pain points, geography, and timeline.

### 2. Qualification workspace opens

Show:

- viability summary
- readiness notes
- dynamic checklist
- requested files

### 3. Generated financial summary

Show the first decision artifact:

- projected revenue
- setup implications
- readiness notes

### 4. Embedded consultation booking

Show Calendly directly in the workspace.

### 5. Agreement package

Show:

- generated agreement / proposal package
- agreement readiness
- signature path

### 6. Onboarding handoff

Show:

- launch checklist
- requested onboarding files
- owner-safe handoff into launch mode

## Recommended Build Order

### Phase 1: Demo-safe upgrades

1. Wire THB booking URL into the owner revenue-fit flow
2. Add `file_request_group` block(s) to owner inquiry / revenue-fit / onboarding
3. Add `checklist` block(s) to owner qualification and onboarding
4. Add first THB financial viability document output

Outcome:

- the demo feels operational and context-aware immediately

### Phase 2: Rule-driven qualification

1. Add deterministic readiness resolver from seed data
2. Drive checklist selection by:
   - market
   - property type
   - furnishings readiness
   - current operating model
3. Drive file requests from the same rule output

Outcome:

- system starts to behave like a decision engine

### Phase 3: DocuSign integration

1. create envelope from approved agreement package
2. persist DocuSign identifiers on the engagement
3. generate recipient signing URL / embedded view
4. receive webhook updates
5. map DocuSign status into `signature_status`
6. transition room into onboarding on completion

Outcome:

- agreement step becomes a real continuous signing experience

## Honest Demo Language

Use:

> The goal is not just to collect leads. It is to move each property through the right checklist, the right files, the right documents, and the right next step based on readiness.

Use:

> We are showing one continuous owner workflow from inquiry to launch readiness.

Do not use:

- "AI-powered platform" as the lead
- "full DocuSign integration is live" unless Phase 3 is done
- "scoring engine" unless the qualification logic is explicit and inspectable

## Final Recommendation

Yes, this direction is correct.

The highest-leverage next THB build is:

1. Calendly embed
2. dynamic checklist
3. typed file requests
4. generated viability summary
5. DocuSign integration after the first four are stable

That is the shortest path from "nice portal" to "real operating system for property qualification and launch."
