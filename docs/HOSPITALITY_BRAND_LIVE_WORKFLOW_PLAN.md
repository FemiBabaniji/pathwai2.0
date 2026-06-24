# The Hospitality Brand Live Workflow Plan

Status: Active — supersedes the "Santiago v1" framing for execution planning  
Operator: Santiago Serrano  
Brand: The Hospitality Brand  
Last Updated: 2026-04-27

Related docs:
- [THB_DISCOVERY_SUMMARY_AND_STRATEGY.md](./THB_DISCOVERY_SUMMARY_AND_STRATEGY.md)
- [HOSPITALITY_BRAND_RESEARCH_AND_OFFER.md](./HOSPITALITY_BRAND_RESEARCH_AND_OFFER.md)
- [HOSPITALITY_BRAND_LIVE_WORKFLOW_PR_CHECKLIST.md](./HOSPITALITY_BRAND_LIVE_WORKFLOW_PR_CHECKLIST.md)
- [HOSPITALITY_FIFE_DEMO_UI_CHECKLIST.md](./HOSPITALITY_FIFE_DEMO_UI_CHECKLIST.md)
- [HOSPITALITY_PHASE_A_INFRASTRUCTURE_FLOOR_PLAN.md](./HOSPITALITY_PHASE_A_INFRASTRUCTURE_FLOOR_PLAN.md)

## Purpose

This document replaces the product-version frame with the operating frame.

The question is no longer:

- "What is hospitality v1?"

The question is:

- "What live workflow does Santiago need The Hospitality Brand to run inside CoArray without engineering rescue?"

For planning purposes, **The Hospitality Brand and Santiago are the same operating customer**:

- THB is the public brand
- Santiago is the operator
- CoArray's job is to make Santiago's real owner workflow run inside a branded THB system

## Operating Thesis

THB does not need a broad feature-complete product first.

THB needs one live, trustworthy operating path:

`inquiry -> qualification -> proposal -> agreement -> onboarding -> active owner relationship`

If that path is live and used weekly, the product is real.
If that path is still split across inboxes, spreadsheets, PDFs, and manual follow-up, the product is not live no matter how polished the UI looks.

## The Live Standard

The workflow counts as live only when all of the following are true:

1. A real THB owner inquiry can enter the system without engineering handholding.
2. Santiago can review, qualify, and move that owner forward from inside the operator workspace.
3. The owner sees a real branded THB portal, not a seeded demo surface.
4. Proposal, agreement, and onboarding handoff happen in the same workflow.
5. Failures are visible quickly through logs, audit, and alerts.
6. Manual operator judgment is allowed, but hidden fake paths are not.

That means:

- manual review is acceptable
- operator override is acceptable
- temporary admin tools are acceptable
- engineering-only rescue steps on each engagement are not acceptable

## Non-Negotiable Rule: No Mocks In Live Workflow

Inside THB's live workflow:

- mock data is banned
- seeded demo records presented as live customer records are banned
- mock buttons are banned
- placeholder actions that do not execute a real workflow mutation are banned

If a button is visible in the live workflow, it must do one of these:

- perform a real action
- open a real next step
- show a real blocked state with a truthful reason

It must not:

- pretend to save
- pretend to send
- pretend to advance stage
- pretend to generate a document
- pretend to upload a file

If a capability is not live yet, the correct behavior is:

- remove it from the live path
- hide it behind non-live internal tooling
- or mark it clearly as unavailable without implying that it works

## Workflow Shape

### 1. Inquiry Capture

Goal:
- turn THB owner interest into a real engagement record immediately

Must be live:
- owner intake form
- real tenant/fleet binding for THB
- engagement creation
- branded portal creation
- clear next step after submit

Can be manual at first:
- manual import of Santiago's existing 32 properties
- manual referral-code setup
- manual fleet provisioning if a thin admin path exists

Must not be fake:
- seeded inquiry records presented as live demand
- engineering creating each engagement by hand behind the scenes
- mock submit paths or dead-end CTA buttons in the owner intake journey

### 2. Qualification And Viability

Goal:
- make Santiago's judgment legible and repeatable

Must be live:
- operator view of owner intake
- supporting uploads and evidence
- qualification notes and decisions
- phase/stage advancement with audit trail

Can be manual at first:
- Santiago making the decision himself
- force-advance with rationale when checkpoint automation is incomplete

Must not be fake:
- service-role-only operator flow as the long-term operating path
- status changes that the owner cannot actually see
- operator actions that render as clickable but do not mutate real workflow state

### 3. Proposal And Agreement

Goal:
- move from interest to commercial decision inside the THB workflow

Must be live:
- structured proposal package
- agreement generation
- signature flow
- visible status for sent, viewed, signed, superseded

Can be manual at first:
- Santiago choosing or editing proposal terms
- legal review before send

Must not be fake:
- emailing unsigned PDFs outside the system while pretending the agreement flow is live
- mock agreement states with no real document source of truth
- send, approve, or sign buttons that do not hit the real agreement workflow

### 4. Onboarding And Launch Handoff

Goal:
- turn a signed owner into an actively launching THB property

Must be live:
- onboarding stage after signature
- required file and task collection
- launch-readiness checklist
- owner-visible progress

Can be manual at first:
- property prep coordination
- photography scheduling
- smart-lock coordination
- PMS listing setup

Must not be fake:
- "onboarding" that is just a label with no tracked tasks or missing-doc visibility
- onboarding controls that do not create, update, or reveal real onboarding state

### 5. Active Owner Relationship

Goal:
- keep the signed owner inside THB's system of record

Must be live:
- owner portal remains usable after signature
- operator-to-owner communication thread
- stage/history visibility
- basic document access

Can be manual at first:
- Monday report authoring
- ad hoc owner responses
- off-platform maintenance coordination, if surfaced back into the record

Must not be fake:
- disappearing the owner after signature
- forcing Santiago back into cold email for every update
- chat, document, or update affordances that are only visual shells

## Build Order

This plan should be executed as a live-workflow ladder, not a V1 feature ladder.

### Phase A: Live Floor

Ship first:
- CI/CD enforcement
- observability
- test stabilization
- durable queue
- webhook security and rate limiting
- audit immutability
- WAF / edge posture

Why:
- this is the minimum floor that makes a live THB workflow safe to trust

Reference:
- [HOSPITALITY_PHASE_A_INFRASTRUCTURE_FLOOR_PLAN.md](./HOSPITALITY_PHASE_A_INFRASTRUCTURE_FLOOR_PLAN.md)

### Phase B: Real Intake To Operator Visibility

Ship next:
- THB owner intake creates real engagements
- THB fleet binding is real
- Santiago can see the owner in operator workspace
- owner can upload supporting files

Success test:
- Santiago can receive a real Fife-style owner inquiry and review it the same day

### Phase C: Real Proposal And Agreement Path

Ship next:
- proposal surface
- agreement generation
- e-signature
- signed-state transition

Success test:
- one real THB management agreement can be sent and signed through the workflow

### Phase D: Real Onboarding Handoff

Ship next:
- onboarding stage
- file requests
- launch checklist
- owner-visible onboarding progression

Success test:
- signed owner does not fall back into inbox chaos immediately after agreement

### Phase E: Operator Continuity

Ship next:
- Q&A thread
- notifications/reminders
- document continuity
- basic payment/billing path if required for THB's commercial model

Success test:
- Santiago can keep one real owner relationship active in the system for multiple weeks

## What Is In Scope Right Now

In scope if it directly strengthens THB's live owner workflow:

- owner intake
- qualification
- proposal
- agreement
- onboarding
- owner communication continuity
- operator visibility
- document truth
- alerts, audit, recovery, and supportability

## What Is Out Of Scope Until The Live Workflow Is Stable

Out of scope unless Santiago's live workflow directly demands it:

- investor-first surfaces
- cleaner portal as a separate polished audience
- speculative HB Club productization
- broad multi-tenant generalization
- "scale" features for customer #10
- design polish that does not unblock live operation
- hidden engineering shortcuts that never become product paths

## Working Rules

1. Plan around THB's live workflow, not around release labels.
2. If a feature does not help Santiago operate a real owner relationship, defer it.
3. If a manual backstop preserves a real customer-facing workflow, that is acceptable early.
4. If the customer-facing workflow is still fake, seeded, or engineering-operated, it is not acceptable.
5. If a live-workflow button exists, it must be real. No mock buttons.
6. If live-workflow data is shown, it must come from real workflow state. No mock data.
7. Fife remains the first proof case, but the target is not a Fife demo. The target is THB running live work.

## Near-Term North Star

The near-term north star is simple:

Santiago should be able to use CoArray as the live THB operating layer for one real owner workflow end to end, then repeat it without engineering standing beside him.

That is the bar.
