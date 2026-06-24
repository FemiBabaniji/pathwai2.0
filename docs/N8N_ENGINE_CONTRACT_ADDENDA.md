# n8n Engine Contract Addenda

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-17

Primary references:

- [N8N_ENGINE_API_AND_EVENT_CONTRACT.md](./N8N_ENGINE_API_AND_EVENT_CONTRACT.md)
- [N8N_ENGINE_IMPLEMENTATION_PLAN.md](./N8N_ENGINE_IMPLEMENTATION_PLAN.md)
- [LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md](./LIVE_DEAL_ROOM_V1_SCHEMA_AND_API_SPEC.md)

## 1. Purpose

This addenda resolves the implementation ambiguities left intentionally light in the base n8n engine contract.

It is normative for:

- observation dedupe behavior
- room metadata shape
- event ordering semantics
- workflow-driven stage promotion
- subscription filtering scope
- document approval semantics
- automation rate limits
- validation error detail
- first-cut engineering decisions raised in review

## 2. Observation Dedupe Contract

## 2.1 Primary Rule

Observation dedupe must be stable across automation retries and duplicate webhooks.

The engine computes a deterministic dedupe fingerprint before insert.

## 2.2 Fingerprint Inputs

If `externalId` is present:

```text
tenantId + roomId + sourceKind + provider + externalId
```

If `externalId` is absent:

```text
tenantId + roomId + sourceKind + provider + normalized_content_hash + occurredAt
```

Where:

- `normalized_content_hash` is a hash of a canonical JSON serialization of `content`
- canonical serialization must sort object keys recursively before hashing

## 2.3 Behavior

- duplicate fingerprint for the same room returns `409 DUPLICATE_OBSERVATION`
- duplicates across different rooms are allowed
- duplicates across different tenants are allowed
- `observationType` is not part of the first-cut dedupe key when `externalId` is present because provider IDs should already identify the observation uniquely

## 2.4 Storage

The current `raw_content_hash` field remains the persisted dedupe key in V1.

Implementation note:

- current hashing logic in `computeObservationHash()` should be updated to match this contract before automation ingestion is exposed publicly

## 3. Create Room Metadata Contract

## 3.1 Shape

`metadata` is a flat JSON object of scalar values only.

Allowed value types:

- string
- number
- boolean
- null

Nested objects and arrays are not allowed in V1.

## 3.2 Limits

- maximum serialized size: 4 KB
- maximum key length: 64 characters
- maximum value length for strings: 512 characters
- maximum keys: 32

## 3.3 Semantics

- metadata is preserved on room creation
- metadata is emitted in `room.created`
- metadata is included in the room snapshot only if explicitly requested in a future endpoint revision
- metadata is tenant-visible operational context, not secret storage

Examples:

- `workflowName`
- `leadSource`
- `crmCompanyId`
- `campaignId`

Not allowed:

- API tokens
- large transcript fragments
- nested CRM payload dumps

## 4. Event Ordering Model

## 4.1 Delivery Guarantee

There is no hard ordering guarantee across delivered webhook events.

Consumers must tolerate replay, duplication, delay, and reordering.

## 4.2 Sequence Numbers

Every emitted automation event must carry:

- `eventId`
- `occurredAt`
- `roomSequence`

`roomSequence` is a monotonically increasing integer per room.

Envelope addition:

```json
{
  "eventId": "evt_123",
  "eventType": "room.signal.extracted",
  "occurredAt": "2026-04-17T15:01:04.221Z",
  "roomSequence": 42
}
```

## 4.3 Consumer Rule

Consumers should:

- dedupe by `eventId`
- sort or compare by `roomSequence` if they care about room-local order
- never assume event arrival order matches occurrence order

## 5. Stage Promotion Authorization

## 5.1 Required Gates

Automation-driven stage promotion requires all of:

1. automation token scope `stages:promote`
2. room-level flag `allowAutomationStagePromotion = true`
3. target signal is an `active` `stage_suggestion`
4. target phase is a valid engagement phase

## 5.2 Room-Level Flag

V1 implementation should store this flag inside `engagements.portal_state.documentGeneration` or another V1-safe room config structure until a dedicated automation-settings object exists.

Recommended shape:

```json
{
  "automation": {
    "allowStagePromotion": false
  }
}
```

Default:

- `false`

## 5.3 Confidence

Confidence does not independently authorize promotion in V1.

It is advisory data for workflow logic.

If a tenant wants to promote only above a threshold, n8n implements that branch condition before calling the engine.

## 6. Webhook Subscription Scope

## 6.1 Tenant Scope

Subscriptions are tenant-wide in V1.

There is no per-room subscription scope in the first cut.

## 6.2 Event Filtering

Subscriptions filter by top-level event type only.

There is no signal-type filtering in the subscription record in V1.

For `room.signal.extracted`, consumers must filter on:

- `data.signal.signalType`

## 6.3 Rationale

Tenant-wide subscriptions are simpler to operate and reason about for first workflows.

Per-room routing can be layered on later if volume or customer complexity requires it.

## 7. Document Approval Semantics

## 7.1 Allowed Source State

A document run can be approved only when:

- `status = completed`
- `output_json` is present

## 7.2 Approval Identity

When approval is performed by automation:

- `approved_by` stores the automation account's configured acting user
- event payload includes `automationAccountId`

## 7.3 Terminality

Approval is terminal in V1.

There is no unapprove endpoint in the first cut.

## 7.4 Delivery

Approval does not automatically send or publish the generated artifact in V1.

Approval means:

- the run is marked `approved`
- the engine emits `room.document.approved`
- downstream delivery, email, or CRM sync remains a workflow concern

## 8. Rate Limits

## 8.1 Standard Limits

Per tenant automation limits:

- default: `600 requests / minute`
- reads: `300 requests / minute`
- writes: `300 requests / minute`

Expensive operation limits:

- `POST /rooms/:roomId/documents`: `30 requests / minute`
- `POST /rooms`: `60 requests / minute`
- `POST /rooms/:roomId/observations`: `120 requests / minute`

## 8.2 Response Headers

Every automation response should include:

- `X-RateLimit-Limit`
- `X-RateLimit-Remaining`
- `X-RateLimit-Reset`

## 8.3 Error

Rate-limited requests return:

```json
{
  "ok": false,
  "error": {
    "code": "RATE_LIMITED",
    "message": "Rate limit exceeded"
  }
}
```

HTTP status:

- `429`

## 8.4 Client Guidance

Automation consumers should use exponential backoff with jitter on `429`.

## 9. Validation Error Detail

## 9.1 Envelope

`VALIDATION_ERROR` responses must include structured field detail.

Shape:

```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request",
    "details": {
      "fields": [
        {
          "path": "rooms[0].type",
          "issue": "unknown value 'meetingz'"
        }
      ]
    }
  }
}
```

## 9.2 Rules

- `path` uses JSON-path-like dot and index notation
- `issue` is human-readable and stable enough for debugging
- multiple field issues may be returned together

## 10. Engineering Decisions

## 10.1 Path Identifier

Automation room paths use engagement ID, not slug.

Example:

```text
/api/automation/v1/rooms/:roomId
```

Rationale:

- stable
- opaque
- no slug collision ambiguity

Slug lookup is a possible future convenience endpoint, not part of V1.

## 10.2 Portal URL Safety

`portalUrl` is a canonical room URL, not an authorization token.

Rules:

- workflows must not assume `portalUrl` alone grants access
- workflows may send `portalUrl` externally only when the tenant's portal access model supports it
- invite-token and published-room flows remain separate security controls

## 10.3 Tenant Resolution

For `/api/automation/v1/*`:

- tenant is resolved from the automation bearer token
- host-based or session-based tenant inference is ignored

Implementation note:

- current Next.js middleware already excludes `/api/*`, so automation routes do not pass through tenant page-routing middleware
- tenant scoping for automation requests is therefore enforced entirely inside automation auth and route-level room checks

## 10.4 Automation Actor Identity

Each automation account must be provisioned with:

- `acting_user_id`

This is a real user in the tenant used for:

- `owner_id` or equivalent owner-facing fields where required
- `approved_by`
- event actor attribution when a human-shaped user ID is mandatory

Automation-specific attribution must also record:

- `automation_account_id`

Implementation rule:

- do not collapse automation activity into an untraceable generic system actor

## 10.5 Initial Phase Enum

Valid room phases in V1 are:

- `intake`
- `qualification`
- `proposal`
- `negotiation`
- `signed`
- `delivery`
- `completed`
- `archived`

Automation routes must validate against the same central phase enum used by current engagement routes.

## 10.6 Recipe Registry

`recipeKey` is an advisory label in V1, not a strongly validated registry lookup.

Rules:

- `outputKind` is required and drives execution
- `recipeKey` is optional metadata for workflow intent and audit
- future endpoint `GET /api/automation/v1/document-recipes` is deferred

This avoids inventing a half-real registry before templates and document policy are mature.
