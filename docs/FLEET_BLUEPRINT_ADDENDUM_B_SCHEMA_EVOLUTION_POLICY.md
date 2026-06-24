# Fleet Blueprint Addendum B: Schema Evolution Policy

Status: Draft  
Owner: Product Engineering  
Last Updated: 2026-04-16

Primary references:

- [FLEET_BLUEPRINT_PRODUCTION_RFC.md](./FLEET_BLUEPRINT_PRODUCTION_RFC.md)
- [FLEET_BLUEPRINT_ADDENDUM_A_STABLE_ELEMENT_IDENTITY.md](./FLEET_BLUEPRINT_ADDENDUM_A_STABLE_ELEMENT_IDENTITY.md)

## 1. Purpose

This addendum defines how blueprint payload schemas evolve safely over time.

`schemaVersion` is not enough by itself. Production safety requires:

- a migration registry
- deterministic upgrade functions
- fixture coverage for historical payloads
- CI enforcement that every supported schema version is migratable

## 2. Registry Location

Registry root:

- `src/lib/blueprints/schema-migrations/`

Required files:

- `index.ts`
- one migration module per version step
- `fixtures/` for historical payload samples

## 3. Function Contract

Each migration step must follow this signature:

```ts
export type BlueprintPayloadMigration = (
  payload: BlueprintPayloadAnyVersion,
) => BlueprintPayloadAnyVersion;
```

Example naming:

- `migrate_v1_to_v2`
- `migrate_v2_to_v3`

Rules:

- one-step migrations only
- no skip-version migration functions
- migrations must be pure
- migrations must preserve stable IDs for unchanged nodes

## 4. Supported Flows

Supported flows:

- draft load on old schema
- publish from old schema after migration
- snapshot rebuild from old published version after migration registry changes
- overlay compatibility checks against migrated graphs

V1 rule:

- reads may migrate old payloads in memory
- writes must persist the migrated payload before publish

## 5. Breaking Change Policy

Breaking schema changes are allowed only when:

- a deterministic migration exists
- orphan handling is defined for removed IDs
- overlay compatibility rules are updated
- historical payload fixtures pass under CI

Examples of breaking changes:

- widget type rename
- stage structure refactor
- machine transition shape change
- projection contract change

## 6. CI Enforcement

CI must fail when:

- a new `schemaVersion` is introduced without registry wiring
- a fixture payload cannot migrate to current schema
- migrated payload fails validation
- stable IDs change unexpectedly for unchanged nodes

Minimum tests:

- migration unit tests per version step
- corpus replay tests against stored historical payload fixtures
- property-based tests that migration is deterministic

## 7. Fixture Corpus

Maintain a corpus of real published payloads stripped of tenant secrets.

Required fixture groups:

- smallest valid blueprint
- widget-heavy blueprint
- evidence-heavy blueprint
- machine-enabled blueprint
- blueprint with room overlay conflicts

## 8. Runtime Rules

Published versions remain immutable.

That means schema evolution works like this:

- immutable payload is stored as published
- runtime code migrates it forward when needed
- migrated runtime form is used for validation, diff, overlay compatibility, and snapshot rebuild
- the original stored payload is not rewritten

## 9. SQL And API Implications

Every versioned payload resource must expose:

- `schemaVersion`
- `contentHash`

Every compatibility error should be machine-readable:

- `SCHEMA_VERSION_UNSUPPORTED`
- `SCHEMA_MIGRATION_FAILED`
- `OVERLAY_MIGRATION_REQUIRED`
