# Fleet Blueprint Addendum C: Resolver Manifest And Reproducibility

Status: Draft  
Owner: Data Platform  
Last Updated: 2026-04-16

Primary references:

- [FLEET_BLUEPRINT_PRODUCTION_RFC.md](./FLEET_BLUEPRINT_PRODUCTION_RFC.md)
- [FLEET_BLUEPRINT_SQL_MIGRATION_SPEC.md](./FLEET_BLUEPRINT_SQL_MIGRATION_SPEC.md)

## 1. Purpose

This addendum closes the reproducibility gap in resolver output and published snapshots.

`resolved_bindings_json` alone is not enough to rebuild a historical snapshot faithfully. The system must persist a resolution manifest that captures:

- what was resolved
- from which upstream object
- at what upstream version
- when it was fetched
- which resolver implementation produced the result

## 2. Required Fields

`data_resolution_runs` must include:

- `resolution_manifest_json`
- `manifest_hash`
- `resolver_version`

Recommended:

- `input_hash`
- `output_hash`

## 3. Manifest Shape

Manifest format:

```json
{
  "resolverVersion": "2026-04-16.1",
  "entries": [
    {
      "bindingId": "9f3159bf-f4a8-4120-a7d4-2b224a44aa7f",
      "bindingKey": "client.name",
      "sourceKind": "crm",
      "entityType": "client",
      "entityId": "uuid",
      "sourcePath": "accounts.name",
      "upstreamVersion": "etag-or-row-version",
      "fetchedAt": "2026-04-16T12:00:00Z",
      "valueHash": "sha256:...",
      "evidenceRefs": []
    }
  ]
}
```

Rules:

- values may be redacted or hashed if sensitive
- lineage metadata must remain intact even when values are masked

## 4. Rebuild Invariant

A `ready` snapshot is considered reproducible only if:

- blueprint version payload is available
- overlay payload is available
- resolution manifest is available
- resolver version is available

This is the operational interpretation of RFC invariant 27.

## 5. Hashing Rules

`manifest_hash` must be computed from canonicalized manifest JSON.

Use cases:

- cache key for snapshot rebuild
- equality check between dual-write and blueprint-authority runs
- pilot migration parity validation

## 6. Trigger Rules

A room snapshot must rebuild when:

- adopted blueprint version changes
- overlay changes
- resolver-relevant upstream version changes
- machine state projection changes after v1.5 activation

If none of those inputs change, rebuild may be skipped when `manifest_hash` is unchanged.

## 7. SQL Implications

Add to `data_resolution_runs`:

- `resolution_manifest_json jsonb not null default '{"entries":[]}'::jsonb`
- `manifest_hash text not null`
- `resolver_version text not null`

Recommended indexes:

- `(engagement_id, manifest_hash)`
- `(resolver_version, created_at desc)`

## 8. Failure Handling

If resolver output exists but manifest generation fails:

- mark run `failed`
- do not mark snapshot `ready`

If manifest exists but source values are no longer accessible:

- historical snapshot remains valid
- rebuild requires fallback to stored manifest, not fresh source fetch

## 9. Pilot Migration Requirement

Pilot parity checks must compare:

- rendered output hash
- manifest hash

Render-equal but manifest-different runs are not fully trustworthy.
