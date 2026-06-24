# Stored-Gated Provenance Migration Note

## Flag

- `ACCELERATOR_ENABLE_STORED_GATED_PROVENANCE=1` enables stored-gated persistence for founder contextualization submissions with `visibilityScope: "private_to_pathwai"`.
- Default behavior stays unchanged while the flag is off: those private submissions are still stored as empty proposals with no persisted AI mutation payload.

## What Changes When Enabled

- `private_to_pathwai` founder contextualization proposals keep their inferred field changes instead of dropping them.
- The persisted proposal metadata is stamped with:
  - `sourceTrustTier: "stored_gated"`
  - `sourcePersistenceMode: "store_gated"`
  - `requiredScopes`
- Portfolio provenance and latest activity entries for those changes are also stamped as `stored_gated`.

## Visibility Rules

- Public founder-facing packet building filters stored-gated provenance out of `contextLedger` and conflict markers.
- The public portal assistant also rebuilds its ledger from a filtered portfolio state, so stored-gated notes are excluded even when the published snapshot already contains stale ledger entries.
- Founder portal activity snapshots hide stored-gated submissions and proposals.
- Accelerator Ask loads viewer-scoped workspace snapshots:
  - `owner` / `admin` receive the stored-gated scope.
  - `editor` / `viewer` do not.

## Records Sync

- Stored-gated proposals do not enqueue `accelerator.records.evidence.process`.
- Stored-gated proposals also skip the immediate records evidence/proposal sync path.
- This prevents internal-only contextualization from leaking into accelerator record aggregates and downstream summaries.

## Audit Route

- Admin-only route: `GET /api/accelerator/gated-mutations`
- Access: `owner` and `admin` tenant roles only.
- Output includes portal identifiers, proposal/submission ids, changed canonical paths, required scopes, summary/note, and per-field provenance timestamps.

## Rollout Checklist

1. Enable `ACCELERATOR_ENABLE_STORED_GATED_PROVENANCE=1` in a non-production tenant first.
2. Submit a founder contextualization note with `visibilityScope: "private_to_pathwai"`.
3. Confirm the proposal retains AI-inferred changes and is marked `stored_gated`.
4. Confirm the note is absent from founder-visible timelines and the public portal assistant.
5. Confirm `GET /api/accelerator/gated-mutations` returns the audit entry for an owner/admin account.
6. Confirm Ask only surfaces the stored-gated note for owner/admin roles.
