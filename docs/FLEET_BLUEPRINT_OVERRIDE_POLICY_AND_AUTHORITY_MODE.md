# Fleet Blueprint Override Policy And Authority Mode

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-16

Primary references:

- [FLEET_BLUEPRINT_PRODUCTION_RFC.md](./FLEET_BLUEPRINT_PRODUCTION_RFC.md)
- [FLEET_BLUEPRINT_ADDENDUM_A_STABLE_ELEMENT_IDENTITY.md](./FLEET_BLUEPRINT_ADDENDUM_A_STABLE_ELEMENT_IDENTITY.md)

## 1. Purpose

This document closes two governance gaps:

- where override policy lives and how it is enforced
- how `authority_mode` transitions are governed

## 2. Override Policy Location

Override policy is part of the blueprint payload.

Payload shape:

```json
{
  "overridePolicy": {
    "targets": {
      "11b7a1d4-4025-42d1-a49e-275ab89fcfb3": {
        "mode": "room_editable",
        "fields": {
          "content.headline": "room_editable",
          "style.tone": "fleet_managed_locked"
        }
      }
    }
  }
}
```

Targets are keyed by stable element ID.

## 3. Allowed Policy Modes

Supported field-level modes:

- `fleet_managed_locked`
- `fleet_managed_soft`
- `room_editable`
- `room_editable_once`
- `system_computed`

Definitions:

- `fleet_managed_locked`: room cannot change the field
- `fleet_managed_soft`: rollout may update unless room has an explicit override
- `room_editable`: room may change freely
- `room_editable_once`: first local override is allowed, later blueprint rollouts do not overwrite it
- `system_computed`: resolver or machine projection owns the field, no manual edit

## 4. Overlay Enforcement

Overlay writes must:

- include `targetId`
- include `field`
- validate against target policy mode

Invalid writes return:

- `OVERLAY_POLICY_VIOLATION`

If a rollout encounters a local override on a locked field due to historical drift:

- mark room `conflicted`
- require manual resolution

## 5. Blueprint Diff And Rollout Rules

Rollout behavior by policy:

- locked: blueprint wins, room cannot override
- soft: room override survives if present
- editable: room override survives
- editable-once: first local diff survives; later blueprint update does not overwrite
- computed: rebuild from resolver or machine state only

## 6. Authority Mode Purpose

`authority_mode` is an operational control, not a cosmetic flag.

Values:

- `legacy_room`
- `dual_write`
- `blueprint`

## 7. Authority Mode Transition State Machine

Allowed transitions:

```text
legacy_room -> dual_write -> blueprint
blueprint -> dual_write
dual_write -> legacy_room
```

Rules:

- `legacy_room -> blueprint` direct jump is forbidden
- downgrade from `blueprint` requires owner/admin plus explicit audit reason
- automatic transitions are not allowed

## 8. Transition Preconditions

To enter `dual_write`:

- blueprint exists
- current draft exists
- at least one published blueprint version exists
- parity checks are configured

To enter `blueprint`:

- adoption records exist for target rooms
- at least one `ready` snapshot exists for each pilot room
- shadow parity checks pass
- legacy route gating has been enabled

## 9. Permissions

Only tenant `owner` and `admin` may transition `authority_mode`.

Every transition requires:

- actor ID
- reason
- optional change ticket or incident ID

## 10. Audit Table

Create:

- `fleet_blueprint_authority_transitions`

Minimum columns:

- `id`
- `tenant_id`
- `blueprint_id`
- `from_mode`
- `to_mode`
- `reason`
- `requested_by`
- `approved_by`
- `created_at`

## 11. UI Expectations

`authority_mode` must be visible in:

- `/dashboard/portal-editor`
- fleet detail screens
- migration admin tools

States must not be hidden in debug panels only.
