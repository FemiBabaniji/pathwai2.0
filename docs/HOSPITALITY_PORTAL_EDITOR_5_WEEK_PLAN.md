# Hospitality Portal Editor 5-Week Plan

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-18

Primary references:

- [HOSPITALITY_ACQUISITION_ENGINE_PORTAL_RESEARCH.md](./HOSPITALITY_ACQUISITION_ENGINE_PORTAL_RESEARCH.md)
- [HOSPITALITY_PORTAL_GAP_CLOSURE_AND_WIDGET_SPEC.md](./HOSPITALITY_PORTAL_GAP_CLOSURE_AND_WIDGET_SPEC.md)
- [HOSPITALITY_PORTAL_3_HOUR_EXECUTION_PLAN.md](./HOSPITALITY_PORTAL_3_HOUR_EXECUTION_PLAN.md)
- [HOSPITALITY_PORTAL_EDITOR_ARCHITECTURE_AND_DRAG_DROP_PLAN.md](./HOSPITALITY_PORTAL_EDITOR_ARCHITECTURE_AND_DRAG_DROP_PLAN.md)
- [PORTAL_EDITOR_N8N_COMPOSIO_ENGINE_AUDIT.md](./PORTAL_EDITOR_N8N_COMPOSIO_ENGINE_AUDIT.md)
- [PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md](./PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md)
- [PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md](./PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md)
- [N8N_ENGINE_IMPLEMENTATION_PLAN.md](./N8N_ENGINE_IMPLEMENTATION_PLAN.md)
- [LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md](./LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md)
- [src/app/dashboard/portal-editor/page.tsx](../src/app/dashboard/portal-editor/page.tsx)
- [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)

## Goal

In 5 weeks, make `/dashboard/portal-editor` the real Hospitality authoring surface for the corporate workflow:

- intake form submission creates a workspace
- the editor shows a strong portfolio-style preview for what the prospect will see
- operators configure simple business-facing automations inside the editor
- the engine owns execution and `n8n` orchestration
- Composio remains backend-only
- the flow runs from intake through proposal, agreement, and account activation

The plan is corporate-first.

Owner and investor flows should reuse the same system shape later, but they are not the critical path for the first 5 weeks.

## Product Principle

Do not replace the current portal editor.

Keep:

- the template-first `/dashboard/portal-editor` model
- draft/publish workflow
- stage and intake-field editing

Add:

- a stage-aware visual portfolio preview
- a compact business-language automation layer
- live execution visibility in inspector

Keep backend-only:

- `n8n` workflow details
- Composio account and auth details
- webhook secret management
- raw routing and retry internals

## Workflow Coverage Target

By the end of week 5, the system should support this corporate path:

1. Prospect submits intake form
2. Engine creates room from Hospitality corporate template
3. Prospect receives a branded portal with portfolio-style availability/proposal scaffolding
4. Seller reviews and updates the room
5. Scoping-call transcript lands in the room through the engine
6. Seller generates and approves a proposal
7. Prospect receives proposal and negotiates in one workspace
8. MSA is generated and sent for signature
9. Signed account transitions into account-hub mode

## What The Editor Must Show

### Default editor surface

- template selector
- stage editor
- intake fields
- document outputs
- enrichment sources
- portfolio preview
- business-facing automations
- last-run summaries

### Inspector / advanced ops

- execution ledger
- event history
- delivery failures
- rule IDs, event IDs, run IDs
- automation routing diagnostics

### Backend-only

- `n8n` node graph
- webhook target URLs and secrets
- auth config IDs
- Composio connected account IDs
- tool slugs
- idempotency and routing internals

## Workstreams

### Workstream A: Editor contract

Expand the template payload beyond:

- `stages`
- `intakeFields`
- `documents`
- `enrichmentSources`

Add:

- `portfolioPreview`
- `listenerConfig`
- `automationConfig` or persisted rule references
- editor metadata needed for Hospitality rendering

### Workstream B: Portfolio visual layer

Add a strong visual preview in the editor for each stage.

For corporate:

- Intake: request summary and availability snapshot
- Scoping: recommended unit portfolio and scoping recap
- Agreement: proposal package and MSA package readiness
- Account Hub: active-bookings and handoff view

### Workstream C: Automation rule model

Persist a real rule model with:

- stable IDs
- scope
- trigger type and params
- action type and params
- enabled state
- recent execution state

### Workstream D: Engine runtime

Implement:

- rule loading
- trigger matching
- internal action execution
- outbound `room.trigger.fired`
- room activity projection

### Workstream E: Workflow integrations

Integrate the first real external loop:

- Tally form or hosted intake form
- `n8n` room creation and outbound notifications
- Composio transcript ingestion
- e-sign integration for MSA stage

## Week 1

### Goal

Lock the editor contract and get the visual portfolio preview onto the page without waiting for the full automation runtime.

### Build

- Expand the template draft schema and API to support portfolio preview metadata
- Add Hospitality-specific preview model for corporate stages
- Add a visual preview panel to `/dashboard/portal-editor`
- Keep current table editors, but stop making them the only thing on screen
- Seed the corporate template with preview blocks for:
  - request summary
  - inventory / unit cards
  - proposal package
  - account hub summary

### Acceptance

- `/dashboard/portal-editor` still edits templates cleanly
- corporate template shows a visual preview for all four stages
- the page feels like a Hospitality control surface, not just a schema table

## Week 2

### Goal

Make the editor the place where Hospitality defines what prospects see and what operators send.

### Build

- Add stage-level preview configuration controls
- Add artifact-oriented controls for:
  - availability gallery
  - proposal package
  - agreement package
  - account hub package
- Add compact automation cards in business language
- Do not wire to live execution yet; store draft automation intent or placeholder rules

### Acceptance

- an operator can configure the corporate visual journey stage-by-stage
- an operator can read the intended automations without seeing engine internals
- the corporate template is demoable end-to-end as an authored experience

## Week 3

### Goal

Make intake-to-room creation real.

### Build

- Stand up the first intake workflow: form -> `n8n` -> `/api/automation/v1/rooms`
- Add template selection and seed-data mapping for `hospitality-corporate-v1`
- Add engine-owned room creation from the corporate template
- Add first outbound notifications:
  - seller Slack or ops notification
  - prospect welcome email with portal URL
- Add editor-side visibility that these automations exist and what they do

### Acceptance

- form submission creates a real room from the corporate template
- the new room opens with Hospitality-branded stage structure and seeded content
- seller notification and prospect welcome email work through the machine boundary

## Week 4

### Goal

Make scoping and proposal generation real.

### Build

- Unify Composio transcript ingestion into the canonical room observation path
- Project transcript-derived events into the room ledger
- Extend automation projection to include client activity and scoping updates as needed
- Wire business automations for:
  - scoping call processed
  - proposal generation requested
  - proposal approved
  - proposal emailed to prospect
- Add inspector visibility for rule runs, document runs, and recent execution status

### Acceptance

- transcript ingestion updates the room through the engine, not a side architecture
- seller can generate and approve a proposal from the workspace flow
- proposal-related automations run through engine + `n8n`
- editor and inspector show enough status to debug failures

## Week 5

### Goal

Close the loop through agreement and account activation, then harden the first real workflow.

### Build

- Generate MSA package from approved proposal state
- Send for signature through the chosen integration path
- On signature completion:
  - mark agreement signed
  - transition room to account stage
  - notify ops
- Add account-hub preview and runtime handoff state
- Harden retries, status surfacing, and failure visibility
- Run full end-to-end QA on:
  - intake
  - room creation
  - scoping
  - proposal
  - agreement
  - account transition

### Acceptance

- the corporate workflow runs from intake form to signed agreement
- the editor remains clean and operator-facing
- technical automation internals remain out of the default editing surface
- Hospitality has one credible end-to-end demo and one credible live pilot path

## Deliverables By End Of Week 5

- `/dashboard/portal-editor` is the real Hospitality authoring surface
- corporate template has a real portfolio-style visual preview
- simple business-language automations are visible in the editor
- persisted automation rules exist
- engine evaluates rules and emits outbound events
- `n8n` handles external orchestration through `/api/automation/v1/*`
- Composio transcript ingestion lands in the canonical observation path
- proposal and MSA flow work end-to-end for the corporate journey

## Explicit Non-Goals For This 5-Week Window

- exposing `n8n` graph editing in the portal editor
- exposing Composio account management in the portal editor
- full owner and investor parity before corporate is live
- custom user-built rule expressions
- a generic automation-builder product
- deep CRM or PMS integration unless required for the pilot

## Practical Sequence Inside Engineering

1. Ship the visual preview before the full automation runtime.
2. Ship the first real intake automation before perfecting every editor setting.
3. Unify transcript ingestion before adding more automation surface area.
4. Wire proposal and agreement transitions before broadening to other personas.
5. Harden inspector visibility before pilot.

## Definition Of Done

Hospitality can truthfully say:

- a corporate prospect submits a form
- a workspace is created automatically
- the seller and prospect both receive the right next-step experience
- the workspace shows portfolio-like availability and proposal state
- proposal and MSA flow through the same room
- operators can understand automations in plain business language
- the backend owns the complex orchestration details without leaking them into the editor
