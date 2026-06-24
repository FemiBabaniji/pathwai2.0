# Portal Template Editor And Ledger Spec

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-17

Primary references:

- [PORTAL_EDITOR_PRODUCT_BRIEF.md](./PORTAL_EDITOR_PRODUCT_BRIEF.md)
- [PORTAL_TEMPLATE_SYSTEM_PHASED_IMPLEMENTATION_PLAN.md](./PORTAL_TEMPLATE_SYSTEM_PHASED_IMPLEMENTATION_PLAN.md)
- [PORTAL_ARCHITECTURE_USER_JOURNEY_UX.md](./PORTAL_ARCHITECTURE_USER_JOURNEY_UX.md)
- [CLIENT_PORTAL_WIDGET_SYSTEM.md](./CLIENT_PORTAL_WIDGET_SYSTEM.md)
- [LIVE_DEAL_ROOM_V1_PRODUCT_PLAN.md](./LIVE_DEAL_ROOM_V1_PRODUCT_PLAN.md)
- [PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md](./PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md)

## 1. Purpose

This document defines the full Mike-facing editing experience for the multi-customer portal system.

It answers:

- what a portal template is
- what a room instance is
- how Mike edits templates and instances
- how document generation should behave in the editor
- how automations connect to `n8n` without exposing `n8n` directly
- how the shared instance ledger fits underneath the UI

This spec is the product-layer companion to the implementation plan.

## 2. Product Reframe

The portal system is not:

- a generic CMS
- a standalone document generator
- a workflow-builder that exposes `n8n`

The portal system is:

> a reusable template system that lets Mike build once per customer type and operate many client rooms from one editor

The core leverage object is:

`Template -> Version -> Engagement Instance -> Overlay -> Ledger`

## 3. Core Runtime Model

For this repo, use the current runtime objects instead of inventing a parallel instance model.

### 3.1 Template

A reusable blueprint for one customer type.

Examples:

- TechFlow B2B Demo Flow
- Hospitality Property Owner Onboarding
- Legal Intake To Engagement

### 3.2 Template Version

An immutable published snapshot of a template.

New rooms are created from a specific version.

### 3.3 Instance

An instance is the real client room for one customer.

In this repo:

- `engagements` are the instances

Do not introduce a separate `deal_room_instances` table for the first template pass.

### 3.4 Overlay

A deliberate per-instance customization that diverges from the template.

Overlays are local by default.

### 3.5 Ledger

The append-only record of what happened in one instance.

In this repo, the ledger is composed from:

- `raw_observations`
- `intelligence_signals`
- `engagement_events`
- `document_generation_runs`
- client interaction events when available

The first implementation should expose a read model over these tables, not create a second ledger source of truth.

## 4. Product Rule Set

These rules are load-bearing:

1. Templates are agency-owned reusable playbooks.
2. Instances pin to `template_version_id`.
3. Publishing a new template version affects future instances only.
4. Existing instances do not auto-upgrade.
5. Instance edits stay local unless explicitly promoted.
6. The canonical runtime surface remains `engagements.portal_state` until the template model is stable.
7. `n8n` is not shown as the editing surface. Mike configures automations in the portal editor.
8. Documents are widgets, not a separate top-level product mode.

## 5. Template Object

The template is the contract across the editor, the engine, Composio-backed listeners, and `n8n`.

### 5.1 Template Shape

Conceptually:

```text
Template
├── identity
├── stages
├── data bindings
├── listener config
├── automation config
├── document widget defaults
└── metadata
```

### 5.2 What Lives In A Template Version

For the first real template runtime, the payload should stay close to the current portal shape:

```json
{
  "revenueRoom": {},
  "revenueRoomPresentation": {},
  "listenerConfig": {},
  "automationConfig": {},
  "editorMetadata": {}
}
```

This avoids inventing a second incompatible payload.

### 5.3 Template Scope

Templates define:

- stage structure
- hero content defaults
- default widgets by stage
- document widget defaults
- available automations
- default data/listener configuration
- the workflow reference for `n8n`

Templates do not contain:

- one specific client's data
- one specific deal's observations
- one specific instance's edits

## 6. Instance Lifecycle

An instance can be created through:

1. automation
2. manual creation in the dashboard
3. CRM import

On creation, the engine:

1. resolves the selected template version
2. materializes it into the current `engagements.portal_state` shape
3. stores lineage:
   - `portal_template_id`
   - `portal_template_version_id`
4. attaches the template's listener and automation defaults
5. emits `room.created`

## 7. Mike's Editing Experience

Mike operates from one editor surface.

He should not need to:

- open `n8n`
- manage webhook payloads
- think in terms of raw observations, signals, and runs

He should operate from:

- view mode
- edit mode
- inspector mode

### 7.1 View Mode

Shows the current client-visible portal.

Purpose:

- confirm what Sarah sees
- review the current stage experience
- inspect the portal as a polished client-facing surface

### 7.2 Edit Mode

Shows the editable builder state.

Expected chrome:

- stage progress at the top
- stage selector
- editable hero
- widget grid
- right-side configuration panel

### 7.3 Inspector Mode

Shows the backside of the portal without leaving the room.

Purpose:

- debug what happened
- see incoming observations and extracted signals
- review document runs
- review automation executions
- understand why a stage or widget changed

## 8. Editor Canvas

The canvas should feel like one coherent page editor, not a room/file manager.

Mike should see:

- stage progress indicator
- stage hero
- advisor block
- task/action strip
- widget grid
- hover insert points between widgets

### 8.1 Stage Navigation

Stages at the top are clickable in edit mode.

Mike can:

- switch to another stage
- edit another stage without publishing immediately
- understand stage order without entering a separate config screen

### 8.2 Right Panel States

When nothing is selected:

- stage-level controls appear

When a widget is selected:

- widget-level controls appear

This keeps the interaction model simple.

## 9. Stage Editing Model

At stage level, Mike edits:

- stage label
- greeting
- subtitle
- banner style
- advisor role and note
- tasks strip
- action tiles
- stage-level automations

This should feel like configuring one screen of the portal, not editing a schema.

## 10. Widget Library

The canonical widget library for the first template system should stay opinionated.

Recommended families:

- content
- metrics
- data fields
- resource shelf
- timeline
- document
- action registry
- FAQ
- updates
- embed

Do not expose an unbounded widget-builder in the first cut.

## 11. Document Widget

This is the most important addition to the editor model.

### 11.1 Core Rule

Documents are widgets.

That means:

- a document appears on the canvas like any other widget
- it is configured from the same right-side panel
- its output is rendered directly in the portal

Document generation may use runs, providers, prompts, and approvals internally, but those are implementation details behind the widget.

### 11.2 Widget Modes

The document widget supports three fill modes:

1. upload
2. generate with AI
3. auto-generate on trigger

Whichever mode is used, the result is:

- one file or generated artifact attached to the widget slot

### 11.3 Upload Mode

Mike can:

- drag and drop a file
- replace the current file
- choose whether Sarah sees inline preview or download-only

### 11.4 Generate With AI

Mike can:

- choose a document type
  - proposal
  - meeting recap
  - kickoff slides
  - statement of work
  - custom
- choose which context to include
- provide optional instructions
- generate a draft
- accept, edit, regenerate, or discard

### 11.5 Auto-Generate On Trigger

Mike can configure:

- trigger
  - on stage entry
  - on signal
  - on event
  - on schedule
- context sources
- approval requirement
  - auto-publish
  - review first

Example:

- kickoff slides auto-generate when the room enters onboarding

### 11.6 Sarah's Experience

Sarah sees a clean document widget:

- title
- body
- inline preview or thumbnail
- download/open action

She does not see prompt mechanics or generation plumbing.

## 12. Automations Tab

Mike should be able to configure automations inside the portal editor without opening `n8n`.

### 12.1 Product Rule

Mike configures:

- triggers
- actions

The engine translates those configurations into emitted events and `n8n` workflow execution.

Mike should not have to think in terms of `n8n` nodes.

### 12.2 Where Automations Live

Automations can be attached to:

- a stage
- a widget

Each selected stage or widget should expose an `Automations` tab in the right panel.

### 12.3 First-Cut Trigger Set

Expose a small list-driven set:

- stage entered
- stage exited
- widget file uploaded
- client interacted with widget
- signal detected

### 12.4 First-Cut Action Set

Expose a small list-driven set:

- send email
- post to Slack
- update CRM
- generate document
- transition stage

### 12.5 Advanced Rule

For V1 and V1.2:

- keep automations list-driven, not graph-driven

Do not embed an `n8n`-style canvas in the portal editor for the first cut.

### 12.6 Under The Hood

When Mike saves an automation:

1. the editor writes automation config to the template or instance
2. the engine detects the trigger at runtime
3. the engine emits the configured event
4. `n8n` receives the event and performs the external action

The detailed runtime contract for this lives in:

- [PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md](./PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md)

## 13. Backside Experience

Mike needs glass-box visibility.

### 13.1 Signal Inspector

Per instance, Mike should be able to inspect:

- observations received
- signals extracted
- stage transitions
- document generation runs
- automation executions
- client interactions

This is the operator view over the ledger.

### 13.2 Why-Did-This-Happen

For any significant change, Mike should be able to inspect:

- what triggered it
- which signal or observation caused it
- what automation fired
- which document run or stage transition followed

This should be a first-class debugging pattern, not a support-only tool.

### 13.3 Manual Override

Mike needs a safe override surface for:

- reverting a stage
- regenerating a document with different instructions
- dismissing or correcting a signal
- manually triggering a configured automation
- force-publishing a reviewed draft

These are exception tools, not the default path.

## 14. Template vs Instance Editing

The editing surface should support two scopes:

### 14.1 Template Editing

Header language should make this explicit:

> You are editing the template. Changes affect future rooms, not existing ones.

Template editing changes:

- defaults
- automations
- document widget behavior
- stage composition

### 14.2 Instance Editing

Header language should make this explicit:

> You are editing this room only.

Instance editing writes overlays by default.

### 14.3 Promotion Rule

When Mike notices a useful repeated customization, he should be able to:

- promote the instance change to the template

But promotion is explicit.

There is no implicit back-propagation from one room into the template.

## 15. Template Evolution

Templates should evolve by version, not mutation.

### 15.1 Publish Model

Mike can:

- save draft
- publish version

Publishing creates a new immutable version.

### 15.2 New Instance Rule

New instances use the currently published version.

### 15.3 Existing Instance Rule

Existing instances remain on the version they were created from unless explicitly upgraded.

This avoids silent room mutation.

## 16. Ledger Read Model

The ledger is the runtime history for one room.

### 16.1 First-Cut API Requirement

Implement:

```text
getInstanceLedger(engagementId) -> LedgerEntry[]
```

as a read model over the current append-only tables.

### 16.2 Ledger Entry Families

The read model should normalize at least:

- `template_instantiated`
- `data_seeded`
- `observation_received`
- `signal_extracted`
- `stage_changed`
- `document_generated`
- `document_approved`
- `document_sent`
- `client_activity`
- `automation_executed`

### 16.3 Why It Matters

The ledger powers:

- inspector UI
- debugging
- replay reasoning
- operator trust
- future template analytics

## 17. Relationship To Existing Repo

This spec should be implemented around the current reality, not by replacing it.

Use:

- `RevenueRoomClientPortal.tsx` as the canonical editor/runtime surface
- `engagements.portal_state` as the compatibility render document
- `portal_templates` and `portal_template_versions` as the new reusable configuration layer
- `engagements.portal_template_id` and `engagements.portal_template_version_id` for lineage

Do not:

- route the public portal directly through template tables in the first pass
- replace the existing portal state runtime immediately
- merge the portal template system into `render_templates`

## 18. Phased Scope

### V1

Ship:

- one polished engagement-scoped portal flow
- one document widget with upload/manual generate/auto-generate
- one automations tab with a small trigger/action list
- one inspector panel over the ledger read model

Do not ship:

- full multi-template authoring for many customer types

### V1.2

Ship:

- real `portal_templates`
- immutable `portal_template_versions`
- template-backed room creation
- template lineage on `engagements`
- template-bound document widget defaults
- template-bound automation config

### V1.3

Ship:

- `instance_overlays`
- explicit promote-to-template flow
- template analytics from ledger reads

### V1.4

Ship:

- instance upgrade flow to a newer template version
- diff preview
- opt-in migration per room

## 19. Immediate Implementation Direction

For the next product/engineering pass, the highest-value additions are:

1. document widget as a first-class widget type
2. automations tab on stages and widgets
3. instance inspector panel over the ledger read model
4. template-backed creation with `engagements` as instances

That is the shortest path from:

`one Sarah`

to:

`Mike has a repeatable business`
