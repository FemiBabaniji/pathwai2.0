# n8n Engine API And Event Contract

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-17

Primary references:

- [LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md](./LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md)
- [LIVE_DEAL_ROOM_V1_PRODUCT_PLAN.md](./LIVE_DEAL_ROOM_V1_PRODUCT_PLAN.md)
- [N8N_ENGINE_IMPLEMENTATION_PLAN.md](./N8N_ENGINE_IMPLEMENTATION_PLAN.md)
- [N8N_ENGINE_CONTRACT_ADDENDA.md](./N8N_ENGINE_CONTRACT_ADDENDA.md)

## 1. Scope

This document defines the machine-to-machine contract between n8n workflows and the live-deal-room engine.

It does not replace the existing human-operated dashboard and engagement APIs. It adds a separate automation-facing surface with:

- machine authentication
- idempotent business operations
- outbound event delivery for workflow subscription

The objective is to let n8n orchestrate workflows around the engine without n8n directly owning Composio, portal state, signals, or document execution internals.

## 2. Boundary Rules

This contract assumes the following stack:

- Engine owns domain logic, portal state, signals, document generation, and consent enforcement
- Composio is internal engine infrastructure for authenticated source and tool execution
- n8n is the orchestration canvas that calls the engine and reacts to engine-emitted events

Non-negotiable rules:

1. n8n never receives Composio credentials.
2. Composio webhooks terminate in engine-owned handlers only.
3. Each external source has exactly one ingestion owner.
4. n8n calls engine APIs for commands.
5. Engine emits webhook events for automation subscribers.
6. Consent is always enforced by the engine even when the command originates in n8n.

## 3. Contract Shape

The automation surface is a new namespace:

- `/api/automation/v1/*`

The existing routes under `/api/engagements/*` remain user-session routes for dashboard and internal UI use.

### 3.1 Resource Model

For automation clients:

- `room` maps to `engagement`
- `client` maps to the engagement's `client`
- `snapshot` maps to the room's current operational view
- `signal` maps to rows in `intelligence_signals`
- `document run` maps to rows in `document_generation_runs`

### 3.2 Auth Model

Automation clients authenticate with a tenant-scoped machine token, not browser cookies.

Required header:

```http
Authorization: Bearer ldrm_xxxxxxxxx
```

Rules:

- one token belongs to one tenant automation account
- tokens can be restricted to scopes
- all automation requests execute inside the owning tenant only
- room access is constrained to rooms in that tenant

Required scopes:

- `rooms:write`
- `rooms:read`
- `observations:write`
- `signals:read`
- `documents:write`
- `documents:read`
- `webhooks:write`
- `webhooks:read`

### 3.3 Idempotency

All mutating automation endpoints require:

```http
Idempotency-Key: <caller-generated-stable-key>
```

Rules:

- the engine stores the first successful response for a given `(tenant_id, route_key, idempotency_key)`
- retries with the same key return the original response
- conflicting payloads with the same key return `409 IDEMPOTENCY_CONFLICT`

## 4. Standard Envelope

Success responses:

```json
{
  "ok": true,
  "data": {}
}
```

Error responses:

```json
{
  "ok": false,
  "error": {
    "code": "CONSENT_REQUIRED",
    "message": "No active consent grant for this source"
  }
}
```

Common error codes:

- `UNAUTHORIZED`
- `FORBIDDEN`
- `NOT_FOUND`
- `VALIDATION_ERROR`
- `IDEMPOTENCY_CONFLICT`
- `CONSENT_REQUIRED`
- `SOURCE_NOT_ACTIVE`
- `DUPLICATE_OBSERVATION`
- `DOCUMENT_NOT_READY`
- `RATE_LIMITED`
- `WEBHOOK_SIGNATURE_INVALID`

## 5. Command Endpoints

## 5.1 Create Room

`POST /api/automation/v1/rooms`

Purpose:

- create an engagement-backed live deal room from an automation workflow

This is the automation wrapper around the current engagement creation flow in [route.ts](/Users/femiade/CoArray/src/app/api/engagements/route.ts:151).

Request:

```json
{
  "name": "Acme Demo Request",
  "client": {
    "name": "Acme",
    "externalRef": "hubspot-company-123"
  },
  "owner": {
    "name": "Sales Ops",
    "email": "ops@example.com"
  },
  "initialPhase": "intake",
  "source": "automation",
  "rooms": [
    {
      "key": "meetings",
      "label": "Meetings & Decisions",
      "type": "meetings",
      "visibility": "consultant_only",
      "required": false
    },
    {
      "key": "documents",
      "label": "Documents",
      "type": "documents",
      "visibility": "client_view",
      "required": false
    }
  ],
  "metadata": {
    "workflowName": "demo-request-to-room",
    "leadSource": "website_form"
  }
}
```

Response:

```json
{
  "ok": true,
  "data": {
    "room": {
      "id": "eng_123",
      "slug": "acme-demo-request",
      "name": "Acme Demo Request",
      "phase": "intake",
      "portalUrl": "https://app.example.com/portal/acme-demo-request"
    },
    "client": {
      "id": "client_123",
      "name": "Acme"
    }
  }
}
```

Notes:

- `portalUrl` is derived from the engagement slug
- `metadata` is not yet first-class in the current engagement create flow and must be added as part of implementation

## 5.2 Get Room Snapshot

`GET /api/automation/v1/rooms/:roomId`

Purpose:

- return the current workflow-readable state of a room

This is the automation view of:

- `engagement.phase`
- `engagement.portal_state`
- recent active signals
- document run summary

Response:

```json
{
  "ok": true,
  "data": {
    "room": {
      "id": "eng_123",
      "slug": "acme-demo-request",
      "name": "Acme Demo Request",
      "phase": "proposal",
      "portalUrl": "https://app.example.com/portal/acme-demo-request"
    },
    "snapshot": {
      "processingState": "idle",
      "lastProcessedObservationAt": "2026-04-17T14:22:01Z",
      "activeSignalCounts": {
        "summary": 1,
        "action_item": 3,
        "decision": 1,
        "risk": 1,
        "stage_suggestion": 1
      },
      "latestStageSuggestion": {
        "signalId": "sig_123",
        "suggestedPhase": "negotiation",
        "confidence": 0.82
      },
      "lastDocumentRun": {
        "id": "docrun_123",
        "status": "completed",
        "outputKind": "proposal"
      }
    }
  }
}
```

## 5.3 Ingest Observation

`POST /api/automation/v1/rooms/:roomId/observations`

Purpose:

- submit a source observation into the room pipeline

This wraps the current behavior in [route.ts](/Users/femiade/CoArray/src/app/api/engagements/[id]/observations/route.ts:71).

Request:

```json
{
  "sourceKind": "meeting_transcript",
  "observationType": "meeting_transcript",
  "provider": "fathom",
  "externalId": "meeting_abc123",
  "occurredAt": "2026-04-17T14:05:00Z",
  "content": {
    "title": "Discovery call",
    "transcript": "..."
  }
}
```

Response:

```json
{
  "ok": true,
  "data": {
    "observation": {
      "id": "obs_123",
      "status": "received"
    },
    "warning": null
  }
}
```

Behavior:

- engine checks active observation source
- engine checks active consent grant
- engine computes dedupe hash
- engine records `observation_received`
- inline runtime may process immediately if enabled

Possible conflict responses:

- `409 SOURCE_NOT_ACTIVE`
- `409 CONSENT_REQUIRED`
- `409 DUPLICATE_OBSERVATION`

## 5.4 Fetch Signals

`GET /api/automation/v1/rooms/:roomId/signals`

Purpose:

- return current or recent signals in a workflow-readable form

Query params:

- `signalType`
- `status`
- `limit`
- `cursor`

This wraps [route.ts](/Users/femiade/CoArray/src/app/api/engagements/[id]/signals/route.ts:13).

Response:

```json
{
  "ok": true,
  "data": {
    "signals": [
      {
        "id": "sig_123",
        "signal_type": "risk",
        "status": "active",
        "confidence": 0.78,
        "title": "Approval timing risk",
        "body": "Procurement timing may delay sign-off by a week.",
        "payload_json": {},
        "citations_json": []
      }
    ],
    "nextCursor": null
  }
}
```

## 5.5 Generate Document

`POST /api/automation/v1/rooms/:roomId/documents`

Purpose:

- queue or synchronously complete a document generation run using room context

This wraps [route.ts](/Users/femiade/CoArray/src/app/api/engagements/[id]/document-runs/route.ts:64).

Request:

```json
{
  "recipeKey": "proposal_recap",
  "providerKind": "webhook",
  "outputKind": "proposal",
  "instructions": "Focus on next steps and commercial risk.",
  "selectedSignalTypes": ["summary", "decision", "risk", "action_item"]
}
```

Response:

```json
{
  "ok": true,
  "data": {
    "run": {
      "id": "docrun_123",
      "status": "queued",
      "provider_kind": "webhook",
      "output_kind": "proposal"
    },
    "warning": null
  }
}
```

## 5.6 Get Document Run

`GET /api/automation/v1/rooms/:roomId/documents/:runId`

Purpose:

- retrieve one document generation run and its output

This is the automation wrapper around the existing document run detail route and table.

Response:

```json
{
  "ok": true,
  "data": {
    "run": {
      "id": "docrun_123",
      "status": "completed",
      "output_kind": "proposal",
      "output_json": {
        "title": "Acme proposal",
        "summary": "..."
      }
    }
  }
}
```

## 5.7 Approve Document Run

`POST /api/automation/v1/rooms/:roomId/documents/:runId/approve`

Purpose:

- mark a completed document run as approved

This wraps [route.ts](/Users/femiade/CoArray/src/app/api/engagements/[id]/document-runs/[runId]/approve/route.ts:9).

Request:

```json
{
  "note": "Approved by workflow after human checkpoint"
}
```

Response:

```json
{
  "ok": true,
  "data": {
    "run": {
      "id": "docrun_123",
      "status": "approved"
    }
  }
}
```

## 5.8 Promote Stage Suggestion

`POST /api/automation/v1/rooms/:roomId/stage-suggestions/:signalId/promote`

Purpose:

- promote an active stage suggestion to the room phase when the workflow is authorized to do so

This wraps [route.ts](/Users/femiade/CoArray/src/app/api/engagements/[id]/signals/[signalId]/promote-stage/route.ts:22).

Request:

```json
{
  "toPhase": "negotiation",
  "reason": "Workflow auto-promoted after consultant approval in CRM"
}
```

Response:

```json
{
  "ok": true,
  "data": {
    "signalId": "sig_123",
    "fromPhase": "proposal",
    "toPhase": "negotiation",
    "warning": null
  }
}
```

## 6. Subscription Endpoints

## 6.1 Create Webhook Subscription

`POST /api/automation/v1/webhook-subscriptions`

Purpose:

- register an n8n webhook endpoint to receive engine events

Request:

```json
{
  "targetUrl": "https://n8n.example.com/webhook/coarray-room-events",
  "events": [
    "room.created",
    "room.observation.received",
    "room.signal.extracted",
    "room.stage.changed",
    "room.document.completed",
    "room.document.approved"
  ],
  "secret": "whsec_xxx",
  "status": "active"
}
```

Response:

```json
{
  "ok": true,
  "data": {
    "subscription": {
      "id": "sub_123",
      "status": "active"
    }
  }
}
```

## 6.2 Update Webhook Subscription

`PATCH /api/automation/v1/webhook-subscriptions/:subscriptionId`

Purpose:

- pause, resume, rotate secret, or change subscribed event types

## 6.3 List Webhook Subscriptions

`GET /api/automation/v1/webhook-subscriptions`

Purpose:

- list automation webhook subscriptions for the tenant

## 7. Event Contract

## 7.1 Delivery Rule

Engine events are delivered outward to n8n through signed HTTPS POST webhooks.

Delivery rules:

- at-least-once delivery
- 2xx marks success
- non-2xx retries
- caller must dedupe by `eventId`
- delivery ordering is guaranteed per subscription only for the same room when possible, but consumers must tolerate eventual ordering

## 7.2 Event Headers

```http
X-CoArray-Event-Id: evt_123
X-CoArray-Event-Type: room.signal.extracted
X-CoArray-Event-Timestamp: 2026-04-17T15:01:04.221Z
X-CoArray-Signature: sha256=<hex-hmac>
```

Signature input:

```text
<timestamp>.<raw_request_body>
```

Secret:

- the subscription-specific `secret`

## 7.3 Event Envelope

```json
{
  "eventId": "evt_123",
  "eventType": "room.signal.extracted",
  "occurredAt": "2026-04-17T15:01:04.221Z",
  "tenantId": "tenant_123",
  "roomId": "eng_123",
  "roomSlug": "acme-demo-request",
  "deliveryAttempt": 1,
  "data": {}
}
```

## 7.4 Event Types

### `room.created`

Fired when an automation or user flow creates a room.

```json
{
  "room": {
    "id": "eng_123",
    "slug": "acme-demo-request",
    "name": "Acme Demo Request",
    "phase": "intake"
  }
}
```

### `room.observation.received`

Maps from the current internal `observation_received` event.

```json
{
  "observationId": "obs_123",
  "sourceKind": "meeting_transcript",
  "observationType": "meeting_transcript",
  "provider": "fathom"
}
```

### `room.signal.extracted`

New external event derived from new active rows inserted into `intelligence_signals`.

```json
{
  "signal": {
    "id": "sig_123",
    "signalType": "risk",
    "status": "active",
    "confidence": 0.78,
    "title": "Approval timing risk",
    "body": "Procurement timing may delay sign-off by a week."
  },
  "observationId": "obs_123"
}
```

### `room.stage.changed`

Maps from the current internal `engagement_phase_changed` event.

```json
{
  "fromPhase": "proposal",
  "toPhase": "negotiation",
  "source": "stage_suggestion",
  "signalId": "sig_123"
}
```

### `room.document.queued`

Maps from the current internal `document_generation_queued` event.

```json
{
  "runId": "docrun_123",
  "providerKind": "webhook",
  "outputKind": "proposal",
  "recipeKey": "proposal_recap"
}
```

### `room.document.completed`

Maps from the current internal `document_generation_completed` event.

```json
{
  "runId": "docrun_123",
  "providerKind": "webhook",
  "outputKind": "proposal"
}
```

### `room.document.approved`

Maps from the current internal `document_generation_approved` event.

```json
{
  "runId": "docrun_123",
  "outputKind": "proposal"
}
```

### `room.processing.failed`

Derived from the current internal `observation_processing_failed` and document failure states.

```json
{
  "scope": "observation",
  "observationId": "obs_123",
  "message": "OpenAI observation analysis failed"
}
```

## 8. Delivery Semantics

Retry policy:

1. immediate attempt
2. retry after 1 minute
3. retry after 5 minutes
4. retry after 15 minutes
5. retry after 60 minutes
6. move to dead-letter state after final failure

Timeouts:

- 10 second connect timeout
- 30 second total delivery timeout

Consumer rules:

- treat every event as replayable
- dedupe on `eventId`
- return `2xx` only after durable acceptance

## 9. Current Route Mapping

These automation endpoints should reuse current live-deal-room logic, not fork it.

| Automation contract | Current building block |
|---|---|
| `POST /api/automation/v1/rooms` | `POST /api/engagements` |
| `GET /api/automation/v1/rooms/:roomId` | `loadLiveDealRoomEngagement`, `buildDocumentGenerationInputSnapshot`, `portal_state` |
| `POST /api/automation/v1/rooms/:roomId/observations` | `POST /api/engagements/[id]/observations` |
| `GET /api/automation/v1/rooms/:roomId/signals` | `GET /api/engagements/[id]/signals` |
| `POST /api/automation/v1/rooms/:roomId/documents` | `POST /api/engagements/[id]/document-runs` |
| `GET /api/automation/v1/rooms/:roomId/documents/:runId` | existing document run detail route/table |
| `POST /api/automation/v1/rooms/:roomId/documents/:runId/approve` | `POST /api/engagements/[id]/document-runs/[runId]/approve` |
| `POST /api/automation/v1/rooms/:roomId/stage-suggestions/:signalId/promote` | `POST /api/engagements/[id]/signals/[signalId]/promote-stage` |

## 10. Explicit Deferrals

Not part of the first automation contract:

- n8n direct access to Composio
- n8n direct access to dashboard session routes
- multi-source observation ingestion beyond the current live-deal-room source kinds
- streaming document generation to n8n
- bidirectional polling between engine and n8n
- cross-tenant automation accounts
