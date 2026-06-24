# n8n Event-Driven Workflow Template

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-17

Primary references:

- [N8N_FIRST_WORKFLOW_TEMPLATE.md](./N8N_FIRST_WORKFLOW_TEMPLATE.md)
- [N8N_ENGINE_API_AND_EVENT_CONTRACT.md](./N8N_ENGINE_API_AND_EVENT_CONTRACT.md)
- [N8N_ENGINE_CONTRACT_ADDENDA.md](./N8N_ENGINE_CONTRACT_ADDENDA.md)
- [sarah-engine-events.json](./n8n/sarah-engine-events.json)

## 1. Purpose

This is the event-driven companion workflow for the first n8n room template.

Use it after the intake workflow is already creating rooms successfully.

This workflow receives engine webhook events and reacts without polling:

- on `room.signal.extracted`
  - create a proposal recap only when the signal is a `stage_suggestion`
- on `room.document.completed`
  - approve the generated document
- on `room.document.approved`
  - fetch the room snapshot and prepare a proposal-delivery payload
- on `room.stage.changed`
  - prepare a CRM stage-update payload
- on `room.processing.failed`
  - prepare an ops-alert payload

This workflow is one execution per engine event. It is not a long-lived flow with waits.

## 2. Included Artifact

Import this workflow into n8n:

- [sarah-engine-events.json](./n8n/sarah-engine-events.json)

The JSON template uses:

- a webhook trigger for engine events
- HTTP Request nodes for engine follow-up commands
- event-type branching with `If` nodes
- payload-preparation code nodes for downstream email, CRM, or alert delivery

## 3. Required Engine Scopes

The automation token used by this workflow must include:

- `documents:write`
- `rooms:read`

Optional, depending on how you choose to manage subscriptions:

- `webhooks:write`
- `webhooks:read`

## 4. Required n8n Environment Variables

```text
COARRAY_BASE_URL=https://app.coaray.com
COARRAY_AUTOMATION_TOKEN=ldrm_xxx
COARRAY_DOCUMENT_PROVIDER_KIND=mock
COARRAY_DOCUMENT_OUTPUT_KIND=proposal
COARRAY_DOCUMENT_RECIPE_KEY=proposal_recap
```

## 5. Required Subscription Events

Register the engine subscription with at least:

- `room.signal.extracted`
- `room.document.completed`
- `room.document.approved`
- `room.stage.changed`
- `room.processing.failed`

The workflow’s webhook URL is the `targetUrl` for the automation webhook subscription.

## 6. Important Trigger Rule

Do not create a proposal for every `room.signal.extracted` event.

One observation can generate:

- `summary`
- `action_item`
- `decision`
- `risk`
- `stage_suggestion`

The template only generates a proposal recap when:

- `eventType = room.signal.extracted`
- `data.signal.signalType = stage_suggestion`

That avoids duplicate proposal runs for the same meeting.

## 7. Workflow Topology

1. `Engine Events Webhook`
   Receives engine webhook `POST` deliveries.

2. `Normalize Engine Event`
   Extracts:
   - `eventType`
   - `eventId`
   - `roomId`
   - `roomSlug`
   - `roomSequence`
   - `data`
   - idempotency keys for follow-up writes

3. `Stage Suggestion Trigger?`
   If yes:
   - call `POST /api/automation/v1/rooms/:roomId/documents`

4. `Document Completed Trigger?`
   If yes:
   - call `POST /api/automation/v1/rooms/:roomId/documents/:runId/approve`

5. `Document Approved Trigger?`
   If yes:
   - fetch `GET /api/automation/v1/rooms/:roomId`
   - prepare a proposal-delivery payload for an email or CRM node

6. `Stage Changed Trigger?`
   If yes:
   - prepare a CRM stage-update payload

7. `Processing Failed Trigger?`
   If yes:
   - prepare an ops-alert payload

## 8. Signature Verification

The engine sends:

- `X-CoArray-Event-Id`
- `X-CoArray-Event-Type`
- `X-CoArray-Event-Timestamp`
- `X-CoArray-Signature`

The signature input is:

```text
<timestamp>.<raw_request_body>
```

This template does not verify the HMAC inside n8n because runtime support for raw-body HMAC verification varies across hosted n8n environments.

Recommended production options:

1. verify signatures in a gateway before forwarding to n8n
2. verify in a self-hosted n8n Code node if raw body and crypto access are available

For first staging validation, use the unguessable production webhook URL and keep the workflow private.

## 9. Delivery Semantics

The engine delivers events at least once.

Your workflow must tolerate:

- duplicate deliveries
- delayed deliveries
- out-of-order deliveries

Use:

- `eventId` for dedupe
- `roomSequence` for room-local ordering decisions

The template uses idempotency keys derived from `eventId` so engine follow-up writes stay safe.

## 10. Downstream Nodes To Add

The workflow intentionally stops at prepared payloads for the tenant-specific actions.

Typical next nodes:

- after `Prepare Proposal Delivery Handoff`
  - Gmail / Outlook / SMTP send
  - CRM note creation
  - Slack approval notification

- after `Prepare CRM Stage Update`
  - HubSpot / Salesforce / Pipedrive update

- after `Prepare Ops Alert`
  - Slack / Teams / email alert

## 11. Import And Run

1. Import [sarah-engine-events.json](./n8n/sarah-engine-events.json).
2. Set the environment variables from section 4.
3. Activate the workflow and copy its production webhook URL.
4. Register that URL in the engine subscription.
5. Trigger one observation through the engine.
6. Confirm:
   - `room.signal.extracted` creates one proposal run only on `stage_suggestion`
   - `room.document.completed` auto-approves the run
   - `room.document.approved` produces the delivery handoff payload

## 12. Acceptance

This companion workflow is complete when:

- it imports into n8n
- the engine can deliver signed webhooks to it
- one `room.signal.extracted` event can create a document run
- one `room.document.completed` event can approve a run
- one `room.document.approved` event can produce a delivery-ready payload
