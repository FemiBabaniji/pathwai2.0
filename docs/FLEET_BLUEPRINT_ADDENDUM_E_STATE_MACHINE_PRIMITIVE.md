# Fleet Blueprint Addendum E: State Machine Primitive

Status: Draft  
Owner: Product Engineering  
Decision: Option C  
Last Updated: 2026-04-16

Primary references:

- [FLEET_BLUEPRINT_PRODUCTION_RFC.md](./FLEET_BLUEPRINT_PRODUCTION_RFC.md)
- [STATE_MACHINES_AND_GIT_LOGIC.md](./STATE_MACHINES_AND_GIT_LOGIC.md)

## 1. Decision

The fleet blueprint architecture adopts Option C.

That means:

- v1 ships blueprint/version/rollout/adoption/snapshot authority
- payload schema includes machine primitives from day one
- v1 resolver validates but does not execute machines
- v1.5 activates machine execution and event-driven snapshot rebuilds

This prevents a second schema break when the portal becomes state-machine-driven.

## 2. Why

The portal is not only a styled document. It is a reactive operating surface driven by customer-data CRUD and other domain events.

The blueprint payload therefore needs first-class machine definitions even before runtime activation.

## 3. Payload Extensions

Blueprint payload must include:

```json
{
  "schemaVersion": 1,
  "machines": [],
  "transitionBindings": [],
  "projections": []
}
```

Definitions:

- `Machine`: lifecycle definition for one reactive domain concern
- `TransitionBinding`: maps domain events or CRUD changes to transition attempts
- `Projection`: maps machine state into portal UI or publishable data

## 4. Machine Shape

Minimum persisted shape:

```json
{
  "id": "uuid",
  "kind": "machine",
  "key": "client_readiness",
  "entityType": "engagement",
  "initialStateId": "uuid",
  "states": [
    {
      "id": "uuid",
      "kind": "machine_state",
      "key": "awaiting_profile",
      "label": "Awaiting profile"
    }
  ],
  "transitions": [
    {
      "id": "uuid",
      "kind": "machine_transition",
      "key": "profile_completed",
      "fromStateId": "uuid",
      "toStateId": "uuid",
      "guard": {
        "type": "all",
        "conditions": []
      }
    }
  ]
}
```

## 5. Transition Bindings

Bindings connect system events to machine transitions.

Example:

```json
{
  "id": "uuid",
  "eventType": "client.updated",
  "entityType": "client",
  "match": {
    "fields": ["profile_complete"]
  },
  "machineId": "uuid",
  "transitionId": "uuid"
}
```

## 6. Projection Model

Machines do not render UI directly.

They project into:

- widget visibility
- CTA availability
- stage recommendations
- markdown variants
- publish blockers or warnings

That keeps the portal graph declarative while still allowing runtime behavior.

## 7. Runtime Activation Plan

V1:

- store and validate machines
- include them in payload diff/versioning
- ignore execution at snapshot build time

V1.5:

- execute transitions from event ingestion
- persist current machine state per room
- trigger snapshot rebuild when state projections change

## 8. Runtime Tables For V1.5

Planned tables:

- `engagement_machine_states`
- `engagement_machine_transitions`

Both are append-safe and tenant-scoped.

## 9. Library Boundary

The repo already includes `xstate`, but persisted payloads must remain library-neutral JSON.

Rule:

- store machine definitions as product schema
- compile them into XState or another runtime interpreter in application code
- do not persist raw library config as the authoritative payload format

## 10. Interaction With Overlays

Machine definitions are blueprint-owned.

Room-level overlays may:

- override projection copy only when policy allows
- never redefine the legal machine topology in v1.5

That prevents a room-local portal from becoming a divergent workflow engine.
