# Hospitality Lifecycle Rendering Refactor Plan

See also:

- [HOSPITALITY_LIFECYCLE_DB_MIGRATION_AND_IMPLEMENTATION_PLAN.md](./HOSPITALITY_LIFECYCLE_DB_MIGRATION_AND_IMPLEMENTATION_PLAN.md)
  - concrete Supabase migration set
  - target lifecycle/template/version data model
  - repo-wired file-by-file implementation plan
- [PORTAL_ENGINE_PLATFORM_FIRST_CUTOVER_PLAN.md](./PORTAL_ENGINE_PLATFORM_FIRST_CUTOVER_PLAN.md)
  - platform-owned authority boundary
  - hospitality as adapter 1
  - file-by-file platform vs adapter cutover sequence

## Purpose

This plan turns the current hospitality portal implementation into the lifecycle-rendering architecture described in `lifecycle_rendering_engine_architecture.docx`.

Target outcome:

- templates are DB-owned in production
- lifecycle state is canonical
- customer actions append events and recalculate state
- portal instances are projections, not the source of truth
- renderer is registry-driven and split into file-per-block components

## Current Gaps

- Runtime portal rendering still serves `engagement.portal_state` snapshots directly.
- Hospitality actions log events, but do not consistently recalculate lifecycle state.
- Deliverable visibility is still derived from stage order in places.
- Owner status/blocker/CTA logic is partly heuristic instead of projector-driven.
- Hospitality block rendering is concentrated in a monolithic file.
- Template fallback and normalization still rely on built-in code templates too often.

## Current Repo Status

The repo is no longer at Phase 0.

Already landed or largely landed:

- lifecycle migrations `068` through `072`
- template, lifecycle-definition, lifecycle-record, lifecycle-event, and portal-instance repositories
- lifecycle projector and portal-instance sync path
- public portal primary read from `portal_instances` in `src/app/api/portal/[slug]/route.ts`
- customer upload/context writeback through lifecycle sync in:
  - `src/app/api/portal/[slug]/upload/route.ts`
  - `src/app/api/portal/[slug]/context/route.ts`
- live preview loading real `portal_instances` and `lifecycle_records`

Still transitional:

- `src/lib/hospitality/projector/lifecycle-projector.ts`
  - still derives lifecycle truth from `portalState` widget/action structures
- `src/lib/hospitality/projector/portal-writeback.ts`
  - still rebuilds from `engagement_rooms` + `engagements.portal_state` compatibility state
- `src/app/api/portal/owner/upload/route.ts`
  - bypasses lifecycle-event append + republish flow
- `src/lib/portal/access.ts`
  - still falls back to `engagements.portal_state` to decide whether a portal is published
- `src/app/api/portal/[slug]/rooms/[roomKey]/route.ts`
  - still resolves published rooms from `engagement.portal_state`
- `src/app/api/portal/[slug]/assistant/route.ts`
  - still builds assistant context from `engagement.portal_state`
- `src/app/api/engagements/[id]/portal-invites/route.ts`
  - still checks publish state from `engagement.portal_state`
- `src/app/api/engagements/[id]/portal-state/route.ts`
  - still treats `engagements.portal_state` as the draft/publish authority
- `src/app/api/engagements/[id]/control-room/route.ts`
  - still serves the ledger/observation control room, not the lifecycle-native case file
- `src/components/dashboard/hospitality/CorporateBlockTree.tsx`
  - still contains the giant hospitality block renderer
- `src/components/dashboard/hospitality/CustomerPortalView.tsx`
  - still contains hospitality-specific widget branching

## Refactor Principles

1. State before screen.
2. Templates render; actions write back.
3. Portal instance is a projection.
4. One canonical lifecycle record powers owner portal and control room.
5. Block registry owns schema; renderer owns presentation; projector owns behavior.

---

## Phase 0: Safety Net

### Files to add

- `tests/unit/hospitality-lifecycle-projector.test.ts`
  - Add lifecycle-stage, blocker, next-action, and transition tests.
- `tests/unit/hospitality-portal-instance-projector.test.ts`
  - Assert rendered portal payload changes from lifecycle state, not UI heuristics.
- `tests/unit/hospitality-template-repository.test.ts`
  - Assert DB template loading, version selection, and fallback behavior.

### Files to update

- `tests/unit/hospitality-owner-portal-rendering.test.ts`
  - Keep owner-safe stage copy coverage.
- `tests/unit/hospitality-block-renderer-parity.test.ts`
  - Keep regression coverage while renderer is split.
- `tests/unit/hospitality-editor-preview.test.ts`
  - Keep stage-preview switching coverage.

### Exit criteria

- Existing owner/corporate behavior is pinned before the architectural rewrite begins.

---

## Phase 1: Canonical Template Repository

### Files to add

- `src/lib/hospitality/repositories/template-repository.ts`
  - Main interface for loading current and published hospitality templates.
  - Expose:
    - `loadTemplateBySlug`
    - `loadPublishedTemplateVersion`
    - `loadDraftTemplateVersion`
    - `saveDraftTemplateVersion`
    - `publishTemplateVersion`
- `src/lib/hospitality/repositories/template-repository.types.ts`
  - Shared template repository contracts.
- `src/lib/hospitality/migrations/template-migrations.ts`
  - Explicit versioned migrations for template records.
- `src/lib/hospitality/migrations/template-migrations.test.ts`
  - Migration tests.

### Files to update

- `src/lib/hospitality/templates.ts`
  - Reduce role to:
    - seed templates
    - local dev fallback
    - migration source only
  - Keep built-in template definitions, but stop treating them as canonical runtime state.
- `src/lib/hospitality/automation-room.ts`
  - Remove direct runtime dependence on `getHospitalityTemplate(...)` where DB template loading should happen.
- `src/app/api/hospitality/templates/route.ts`
  - Route through the new repository.
- `src/app/api/hospitality/templates/[slug]/route.ts`
  - Route through the new repository.
- `src/app/api/hospitality/templates/[slug]/preview/route.ts`
  - Load template through repository first, built-in fallback only in local/dev.

### Exit criteria

- In production paths, hospitality templates come from the DB repository.
- Built-in template fallback is explicit and limited.

---

## Phase 2: Lifecycle Domain Model

### Files to add

- `src/lib/hospitality/domain/lifecycle-record.ts`
  - Canonical lifecycle record type.
  - Include:
    - `stage`
    - `qualificationStatus`
    - `readinessStatus`
    - `blockedReason`
    - `nextAction`
    - `assignedOperatorId`
    - `documentStates`
    - `bookingState`
    - `signatureState`
- `src/lib/hospitality/domain/lifecycle-events.ts`
  - Canonical hospitality event taxonomy.
  - Include:
    - intake submitted
    - file uploaded
    - context submitted
    - qualification updated
    - proposal approved
    - call booked
    - agreement sent
    - agreement signed
    - blocker logged
    - blocker cleared
- `src/lib/hospitality/domain/transitions.ts`
  - Allowed transitions and guards.
- `src/lib/hospitality/domain/next-action.ts`
  - Resolve one owner-safe CTA from lifecycle state.
- `src/lib/hospitality/domain/blockers.ts`
  - Resolve owner-safe and operator-safe blocker labels separately.
- `src/lib/hospitality/domain/qualification.ts`
  - Qualification decision contracts:
    - legal
    - design
    - financial
    - readiness

### Files to update

- `src/lib/hospitality/owner-portal-display.ts`
  - Reduce to display formatting only.
  - Remove lifecycle heuristics from `buildOwnerPortalStageSummary`.

### Exit criteria

- Hospitality has a real domain layer instead of state being inferred ad hoc in the renderer.

---

## Phase 3: Lifecycle Projector

### Files to add

- `src/lib/hospitality/projector/project-lifecycle-record.ts`
  - Build lifecycle record from:
    - intake packet
    - portal actions
    - files
    - events
    - operator overrides
    - document runs
    - booking/signature status
- `src/lib/hospitality/projector/project-lifecycle-record.test.ts`
  - Core projector tests.
- `src/lib/hospitality/projector/project-next-action.ts`
  - Derive primary owner action.
- `src/lib/hospitality/projector/project-stage-visibility.ts`
  - Decide which blocks/documents/actions are visible by stage.
- `src/lib/hospitality/projector/project-document-state.ts`
  - Real document visibility and readiness logic.

### Files to update

- `src/lib/hospitality/automation-room.ts`
  - Remove stage-order-based deliverable gating from:
    - `resolveDeliverableStatus`
    - `buildStageDeliverables`
  - Replace with projector output.

### Exit criteria

- Stage, blocker, next action, and document visibility all come from projector state.

---

## Phase 4: Portal Instance Projection

### Files to add

- `src/lib/hospitality/projector/project-portal-instance.ts`
  - Convert lifecycle record + template version + branding into portal instance data.
- `src/lib/hospitality/projector/project-stage-configs.ts`
  - Convert lifecycle state into stage configs and block inputs.
- `src/lib/hospitality/projector/project-portal-instance.test.ts`
  - Portal projection tests.

### Files to update

- `src/lib/hospitality/automation-room.ts`
  - Break apart `buildHospitalityPortalState`.
  - Replace it with calls to:
    - template repository
    - lifecycle projector
    - portal instance projector
- `src/lib/hospitality/intake-enrichments.ts`
  - Rebuild from lifecycle/portal projectors, not mixed snapshot logic.
- `src/app/api/portal/[slug]/route.ts`
  - Prefer projected portal instance, not raw `engagement.portal_state`.

### Exit criteria

- The portal route serves a projection, not a handcrafted snapshot.

---

## Phase 5: Event-Driven Writeback

### Files to add

- `src/lib/hospitality/services/append-hospitality-event.ts`
  - Append validated hospitality domain events.
- `src/lib/hospitality/services/recalculate-hospitality-state.ts`
  - Recompute lifecycle record and portal instance after a writeback.
- `src/lib/hospitality/services/publish-hospitality-instance.ts`
  - Persist projected portal instance.

### Files to update

- `src/app/api/portal/[slug]/upload/route.ts`
  - After upload:
    - append event
    - recalculate lifecycle state
    - republish portal instance
- `src/app/api/portal/[slug]/context/route.ts`
  - Same pattern.
- `src/app/api/portal/owner/upload/route.ts`
  - Same pattern for owner-specific path.
- `src/app/api/portal/[slug]/rooms/[roomKey]/route.ts`
  - Ensure room actions do not bypass lifecycle writeback.

### Files likely to add

- `src/app/api/portal/[slug]/booking/route.ts`
  - Booking writeback route.
- `src/app/api/portal/[slug]/signature/route.ts`
  - Signature writeback route.

### Exit criteria

- Portal actions mutate state through events and projection, not just block inserts.

---

## Phase 6: Renderer Split

### Files to add

- `src/components/dashboard/hospitality/renderer/HospitalityBlockRenderer.tsx`
  - Single registry-driven render entrypoint.
- `src/components/dashboard/hospitality/renderer/HospitalityBlockRenderer.types.ts`
  - Renderer contracts.
- `src/components/dashboard/hospitality/primitives/BlockCard.tsx`
- `src/components/dashboard/hospitality/primitives/BlockHeader.tsx`
- `src/components/dashboard/hospitality/primitives/BlockButton.tsx`
- `src/components/dashboard/hospitality/primitives/PortalMark.tsx`
- `src/components/dashboard/hospitality/primitives/TokenText.tsx`
- `src/components/dashboard/hospitality/primitives/TemplateBoundText.tsx`
- `src/components/dashboard/hospitality/primitives/EmbeddedBookingSurface.tsx`

### File-per-block components to add

- `src/components/dashboard/hospitality/blocks/RelationshipMastheadBlock.tsx`
- `src/components/dashboard/hospitality/blocks/PropertySnapshotBlock.tsx`
- `src/components/dashboard/hospitality/blocks/StageTrackerBlock.tsx`
- `src/components/dashboard/hospitality/blocks/BookingStatusCardBlock.tsx`
- `src/components/dashboard/hospitality/blocks/HeroBlock.tsx`
- `src/components/dashboard/hospitality/blocks/OverviewCardBlock.tsx`
- `src/components/dashboard/hospitality/blocks/NextStepsTrackerBlock.tsx`
- `src/components/dashboard/hospitality/blocks/DocumentsBlock.tsx`
- `src/components/dashboard/hospitality/blocks/InventoryGalleryBlock.tsx`
- `src/components/dashboard/hospitality/blocks/PricingSummaryBlock.tsx`
- `src/components/dashboard/hospitality/blocks/ProjectionCompareBlock.tsx`
- `src/components/dashboard/hospitality/blocks/BookingEmbedBlock.tsx`
- `src/components/dashboard/hospitality/blocks/MediaGalleryBlock.tsx`
- `src/components/dashboard/hospitality/blocks/FileRequestGroupBlock.tsx`
- `src/components/dashboard/hospitality/blocks/ActionRegistryBlock.tsx`
- `src/components/dashboard/hospitality/blocks/StakeholderCardBlock.tsx`
- `src/components/dashboard/hospitality/blocks/PricingTableBlock.tsx`
- `src/components/dashboard/hospitality/blocks/AgreementPreviewBlock.tsx`
- `src/components/dashboard/hospitality/blocks/MetricCardGridBlock.tsx`
- `src/components/dashboard/hospitality/blocks/TeamRosterBlock.tsx`
- `src/components/dashboard/hospitality/blocks/IssuesListBlock.tsx`
- `src/components/dashboard/hospitality/blocks/BillingTimelineBlock.tsx`
- `src/components/dashboard/hospitality/blocks/ResourcesListBlock.tsx`

### Files to update

- `src/components/dashboard/hospitality/CorporateBlockTree.tsx`
  - Remove block switch.
  - Keep only:
    - context assembly
    - stage selection
    - owner/corporate shell branching if still needed
- `src/lib/hospitality/blocks.ts`
  - Keep registry and schemas only.
  - Add renderer mapping metadata if needed.

### Exit criteria

- No giant switch-based block rendering in `CorporateBlockTree.tsx`.
- Adding a block type means adding one component, not editing a 4k-line file.

---

## Phase 7: Shell and View Model Cleanup

### Files to add

- `src/components/dashboard/hospitality/shell/HospitalityPortalShell.tsx`
- `src/components/dashboard/hospitality/shell/HospitalityStageFrame.tsx`
- `src/components/dashboard/hospitality/shell/HospitalityOwnerShell.tsx`
- `src/components/dashboard/hospitality/shell/HospitalityCorporateShell.tsx`

### Files to update

- `src/components/dashboard/hospitality/CustomerPortalView.tsx`
  - Reduce to orchestration and mode selection.
- `src/components/dashboard/RevenueRoomClientPortal.tsx`
  - Reduce hospitality-specific branching.
- `src/components/dashboard/widgets/WidgetCard.tsx`
  - Keep for legacy/generic revenue-room widgets, not hospitality block rendering.

### Exit criteria

- Hospitality shell and hospitality blocks are independent of generic revenue-room widget rendering.

---

## Phase 8: Editor Preview Refactor

### Files to add

- `src/lib/hospitality/editor-preview-fixtures.ts`
  - Synthetic lifecycle fixtures for:
    - Review
    - Proposal
    - Agreement
    - Onboarding

### Files to update

- `src/lib/hospitality/editor-preview.ts`
  - Build preview from draft + selected stage + synthetic lifecycle record.
- `src/app/dashboard/portal-editor/page.tsx`
  - Stop depending on stale published runtime state for preview semantics.
  - Keep selected stage as explicit input to preview projection.

### Exit criteria

- Editor stage tabs always render distinct stage structures and content.

---

## Phase 9: Legacy Removal

### Files to remove or shrink

- `src/lib/hospitality/owner-portal-display.ts`
  - Keep formatting helpers only, or delete if fully absorbed into projector/view model.
- `src/components/dashboard/hospitality/CorporateBlockTree.tsx`
  - Shrink to a lightweight stage-shell orchestrator.
- `src/app/dashboard/portal-editor/page.tsx`
  - Remove fallback heuristics that silently replace tenant drafts.

### Files to update

- `src/lib/hospitality/templates.ts`
  - Restrict built-ins to:
    - seeds
    - local dev
    - migration references

### Exit criteria

- No silent heuristic runtime replacement of DB template state.

---

## Phase 10: Authority Cutover

This is the missing step between “the new architecture exists” and “the app actually runs on it.”

### Read-path cutover

#### Files to update

- `src/lib/portal/access.ts`
  - resolve publication from `portal_instances`
  - keep `engagements.portal_state` fallback only when no published instance exists
- `src/app/api/portal/[slug]/access/route.ts`
  - stop checking publish state from `engagement.portal_state`
- `src/app/api/portal/[slug]/rooms/[roomKey]/route.ts`
  - load published rooms from portal instance snapshot + room overlay helpers
- `src/app/api/portal/[slug]/assistant/route.ts`
  - build assistant context from published portal instance snapshot
- `src/app/api/engagements/[id]/portal-invites/route.ts`
  - stop treating `engagement.portal_state` as the publish authority
- `src/app/api/portal/owner/[slug]/route.ts`
  - read lifecycle record + portal instance for owner-facing state, not just ledger fallback

### Write-path cutover

#### Files to update

- `src/app/api/portal/owner/upload/route.ts`
  - append lifecycle event
  - recalculate lifecycle record
  - republish portal instance
  - keep legacy observation row only as evidence/history
- `src/lib/hospitality/projector/portal-writeback.ts`
  - stop treating rebuilt compatibility portal state as the primary source
  - move to:
    - collect evidence
    - project lifecycle record
    - project portal instance
    - persist instance
    - mirror cache into `engagements.portal_state` only during transition
- `src/lib/hospitality/automation-room.ts`
  - reduce to seed, compatibility, and migration helpers
  - stop being the authority that synthesizes the canonical live portal
- `src/lib/live-deal-room/commands/create-document-run.ts`
  - append lifecycle events for document generation transitions
- `src/lib/live-deal-room/commands/approve-document-run.ts`
  - append lifecycle events for proposal/agreement readiness transitions

### Exit criteria

- No live public hospitality route requires `engagements.portal_state` to resolve the current published portal.
- Every owner/customer writeback path appends lifecycle events and republishes a portal instance.
- `engagements.portal_state` is written as a compatibility cache only.

---

## Phase 11: Control Room And Editor Cutover

### Files to add

- `src/app/api/records/[id]/route.ts`
  - canonical lifecycle record endpoint
- `src/app/api/control-room/[recordId]/route.ts`
  - lifecycle-native case file endpoint
- `src/lib/hospitality/control-room/build-case-file.ts`
  - lifecycle record + lifecycle events + portal instance + evidence summary

### Files to update

- `src/app/api/engagements/[id]/control-room/route.ts`
  - either delegate to the lifecycle-native case file or remain as a thin compatibility wrapper
- `src/app/api/engagements/[id]/portal-state/route.ts`
  - stop being the hospitality publish authority
  - restrict to:
    - compatibility cache reads
    - non-hospitality legacy editor support
    - temporary migration bridge only
- `src/app/dashboard/portal-editor/page.tsx`
  - stop treating `engagements.portal_state` as the source draft
  - save draft template/lifecycle configuration through repository-backed version rows
- `src/lib/hospitality/editor-preview.ts`
  - build preview from template draft + synthetic or real lifecycle record

### Exit criteria

- The control room and public portal are two projections over the same lifecycle record.
- Hospitality editor/publish no longer writes authoritative state straight into `engagements.portal_state`.
- The only hospitality truth objects are lifecycle definitions, lifecycle records, template versions, portal instances, and lifecycle events.

---

## Phase 12: Rollout, Parity, And Removal

### Dual-write period

For one or two releases:

- write:
  - `portal_instances.published_snapshot_json`
  - compatibility cache in `engagements.portal_state`
- read primarily from:
  - `portal_instances`
  - `lifecycle_records`
  - `lifecycle_events`
- allow `engagements.portal_state` fallback only when a portal instance is missing

### Parity checklist

- public portal payload from `portal_instances` matches compatibility cache payload for owner/corporate pilot records
- room routes return the same client-visible documents and uploads
- portal invite checks still block unpublished portals correctly
- owner upload, client upload, and context submission all produce:
  - engagement event
  - lifecycle event
  - lifecycle record change
  - portal instance version bump
- proposal and agreement transitions depend on real artifacts/events, not stage order

### Rollback plan

If parity fails during rollout:

- keep writes to `portal_instances`
- temporarily re-enable read fallback from `engagements.portal_state`
- do not revert `lifecycle_records` or `lifecycle_events`
- fix projector/read-path drift, then retry the cutover

### Final cleanup

- ship `supabase/migrations/075_cutover_engagement_portal_state.sql`
- mark `engagements.portal_state` as cache-only in code comments and naming
- remove hospitality runtime dependence on:
  - `portal_templates.draft`
  - `portal_templates.published`
  - heuristic owner portal summaries
  - direct `engagements.portal_state` authority

### Exit criteria

- hospitality no longer has a production authority path that bypasses lifecycle records and portal instances
- `engagements.portal_state` is compatibility-only
- migration `075` is safe to run because application authority has already moved

---

## Remaining Sequence From Current Repo State

If continuing from the current codebase instead of restarting the whole program:

1. Finish Phase 10 read-path cutover.
2. Finish Phase 10 write-path cutover, especially `portal/owner/upload`.
3. Finish Phase 11 control-room and editor authority cutover.
4. Parallelize Phase 6 and Phase 7 renderer cleanup once authority is stable.
5. Complete Phase 8 preview cleanup against lifecycle-native payloads.
6. Run Phase 12 dual-write, parity checks, and final cleanup.

Do not remove `engagements.portal_state` fallback before the read-path inventory above is switched.

---

## Immediate Next PR From Current State

The next PR should be the smallest safe authority cutover slice:

- switch `src/lib/portal/access.ts` to published-instance-first checks
- switch `src/app/api/portal/[slug]/rooms/[roomKey]/route.ts` to published-instance-backed room reads
- switch `src/app/api/portal/[slug]/assistant/route.ts` to portal-instance-backed assistant context
- patch `src/app/api/portal/owner/upload/route.ts` into the lifecycle-event -> record -> instance flow
- add focused tests for:
  - published-instance-first access resolution
  - owner upload lifecycle writeback
  - room/assistant parity against portal instance snapshots

---

## Recommended Implementation Sequence

1. Phase 0
2. Phase 1
3. Phase 2
4. Phase 3
5. Phase 4
6. Phase 5
7. Phase 6
8. Phase 7
9. Phase 8
10. Phase 9
11. Phase 10
12. Phase 11
13. Phase 12

Do not start renderer splitting before lifecycle projection exists, or the system will become prettier without becoming more correct.

---

## Acceptance Criteria

### Architecture

- Production hospitality templates are loaded from the database repository.
- Lifecycle record is the canonical source of stage, blocker, and next action.
- Portal instance is a projection from lifecycle state plus template version.
- Customer actions append events and trigger recalculation.

### Rendering

- No hospitality renderer file exceeds reasonable component scope.
- No giant block switch remains in the main hospitality container.
- Owner and corporate use the same rendering engine with different data and templates.

### Behavior

- Review, Proposal, Agreement, and Onboarding are structurally distinct.
- Proposal is only visible when proposal conditions are actually met.
- Agreement is only visible when agreement conditions are actually met.
- Document visibility comes from document state, not stage index.
- One primary owner CTA exists per stage.

### Operations

- Control room and customer portal read the same lifecycle projection.
- Every owner-visible change can be traced:
  - event
  - lifecycle change
  - projected portal change
- `src/lib/portal/access.ts` and the public hospitality routes no longer require `engagements.portal_state` as publish authority.
- `src/app/api/portal/owner/upload/route.ts` no longer bypasses lifecycle event processing.
- `src/app/api/engagements/[id]/portal-state/route.ts` is compatibility-only or removed from the hospitality authority path.

---

## Original Foundation PR

If this work is split into PRs, the first one should include only:

- Phase 0 test scaffolding
- Phase 1 template repository
- Phase 2 lifecycle domain contracts

That gives a clean foundation without mixing domain, renderer, and API writeback in one rollout.
