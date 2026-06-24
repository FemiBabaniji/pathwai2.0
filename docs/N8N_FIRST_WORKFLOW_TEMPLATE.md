# n8n First Workflow Template

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-17

Primary references:

- [N8N_ENGINE_API_AND_EVENT_CONTRACT.md](./N8N_ENGINE_API_AND_EVENT_CONTRACT.md)
- [N8N_ENGINE_CONTRACT_ADDENDA.md](./N8N_ENGINE_CONTRACT_ADDENDA.md)
- [N8N_ENGINE_IMPLEMENTATION_PLAN.md](./N8N_ENGINE_IMPLEMENTATION_PLAN.md)
- [LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md](./LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md)
- [sarah-form-to-proposal.json](./n8n/sarah-form-to-proposal.json)
- [N8N_EVENT_DRIVEN_WORKFLOW_TEMPLATE.md](./N8N_EVENT_DRIVEN_WORKFLOW_TEMPLATE.md)

## 1. Purpose

This is the first real n8n workflow template for the live-deal-room engine.

It proves the automation contract end to end with one staging-safe workflow that:

1. receives a website intake form submission
2. creates a room through `/api/automation/v1/rooms`
3. prepares a portal-email payload for a mail node
4. waits for room processing
5. fetches the compact room snapshot
6. branches on room activity
7. generates a proposal recap
8. approves the generated document

This template deliberately uses the polling fallback path for the first importable workflow because it executes cleanly against staging today without depending on production n8n webhook activation.

The event-driven upgrade path is still the target architecture and is documented in section 8.

## 2. Included Artifact

Import this workflow into n8n:

- [sarah-form-to-proposal.json](./n8n/sarah-form-to-proposal.json)

The JSON template uses:

- a webhook trigger for intake
- HTTP Request nodes for engine commands
- a wait node plus snapshot branching
- placeholder email payload preparation instead of a provider-specific Gmail/SMTP node

## 3. Required Engine Scopes

The automation token used by this workflow must include:

- `rooms:write`
- `rooms:read`
- `documents:write`

If you later add a signals list branch or webhook subscription setup from n8n, also include:

- `signals:read`
- `webhooks:write`

## 4. Required n8n Environment Variables

Set these in the n8n instance before importing the template:

```text
COARRAY_BASE_URL=https://app.coaray.com
COARRAY_AUTOMATION_TOKEN=ldrm_xxx
COARRAY_POLL_WAIT_MINUTES=10
COARRAY_OWNER_NAME=Sales Ops
COARRAY_OWNER_EMAIL=ops@example.com
COARRAY_DOCUMENT_PROVIDER_KIND=mock
COARRAY_DOCUMENT_OUTPUT_KIND=proposal
COARRAY_DOCUMENT_RECIPE_KEY=proposal_recap
```

Notes:

- `COARRAY_BASE_URL` must be the same host that serves `/api/automation/v1/*`.
- `COARRAY_AUTOMATION_TOKEN` is the tenant-scoped machine bearer token issued via [issue-automation-key.ts](/Users/femiade/CoArray/scripts/issue-automation-key.ts:1).
- `mock` is the safest first provider in staging because document creation completes synchronously.
- Replace `mock` with `webhook` or `mcp` only after that provider path is verified.

## 5. Intake Payload Shape

The workflow expects the inbound form webhook payload to contain:

```json
{
  "name": "Sarah Chen",
  "email": "sarah@acme.com",
  "company": "Acme",
  "externalRef": "hubspot-company-123",
  "submittedAt": "2026-04-17T16:00:00Z",
  "leadSource": "website_form",
  "campaignId": "spring-demo"
}
```

Minimum fields:

- `company`
- one of `externalRef`, `email`, or `name`

## 6. Idempotency Strategy

The workflow template generates stable keys for:

- room creation:
  - `room:{externalRef-or-email}:{submittedAt}`
- document generation:
  - `document:{roomId}:{submittedAt}`
- document approval:
  - `approve:{runId}:{submittedAt}`

This keeps retries safe if the intake form or n8n execution is replayed.

## 7. Workflow Topology

The imported workflow performs these steps:

1. `Intake Webhook`
   Receives the form submission.

2. `Build Room Request`
   Normalizes the intake payload and creates:
   - room payload
   - email payload
   - stable idempotency keys

3. `Create Room`
   Calls `POST /api/automation/v1/rooms`.

4. `Prepare Portal Email Payload`
   Produces:
   - recipient email
   - portal URL
   - subject
   - body copy

5. `Wait For Initial Processing`
   Sleeps for `COARRAY_POLL_WAIT_MINUTES`.

6. `Fetch Room Snapshot`
   Calls `GET /api/automation/v1/rooms/:roomId`.

7. `Evaluate Snapshot`
   Marks whether the room has enough activity to generate a proposal.

8. `Should Generate Proposal?`
   Branches on the evaluation result.

9. `Create Proposal Recap`
   Calls `POST /api/automation/v1/rooms/:roomId/documents`.

10. `Document Completed?`
    Confirms the returned run is already `completed`.

11. `Approve Proposal`
    Calls `POST /api/automation/v1/rooms/:roomId/documents/:runId/approve`.

## 8. Event-Driven Upgrade Path

Once the production n8n webhook is active, replace the polling section with engine webhooks.

Companion artifact:

- [N8N_EVENT_DRIVEN_WORKFLOW_TEMPLATE.md](./N8N_EVENT_DRIVEN_WORKFLOW_TEMPLATE.md)
- [sarah-engine-events.json](./n8n/sarah-engine-events.json)

Target model:

1. keep the intake workflow through `Create Room`
2. add a separate engine-event workflow subscribed to:
   - `room.signal.extracted`
   - `room.document.completed`
   - `room.document.approved`
   - `room.stage.changed`
3. on `room.signal.extracted`, call `POST /documents`
4. on `room.document.completed`, call `/approve`
5. on `room.document.approved`, send the external proposal email

Do not use `webhook-test` as the long-term architecture. Use a production `webhook` URL with an active workflow.

## 9. Email Node Insertion

The workflow intentionally stops at a prepared email payload because mail-provider choice is tenant-specific.

Insert one provider-specific node immediately after `Prepare Portal Email Payload`:

- Gmail
- Outlook
- SMTP Email Send
- Slack/Teams notification for internal handoff

Map:

- `to` -> `email.to`
- `subject` -> `email.subject`
- `body` -> `email.body`

## 10. Import And Run

1. Import [sarah-form-to-proposal.json](./n8n/sarah-form-to-proposal.json).
2. Set the environment variables from section 4.
3. Replace or extend the placeholder email payload step with your mail node.
4. Activate the workflow.
5. Post a sample form payload to the workflow webhook URL.
6. Confirm:
   - room is created
   - portal URL is returned by the engine
   - snapshot shows activity after processing
   - document run reaches `approved`

## 11. Acceptance

This phase is complete when:

- the workflow imports into n8n
- it calls the real automation API routes
- it creates a room without manual dashboard interaction
- it reaches a completed and approved document run in staging
- the markdown and JSON artifacts are both in the repo
