# THB Demo-Based Owner Flow

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-22

Related:

- [THB_EMBEDS_AND_DECISION_ENGINE_AUDIT.md](./THB_EMBEDS_AND_DECISION_ENGINE_AUDIT.md)
- [THB_DISCOVERY_SUMMARY_AND_STRATEGY.md](./THB_DISCOVERY_SUMMARY_AND_STRATEGY.md)
- [HB_DEMO_SCRIPT_V1.md](./HB_DEMO_SCRIPT_V1.md)

## Purpose

This is the demo-first version of the THB workflow.

It is not an architecture memo and not a broad product tour.

It is the exact owner journey to show live so the system lands as:

- structured
- operational
- scalable
- decision-driven

Primary framing:

> I’m not walking through a product. I’m showing one workflow: how a property moves from inquiry to qualified to launch-ready.

## Demo Title

> From Property Inquiry -> Launch-Ready Unit

## Demo Length

- target: 7 to 10 minutes
- keep pace high
- do not turn this into a UI tour
- tie every screen to an operational outcome

## Demo Principle

Do not demo:

- portals
- AI
- dashboards
- automations as abstractions

Demo:

> one continuous workflow from property inquiry to launch-ready unit

## Opening Frame

Say:

> I’m not going to walk through a product. I’m going to show you one workflow: how a property moves from inquiry to qualified to launch-ready, because that’s where your bottleneck is.

## Screen 1: Owner Intake

### Goal

Show that intake is not just lead capture.

Show that it starts the operating flow.

### Show

- premium intake form
- owner identity
- property basics
- location
- property type
- readiness state
- budget / yield / goals

### Call Out

- the system captures the facts that determine viability
- this is the start of a decision process, not a contact form

### Say

> Instead of just collecting leads, this is the beginning of a structured decision process.

### Product mapping

- owner intake route
- owner inquiry template
- structured owner seed data

## Screen 2: Qualification Engine

### Goal

This is the demo wow moment.

Show that the workflow changes based on property context.

### Show

- dynamic checklist appears
- different sections unlock
- legal / design / financial requirements split cleanly

### Example logic to show

- condo -> request bylaws / condo docs
- house -> different readiness path
- Toronto -> city / condo compliance emphasis
- Colombia -> alternate compliance path
- needs furnishing -> setup workflow unlocks
- ready-to-list -> faster launch path

### Say

> Every property gets a different path based on its readiness. This is where you stop wasting time on non-viable deals.

### Product mapping

- checklist blocks
- file request groups
- deterministic rule output from intake context

## Screen 3: File Requests And Context Capture

### Goal

Make the system feel serious and operational.

### Show

- structured upload section
- requested files are specific to the deal
- examples by property type and market

### Example file requests

- proof of ownership
- condo / strata docs
- government ID
- utility bill
- floor plan
- existing revenue statements
- compliance docs
- design inspiration photos

### Say

> Instead of chasing documents over email, everything is requested here based on the property type and stage.

### Product mapping

- `file_request_group`
- client uploads
- action-registry uploads where needed

## Screen 4: Financial / Viability Output

### Goal

Show the jump from intake to structured analysis.

### Show

- generated financial summary
- projected revenue
- setup budget
- viability / readiness summary

### Say

> Now you’re not just replying to a lead. You’re presenting a structured analysis almost immediately.

### Product mapping

- document generation runtime
- revenue-fit package
- approved document output surface

## Screen 5: Calendly Conversion Step

### Goal

Show immediate next action with no drop-off.

### Show

- embedded booking surface
- framed as the next logical action after viability is established

### Say

> If the property is viable, the next step is immediate: book the call. No back-and-forth, no inbox lag, no drop-off.

### Product mapping

- Hospitality booking embed
- tenant booking embed URL
- real iframe render path

## Screen 6: Proposal And Agreement

### Goal

Show the move from interest to commercial decision.

### Show

- proposal / agreement package
- agreement readiness
- owner-safe review flow

### Demo-safe note

If live DocuSign is not integrated yet, show:

- agreement package
- signature-ready state
- "this is where DocuSign drops in"

Do not imply the DocuSign integration is live unless it is actually wired.

### Say

> This is where most deals slow down. Instead of splitting the process across email, attachments, and follow-up calls, the agreement path stays attached to the same workflow.

If DocuSign is live:

> Once the package is approved, it moves straight into embedded signing here.

If DocuSign is not live:

> The next step here is embedded signing. The agreement surface is already structured for that handoff.

### Product mapping

- management agreement stage
- agreement preview / agreement signature surface
- signature status listener model

## Screen 7: Onboarding And Launch Tracker

### Goal

Close with operations, not sales.

This is what makes the system feel like leverage.

### Show

- post-signature state flips into launch mode
- onboarding / readiness checklist
- launch tasks
- internal handoff context

### Example launch tasks

- design
- sourcing / procurement
- installation
- photography
- listing readiness
- cleaner / operator setup

### Say

> Once it’s signed, this stops being a sales flow and becomes the operating system for launch. This is what actually lets you scale units per month.

### Product mapping

- unit onboarding stage
- owner launch room
- onboarding uploads
- launch handoff actions

## Close

Say:

> So instead of leads going into inboxes and manual follow-up, every property moves through a structured path: qualified, documented, signed, and launched, all in one system.

Pause.

Then say:

> The question isn’t whether this works. It’s whether this is the highest-leverage place to intervene for you right now.

## Optional Mid-Demo Question

If the buyer is engaged, ask:

> Would this remove any of the manual steps you mentioned earlier?

Then stop talking.

Do not rush to explain.

## What Makes This Demo Work

- workflow-first, not feature-first
- outcome before UI
- one continuous property journey
- visible decision logic
- visible operational handoff

## What To Avoid

Do not:

- show multiple portals
- explain the tech stack
- say "AI-powered"
- wander between unrelated screens
- lead with investor or token features
- oversell DocuSign before integration is real

## One-Line Summary

> This turns property management from a relationship-driven process into a repeatable system.

## Demo Build Priorities

If only a few things are polished before the demo, prioritize these in order:

1. dynamic checklist
2. custom file requests
3. Calendly booking embed
4. generated financial summary
5. agreement step

If DocuSign is not implemented by demo day, show the agreement step as:

- signature-ready
- next-state aware
- operationally continuous

That is still a strong demo if the rest of the workflow is real and clean.

## Recommended Internal Positioning

Describe the system internally as:

- acquisition
- qualification
- conversion
- launch

Not as:

- portal
- dashboard
- workflow builder

The audience should feel one thing:

> This system knows what the next step should be for this property.
