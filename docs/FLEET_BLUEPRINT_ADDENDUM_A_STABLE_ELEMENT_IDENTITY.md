# Fleet Blueprint Addendum A: Stable Element Identity

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-16

Primary references:

- [FLEET_BLUEPRINT_PRODUCTION_RFC.md](./FLEET_BLUEPRINT_PRODUCTION_RFC.md)
- [FLEET_BLUEPRINT_API_CONTRACT.md](./FLEET_BLUEPRINT_API_CONTRACT.md)

## 1. Purpose

This addendum closes the stable identity gap in the fleet blueprint model.

Without stable element identity:

- room overlays cannot survive rename or reorder safely
- template upgrade diffing is path-based and brittle
- schema migration cannot reason about unchanged vs deleted nodes
- rollout conflict detection becomes lossy

The system must address every overlayable or referenceable payload node by stable ID, not by array index or JSON path.

## 2. Rule

Every addressable payload element must carry:

- `id`: UUID
- `kind`: stable discriminator

Required addressable element kinds in v1:

- `stage`
- `section`
- `widget`
- `markdown_block`
- `data_binding`
- `evidence_rule`
- `machine`
- `machine_state`
- `machine_transition`
- `projection`

Rule:

- labels may change
- order may change
- IDs may not change for semantically unchanged elements

## 3. Payload Contract

Blueprint payloads must maintain a logical index of addressable nodes:

```json
{
  "schemaVersion": 1,
  "layout": {},
  "stages": [
    {
      "id": "5e50a4b6-4311-4fc1-bf3d-cfbc1db37dd3",
      "kind": "stage",
      "key": "renewal_review",
      "title": "Renewal review"
    }
  ],
  "widgets": [
    {
      "id": "11b7a1d4-4025-42d1-a49e-275ab89fcfb3",
      "kind": "widget",
      "widgetType": "hero"
    }
  ]
}
```

Every internal reference must prefer stable ID over positional lookup.

Examples:

- overlay targets widget ID
- evidence rules point to section or widget IDs
- machine projections point to widget or section IDs

## 4. Overlay Addressing

`engagement_portal_overlays.overlay_json` must address mutations by stable ID.

Valid shape:

```json
{
  "targets": [
    {
      "targetId": "11b7a1d4-4025-42d1-a49e-275ab89fcfb3",
      "op": "replace",
      "field": "content.headline",
      "value": "Client-specific headline"
    }
  ]
}
```

Invalid shape:

- array-index mutations
- path-only mutations without `targetId`
- implicit retargeting during migration

## 5. Publish Rules

When publishing a new blueprint version:

- rename preserves existing ID
- reorder preserves existing ID
- copy/duplicate creates a new ID
- delete removes the ID from the published graph
- split/merge requires explicit migration logic

If a deleted ID is still referenced by an overlay:

- publish succeeds only if policy allows orphaned references to block the room later
- the affected room enters `conflicted` or `migration_required`
- the system never silently drops that local change

## 6. Validation Rules

Draft validation must fail when:

- any required addressable element is missing `id`
- duplicate IDs exist inside a payload
- `id` kind does not match node kind
- reference points to a non-existent target ID

Publish validation must fail when:

- stable ID coverage is incomplete
- generated IDs appear nondeterministically on unchanged nodes

## 7. Migration Rules

Legacy payloads without IDs must be normalized before they can become blueprint authority.

Normalization strategy:

1. Generate stable IDs during import into `fleet_blueprint_drafts`.
2. Persist the normalized draft.
3. Require one human-reviewed publish before using the normalized graph operationally.

Do not mutate historical legacy room payloads in place just to backfill IDs.

## 8. Template Upgrade Rules

Three-way diff and manual resolution depend on stable IDs:

- same ID + changed fields = modified node
- missing old ID = deleted node
- new ID = new node

This is the only safe basis for template upgrade preview.

## 9. Required Changes To Existing Artifacts

The following documents must treat stable IDs as mandatory, not optional:

- RFC payload shape
- overlay API contract
- schema evolution policy
- rollout conflict logic
- state-machine primitive
