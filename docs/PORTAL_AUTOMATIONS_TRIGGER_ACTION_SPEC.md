# Portal Automations Trigger/Action Spec

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-17

Primary references:

- [PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md](./PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md)
- [N8N_ENGINE_API_AND_EVENT_CONTRACT.md](./N8N_ENGINE_API_AND_EVENT_CONTRACT.md)
- [N8N_ENGINE_CONTRACT_ADDENDA.md](./N8N_ENGINE_CONTRACT_ADDENDA.md)
- [N8N_ENGINE_IMPLEMENTATION_PLAN.md](./N8N_ENGINE_IMPLEMENTATION_PLAN.md)

## 1. Purpose

This document defines how Mike's simple trigger/action editor maps onto engine behavior and `n8n` execution.

The goal is:

- Mike configures automations from menus inside the portal editor
- the engine evaluates those rules at runtime
- internal actions execute inside the engine
- external side effects flow to `n8n`

Mike should not need to understand `n8n` to use portal automations.

## 2. Core Insight

Mike is not building workflows.

He is declaring:

> when this thing happens, do this action

Under the hood that becomes:

1. one automation configuration record
2. one runtime evaluator in the engine
3. one shared event vocabulary
4. one router workflow in `n8n`

## 3. Product Model

Portal automations are:

- opinionated
- list-driven
- scoped to a stage or widget

They are not:

- arbitrary workflow graphs
- a replacement for `n8n`
- a generic rules engine exposed to operators

## 4. Runtime Contract

The system has three moving parts:

### 4.1 Trigger Catalog

The closed set of supported user-facing triggers.

### 4.2 Action Catalog

The closed set of supported user-facing actions.

### 4.3 Automation Evaluator

The engine module that:

- listens to internal room events
- matches them against configured automations
- executes internal actions directly
- emits outbound events for external actions

## 5. Event Namespace

The engine already emits operational events like:

- `room.created`
- `room.observation.received`
- `room.signal.extracted`
- `room.stage.changed`
- `room.document.completed`
- `room.document.approved`

For editor-configured portal automations, introduce one additional outbound event family:

- `room.trigger.fired`

This event represents:

- a Mike-configured automation matched
- the engine resolved the action payload
- the next step should be executed externally

### 5.1 Why One Event Type

Use one generic event for configured editor automations because:

- Mike configures many rules, but the engine only needs one outbound contract
- `n8n` can branch on `action.type`
- the action vocabulary can evolve without adding dozens of webhook event types

## 6. Trigger Catalog

The first cut should stay intentionally small.

### 6.1 First-Cut Triggers

| Mike sees | Internal engine interpretation |
|---|---|
| When this stage is entered | `engagement_phase_changed` where `toPhase = target` |
| When this stage is exited | `engagement_phase_changed` where `fromPhase = target` |
| When this widget's file is uploaded | widget interaction with `action = upload` |
| When Sarah interacts with this widget | client activity with configured interaction type |
| When a specific signal appears | `signal_extracted` where `signalType = target` |

### 6.2 Trigger Shape

Persist triggers as:

```json
{
  "type": "stage_entered",
  "params": {
    "stageId": "proposal"
  }
}
```

Other examples:

```json
{
  "type": "widget_interaction",
  "params": {
    "widgetId": "proposal_widget",
    "interaction": "download"
  }
}
```

```json
{
  "type": "signal_detected",
  "params": {
    "signalType": "stage_suggestion"
  }
}
```

### 6.3 Trigger Matching Rule

Triggers do not poll state.

The evaluator matches against:

- internal events
- signal inserts
- client activity events

This keeps the model event-driven and auditable.

## 7. Action Catalog

Actions fall into two categories:

### 7.1 Internal Actions

Executed directly by the engine.

First cut:

- `generate_document`
- `transition_stage`

These remain engine-owned because the engine owns:

- portal state
- stage transitions
- document widget state

### 7.2 External Actions

Executed outside the engine via `n8n`.

First cut:

- `send_email_to_client`
- `send_email_to_operator`
- `slack_notify`
- `crm_update`

### 7.3 Action Shape

Persist actions as:

```json
{
  "type": "send_email_to_client",
  "params": {
    "template": "proposal_ready",
    "includePortalLink": true
  }
}
```

Or:

```json
{
  "type": "generate_document",
  "params": {
    "widgetId": "kickoff_slides_widget",
    "recipeKey": "kickoff_slides"
  }
}
```

## 8. Storage Model

Add a dedicated table:

```sql
create table if not exists public.portal_automations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  scope text not null check (scope in ('template', 'instance')),
  scope_id uuid not null,
  target_type text not null check (target_type in ('stage', 'widget')),
  target_id text not null,
  trigger_type text not null,
  trigger_params jsonb not null default '{}'::jsonb,
  action_type text not null,
  action_params jsonb not null default '{}'::jsonb,
  enabled boolean not null default true,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (jsonb_typeof(trigger_params) = 'object'),
  check (jsonb_typeof(action_params) = 'object')
);
```

### 8.1 Scope Rule

Automation records can live on:

- template scope
- instance scope

Resolution order:

1. instance-scoped automations
2. template-scoped automations from the pinned template version

### 8.2 Why `target_type` And `target_id`

This makes it explicit whether an automation belongs to:

- one stage
- one widget

It also makes the editor easier to populate because it can query:

- all automations for this stage
- all automations for this widget

## 9. Trigger And Action Catalogs In Code

Define both catalogs in code, not in the database.

That keeps:

- validation centralized
- labels controlled
- param resolvers testable

Conceptually:

```ts
const TRIGGERS = {
  stage_entered: {
    label: "When this stage is entered",
    matchEvent: "engagement_phase_changed",
    fields: ["stageId"],
  },
  signal_detected: {
    label: "When a specific signal appears",
    matchEvent: "signal_extracted",
    fields: ["signalType"],
  },
};

const ACTIONS = {
  send_email_to_client: {
    label: "Send email to Sarah",
    kind: "external",
    fields: ["template", "includePortalLink"],
  },
  generate_document: {
    label: "Generate a document",
    kind: "internal",
    fields: ["widgetId", "recipeKey"],
  },
};
```

## 10. Automation Evaluator

The evaluator is a new engine module.

It listens to internal room events and checks matching automations.

### 10.1 Evaluation Flow

```text
internal event occurs
  -> load applicable automations
  -> match trigger conditions
  -> resolve action params from room context
  -> if internal action: execute in engine
  -> if external action: emit room.trigger.fired
  -> record automation execution in ledger
```

### 10.2 Pseudocode

```ts
async function onInternalEvent(event) {
  const automations = await loadAutomationsForRoom(event.roomId);

  for (const automation of automations) {
    if (!automation.enabled) continue;
    if (!matchesTrigger(automation, event)) continue;

    const action = enrichActionParams(automation, event);

    if (isInternalAction(action.type)) {
      await executeInternalAction(action, event);
    } else {
      await emitAutomationTriggerFired(action, automation, event);
    }

    await recordAutomationExecution(automation, action, event);
  }
}
```

## 11. Internal Actions

Internal actions should not round-trip through `n8n`.

### 11.1 `generate_document`

Calls the document widget/document generation service directly.

Use cases:

- kickoff slides on onboarding entry
- proposal generation when a stage suggestion appears

### 11.2 `transition_stage`

Calls the same stage transition code the product already uses.

This action must still respect:

- allowed stage transitions
- room-level policy
- any human-confirmation gates

## 12. External Action Event

When the action is external, emit:

```json
{
  "eventType": "room.trigger.fired",
  "eventId": "evt_123",
  "tenantId": "tenant_123",
  "roomId": "eng_123",
  "roomSlug": "acme-demo-request",
  "automationId": "auto_123",
  "trigger": {
    "type": "stage_entered",
    "params": {
      "stageId": "proposal"
    }
  },
  "action": {
    "type": "send_email_to_client",
    "params": {
      "template": "proposal_ready",
      "recipientEmail": "sarah@acme.com",
      "recipientName": "Sarah Chen",
      "portalUrl": "https://app.example.com/portal/acme-demo-request",
      "clientCompany": "Acme Financial"
    }
  }
}
```

### 12.1 Design Rule

The payload must be pre-resolved as much as possible.

`n8n` should receive:

- recipient email
- portal URL
- company name
- operator name
- any template key

It should not have to reconstruct core room context itself.

## 13. n8n Router Workflow

Build one router workflow, not one workflow per automation.

### 13.1 Shape

```text
Webhook
  -> Switch on action.type
    -> send_email_to_client
    -> send_email_to_operator
    -> slack_notify
    -> crm_update
    -> default: log unknown action
```

### 13.2 Why One Router

This keeps:

- workflow maintenance centralized
- action additions incremental
- Mike's editor independent from `n8n` implementation details

## 14. Editor UX Contract

The editor should show:

- existing automation rows for the selected stage or widget
- an `Add automation` button
- one compact form:
  - trigger dropdown
  - action dropdown
  - params fields
  - enabled toggle
  - delete button

### 14.1 Product Simplicity Rule

Do not expose graph editing in the portal editor.

Mike gets:

- menu choices
- small forms
- clear scope

Advanced operators can still work in `n8n` directly if needed.

## 15. Kickoff Slides Example

Configuration:

- trigger: `stage_entered`
- params: `{ stageId: "onboarding" }`
- action: `generate_document`
- params: `{ widgetId: "kickoff_slides_widget", recipeKey: "kickoff_slides" }`

Runtime:

1. room enters onboarding
2. evaluator matches automation
3. engine calls document generation directly
4. generated file is stored in the document widget slot
5. a second automation can notify Mike externally through `room.trigger.fired`

This is the intended leverage model.

## 16. Ledger Integration

Every automation execution should be visible in the instance ledger.

Recommended normalized entry types:

- `automation_trigger_matched`
- `automation_internal_action_executed`
- `automation_external_action_emitted`
- `automation_external_action_delivered`
- `automation_external_action_failed`

This powers:

- inspector UI
- why-did-this-happen views
- replay and debugging

## 17. V1 And V1.2 Scope

### V1

Ship:

- trigger/action UI on one room
- in-code catalogs
- evaluator
- internal document-generation action
- one external router path via `room.trigger.fired`

### V1.2

Ship:

- template-scoped automations
- instance-scoped automations
- template-bound default automations for new rooms
- automation visibility in the ledger inspector

## 18. Non-Goals

Not part of the first cut:

- arbitrary user-defined trigger expressions
- user-built workflow graphs in the portal editor
- multiple external workflow engines
- direct `n8n` credential management in the editor
- exposing Composio in the automation UI

## 19. Immediate Engineering Direction

The concrete next build slice is:

1. add `portal_automations`
2. add trigger and action catalogs in code
3. add evaluator module wired to current room events
4. add `room.trigger.fired` to the outbound event contract
5. add one router workflow in `n8n`
6. add one compact automations tab to the editor
