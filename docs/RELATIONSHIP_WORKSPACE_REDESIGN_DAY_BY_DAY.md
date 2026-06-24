# Relationship Workspace Redesign Day-by-Day

## Goal

Redesign the current portal into a `relationship workspace with governed publication`.

The product should become canonical for:
- publication
- approvals
- client-visible decisions
- next actions
- provenance-backed summaries

The product should sync in:
- evidence
- notes
- artifacts
- commercial inputs
- delivery signals

The portal UI remains important, but it becomes a view over authoritative objects rather than the system boundary itself.

## Core Principles

- `stage` is orchestration and client-facing narrative, not the sole source of truth.
- `sections` are view structure.
- `widgets` are render primitives.
- authoritative objects are:
  - `workspace`
  - `decision`
  - `approval`
  - `artifact`
  - `stakeholder`
  - `task`
  - `publication_unit`
  - `provenance_link`
- no client-visible content should exist without explicit publication authority.

## Sequencing Rules

- Do authority model before further UI redesign.
- Do publication/version/provenance before expanding editing.
- Do permissions and visibility boundaries before more client-facing polish.
- Do workflow tracks before relying on stage as workflow truth.
- Do drift and failure states before rollout.

## Day-by-Day Plan

### Day 1: Canonical Object Model

Scope:
- define the first-class domain objects
- define their state boundaries
- define relationships between them

Build:
- add schema for:
  - `workspace_relationships`
  - `workspace_decisions`
  - `workspace_approvals`
  - `workspace_artifacts`
  - `workspace_stakeholders`
  - `workspace_tasks`
  - `workspace_publication_units`
  - `workspace_provenance_links`
- write TypeScript types for those objects
- document state fields and ownership rules

Done criteria:
- schema exists
- types exist
- object responsibilities are explicit
- no ambiguity about what each object owns

Likely files:
- `supabase/migrations/...`
- `src/types/...`
- `src/lib/...`
- `docs/...`

### Day 2: Object State Transitions

Scope:
- make object lifecycle explicit

Build:
- define transition rules for:
  - decision
  - approval
  - task
  - publication unit
- add server-side transition helpers
- add invariant checks

Done criteria:
- transitions are encoded in code, not only in UI
- invalid transitions fail predictably
- invariants are testable

Likely files:
- `src/lib/workspace-state/...`
- `src/app/api/...`
- `tests/...`

### Day 3: Publication Model

Scope:
- replace page-level publish thinking with publication units

Build:
- define:
  - `draft`
  - `proposed`
  - `approved`
  - `published`
  - `disputed`
  - `stale`
- add publication records and version metadata
- support publish, reject, restore, diff

Done criteria:
- publication has an object/section grain
- rollback target is explicit
- publication metadata is durable

Likely files:
- `supabase/migrations/...`
- `src/lib/publication/...`
- `src/app/api/...`
- `tests/api/...`

### Day 4: Provenance Model

Scope:
- make visible truth traceable

Build:
- add provenance links from published objects to:
  - source evidence
  - manual authorship
  - generated drafts
- classify content origin:
  - source-backed
  - manually authored
  - AI-assisted

Done criteria:
- every publishable object can point to provenance
- provenance survives publish and restore
- manual vs source-backed truth is distinguishable

Likely files:
- `src/lib/provenance/...`
- `src/app/api/...`
- `tests/...`

### Day 5: Permission and Visibility Boundaries

Scope:
- separate internal, draft, approved, and client-visible states

Build:
- define roles for:
  - internal editor
  - approver
  - owner
  - client viewer
- enforce visibility boundaries on publication units and objects
- block accidental exposure of internal-only state

Done criteria:
- server-side role checks exist
- internal-only content cannot leak into client-visible state
- visibility is explicit per object/publication unit

Likely files:
- `src/lib/auth/...`
- `src/app/api/...`
- `tests/api/...`

### Day 6: Workflow Tracks Under Stage

Scope:
- stop using stage as the only workflow truth

Build:
- add workflow tracks:
  - `commercial_track`
  - `delivery_track`
  - `stakeholder_track`
  - `evidence_track`
- define how stage derives from track/object state

Done criteria:
- stage remains in UI
- stage can be derived from richer truth
- non-linear work is representable

Likely files:
- `supabase/migrations/...`
- `src/lib/workflow/...`
- `src/app/api/...`
- `tests/...`

### Day 7: Compatibility Adapter

Scope:
- preserve the current portal while introducing the new model

Build:
- add adapter layer from current portal snapshots into canonical objects
- support dual-read or dual-write strategy
- normalize current section/widget data into publication units

Done criteria:
- current saved portals can be mapped into the new model
- old and new paths can coexist during migration
- parity can be checked

Likely files:
- `src/lib/portal-state.ts`
- `src/lib/workspace-portal/...`
- `src/lib/adapters/...`
- `tests/migration/...`

### Day 8: Repoint Read APIs

Scope:
- make the portal read canonical data first

Build:
- add read adapters that render portal sections from:
  - decisions
  - tasks
  - approvals
  - artifacts
  - publication units
- keep existing stage/section shell

Done criteria:
- portal can render from canonical objects
- widget payloads are no longer the long-term truth source
- no visible regression in current portal path

Likely files:
- `src/components/dashboard/ClientPortalWidgets.tsx`
- `src/lib/rendering/...`
- `src/app/api/...`

### Day 9: Repoint Write Paths

Scope:
- make edits mutate canonical objects, not only page composition state

Build:
- update editing actions so they write:
  - tasks
  - approvals
  - decisions
  - publication drafts
- preserve current UI while changing underlying writes

Done criteria:
- core edits land in the new model
- publish no longer depends on page snapshot alone
- drawer/editor actions mutate canonical state

Likely files:
- `src/components/dashboard/ClientPortalWidgets.tsx`
- `src/app/api/...`
- `src/lib/...`

### Day 10: Proposal and Payment Rebuild

Scope:
- fix the most commercially sensitive stages first

Build:
- rebuild `proposal` and `payment_pending` views on top of:
  - decisions
  - approvals
  - publication units
  - tasks
- remove their dependence on oversized narrative canvas logic where possible

Done criteria:
- proposal room reflects canonical recommendation and decision state
- payment room reflects approval/commercial truth cleanly
- these stages feel like governed rooms, not page layouts

Likely files:
- `src/components/dashboard/ClientPortalWidgets.tsx`
- `src/lib/rendering/...`
- `tests/e2e/...`

### Day 11: Drift and Staleness

Scope:
- make broken truth visible

Build:
- mark content stale when upstream evidence changes after publication
- expose drift between:
  - approved state
  - published state
  - source state
- add failure and warning surfaces

Done criteria:
- stale content is detectable
- stale content is visible in product
- source updates do not silently overwrite published truth

Likely files:
- `src/lib/drift/...`
- `src/app/api/...`
- `src/components/...`
- `tests/...`

### Day 12: Audit, Diff, and Restore

Scope:
- make the system explain itself

Build:
- add object-level audit history
- add publication diffs
- add restore flows at publication-unit or section grain

Done criteria:
- you can answer:
  - who changed this
  - when
  - from what source
  - what the client saw
- restore is granular and trustworthy

Likely files:
- `src/lib/audit/...`
- `src/app/api/...`
- `src/components/admin/...`
- `tests/...`

### Day 13: Portal Shell Refinement

Scope:
- only now tighten the shell around the new model

Build:
- keep:
  - compact single-view portal
  - slide-out details drawer
  - section structure
- reduce any remaining builder-like behaviors
- ensure each view type behaves explicitly:
  - embedded editable portal
  - embedded preview portal
  - full portal preview
  - slideshow

Done criteria:
- portal shell fits the canonical model
- viewport behavior is correct per context
- UI no longer compensates for missing backend truth

Likely files:
- `src/components/dashboard/ClientPortalWidgets.tsx`
- `src/app/dashboard/portal-preview/[engagementId]/page.tsx`
- `src/components/dashboard/CaseCard.tsx`

### Day 14: Migration and Cutover

Scope:
- make rollout safe

Build:
- backfill existing portal snapshots into canonical objects
- add compatibility layer for older engagements
- add feature flags or workspace-level cutover

Done criteria:
- existing data is preserved
- migration is reversible
- old and new render paths can be compared during rollout

Likely files:
- `supabase/migrations/...`
- `src/lib/migrations/...`
- `src/lib/adapters/...`
- `tests/migration/...`

### Day 15: End-to-End Verification

Scope:
- verify the redesigned system as serious software

Test:
- create engagement
- ingest evidence
- create/update decision
- create/update tasks
- approve content
- publish client-visible state
- restore previous publication
- detect stale state after source change
- verify role boundaries
- verify client-visible portal content

Done criteria:
- critical invariants hold
- no dual-truth ambiguity on core flows
- rollout blockers are explicit

## Required Invariants

- No client-visible content without explicit publication authority.
- Every published object has provenance or explicit manual authorship.
- Internal, draft, approved, and client-visible states are hard-separated.
- Stage cannot contradict underlying workflow truth.
- Source changes cannot silently overwrite published client truth.
- Permissions are enforced server-side.
- Restore works against versioned publication units, not only UI snapshots.
- Drift and failure states are visible.

## Testing Matrix

- schema transition tests
- API contract tests
- role and permission tests
- publication/approval tests
- rollback/diff tests
- provenance tests
- drift/staleness tests
- migration tests
- E2E client-visible verification

## Immediate Next Step

Start with `Day 1`.

Do not redesign more shell/UI first.
The biggest risk is still authoritative truth, not layout.
