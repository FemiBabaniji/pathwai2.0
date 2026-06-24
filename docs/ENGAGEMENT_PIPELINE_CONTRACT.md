# Engagement Pipeline Contract

This document defines the intended system contract for ingestion, authoring, revisions, and rendering.

## Machines

The system is split into three operational machines and two stable handoff layers:

```text
Sources -> Extraction Candidates -> Canonical Blocks -> Block Revisions -> Renders
                      \-> Drafts / Nodes / Assets -/
```

- `sources` are append-only evidence
- `candidates` are AI proposals
- `canonical blocks` are the consultancy's semantic truth
- `drafts` are mutable authoring state
- `revisions` are stable checkpoints
- `renders` are derived outputs pinned to revision sets

## Candidate state machine

Table: `extraction_candidates`

Statuses:

- `pending`
- `approved_new`
- `approved_merge`
- `rejected`
- `superseded`
- `reverted`

Allowed transitions:

```text
pending -> approved_new
pending -> approved_merge
pending -> rejected
pending -> superseded

approved_new -> reverted
approved_merge -> reverted
rejected -> reverted
```

Audit trail:

- every resolution writes a row to `candidate_events`
- approvals store `resolved_block_id` and `resolved_revision_id`

## Save modes

### Draft autosave

Writes:

- `engagement_block_drafts`
- `engagement_block_nodes`
- `engagement_block_assets`
- derived fields on `engagement_blocks`

Does not:

- create `engagement_block_revisions`
- invalidate renders

### Revision checkpoint

Writes:

- `engagement_block_revisions`
- `engagement_block_revision_nodes`
- `engagement_block_revision_assets`
- updates `engagement_blocks.current_revision_id`
- sets `has_unpublished_changes = false`
- increments `render_state_version`

Does:

- mark dependent renders stale

### Render build

Reads:

- exact block revisions
- exact template version

Writes:

- `render_builds`
- `render_dependencies`
- current/published build pointers on `engagement_renders`

Important rule:

- drafts are never authoritative render inputs
- published renders pin to revision sets

## Render invalidation

When a new block revision becomes current:

1. increment `engagement_blocks.render_state_version`
2. find live renders depending on that block
3. mark those renders `stale`
4. keep published builds valid but outdated

This lets the system distinguish:

- latest live state
- last published state

## Dependency graph

Table: `render_dependencies`

Each row points from a specific render build to a specific block revision:

- `build_id`
- `render_id`
- `room_id`
- `block_id`
- `block_revision_id`
- `dependency_role`

Dependency roles:

- `primary`
- `supporting`
- `featured`

This must be stored per build, not inferred later, so the system can answer:

- why a render is stale
- what exact block revision set was published
- which blocks changed since the last publish

## Deletion / archival semantics

Recommended behavior:

- source ledger rows are append-only and never hard-deleted in normal operation
- canonical blocks should prefer archival over hard delete
- render builds are immutable
- revisions are immutable

The UI may expose "delete", but system-level truth should translate that into:

- candidate revert
- block archival
- or replacement/supersession

## Engineering rules

1. Ingestion never writes renders directly.
2. Rendering never reads raw source items directly.
3. Candidates are proposals, not truth.
4. Canonical blocks are semantic truth.
5. Drafts are mutable workspaces.
6. Revisions are immutable checkpoints.
7. Renders depend on revisions, not drafts.
