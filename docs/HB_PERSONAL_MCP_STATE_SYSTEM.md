# HB Portal — Personal MCP State System

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-20

Primary decision:

- Build `Level 1` now: observed state + deterministic adaptation rules
- Design for `Level 2`: AI-assisted recommendations to Santiago
- Defer `Level 3`: AI-composed portal rendering

This document describes the state system that sits on top of the existing data-pack, widget-catalog, and template architecture.

It reframes the portal from:

- a static renderer of declared client data

into:

- a living, observational portal system with memory

## 1. What Exists Today

The current portal architecture already has four major pieces:

1. `Data pack schema`
   One structured JSON record per client. Carries client info, stage, next steps, analysis, resources, overrides, and metadata.

2. `Widget catalog`
   A fixed vocabulary of widgets with explicit pack-field contracts and stage/type validity.

3. `Template recipes`
   Per `customer_type × stage` widget compositions.

4. `Stage machine`
   The portal moves through `intake -> discovery -> kickoff -> proposal -> close` via discrete business events.

## 2. Where The Current System Falls Short

The current architecture is strong on declared state but weak on observed state.

Current limitations:

1. The pack does not learn from the client.
   If a client visits repeatedly, skips key sections, or downloads certain resources, the portal does not retain or use that pattern.

2. The portal does not adapt.
   Two clients with identical declared packs see the same portal, even if their behaviors differ materially.

3. Interaction signals are discarded.
   Scroll depth, click paths, repeated visits, resource downloads, and section dwell time are not part of the system.

4. No persistent memory of attempts, objections, or cooling/warming behavior exists in the model.

5. Santiago sees current state, not trajectory.
   The system does not yet expose deal momentum or engagement trend.

## 3. What "Personal MCP" Means Here

In this context, `personal MCP` means:

- the portal has structured memory of a specific client over time
- every interaction becomes a fact in a living record
- the portal can adapt based on both declared state and observed state
- Santiago can receive structured recommendations based on that memory

The critical shift is:

`portal render = declared state + observed state + adaptation rules`

Not:

`portal render = declared state only`

## 4. The New State Model

The portal state system should split into two layers.

## 4.1 Declared state

Declared state is the current data pack:

- what the sales team entered
- what the client submitted
- what the agreement says
- what pricing, terms, and resources currently are

Properties:

- structured
- queryable
- canonical
- changed deliberately

## 4.2 Observed state

Observed state is new.

It is the machine-generated memory of what the client actually did:

- portal visits
- resource opens/downloads
- section engagement
- booking attempts
- agreement opens
- skips and abandonment
- email opens and link entry sources

Properties:

- append-only in raw form
- derived into summary signals
- used to drive adaptation rules

## 5. Recommended Maturity Path

Three possible levels exist:

### Level 1 — Observed state + static rules

- capture an event log
- compute derived signals
- adapt the portal with deterministic rules

This is the recommended starting point.

Benefits:

- debuggable
- auditable
- easy to reason about
- enough to make the portal feel adaptive

### Level 2 — Observed state + AI-assisted recommendations

- capture the same event log and signals
- use an AI layer to produce Santiago-facing recommendations
- keep portal rendering rule-based

This is the recommended near-term extension.

Benefits:

- operator assistance without ceding rendering control
- high leverage from the same event and signal layer

### Level 3 — AI-composed portal rendering

- AI chooses widget order, emphasis, and copy at render time

This should be deferred.

Risks:

- opaque behavior
- difficult debugging
- weak operator trust
- likely mediocre output without enough prior examples

## 6. Level 1 System Design

Level 1 has three parts:

1. `Event log`
2. `Derived signals`
3. `Adaptation rules`

## 6.1 Event log

The event log is append-only and client-scoped.

Example shape:

```jsonc
{
  "client_id": "cln_01HXYZ...",
  "events": [
    {
      "type": "portal.viewed",
      "at": "2026-04-18T15:10:00Z",
      "source": "link_in_email",
      "payload": { "referrer": "email_1" }
    },
    {
      "type": "resource.downloaded",
      "at": "2026-04-18T15:14:00Z",
      "source": "portal",
      "payload": { "resource_id": "sample_management_agreement" }
    },
    {
      "type": "section.engaged",
      "at": "2026-04-18T15:22:00Z",
      "source": "portal",
      "payload": { "section": "comparable_items", "duration_s": 47 }
    },
    {
      "type": "portal.viewed",
      "at": "2026-04-19T09:40:00Z",
      "source": "direct",
      "payload": {}
    },
    {
      "type": "stage.transitioned",
      "at": "2026-04-19T09:45:00Z",
      "source": "system",
      "payload": { "from": "intake", "to": "discovery" }
    }
  ]
}
```

The system should capture:

- `portal.viewed`
- `portal.returned`
- `section.engaged`
- `widget.clicked`
- `resource.downloaded`
- `resource.opened`
- `call_booking.started`
- `call_booking.completed`
- `agreement.opened`
- `agreement.signed`
- `email.opened`
- `email.link_clicked`
- `stage.transitioned`

Rules:

- log server-side when possible
- only use lightweight client instrumentation for UI engagement signals
- keep payloads small and typed
- preserve raw event history even when signals are recomputed

## 6.2 Derived signals

Signals are the rolled-up interpretation of the event log.

Example shape:

```jsonc
{
  "client_id": "cln_01HXYZ...",
  "signals": {
    "visit_count": 4,
    "days_since_first_visit": 3,
    "days_since_last_visit": 0,
    "resources_downloaded": ["sample_management_agreement"],
    "sections_lingered": ["comparable_items", "revenue_projection"],
    "sections_skipped": ["differentiators_list"],
    "call_booked": false,
    "agreement_opened": true,
    "agreement_signed": false,
    "engagement_score": 0.72,
    "engagement_trend": "rising"
  }
}
```

Signals are the rule engine interface.

Rules should not be written directly against raw events.

Recommended v1 signal set:

- `visit_count`
- `return_visit_count`
- `days_since_first_visit`
- `days_since_last_visit`
- `resources_downloaded`
- `resources_opened`
- `sections_lingered`
- `sections_skipped`
- `call_booked`
- `call_booking_started`
- `agreement_opened`
- `agreement_signed`
- `engagement_score`
- `engagement_trend`

Operational rules:

- compute signals asynchronously
- cache them
- avoid expensive render-time computation
- make the derivation logic inspectable

## 6.3 Adaptation rules

Adaptation rules modify the portal render deterministically.

Example:

```jsonc
{
  "id": "warm_returning_owner",
  "condition": "signals.visit_count >= 3 AND signals.call_booked == false AND signals.resources_downloaded CONTAINS 'sample_management_agreement'",
  "actions": [
    {
      "insert_widget": "personal_note",
      "position": "after:hero",
      "config": {
        "from_santiago": "I saw you downloaded the agreement — happy to walk through any of it on a short call."
      }
    },
    {
      "reorder_widget": "call_booking",
      "position": "after:overview_card"
    },
    {
      "set_widget_config": "call_booking",
      "config": {
        "title": "Quick 15-minute call?",
        "description": "Three questions, then we're done."
      }
    }
  ]
}
```

Rules should be:

- few in number
- easy to inspect
- easy to disable
- additive to the template system, not a replacement for it

Recommended v1 rule operations:

- `insert_widget`
- `remove_widget`
- `reorder_widget`
- `set_widget_config`
- `swap_widget_variant`
- `elevate_widget`

## 7. How This Fits The Existing Architecture

The existing system does not need to be discarded.

The new flow becomes:

1. load declared state from the data pack
2. load derived signals from observed state
3. load template widget recipe
4. apply deterministic adaptation rules
5. render final widget list

That means:

- the `data pack` remains canonical
- the `widget catalog` remains stable
- the `template system` remains the default composition layer
- the `rules layer` becomes an additive modifier

If the rules engine is disabled, the system still renders cleanly from templates alone.

## 8. What Santiago Gets

The state system does not just adapt the portal.
It also improves operator leverage.

Examples:

- "Michael has visited 4 times in 3 days and downloaded the agreement, but has not booked a call."
- "This owner keeps revisiting comparables and skipping differentiators."
- "This investor has opened the NDA-gated section twice but has not requested a meeting."

This becomes:

- a better portal for the client
- a better operating console for Santiago

## 9. Constraints And Risks

## 9.1 Event growth

The event log will grow quickly.

Requirements:

- partitioning strategy
- retention policy
- summarization after a defined age

## 9.2 Signal latency

Signals must be cheap.

Requirements:

- async derivation
- caching
- no expensive runtime recomputation inside the request path

## 9.3 Rule auditability

Every fired rule must be inspectable.

Requirements:

- log which rules fired
- store why they fired
- expose rationale to operators

## 9.4 Overfitting risk

Too many rules will turn every portal into a snowflake.

Guideline:

- start with 5 rules max
- add only after repeated real-world need

## 9.5 Privacy and consent

Observed state requires explicit thought about transparency.

Guideline:

- treat this as premium attentiveness, not hidden surveillance
- tell clients what is observed in plain language

## 10. Recommended Build Order

1. define the raw event schema
2. define the first signal catalog
3. define the first 5 adaptation rules
4. wire rules into template composition
5. add operator-facing signal summaries
6. add Santiago-facing AI recommendations

## 11. Immediate Product Recommendation

Commit to:

- `Level 1` in product design now
- `Level 2` in architecture now
- `Level 3` only after the system has enough examples and operator trust

This keeps the portal:

- adaptive
- inspectable
- operator-trustworthy
- evolution-friendly

without turning the render path into opaque AI behavior.
