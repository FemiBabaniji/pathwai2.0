# Portal Editor vs n8n + Composio Engine Audit

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-18

Primary local references:

- [src/app/dashboard/portal-editor/page.tsx](../src/app/dashboard/portal-editor/page.tsx)
- [src/app/dashboard/hospitality/page.tsx](../src/app/dashboard/hospitality/page.tsx)
- [src/app/api/hospitality/templates/route.ts](../src/app/api/hospitality/templates/route.ts)
- [src/app/api/hospitality/templates/[slug]/route.ts](../src/app/api/hospitality/templates/%5Bslug%5D/route.ts)
- [supabase/migrations/055_portal_templates.sql](../supabase/migrations/055_portal_templates.sql)
- [src/components/dashboard/RevenueRoomClientPortal.tsx](../src/components/dashboard/RevenueRoomClientPortal.tsx)
- [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)
- [src/lib/automation-events/projector.ts](../src/lib/automation-events/projector.ts)
- [src/app/api/automation/v1/rooms/[roomId]/observations/route.ts](../src/app/api/automation/v1/rooms/%5BroomId%5D/observations/route.ts)
- [src/app/api/automation/v1/rooms/[roomId]/documents/route.ts](../src/app/api/automation/v1/rooms/%5BroomId%5D/documents/route.ts)
- [src/app/api/automation/v1/webhook-subscriptions/route.ts](../src/app/api/automation/v1/webhook-subscriptions/route.ts)
- [src/app/api/webhooks/composio/route.ts](../src/app/api/webhooks/composio/route.ts)
- [docs/PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md](./PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md)
- [docs/PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md](./PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md)
- [docs/PORTAL_ENGINE_ARCHITECTURE_DELTA_AUDIT.md](./PORTAL_ENGINE_ARCHITECTURE_DELTA_AUDIT.md)
- [docs/N8N_ENGINE_IMPLEMENTATION_PLAN.md](./N8N_ENGINE_IMPLEMENTATION_PLAN.md)
- [docs/LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md](./LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md)

External references checked on 2026-04-18:

- [n8n Docs: Nodes](https://docs.n8n.io/workflows/components/nodes/)
- [Composio Docs: Triggers](https://docs.composio.dev/docs/triggers)
- [Composio Docs: Sessions vs Direct Execution](https://docs.composio.dev/docs/sessions-vs-direct-execution)
- [Composio Docs: Connected Accounts](https://docs.composio.dev/docs/auth-configuration/connected-accounts)

## 1. Purpose

This document audits the current live `/dashboard/portal-editor` implementation against the intended architecture where:

- Mike configures templates and automations from the portal editor
- the engine remains the canonical state and event boundary
- `n8n` handles external orchestration
- Composio remains internal to the engine

This is an implementation audit of the current route and runtime, not a restatement of product intent.

## 2. Executive Summary

The current `/dashboard/portal-editor` route is directionally aligned with the desired boundary philosophy, but it is not yet aligned with the intended `n8n` + Composio engine architecture.

Today, the page is a template CRUD/editor surface for:

- stage order and labels
- intake fields
- document output labels
- enrichment source labels

It is not yet the declarative control plane for:

- listener configuration
- persisted automation rules
- runtime trigger evaluation
- automation execution visibility
- engine-to-`n8n` action routing

The strongest part of the architecture is the machine boundary: `n8n` already has a tenant-scoped `/api/automation/v1/*` surface, and outbound webhook subscriptions are engine-owned. The weakest part is the missing middle layer between editor and runtime.

The practical product recommendation for Hospitality is not to replace the current `/dashboard/portal-editor` system. It is to keep that template-first editor model, add a stronger visual portfolio layer for the corporate workflow, and keep most automation machinery behind the engine.

## 3. What Already Aligns

### 3.1 The boundary philosophy is correct

The product specs explicitly say the portal editor should not expose `n8n` as a workflow-building surface:

- [PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md](./PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md)
- [PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md](./PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md)

That is the right call.

`n8n` itself is a trigger/action node workflow system. Its official docs describe workflows as explicit trigger and action nodes rather than an invisible backend detail that should leak directly into an operator-facing template editor:

- [n8n Docs: Nodes](https://docs.n8n.io/workflows/components/nodes/)

The intended product model remains sound:

- Mike configures compact trigger/action rules
- the engine evaluates them
- `n8n` executes external effects

### 3.2 The machine integration boundary is already present

The current engine plan is explicit that:

- `n8n` talks only to `/api/automation/v1/*`
- machine auth is tenant-scoped and auditable
- webhook delivery is engine-owned

See:

- [docs/N8N_ENGINE_IMPLEMENTATION_PLAN.md](./N8N_ENGINE_IMPLEMENTATION_PLAN.md)
- [docs/LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md](./LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md)

And the routes already exist:

- [src/app/api/automation/v1/rooms/[roomId]/observations/route.ts](../src/app/api/automation/v1/rooms/%5BroomId%5D/observations/route.ts)
- [src/app/api/automation/v1/rooms/[roomId]/documents/route.ts](../src/app/api/automation/v1/rooms/%5BroomId%5D/documents/route.ts)
- [src/app/api/automation/v1/webhook-subscriptions/route.ts](../src/app/api/automation/v1/webhook-subscriptions/route.ts)

This is the correct center of gravity and should not be replaced.

### 3.3 Keeping Composio behind the engine is architecturally correct

The current long-term design says Composio should remain internal to the engine and not be exposed directly to `n8n`:

- [docs/LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md](./LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md)

That also matches Composio’s official model:

- triggers are delivered to your application via webhook
- triggers are scoped to connected accounts
- connected accounts own the auth lifecycle

See:

- [Composio Docs: Triggers](https://docs.composio.dev/docs/triggers)
- [Composio Docs: Connected Accounts](https://docs.composio.dev/docs/auth-configuration/connected-accounts)

## 4. Findings

### 4.1 High: the live portal editor cannot yet express the target engine contract

The route at [src/app/dashboard/portal-editor/page.tsx](../src/app/dashboard/portal-editor/page.tsx) uses a template draft shape that only contains:

- `stages`
- `intakeFields`
- `documents`
- `enrichmentSources`

The API for that page validates only that same narrow shape:

- [src/app/api/hospitality/templates/[slug]/route.ts](../src/app/api/hospitality/templates/%5Bslug%5D/route.ts)

The database seed uses the same reduced JSON payload:

- [supabase/migrations/055_portal_templates.sql](../supabase/migrations/055_portal_templates.sql)

This is materially smaller than the target template object described in:

- [PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md](./PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md)

That spec expects the template contract to cover:

- listener configuration
- automation configuration
- runtime-facing template metadata
- the workflow reference for `n8n`

Implication:

The live page is still a structured template editor, not a runtime-facing automation configuration surface.

### 4.2 High: there is no first-class persisted automation rule model between the editor and the engine

The target automation model is explicit:

- one automation configuration record
- one runtime evaluator in the engine
- one shared event vocabulary
- one router workflow in `n8n`

See:

- [PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md](./PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md)

That same spec proposes a dedicated `portal_automations` table and stable trigger/action persistence.

The current repo does not yet implement that model. The existing delta audit already calls this out:

- [PORTAL_ENGINE_ARCHITECTURE_DELTA_AUDIT.md](./PORTAL_ENGINE_ARCHITECTURE_DELTA_AUDIT.md)

The only visible automation editing surface in the UI is still prototype-local. The component itself states:

> Automations in this prototype are local only. They model the trigger/action contract and execution history shape without calling `n8n`.

See:

- [src/components/dashboard/RevenueRoomClientPortal.tsx](../src/components/dashboard/RevenueRoomClientPortal.tsx)

Implication:

The system has pieces of the UX and pieces of the runtime, but not the persisted domain object that connects them.

### 4.3 High: the runtime event surface is incomplete for editor-configured automation flows

The target spec says matched editor automations should emit:

- `room.trigger.fired`

and that triggers should match against:

- internal room events
- signal inserts
- client activity events

See:

- [PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md](./PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md)

The current projector does not implement that. It only projects a fixed list of events such as:

- room created
- observation received
- signal extracted
- stage changed
- document queued/completed/approved
- failure events

See:

- [src/lib/automation-events/projector.ts](../src/lib/automation-events/projector.ts)

The current delta audit also notes that portal activity still does not drive automation deliveries:

- [PORTAL_ENGINE_ARCHITECTURE_DELTA_AUDIT.md](./PORTAL_ENGINE_ARCHITECTURE_DELTA_AUDIT.md)

Implication:

Even if the editor started saving rules tomorrow, the runtime still would not support the full trigger vocabulary required by the intended model.

### 4.4 Medium: Composio ingestion is still split from the canonical engine path

The intended boundary is:

- `n8n` uses `/api/automation/v1/*`
- Composio stays internal to the engine
- engine-owned events remain the source of truth

See:

- [docs/N8N_ENGINE_IMPLEMENTATION_PLAN.md](./N8N_ENGINE_IMPLEMENTATION_PLAN.md)
- [docs/LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md](./LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md)

But the current Composio webhook path still uses the older queue-style ingestion shape:

- logs into `webhook_events`
- resolves `integration_triggers`
- resolves `engagement_integrations`

See:

- [src/app/api/webhooks/composio/route.ts](../src/app/api/webhooks/composio/route.ts)

Meanwhile, the canonical automation observation route writes directly into:

- `raw_observations`

See:

- [src/app/api/automation/v1/rooms/[roomId]/observations/route.ts](../src/app/api/automation/v1/rooms/%5BroomId%5D/observations/route.ts)

Implication:

The repo still has two ingestion architectures in flight. That weakens the “single engine ledger” model the editor is supposed to sit on.

### 4.5 Medium: the live page is missing the operator surfaces required for an engine-backed automation system

The target editor experience includes:

- view mode
- edit mode
- inspector mode
- visibility into observations, signals, runs, and automation executions

See:

- [PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md](./PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md)

The live `/dashboard/portal-editor` page currently provides:

- template selection
- status chips
- save/publish/revert
- overview editing
- stage editing
- intake field editing
- documents/enrichment chip editing

See:

- [src/app/dashboard/portal-editor/page.tsx](../src/app/dashboard/portal-editor/page.tsx)

What it does not provide:

- automation tab
- listener configuration UI
- execution history
- connected-account state
- delivery visibility
- inspector-backed live debugging

Implication:

This page is a draft template manager, not yet a control plane for an automation engine.

## 5. Comparison to Official n8n and Composio Models

### 5.1 n8n comparison

`n8n` is a workflow engine built around explicit trigger and action nodes:

- [n8n Docs: Nodes](https://docs.n8n.io/workflows/components/nodes/)

That supports the product choice to keep the portal editor list-driven rather than graph-driven. The operator should not edit raw node graphs in this product.

However, once the portal editor hides the graph, it must still expose the minimal declarative objects the graph needs:

- trigger type
- trigger params
- action type
- action params
- scope
- execution state

The current live page does not yet expose or persist those objects.

### 5.2 Composio comparison

Composio’s official model matters in three ways:

1. Triggers are delivered to your app via webhook and are scoped to connected accounts.  
   Source: [Composio Docs: Triggers](https://docs.composio.dev/docs/triggers)

2. Connected accounts own authentication lifecycle, token refresh, enable/disable, and user scoping.  
   Source: [Composio Docs: Connected Accounts](https://docs.composio.dev/docs/auth-configuration/connected-accounts)

3. Sessions are the agentic path, while direct execution is the deterministic path when your app wants explicit control over tool availability and execution.  
   Source: [Composio Docs: Sessions vs Direct Execution](https://docs.composio.dev/docs/sessions-vs-direct-execution)

Inference from those docs:

- the portal editor should not expose Composio directly
- the engine should own connection resolution and trigger normalization
- `n8n` should continue to treat Composio as internal implementation detail

The repo’s stated architecture already agrees with that. The main gap is not philosophy. The main gap is convergence of implementation.

## 6. Updated Direction For Hospitality

### 6.1 Keep the current portal editor system as the authoring surface

The current `/dashboard/portal-editor` page already has the right high-level shape for Hospitality:

- template selector
- versioned draft/publish model
- stage editing
- intake field editing
- documents and enrichment source editing

See:

- [src/app/dashboard/portal-editor/page.tsx](../src/app/dashboard/portal-editor/page.tsx)

That should remain the primary authoring surface.

Do not replace it with:

- an `n8n` canvas
- a Composio admin console
- a generic automation builder

The better move is:

- keep the current system
- enrich the template model
- add a portfolio-oriented preview layer
- add a compact automation panel in business language

### 6.2 The page should show a visual portfolio, especially for Hospitality corporate flows

For Hospitality, the editor cannot just show lists of stages and fields. It should also show the operator what the prospect-facing portfolio experience looks like.

This is already implied by the template data. The corporate template outputs include:

- `market_availability_snapshot`
- `proposed_unit_portfolio`
- `master_service_agreement`
- `onboarding_deck`

See:

- [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)

And the Hospitality dashboard already frames the journey as:

- Intake
- Scoping
- Agreement
- Account Hub

See:

- [src/app/dashboard/hospitality/page.tsx](../src/app/dashboard/hospitality/page.tsx)

For the Hospitality corporate workflow, the editor should therefore include a stage-aware portfolio visual such as:

- an availability gallery of units or recommended inventory
- a proposal package preview
- a commercial package preview for agreement stage
- an account portfolio view for post-signing state

Concretely, in the current page this should mean:

- the center of the screen shows a visual preview, not only config tables
- intake/scoping stages show recommended unit cards, market coverage, and portfolio composition
- agreement stage shows proposal and MSA package readiness
- account stage shows the ongoing account portfolio view: active bookings, upcoming arrivals, invoice state, and contact handoff

### 6.3 The operator should see business-facing automations, not engine internals

The automation UI for Hospitality should be framed in business language tied to the workflow:

- "After intake form submitted, create workspace and assign David"
- "After scoping call processed, update summary and notify advisor"
- "When proposal approved, email prospect"
- "When MSA signed, notify ops and move to account mode"

That is consistent with the trigger/action spec:

- opinionated
- list-driven
- stage or widget scoped

See:

- [PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md](./PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md)

The portal editor should show:

- automation name
- business trigger
- business action
- current state: draft, active, paused, failed
- last run summary
- target owner or destination
- stage/widget scope
- a concise explanation of what customer-facing surface changes when the automation runs

The portal editor should not default to showing:

- node graphs
- webhook payload design
- secret management
- connected-account internals
- raw router implementation details

### 6.4 Portfolio visual should dominate; automation config should support it

For Hospitality, the value prop is not "we have automations."

The value prop is:

- the prospect sees a personalized portfolio-like workspace quickly
- the salesperson operates from one coherent control surface
- proposal, agreement, and account transition happen in the same system

So the page should visually bias toward:

- what the client will see
- what the seller will send
- what inventory or proposal package is being assembled

Automation configuration should support that outcome, not visually dominate the page.

## 7. What Should Be Shown vs Backend-Only for Automations

### 7.1 Show in the portal editor

These belong in the operator-facing editor:

- rule name
- trigger in plain English
- action in plain English
- scope: template, stage, widget, or room
- assignee or routing target
- customer-facing artifact affected
- current status
- last run time
- last run result
- whether human approval is required
- a small execution history summary

For Hospitality-specific flows, also show:

- whether the automation affects intake response time
- whether it updates the portfolio visual
- whether it sends a prospect-facing email
- whether it advances the deal from proposal to agreement to account

### 7.2 Show only in inspector or advanced ops mode

These are useful, but too technical for the default editor:

- normalized event name such as `room.created` or `room.document.approved`
- recent emitted event envelopes
- automation delivery attempts
- linked observation, signal, and document run IDs
- rule IDs and event IDs
- engine-side failure reason
- retry/dead-letter visibility

This belongs in:

- inspector mode
- advanced operations mode
- an execution drawer or side panel

not in the primary content-editing flow.

### 7.3 Keep backend-only

These should remain engine or infrastructure concerns:

- `n8n` workflow IDs
- `n8n` node graphs
- webhook target URLs
- HMAC secrets
- bearer tokens
- auth config IDs
- Composio connected account IDs
- tool slugs
- route keys
- idempotency keys
- raw subscription rows
- raw payload templates and headers
- direct database identifiers unless required for debugging

These are implementation details of the automation substrate, not the product surface.

### 7.4 One good rule of thumb

If Mike needs it to understand:

- what will happen
- when it will happen
- who it affects
- what the client will see

it belongs in the editor.

If the field exists to explain:

- how the engine authenticates
- how `n8n` routes
- how Composio resolves a connection
- how delivery is retried

it should stay out of the default editor.

## 8. Recommended Implementation Sequence

### 8.1 Expand the template contract

Move the live template payload closer to the intended shape by adding support for:

- `listenerConfig`
- `automationConfig` or equivalent rule references
- editor metadata needed for runtime binding
- portfolio preview metadata
- stage-level portfolio block definitions

This should happen in:

- the page model
- the template API validation
- the seeded template structure

### 8.2 Add a portfolio preview layer to the editor

Add a visual preview panel or canvas to the current portal editor so operators can see:

- recommended units
- market availability
- proposal package state
- agreement package state
- account hub state

This should be stage-aware and template-aware.

### 8.3 Introduce a real persisted automation rule model

Implement the domain object described in:

- [PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md](./PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md)

Minimum requirements:

- stable rule IDs
- scope
- target type/id
- trigger type/params
- action type/params
- enabled state

### 8.4 Build the runtime evaluator and outbound event contract

The engine needs to:

- load applicable rules
- match against room events and client activity
- execute internal actions directly
- emit `room.trigger.fired` for external actions

That is the missing bridge between editor intent and `n8n` execution.

### 8.5 Unify Composio ingestion into the canonical observation path

Composio normalization should land in the same observation/event path as the automation routes, not remain a separate peer architecture.

### 8.6 Extend automation projection to include portal activity

To support useful operator automations, extend the event model to include:

- portal viewed
- client context submitted
- client file uploaded

Without this, many of the product-level automation promises remain untrue in runtime.

### 8.7 Add live debugging and execution visibility to the editor

Once the rule model and runtime exist, the editor should expose:

- configured rules
- last run state
- delivery status
- recent execution ledger
- inspector links into observations, signals, and documents

## 9. Bottom Line

The live `/dashboard/portal-editor` route is not yet aligned with a full `n8n` + Composio engine architecture.

It is aligned with the intended integration boundary:

- `n8n` stays outside the editor
- Composio stays behind the engine
- `/api/automation/v1/*` is the machine surface

But it is not yet aligned with the implementation requirements of that architecture because it still lacks:

- the template contract needed for listener and automation configuration
- a first-class persisted automation rule model
- the runtime evaluator and `room.trigger.fired` event path
- unified Composio ingestion
- live automation/debugging surfaces in the editor

In short:

Keep the current page system.  
Make it a stronger Hospitality control plane by:

- adding a visual portfolio preview
- exposing automations in business language
- keeping `n8n` and Composio implementation details in the backend or inspector
