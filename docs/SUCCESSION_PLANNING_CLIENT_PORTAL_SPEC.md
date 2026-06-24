# Succession Planning Client Portal Spec

> Detailed product and UX spec for a stage-based client portal template used by succession planners.
>
> This extends [CLIENT_PORTAL_WIDGET_SYSTEM.md](./CLIENT_PORTAL_WIDGET_SYSTEM.md) with:
>
> - exact screen-by-screen Studio design
> - widget behavior by stage
> - transition rules
> - succession-planning template defaults

---

## 1. Product Summary

For succession planning, the client portal should function as a **guided client journey surface** that evolves from interest to paid engagement to ongoing review.

The consultant should not build a page from scratch.

They should:

1. choose the succession-planning template,
2. connect intake and payment triggers,
3. review AI-proposed updates from meetings and emails,
4. configure which widgets appear at each stage,
5. publish the current portal state.

The client should experience:

- a clear current stage,
- a trustworthy summary of what happened,
- explicit next steps,
- payment and onboarding actions when relevant,
- a calm, polished portal that remains useful throughout the engagement.

---

## 2. Primary Use Case

Example workflow:

1. A lead is created in CRM.
2. A client portal is generated automatically in `Intake`.
3. Intake form data appears in the portal.
4. Discovery meeting happens.
5. AI proposes meeting summary, priorities, and next-step checklist.
6. Consultant reviews and publishes.
7. Proposal is issued.
8. Payment is requested and then received.
9. Portal transitions to `Active Plan`.
10. Documents, updates, resources, and meeting digests accumulate over time.

This is not just content publishing.
It is **stage-based engagement orchestration**.

---

## 3. Lifecycle Stages

The succession-planning template should ship with these stages:

1. `Intake`
2. `Discovery`
3. `Proposal`
4. `Payment Pending`
5. `Active Plan`
6. `Ongoing Review`

Each stage should define:

- objective,
- visible widgets,
- hidden widgets,
- active CTAs,
- allowed triggers,
- transition conditions.

---

## 4. Client Experience By Stage

### Intake

Client should see:

- welcome
- inquiry received status
- intake summary
- advisor contact
- next step: book discovery

Client takeaway:

> "My inquiry is received and the process has started."

### Discovery

Client should see:

- reviewed meeting summary
- surfaced priorities
- requested documents
- next-step checklist
- upcoming meeting / scheduling status

Client takeaway:

> "They understood my situation and there is a clear path forward."

### Proposal

Client should see:

- service recommendation
- proposed scope
- pricing summary
- what happens after approval
- advisor support contact

Client takeaway:

> "I understand the recommended engagement and how to move forward."

### Payment Pending

Client should see:

- payment CTA
- invoice / payment state
- onboarding checklist
- expectations after payment

Client takeaway:

> "I know exactly what I need to do to begin."

### Active Plan

Client should see:

- current status
- planning progress
- key recommendations
- next actions
- documents and resources
- meeting updates
- communication digest
- timeline

Client takeaway:

> "This is the place I use to stay current on my plan."

### Ongoing Review

Client should see:

- completed milestones
- archived summaries
- current recommendations
- next review date
- ongoing resources

Client takeaway:

> "This remains a useful long-term engagement surface."

---

## 5. Studio Information Architecture

The consultant-facing Studio should have three primary modes:

1. `Evidence`
2. `Studio`
3. `Publish`

For this template, `Studio` is the main product surface.

The Studio should include:

- top status rail,
- stage rail,
- editable portal preview,
- widget inspector,
- transition panel.

---

## 6. Screen-By-Screen Studio Design

## Screen 1: Portal Template Setup

Route concept:

- `/engagements/:id/portal/setup`

Purpose:

- choose the succession-planning template
- configure initial trigger sources
- map CRM and intake inputs

Main areas:

- Template selection
- CRM trigger setup
- Intake form mapping
- Advisor defaults
- Payment provider mapping
- Preview of stage model

Primary actions:

- `Use succession-planning template`
- `Connect CRM`
- `Map intake fields`
- `Continue to Studio`

Important fields:

- service type
- assigned advisor
- default welcome copy
- source CRM status
- payment source
- portal URL slug preview

Design note:

This screen should feel operational, not decorative.

---

## Screen 2: Studio Main View

Route concept:

- `/engagements/:id/portal/studio`

Purpose:

- configure the live client portal for the current stage
- review widget content
- edit and publish changes

Layout:

### Top status rail

Must show:

- stage name
- client-visible status
- draft vs published
- trigger status
- payment state
- last published time

Example:

`Discovery · Draft changes pending · Payment not requested · Last published 2h ago`

### Stage rail

Horizontal or vertical, depending on viewport:

- Intake
- Discovery
- Proposal
- Payment Pending
- Active Plan
- Ongoing Review

Each stage item should show:

- current / upcoming / complete state
- pending updates badge
- lock state if transition criteria not met

### Main preview area

This is the actual portal preview.

It should:

- render the client-facing portal,
- use real widget layout,
- support inline editing,
- show the current stage clearly,
- highlight widgets with unpublished draft changes.

### Right inspector

Inspector content depends on selection:

- selected widget config
- widget mode
- visible in stages
- source binding
- publish state
- AI update status

### Bottom or side transition panel

Should show:

- current transition recommendation
- required conditions for next stage
- blocked items
- transition actions

Primary actions:

- `Publish portal`
- `Refresh from truth`
- `Advance stage`
- `Hold stage`
- `Preview published`

---

## Screen 3: Evidence Review

Route concept:

- `/engagements/:id/portal/evidence`

Purpose:

- review inputs that may update the portal

Sections:

- intake events
- meeting summaries
- email digests
- payment events
- uploaded docs

For each evidence item, show:

- source
- timestamp
- AI interpretation summary
- affected widgets
- affected stage
- review actions

Primary actions:

- `Approve to portal draft`
- `Edit before applying`
- `Ignore`
- `Link to existing widget`

Design rule:

This screen is for review and promotion.
It is not the portal editing surface.

---

## Screen 4: Publish View

Route concept:

- `/engagements/:id/portal/publish`

Purpose:

- compare draft portal vs published portal
- review client-visible deltas
- publish safely

Main areas:

- changed widgets
- changed stage status
- client-visible summary
- payment / CTA changes
- publish log

Primary actions:

- `Publish now`
- `Schedule publish`
- `Publish stage change and widgets`
- `Publish widgets only`

Design rule:

This screen should reduce anxiety.
The consultant should know exactly what the client will see.

---

## Screen 5: Client Portal Preview

Route concept:

- `/engagements/:id/portal/preview`

Purpose:

- show a clean client-facing portal without editor chrome

Modes:

- `Draft preview`
- `Published preview`

This screen is useful for:

- consultant review
- internal QA
- sharing internally before publish

---

## 7. Succession-Planning Widget Catalog

These widgets should ship with the template.

### Header widgets

- Welcome
- Stage Status
- Advisor Contact
- Last Updated

### Intake widgets

- Intake Snapshot
- Goals / Concerns
- Household / Business Context
- Book Discovery CTA

### Discovery widgets

- Discovery Summary
- Surfaced Priorities
- Requested Information
- Next-Step Checklist
- Upcoming Meeting

### Proposal widgets

- Service Recommendation
- Scope Summary
- Fee Summary
- Proposal CTA
- What Happens Next

### Payment widgets

- Payment Status
- Payment CTA
- Onboarding Checklist
- Engagement Start Guidance

### Active Plan widgets

- Progress
- Key Recommendations
- Next Actions
- Timeline
- Documents
- Communication Summary
- Meeting Updates
- Resource Library

### Ongoing Review widgets

- Review Summary
- Completed Milestones
- Current Recommendations
- Archived Updates
- Next Review Date
- Ongoing Resources

---

## 8. Widget Behavior Spec By Stage

The table below defines the default behavior model.

| Widget | Intake | Discovery | Proposal | Payment Pending | Active Plan | Ongoing Review | Default Mode | Notes |
|---|---|---|---|---|---|---|---|---|
| Welcome | visible | visible | visible | visible | visible | visible | manual | Consultant-owned framing copy |
| Stage Status | visible | visible | visible | visible | visible | visible | bound | Derived from current stage |
| Advisor Contact | visible | visible | visible | visible | visible | visible | manual | Usually stable |
| Intake Snapshot | visible | visible | hidden | hidden | hidden | hidden | bound | Comes from intake form / CRM |
| Goals / Concerns | visible | visible | visible | hidden | hidden | hidden | hybrid | Starts from intake, refined after discovery |
| Discovery Summary | hidden | visible | visible | hidden | hidden | hidden | hybrid | Generated from reviewed meeting summary |
| Surfaced Priorities | hidden | visible | visible | hidden | visible | visible | hybrid | Can carry into plan |
| Requested Information | hidden | visible | visible | visible | hidden | hidden | bound | Driven by checklist / advisor review |
| Next-Step Checklist | visible | visible | visible | visible | visible | visible | hybrid | Stage-aware actions |
| Upcoming Meeting | hidden | visible | visible | hidden | visible | visible | bound | Derived from booking/calendar |
| Service Recommendation | hidden | hidden | visible | visible | hidden | hidden | hybrid | Consultant edits language |
| Scope Summary | hidden | hidden | visible | visible | hidden | hidden | hybrid | Commercial framing |
| Fee Summary | hidden | hidden | visible | visible | hidden | hidden | bound | From proposal/payment system |
| Proposal CTA | hidden | hidden | visible | hidden | hidden | hidden | bound | Trigger CTA |
| Payment Status | hidden | hidden | hidden | visible | hidden | hidden | bound | Connected to payment state |
| Payment CTA | hidden | hidden | hidden | visible | hidden | hidden | bound | Stage transition action |
| Onboarding Checklist | hidden | hidden | hidden | visible | visible | hidden | hybrid | Begins at payment stage |
| Progress | hidden | hidden | hidden | hidden | visible | visible | bound | Derived from plan state |
| Key Recommendations | hidden | hidden | hidden | hidden | visible | visible | hybrid | AI can suggest, consultant shapes |
| Timeline | hidden | hidden | visible | visible | visible | visible | bound | Timeline becomes more detailed after payment |
| Documents | hidden | visible | visible | visible | visible | visible | bound | Client-visible library only |
| Communication Summary | hidden | hidden | hidden | hidden | visible | visible | hybrid | Never raw email dump |
| Meeting Updates | hidden | hidden | hidden | hidden | visible | visible | bound | Approved summaries only |
| Resource Library | hidden | hidden | hidden | hidden | visible | visible | manual | Often curated by consultant |
| Review Summary | hidden | hidden | hidden | hidden | hidden | visible | hybrid | Review-stage framing |
| Archived Updates | hidden | hidden | hidden | hidden | hidden | visible | bound | Historical approved updates |

---

## 9. Stage Transition Rules Table

Transitions should be explicit and reviewable.

| From Stage | To Stage | Trigger | Automatic Or Manual | Requirements | Portal Effect |
|---|---|---|---|---|---|
| None | Intake | CRM lead created | automatic | valid lead, assigned advisor | portal created with welcome + intake shell |
| Intake | Discovery | discovery call booked or completed | manual recommended | intake complete, advisor confirms portal is ready | discovery widgets become available |
| Discovery | Proposal | consultant issues proposal | manual | reviewed discovery summary, priorities, next steps approved | proposal widgets appear |
| Proposal | Payment Pending | payment request sent | automatic or manual | pricing configured, payment link active | payment widgets replace proposal CTA emphasis |
| Payment Pending | Active Plan | payment received | automatic with review checkpoint | payment confirmed, onboarding defaults ready | active plan widgets are revealed |
| Active Plan | Ongoing Review | consultant marks plan in continuity mode | manual | active milestones complete or recurring cadence begins | review widgets appear, active-plan intensity reduces |

### Additional event-driven updates

These do not necessarily change stage, but they refresh widgets:

| Event | Affected Widgets | Review Required |
|---|---|---|
| Intake form submitted | Intake Snapshot, Goals / Concerns | yes |
| Discovery meeting completed | Discovery Summary, Priorities, Next-Step Checklist | yes |
| Follow-up meeting completed | Meeting Updates, Key Recommendations, Timeline, Next Actions | yes |
| Advisor email sent | Communication Summary | yes |
| Client email received | Communication Summary, Requested Information | yes |
| Document uploaded | Documents, Requested Information | optional review |
| Payment received | Payment Status, Onboarding Checklist, stage transition | yes for visibility, automatic for payment state |
| Calendar booking updated | Upcoming Meeting | no or low-friction review |

---

## 10. Trigger Logic

This template should support these trigger classes:

### CRM triggers

- lead created
- lead qualified
- advisor assigned

### Intake triggers

- intake submitted
- intake updated

### Meeting triggers

- meeting booked
- meeting completed
- transcript available
- reviewed summary approved

### Commercial triggers

- proposal created
- payment requested
- payment received
- payment failed

### Communication triggers

- significant advisor email sent
- significant client email received

### Document triggers

- requested document uploaded
- planning deliverable uploaded

Design rule:

Triggers may refresh **draft portal state** automatically.
They should not change the published portal without consultant review.

---

## 11. Consultant Controls By Widget

Every widget in Studio should expose:

- widget title
- mode: manual / hybrid / bound
- visible stages
- client-visible on current stage: yes/no
- source binding
- pending AI update state
- draft/published state

For succession-planning templates, consultants should also be able to mark widgets as:

- `required before next stage`
- `commercially sensitive`
- `hidden until payment`
- `always visible`

This is especially important for:

- recommendation widgets
- fee widgets
- payment widgets
- resource widgets

---

## 12. Narrative Rules For Portal Copy

The portal should speak in polished, curated language.

Preferred style:

- clear
- client-friendly
- specific
- calm
- outcome-oriented

Avoid:

- raw transcripts
- internal shorthand
- back-office task language
- contradictory notes
- overloaded legalistic copy unless required

### Good examples

- "During our discovery meeting, we identified three planning priorities."
- "Your advisor recommends beginning with ownership transition mapping."
- "Your next step is to upload the requested governance documents."

### Bad examples

- "Transcript chunk 4 indicates concern around tax minimization."
- "Email thread suggests unresolved stakeholder issue."
- "Internal notes indicate advisor concern."

---

## 13. Suggested Visual Direction

The succession-planning portal should feel:

- premium
- calm
- high-trust
- slightly editorial
- service-oriented

It should not feel:

- transactional only
- fintech-heavy
- generic SaaS dashboard
- document repository first

Recommended cues:

- warm neutrals
- strong section hierarchy
- clear stage framing
- narrative top section
- softer cards with clear actions
- compact but visible status markers

---

## 14. Default Template Configuration

### Template name

`Succession Planning`

### Intended users

- succession planners
- estate / wealth transition advisors
- family business continuity consultants

### Default stage order

1. Intake
2. Discovery
3. Proposal
4. Payment Pending
5. Active Plan
6. Ongoing Review

### Default trigger map

- CRM lead created -> create portal
- intake submitted -> refresh intake widgets
- discovery meeting approved -> refresh discovery widgets
- proposal issued -> reveal proposal stage
- payment received -> transition to active plan
- approved follow-up meeting summary -> refresh active-plan widgets

### Default widget modes

- Welcome -> manual
- Stage Status -> bound
- Intake Snapshot -> bound
- Discovery Summary -> hybrid
- Priorities -> hybrid
- Next-Step Checklist -> hybrid
- Proposal / Fee -> hybrid + bound mix
- Payment Status -> bound
- Progress -> bound
- Key Recommendations -> hybrid
- Documents -> bound
- Communication Summary -> hybrid
- Resources -> manual

---

## 15. MVP Build Order

If implemented incrementally, the right order is:

1. stage model in Studio
2. stage-based widget visibility
3. succession-planning template defaults
4. trigger state panel
5. meeting-summary review -> widget update pipeline
6. payment-triggered stage transition
7. publish workflow for draft vs published portal

This order produces a coherent product quickly.

---

## 16. Product Statement

The succession-planning portal should be described as:

> A stage-based client portal that starts at intake, evolves through discovery and payment, and becomes a live planning surface updated from reviewed meetings, communications, and engagement work.

That is the correct design spine for this template.
