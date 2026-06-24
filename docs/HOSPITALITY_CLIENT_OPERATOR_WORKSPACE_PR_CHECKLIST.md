# Hospitality Client + Operator Workspace Strict PR Checklist

Status: Active  
Audience: Tech lead, senior reviewer, junior implementer  
Last Updated: 2026-04-26

Related docs:
- [HOSPITALITY_SANTIAGO_V1_CHECKLIST.md](./HOSPITALITY_SANTIAGO_V1_CHECKLIST.md) — **first-customer-filtered subset (~26–29 PRs); this is what to build first**
- [HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_EXACT_REFERENCE.md](./HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_EXACT_REFERENCE.md)
- [HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_SENIOR_ENGINEERING_AUDIT.md](./HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_SENIOR_ENGINEERING_AUDIT.md)
- [HOSPITALITY_LIFECYCLE_DIFFERENTIATION_PLAN.md](./HOSPITALITY_LIFECYCLE_DIFFERENTIATION_PLAN.md) — product writeup + engineering plan for PR 4.8
- [HOSPITALITY_FLEET_WORKSPACE_PLAN.md](./HOSPITALITY_FLEET_WORKSPACE_PLAN.md) — product + engineering plan for PR 7
- [PORTAL_ENGINE_PLATFORM_FIRST_CUTOVER_PLAN.md](./PORTAL_ENGINE_PLATFORM_FIRST_CUTOVER_PLAN.md)

## Purpose

This document turns the audited plan into a strict merge sequence.

Every PR below has:

- a single architectural goal
- an explicit allowed file set
- an explicit banned file set
- acceptance gates
- reject conditions
- test requirements

If a PR needs to touch files outside its allowed set, the engineer must update the audit first and get senior sign-off before implementation continues.

## Global Rules

These apply to every PR:

1. `CorporateBlockTree` stays the client workspace renderer.
2. `PortalControlsPanel` stays a control-room surface, not the final operator workspace shell.
3. No live feature may reuse `PrototypeRegistry*` builders or simulation helpers.
4. No seeded or inferred fake content may be rendered as live customer content.
5. `fullscreen` is presentation state only, never a business-mode substitute.
6. Any new data transform must live in selectors/helpers, not inline in JSX.
7. If a PR widens renderer responsibility, it fails review.

## Review Contract

Every PR description must include:

1. `Goal`
2. `Allowed files touched`
3. `Banned files intentionally not touched`
4. `Live source of truth used`
5. `What got simpler`
6. `What was explicitly deferred to avoid spaghetti`

If that section is missing, the PR is incomplete.

---

## PR 1: Preview Route Mode Cleanup

### Goal

Replace preview-route mode drift with one explicit mode model:

- `client`
- `operator`
- `controls`

Keep `fullscreen` as presentation state only.

### Allowed Existing Files

- [src/app/dashboard/portal-preview/[engagementId]/page.tsx](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx)

### Allowed New Files

- `src/lib/hospitality/preview/*`
- `src/components/dashboard/hospitality/preview/*`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/components/dashboard/portal-controls/PortalControlsPanel.tsx](../src/components/dashboard/portal-controls/PortalControlsPanel.tsx)
- [src/components/dashboard/panels/SlideOverPanel.tsx](../src/components/dashboard/panels/SlideOverPanel.tsx)
- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)

### Deliverables

- one route-level `PreviewSurfaceMode` type
- one mode parser/resolver
- one header switch for `Client | Operator | Controls`
- no behavior change to public portal runtime

### Acceptance Criteria

- the route no longer uses `controlsOpen` as the main surface selector
- `fullscreen` can wrap `client` or `operator`, but does not replace them
- route rendering reads like one clean switch, not nested boolean branches

### Reject If

- the PR adds more preview booleans
- the PR adds operator UI into `CorporateBlockTree`
- the PR touches registry code

### Required Tests

- route-level test for `client`
- route-level test for `operator`
- route-level test for `controls`
- route-level test proving `fullscreen` does not change business mode

---

## PR 2: Extract Operator Selectors And Actions

### Goal

Pull live operator logic out of `PortalControlsPanel` so the operator workspace can be built on extracted contracts instead of copied panel state.

### Allowed Existing Files

- [src/components/dashboard/portal-controls/PortalControlsPanel.tsx](../src/components/dashboard/portal-controls/PortalControlsPanel.tsx)
- [src/lib/control-room/operator-actions.ts](../src/lib/control-room/operator-actions.ts)

### Allowed New Files

- `src/lib/hospitality/operator-workspace/selectors.ts`
- `src/lib/hospitality/operator-workspace/actions.ts`
- `src/lib/hospitality/operator-workspace/types.ts`
- `src/lib/hospitality/operator-workspace/*`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/components/dashboard/panels/SlideOverPanel.tsx](../src/components/dashboard/panels/SlideOverPanel.tsx)
- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)
- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx)

### Deliverables

- extracted operator summary selector
- extracted recommendation selector
- extracted documents/packages selector
- extracted activity/timeline selector
- extracted notes selector
- extracted action wrapper layer

### Acceptance Criteria

- `PortalControlsPanel` consumes extracted logic instead of owning all transforms inline
- no operator override logic lives only in component-local state
- document-group truth remains persisted lifecycle state

### Reject If

- the PR makes `PortalControlsPanel` visually bigger as a substitute for extraction
- the PR introduces fake operator overrides
- the PR adds direct fetches into presentational components

### Required Tests

- unit tests for new selectors
- unit tests for action wrappers
- regression test proving document groups still normalize correctly

---

## PR 3: Create `OperatorWorkspace.tsx`

### Goal

Ship a dedicated operator renderer backed by the live record, instead of using the controls drawer as operator mode.

### Allowed Existing Files

- [src/app/dashboard/portal-preview/[engagementId]/page.tsx](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx)
- selector/action files from PR 2

### Allowed New Files

- `src/components/dashboard/hospitality/OperatorWorkspace.tsx`
- `src/components/dashboard/hospitality/operator-workspace/*`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/components/dashboard/portal-controls/PortalControlsPanel.tsx](../src/components/dashboard/portal-controls/PortalControlsPanel.tsx)
- [src/components/dashboard/panels/SlideOverPanel.tsx](../src/components/dashboard/panels/SlideOverPanel.tsx)
- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)

### Deliverables

- dedicated operator workspace renderer
- wired into preview route `operator` mode
- live recommendation, documents, activity, notes, stage state
- no fake right-rail override shells

### Acceptance Criteria

- preview route can render operator mode without opening controls
- operator workspace reads the same record as client mode
- operator workspace does not depend on prototype registry types

### Reject If

- the PR adds operator branches into `CorporateBlockTree`
- the PR reuses `PortalControlsPanel` as the operator workspace body
- the PR fakes metrics or override history in local state

### Required Tests

- rendering test for operator mode
- test proving operator mode is hidden from public `/portal/[slug]`
- test proving operator workspace reads live case file data

---

## PR 4: Replace Prototype Registry With Live Surface Catalog

### Goal

Kill the generic mock widget drawer as the live builder model and replace it with a real surface catalog:

- `Client surfaces`
- `Operator surfaces`
- `Shared surfaces`

### Allowed Existing Files

- [src/components/dashboard/panels/SlideOverPanel.tsx](../src/components/dashboard/panels/SlideOverPanel.tsx)
- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)
- [src/components/dashboard/RevenueRoomClientPortal.types.ts](../src/components/dashboard/RevenueRoomClientPortal.types.ts)

### Allowed New Files

- `src/lib/hospitality/surface-catalog/types.ts`
- `src/lib/hospitality/surface-catalog/catalog.ts`
- `src/components/dashboard/panels/SurfaceCatalogPanel.tsx`
- `src/components/dashboard/panels/surface-catalog/*`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/components/dashboard/portal-controls/PortalControlsPanel.tsx](../src/components/dashboard/portal-controls/PortalControlsPanel.tsx)
- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx)

### Deliverables

- live surface catalog types
- catalog entries classified by surface/stage/visibility/truth owner
- live panel UI
- no live dependence on `PrototypeRegistry*`

### Acceptance Criteria

- `PrototypeRegistry*` is no longer the live builder abstraction
- simulation helpers are removed from live paths
- no catalog item is marked as mock in the live path

### Reject If

- the PR leaves `Mock preview only` semantics in the live builder path
- the PR keeps `simulateDocumentUpload` or `simulateDocumentGenerate` reachable in live workflows
- the PR uses widget kinds as the primary catalog taxonomy

### Required Tests

- unit tests for catalog builders
- rendering tests for catalog grouping
- regression tests proving live path no longer uses prototype registry functions

---

## PR 4.5: Introduce Template / Fleet / Portal Scope Boundary

### Goal

Make the layered cascade explicit before document and operator-action work assumes a flat portal-only model.

Every catalog entry, document group, operator action, and override must declare exactly one owning scope:

- `template` — operator brand blueprint (defaults, locked fields)
- `fleet` — a tenant's collection of portals projected from one or more templates
- `portal` — a single live engagement instance

Resolution is top-down: `template -> fleet -> portal`, with provenance recorded per field.

This PR introduces the contract only. It does not change UI, projector behavior, or persisted shapes beyond the minimum needed to carry scope and provenance metadata.

### Allowed Existing Files

- `src/lib/hospitality/surface-catalog/types.ts` (from PR 4)
- `src/lib/hospitality/surface-catalog/catalog.ts` (from PR 4)
- `src/lib/hospitality/operator-workspace/types.ts` (from PR 2)
- `src/lib/hospitality/operator-workspace/selectors.ts` (from PR 2)
- `src/lib/hospitality/operator-workspace/actions.ts` (from PR 2)

### Allowed New Files

- `src/lib/hospitality/scope/types.ts`
- `src/lib/hospitality/scope/resolver.ts`
- `src/lib/hospitality/scope/provenance.ts`
- `src/lib/hospitality/scope/ownership-table.ts`
- `src/lib/hospitality/scope/*`
- `docs/HOSPITALITY_SCOPE_OWNERSHIP_TABLE.md`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/components/dashboard/portal-controls/PortalControlsPanel.tsx](../src/components/dashboard/portal-controls/PortalControlsPanel.tsx)
- [src/components/dashboard/panels/SlideOverPanel.tsx](../src/components/dashboard/panels/SlideOverPanel.tsx)
- [src/components/dashboard/hospitality/OperatorWorkspace.tsx](../src/components/dashboard/hospitality/OperatorWorkspace.tsx)
- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)
- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx)
- [src/app/dashboard/portal-preview/[engagementId]/page.tsx](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx)
- [src/lib/hospitality/projector/lifecycle-projector.ts](../src/lib/hospitality/projector/lifecycle-projector.ts)
- [src/lib/hospitality/projector/instance-sync.ts](../src/lib/hospitality/projector/instance-sync.ts)

### Deliverables

- one `Scope` type: `'template' | 'fleet' | 'portal'`
- one `LayeredValue<T>` type carrying `{ value, scope, locked, derived }`
- one pure `resolveLayered<T>(layers)` function: top-down merge with deterministic precedence
- one `ProvenanceMap` type recording, per resolved field, which scope set the final value
- one machine-readable ownership table at `src/lib/hospitality/scope/ownership-table.ts` listing every cataloged field/surface and its owning scope, override rules, and lock state
- one human-readable companion doc at `docs/HOSPITALITY_SCOPE_OWNERSHIP_TABLE.md` (rendered table; rows = field/surface, columns = scope)
- surface catalog entries (PR 4) extended to declare `placeableAt: Scope[]`
- operator action wrappers (PR 2) extended to declare `targetScope: Scope` and refuse cross-scope writes

### Acceptance Criteria

- every catalog entry declares at least one valid `placeableAt` scope
- every operator action declares exactly one `targetScope`
- `resolveLayered` is pure, deterministic, and total (no thrown errors on missing layers)
- the ownership table and companion doc agree byte-for-byte where they overlap (test enforces this)
- nothing in this PR mutates persisted records, projector output, or rendered UI
- if a field is not in the ownership table, the build fails — unknown scope is a compile/test error, not a runtime fallback

### Reject If

- the PR introduces a `default` or `unknown` scope to soften the type
- the PR makes `Scope` a string union open to extension (e.g., `string`)
- the PR resolves layers via `Object.assign` or shallow merge without provenance
- the PR adds scope into a renderer instead of a selector
- the PR stores provenance only at the portal layer (provenance must be carried by the resolver, not pinned to one scope)
- the PR introduces fleet or template *storage* — that is PR 5+ work, this PR is contract-only
- the PR allows a `targetScope: 'fleet' | 'template'` action to silently fall back to portal

### Required Tests

- unit tests for `resolveLayered`:
  - template only → portal sees template value with provenance `template`
  - template + fleet override → portal sees fleet value with provenance `fleet`
  - portal override over locked template field → resolver returns template value, override is recorded as ignored
  - missing intermediate layer (template + portal, no fleet) → resolves correctly
- unit tests for ownership-table integrity:
  - every field referenced by surface catalog appears in the ownership table
  - every field referenced by operator action appears in the ownership table
  - the markdown companion doc matches the ownership table
- unit tests for catalog scope:
  - every catalog entry has a non-empty `placeableAt`
  - rendering tests already in PR 4 still pass with the extended type
- unit tests for action scope:
  - operator action with `targetScope: 'fleet'` rejects when invoked with a portal-only context
  - operator action with `targetScope: 'portal'` cannot mutate fleet- or template-owned fields

### Notes For PR 5 And Beyond

PR 5 must answer, using the ownership table from this PR:

- is `documentGroups` template-defined with portal overrides, or portal-owned?
- which document fields are locked at template scope?
- which empty-state surfaces are template-driven copy vs. portal-derived?

PR 5 should not be opened until the ownership table merges.

---

## PR 4.75: Lock Fleet Semantics To Audience-Only

### Goal

Constrain the meaning of each scope so the cascade can't be quietly misused.

The decision being locked in:

- `template` = tenant brand blueprint (per-tenant, brand-wide defaults and locks)
- `fleet` = audience cohort overrides only — exactly `corporate | owners | investors | cleaners`, matching the seeded fleets in [supabase/migrations/053_seed_fleets.sql](../supabase/migrations/053_seed_fleets.sql)
- `portal` = single live engagement instance (per booking / per case)

Property data (address, WiFi, gate code, on-site staff, hero photo, etc.) is **engagement-attached context**, not part of the cascade. It is read from the engagement's property reference and exposed as a read-only `PropertyContext` to selectors. It is never placed at template or fleet scope.

This PR introduces field-category typing, enforces category-to-scope rules at the type level, and locks the audience enum to the four seeded fleet slugs. It does not add storage, change the projector, or alter UI.

### Allowed Existing Files

- `src/lib/hospitality/scope/types.ts` (from PR 4.5)
- `src/lib/hospitality/scope/resolver.ts` (from PR 4.5)
- `src/lib/hospitality/scope/ownership-table.ts` (from PR 4.5)
- `docs/HOSPITALITY_SCOPE_OWNERSHIP_TABLE.md` (from PR 4.5)
- `src/lib/hospitality/surface-catalog/types.ts` (from PR 4)

### Allowed New Files

- `src/lib/hospitality/scope/categories.ts`
- `src/lib/hospitality/scope/audience.ts`
- `src/lib/hospitality/scope/property-context.ts`
- `docs/HOSPITALITY_FLEET_AUDIENCE_RULES.md`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/components/dashboard/portal-controls/PortalControlsPanel.tsx](../src/components/dashboard/portal-controls/PortalControlsPanel.tsx)
- [src/components/dashboard/hospitality/OperatorWorkspace.tsx](../src/components/dashboard/hospitality/OperatorWorkspace.tsx)
- [src/components/dashboard/panels/SlideOverPanel.tsx](../src/components/dashboard/panels/SlideOverPanel.tsx)
- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)
- [src/lib/control-room/operator-actions.ts](../src/lib/control-room/operator-actions.ts)
- [src/lib/hospitality/projector/lifecycle-projector.ts](../src/lib/hospitality/projector/lifecycle-projector.ts)
- [src/lib/hospitality/projector/instance-sync.ts](../src/lib/hospitality/projector/instance-sync.ts)
- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx)
- [src/app/dashboard/portal-preview/[engagementId]/page.tsx](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx)
- `supabase/migrations/*` (no schema changes in this PR)

### Deliverables

- one `FieldCategory` type: `'brand' | 'audience' | 'lifecycle' | 'engagement' | 'property'`
- one `Audience` type locked to: `'corporate' | 'owners' | 'investors' | 'cleaners'` (closed union; matches `fleets.slug` for `is_system = true`)
- one `PropertyContext` type representing engagement-attached, read-only property data — explicitly **not** a `LayeredValue<T>` and not consumable by `resolveLayered`
- ownership-table entries (from PR 4.5) extended to declare `category: FieldCategory`
- type-level rules enforced via conditional types or `satisfies`:
  - `category: 'brand'` → owner must be `template`; fleet and portal cannot override
  - `category: 'audience'` → owner must be `fleet`, or `template` with fleet allowed in `placeableAt`
  - `category: 'lifecycle'` → owner must be `template` (cross-audience lifecycle scaffolding that flows through the cascade as fields) or `portal` (per-engagement lifecycle state — `current_stage_key`, `qualification_decision`, `stage_override`); fleet is **not** allowed in `placeableAt`. Per-audience lifecycle **definitions** (stage tuples, transitions, gates) are whole-object swaps keyed by `engagement.fleet_id`, exposed via `getLifecycleDefinition(audience)` in PR 4.8 — they are not field overrides and do not live in the ownership table.
  - `category: 'engagement'` → owner must be `portal`; template and fleet not allowed
  - `category: 'property'` → not on the cascade at all; entries with this category live in `PropertyContext`, not the ownership table's layered section
- companion doc `docs/HOSPITALITY_FLEET_AUDIENCE_RULES.md` explaining the five categories with examples and the property-data exception

### Acceptance Criteria

- compile error if a `property` category field is registered at template or fleet scope
- compile error if an `audience` category field omits fleet from `placeableAt`
- compile error if a `brand` category field declares fleet or portal ownership
- compile error if `Audience` is widened to a non-listed string
- the four `Audience` values match exactly the system-seeded `fleets.slug` values from migration 053 — enforced by a test that loads the migration's seed list (or a generated fixture from it) and asserts equality
- `PropertyContext` is never imported by any file in `src/lib/hospitality/scope/` other than `property-context.ts` itself
- nothing in this PR mutates persisted records, projector output, or rendered UI
- the companion markdown doc and the `categories.ts` source agree on every category description (test enforces this)

### Reject If

- the PR adds a property table, property storage, or a `properties.id` foreign key on engagements that didn't already exist
- the PR introduces a "property fleet" concept or a fifth scope value
- the PR allows `Audience` to be an open string union
- the PR makes `category` optional on ownership-table entries
- the PR puts a property field (address, WiFi, gate code, on-site staff, hero photo, neighborhood notes) into the layered ownership table
- the PR uses the same type or import path for `PropertyContext` and `LayeredValue<T>` (they must be structurally distinct so they cannot be confused)
- the PR adds runtime category checks instead of compile-time ones (categories must enforce at type level, not at runtime)

### Required Tests

- type tests using `expectError` / `@ts-expect-error` patterns:
  - `category: 'property'` with `owner: 'fleet'` fails to compile
  - `category: 'brand'` with `owner: 'portal'` fails to compile
  - `category: 'audience'` with `placeableAt: ['template']` fails to compile
  - `Audience = 'guests'` (not in the seeded set) fails to compile
- unit test asserting `Audience` values equal `fleets.slug` for `is_system = true` rows from migration 053
- ownership-table integrity test: every entry declares a `category`
- companion-doc match test: every category in markdown has a corresponding type entry, and every type entry has a markdown description
- import boundary test: no file in `src/lib/hospitality/scope/` other than `property-context.ts` imports `PropertyContext`

### Notes For PR 5 And Beyond

After this PR, PR 5's question becomes precise rather than ambiguous:

- `documentGroups` (the operator-curated grouping of files for one engagement) is `category: 'engagement'`, owner `portal`
- *which document types are visible to this audience* is `category: 'audience'`, owner `fleet`
- *which document types exist at all for an engagement* is determined by the per-audience lifecycle definition loaded via `getLifecycleDefinition(audience)` in PR 4.8 — not by a row in the ownership table. The cascade resolves field overrides; lifecycle definitions are whole-object swaps that sit beside the cascade, not on it.

These three concerns were previously conflated under "documents." After PR 4.75 they are separable and the ownership table answers each independently.

PR 5 should not be opened until both the ownership table (PR 4.5) and the category constraints (PR 4.75) merge.

---

## PR 4.8: Differentiate Lifecycles Per Audience Fleet

### Goal

Make the lifecycle system honestly fleet-scoped. Today we have three lifecycle definitions (`owner`, `corporate`, `investor`) that all reuse a property-acquisition shape (`review -> proposal -> agreement -> onboarding`), no lifecycle for the `cleaners` fleet, two conflicting stage enums between seed JSON and TS domain code, and slug-match binding instead of explicit fleet linkage.

This PR:

- adds an explicit `lifecycle_definitions.fleet_id` foreign key to lock binding to the audience cohort
- ships four audience-shaped lifecycle definitions (`owner`, `corporate`, `investor`, `cleaner`), each with stages that match how that audience actually moves through the operator's funnel
- reconciles the two stage enums by making the TS domain accept fleet-parameterized stage keys instead of one closed union
- moves qualification domains out of the SQL slug-switch in migration 076 into the per-audience `definition_json`
- backfills the `cleaners` fleet with a real lifecycle definition and removes the `is_planned: true` placeholder portal template

### Allowed Existing Files

- [supabase/migrations/068_lifecycle_definitions.sql](../supabase/migrations/068_lifecycle_definitions.sql) — referenced for shape only; new migration supersedes the seed
- [supabase/migrations/070_lifecycle_records.sql](../supabase/migrations/070_lifecycle_records.sql) — referenced for `current_stage_key` semantics
- [src/lib/hospitality/domain/lifecycle-record.ts](../src/lib/hospitality/domain/lifecycle-record.ts)
- [src/lib/hospitality/projector/instance-sync.ts](../src/lib/hospitality/projector/instance-sync.ts) (only the lifecycle resolution call site)
- [src/lib/hospitality/projector/lifecycle-projector.ts](../src/lib/hospitality/projector/lifecycle-projector.ts) (only stage normalization)
- [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts) (slug -> fleet resolution)
- `src/lib/hospitality/owner-lifecycle-stage-summary.ts` (renamed/split as part of this PR; see deliverables)

### Allowed New Files

- `supabase/migrations/{next}_lifecycle_definitions_per_fleet.sql`
- `src/lib/hospitality/lifecycles/types.ts`
- `src/lib/hospitality/lifecycles/owner.ts`
- `src/lib/hospitality/lifecycles/corporate.ts`
- `src/lib/hospitality/lifecycles/investor.ts`
- `src/lib/hospitality/lifecycles/cleaner.ts`
- `src/lib/hospitality/lifecycles/index.ts`
- `src/lib/hospitality/lifecycles/stage-summary/{owner,corporate,investor,cleaner}.ts`
- tests under `tests/unit/lifecycles/*`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/components/dashboard/portal-controls/PortalControlsPanel.tsx](../src/components/dashboard/portal-controls/PortalControlsPanel.tsx)
- [src/components/dashboard/hospitality/OperatorWorkspace.tsx](../src/components/dashboard/hospitality/OperatorWorkspace.tsx)
- [src/components/dashboard/panels/SlideOverPanel.tsx](../src/components/dashboard/panels/SlideOverPanel.tsx)
- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)
- [src/lib/control-room/operator-actions.ts](../src/lib/control-room/operator-actions.ts)
- `src/lib/hospitality/scope/*` (cascade contract from PR 4.5/4.75 is fixed; this PR consumes it, does not modify it)
- `src/lib/hospitality/surface-catalog/*`
- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx)
- [src/app/dashboard/portal-preview/[engagementId]/page.tsx](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx)

### Deliverables

**Schema:**
- new migration adds `lifecycle_definitions.fleet_id REFERENCES fleets(id)` (nullable for legacy rows; backfilled and then NOT NULL in the same migration)
- migration backfills existing `owner`, `corporate`, `investor` definitions with their seeded fleet ids
- migration seeds the missing `cleaner` lifecycle definition + version, bound to the cleaners fleet
- migration removes the slug-switch UPDATE block from migration 076 by moving qualification domains into each definition's `definition_json` (the migration is idempotent, so this is a re-seed, not a destructive rewrite)

**Audience-shaped stages:**
- `owner`: `inquiry -> revenue_fit -> management_agreement -> unit_onboarding -> active_management`
- `corporate`: `intro -> commercial_fit -> agreement -> account_onboarding -> active_account`
- `investor`: `intro -> diligence -> commitment -> reporting_setup -> ongoing_reporting`
- `cleaner`: `onboarded -> assigned -> in_service -> completed -> invoiced`

These are starting shapes; product can refine inside this PR but each audience must have a distinct stage set, not a renamed copy of the owner shape.

**TS domain:**
- `src/lib/hospitality/lifecycles/types.ts` exports `Audience`-keyed stage tuples; `HOSPITALITY_LIFECYCLE_STAGES` becomes a discriminated lookup, not a flat closed union
- `src/lib/hospitality/lifecycles/{audience}.ts` exports the per-audience definition (stages, transitions, qualification domains, stage-bound document types)
- `src/lib/hospitality/lifecycles/index.ts` exports `getLifecycleDefinition(audience: Audience)` — the only entry point operator-workspace selectors should use
- `lifecycle-record.ts` is updated to type `current_stage_key` as `LifecycleStageOf<Audience>` rather than a flat union
- existing `owner-lifecycle-stage-summary.ts` is split into `stage-summary/{owner,corporate,investor,cleaner}.ts`

**Resolver:**
- `instance-sync.ts` lifecycle resolution uses `engagement.fleet_id -> Audience -> getLifecycleDefinition(audience)`. Slug match is removed.
- An engagement with no `fleet_id` fails fast with a typed error; no silent fallback to owner.

### Acceptance Criteria

- every system fleet (`corporate`, `owners`, `investors`, `cleaners`) has exactly one published lifecycle definition bound by `fleet_id`
- no two audiences share an identical stage tuple — a test diffs the stage arrays and fails if any pair matches
- `lifecycle_definitions.fleet_id` is `NOT NULL` after the migration
- the slug-switch in migration 076 is no longer reachable (the file remains for history but a follow-up migration neutralizes the UPDATE)
- `getLifecycleDefinition('cleaner')` returns a real definition; calling it before the migration would fail at runtime — after the migration it succeeds in tests, dev, and prod
- `current_stage_key` typing prevents writing an investor stage into a cleaner record at compile time
- the `Audience` enum from PR 4.75 is the single source of truth for which audiences exist; this PR consumes it and does not redeclare audiences
- nothing in this PR touches the cascade contract files from PR 4.5/4.75

### Reject If

- the PR keeps the slug-match resolver as a fallback after `fleet_id` is added
- the PR ships cleaner with a copy of the owner lifecycle (must be genuinely cleaner-shaped)
- the PR makes `current_stage_key` `string` to avoid the discriminated lookup
- the PR keeps the qualification-domain SQL switch in migration 076 reachable for new lifecycles
- the PR introduces a fifth audience without first widening the `Audience` enum and the seeded fleets
- the PR adds lifecycle UI to `CorporateBlockTree` or `OperatorWorkspace`
- the PR rewrites stage names in the operator workspace section enum to "fix" tsc instead of producing real per-audience stages

### Required Tests

- migration test: after up, exactly four `lifecycle_definitions` rows exist for a fresh tenant, one per system fleet
- migration test: every `lifecycle_definitions.fleet_id` resolves to a `fleets.id`
- unit test: `getLifecycleDefinition('owner' | 'corporate' | 'investor' | 'cleaner')` returns a definition with the expected stage tuple head/tail
- unit test: stage tuples for any two audiences are not equal
- unit test: writing a non-audience stage key fails at compile time (`@ts-expect-error`)
- regression test: existing operator-workspace selector tests using `'recommendation'` and `'ready'` are updated to one of the audience-correct stage keys; no test asserts a stage value that doesn't exist in any lifecycle
- projector test: an engagement with `fleet_id = cleaners` resolves to the cleaner lifecycle, not owner
- projector test: an engagement with no `fleet_id` is rejected with a typed error, not defaulted

### Notes For PR 5 And Beyond

After PR 4.8, PR 5's stage-bound document logic stops being a debate:

- *which document types exist for this engagement* is determined by `getLifecycleDefinition(engagement.audience).stages[stageKey].documentTypes`
- *which of those are visible to the audience* is the fleet-level audience-visibility filter from PR 4.75
- *which actual files exist for this engagement* is `documentGroups`, owner `portal`

Three concerns, three layers, three tests. PR 5 wires them together; it does not invent more lifecycle behavior.

PR 4.8 should not be opened until PR 4.75 merges, because:

- the `Audience` enum it relies on is locked in PR 4.75
- the `category: 'lifecycle'` rule (definition is fleet, state is engagement) is locked in PR 4.75
- without those, this PR risks redeclaring the audience set or putting lifecycle definitions at the wrong scope

---

## PR 5: Remove Remaining Seeded Fallback Document Behavior

### Goal

Make customer-facing document surfaces render only real package members and explicit empty states.

### Allowed Existing Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/components/dashboard/portal-controls/PortalControlsPanel.tsx](../src/components/dashboard/portal-controls/PortalControlsPanel.tsx)
- [src/lib/hospitality/projector/instance-sync.ts](../src/lib/hospitality/projector/instance-sync.ts)
- [src/lib/hospitality/projector/lifecycle-projector.ts](../src/lib/hospitality/projector/lifecycle-projector.ts)

### Allowed New Files

- `src/lib/hospitality/documents/*`

### Banned Files

- [src/components/dashboard/panels/SlideOverPanel.tsx](../src/components/dashboard/panels/SlideOverPanel.tsx)
- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)
- [src/app/dashboard/portal-preview/[engagementId]/page.tsx](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx)

### Deliverables

- only real file-backed package members in client surfaces
- explicit empty/setup-required states
- persisted `documentGroups` remain canonical
- `unpackaged` remains derived UI only

### Acceptance Criteria

- client portal never shows seeded fake documents as if they are real
- stale inferred package items do not render publicly
- operator package edits flow through live persisted state and back into client view

### Reject If

- the PR reintroduces inferred stage-package fallbacks
- the PR stores `unpackaged` as if it were a real package
- the PR renders drafts as customer package files without explicit product approval

### Required Tests

- client rendering test for empty package state
- client rendering test for real file-backed package state
- projector test proving grouped files resolve into published snapshot correctly

---

## PR 6: Exact Visual Alignment Pass

### Goal

Tune the client and operator workspaces to the reference images only after the architecture is clean.

### Allowed Existing Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- `src/components/dashboard/hospitality/OperatorWorkspace.tsx`
- `src/components/dashboard/hospitality/operator-workspace/*`
- [src/app/dashboard/portal-preview/[engagementId]/page.tsx](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx)

### Allowed New Files

- presentational subcomponents under:
  - `src/components/dashboard/hospitality/client-workspace/*`
  - `src/components/dashboard/hospitality/operator-workspace/*`

### Banned Files

- [src/lib/control-room/operator-actions.ts](../src/lib/control-room/operator-actions.ts)
- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)
- [src/components/dashboard/panels/SlideOverPanel.tsx](../src/components/dashboard/panels/SlideOverPanel.tsx)

### Deliverables

- client workspace visually aligned to client references
- operator workspace visually aligned to operator reference
- quiet header-integrated mode controls
- no visual regressions to public portal readability

### Acceptance Criteria

- polish work does not change data truth flow
- polish work does not widen renderer responsibility
- no additional architecture shortcuts were introduced during styling

### Reject If

- the PR adds new data fetches for styling convenience
- the PR introduces new cross-surface conditionals instead of subcomponents
- the PR adds mock placeholder content to make screens feel fuller

### Required Tests

- rendering regression tests for client and operator workspaces
- no new failing tests in selector/projector/catalog suites

---

## PR 7: Fleet Workspace (Audience Detail Surface)

Full plan + product writeup: [HOSPITALITY_FLEET_WORKSPACE_PLAN.md](./HOSPITALITY_FLEET_WORKSPACE_PLAN.md)

### Goal

Make the audience fleet (corporate / owners / investors / cleaners) a real working surface at `/dashboard/fleet/[audience]`. Roster + filter chips + search + inline edits + bulk actions. Reconciles the URL collision where `[type]` validates room types instead of audiences and routes audience slugs to 404 / dashboard.

### Allowed Existing Files

- [src/app/dashboard/fleet/page.tsx](../src/app/dashboard/fleet/page.tsx)
- [src/app/dashboard/fleet/[type]/page.tsx](../src/app/dashboard/fleet/%5Btype%5D/page.tsx)
- [src/app/dashboard/fleets/page.tsx](../src/app/dashboard/fleets/page.tsx)
- `src/lib/control-plane/types.ts`
- read-only consumers of: `src/lib/hospitality/scope/audience.ts`, `src/lib/hospitality/lifecycles/index.ts`, `src/lib/control-room/operator-actions.ts`

### Allowed New Files

- `src/app/dashboard/fleet/[audience]/page.tsx`
- `src/app/dashboard/room-types/*` (if room types move)
- `src/components/dashboard/fleet-workspace/*`
- `src/lib/hospitality/fleet-workspace/*`
- tests under `tests/unit/fleet-workspace/*` and `tests/integration/fleet-workspace/*`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/components/dashboard/hospitality/OperatorWorkspace.tsx](../src/components/dashboard/hospitality/OperatorWorkspace.tsx)
- [src/components/dashboard/portal-controls/PortalControlsPanel.tsx](../src/components/dashboard/portal-controls/PortalControlsPanel.tsx)
- [src/components/dashboard/panels/SlideOverPanel.tsx](../src/components/dashboard/panels/SlideOverPanel.tsx)
- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)
- `src/lib/hospitality/scope/*`
- `src/lib/hospitality/lifecycles/*` (consumed read-only; not modified)
- `src/lib/hospitality/projector/*`
- `supabase/migrations/*`

### Reject If

- the PR puts policy editing on the work surface (that is PR 7.1)
- the PR adds bulk delete or any irreversible bulk action
- the PR hardcodes stage names or audience slugs
- the PR introduces a new persisted shape (no fleet-level storage; that is PR 8)
- the PR conflates audience fleet and operational room type concepts
- the PR adds triage to this surface (triage stays at dashboard level)

### Required Tests

See full list in [HOSPITALITY_FLEET_WORKSPACE_PLAN.md](./HOSPITALITY_FLEET_WORKSPACE_PLAN.md#11-required-tests). Includes route-level audience validation, selector tests, filter chip behavior, bulk action selection persistence, all five empty states, and permission gating.

### Cannot Open Until

PR 4.8 merges (per-audience lifecycle definitions are required for stage grouping and gate computation in the roster).

---

## PR 7.1: Configure Mode (Tenant Sets Context Within Operator-Owned Templates)

Full design: [HOSPITALITY_FLEET_WORKSPACE_PLAN.md § 16](./HOSPITALITY_FLEET_WORKSPACE_PLAN.md#16-pr-71-design--configure-mode-operator-owned-templates-tenant-set-context).

### Product split

- **Operator (platform/code) owns:** stage **keys**, transitions, the catalog of available fields/document types/surface slots, brand-locked copy, and which slots are gateable in principle. All template-defined; ships as code via PR 4.8 + the surface catalog.
- **Tenant (admin) owns** five fleet-scope edits per stage:
  - Stage **display label** (operator-key stays untouched)
  - Per-stage **guidance text**
  - **Document library config** — pick from the template catalog, set order, set the first-shown default
  - **Required-to-advance** toggles for documents and fields
  - **Next-step lists** — operator-facing checklist + customer-facing CTAs

### The surface

A fourth preview mode alongside `client | operator | controls`: **`configure`**. Same route, same engagement, rendered with editable affordances on every fleet-scope slot. Saves immediately with a 24h undo banner. 10–15 minute typical interaction for a five-stage fleet.

### What gets cut versus the original sketch

- Settings page for lifecycle — gone; portal preview is the configuration surface
- Stage **key** editing (rename, reorder, add, remove) — gone; only display labels are tenant-editable
- AND/OR chip builder — gone; v1 is implicit AND across required toggles
- Draft → Publish flow — gone; immediate save + 24h undo
- Three-way migration dialog — gone; per-engagement version pinning handles it

### What stays

- Per-engagement pinning of fleet config (apply-forward by default)
- Soft commits + 24h undo banner
- Audit trail of all five edit types (configuration history tab)
- Permission gating via the ownership table — only `category: 'audience'` slots are tenant-editable; brand-locked slots show as disabled with tooltip
- Impact banner showing "12 engagements affected" before save sticks

### Reject If

- the PR allows tenants to rename, reorder, add, or remove stage **keys**
- the PR allows tenants to invent new fields or document types beyond the template catalog
- the PR adds a separate settings page for structural lifecycle editing
- the PR ships a draft state visible to tenants
- the PR allows tenants to edit `category: 'brand'` or template-locked slots
- the PR persists fleet config anywhere other than fleet scope (no portal-level overrides for these slots without explicit product approval)
- the PR makes a non-gateable slot into a gate (template `gateable: false` flag must be respected)

### Cannot Open Until

PR 7 merges (configure mode UI dependency) **and** PR 8 merges (fleet-storage persistence dependency — configure mode has nowhere to write without it).

---

## PR 8: Fleet-Level Override Storage (Persistence Layer For PR 7.1)

### Goal

Ship the persistence layer for the five fleet-scope ownership keys that PR 7.1's configure mode will write (`stage_label`, `stage_guidance`, `document_library`, `gate_requirements`, `next_steps`). No UI — pure data plane. The cascade resolver from PR 4.5 stops being contract-only and starts reading real persisted state from the fleet layer.

This PR was previously listed as deferred. The trigger fired the moment configure mode landed in the plan: there is now a real consumer with a real write surface, so building the storage is no longer premature.

### Allowed Existing Files

- [src/lib/hospitality/scope/resolver.ts](../src/lib/hospitality/scope/resolver.ts) — extended to call the fleet-layer reader
- [src/lib/hospitality/scope/ownership-table.ts](../src/lib/hospitality/scope/ownership-table.ts) — read-only; consulted to validate writes against category rules
- [src/lib/hospitality/scope/types.ts](../src/lib/hospitality/scope/types.ts) — read-only; the contract is fixed by PR 4.5/4.75

### Allowed New Files

- `supabase/migrations/{next}_fleet_overrides.sql`
- `supabase/migrations/{next+1}_engagement_fleet_config_pin.sql` (per-engagement version pin column)
- `src/lib/hospitality/fleet-storage/types.ts`
- `src/lib/hospitality/fleet-storage/reader.ts`
- `src/lib/hospitality/fleet-storage/writer.ts`
- `src/lib/hospitality/fleet-storage/audit.ts`
- `src/lib/hospitality/fleet-storage/version-pin.ts`
- `src/app/api/fleet-config/route.ts` (read/write API consumed by PR 7.1's configure mode)
- tests under `tests/unit/fleet-storage/*` and `tests/integration/fleet-storage/*`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/components/dashboard/hospitality/OperatorWorkspace.tsx](../src/components/dashboard/hospitality/OperatorWorkspace.tsx)
- [src/components/dashboard/portal-controls/PortalControlsPanel.tsx](../src/components/dashboard/portal-controls/PortalControlsPanel.tsx)
- [src/components/dashboard/panels/SlideOverPanel.tsx](../src/components/dashboard/panels/SlideOverPanel.tsx)
- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)
- `src/components/dashboard/fleet-workspace/*` (PR 7 territory)
- `src/app/dashboard/fleet/*` (PR 7 territory)
- `src/app/dashboard/portal-preview/*` (PR 7.1 territory)
- `src/lib/hospitality/lifecycles/*` (PR 4.8 territory; consumed read-only at most)
- `src/lib/hospitality/operator-workspace/actions.ts` — read-only; do not extend operator action wrappers in this PR

### Deliverables

**Schema:**

```sql
fleet_overrides (
  tenant_id     uuid not null references tenants(id),
  fleet_id      uuid not null references fleets(id),
  ownership_key text not null,
  value_json    jsonb not null,
  updated_by    uuid references users(id),
  updated_at    timestamptz not null default now(),
  primary key (tenant_id, fleet_id, ownership_key)
)
```

- Index on `(tenant_id, fleet_id)` for the reader's bulk load.
- RLS policies preventing cross-tenant writes; insert/update gated by tenant-admin role.
- Per-engagement pin column added to `engagements` (or `lifecycle_records` — whichever is more natural):
  - `fleet_config_pin_at timestamptz null` — when set, the engagement reads fleet config as it existed at this timestamp (snapshot semantics). When null, follows current fleet config (apply-forward, the default).

**Reader:**
- `loadFleetOverrides(tenantId, fleetId): Promise<Map<ScopeOwnershipKey, unknown>>`
- Cached per request; no N+1 fetches when resolving rosters
- Honors per-engagement pin: if engagement has `fleet_config_pin_at` set, reader returns the row state as of that timestamp using a temporal query against an audit log

**Resolver extension:**
- `resolveLayered` from PR 4.5 gains a fleet-layer source. Loads from the reader for the engagement's `fleet_id`, applies on top of template defaults, before portal overrides.
- Provenance map records `'fleet'` correctly for any field set in the overrides table.

**Writer:**
- `saveFleetOverride(args: { tenantId, fleetId, key, value, actorId, rationale? }): Promise<{ provenance, auditEventId }>`
- Validates the write against the ownership table:
  - `category: 'brand'` → reject (not editable)
  - `category: 'engagement'` → reject (portal-only)
  - `category: 'audience'` → accept
  - `category: 'lifecycle'` → reject if fleet not in `placeableAt` (per PR 4.75 rule, never)
  - `category: 'property'` → reject (not on the cascade)
- Rejected writes throw a typed error, not silent no-op
- Successful writes emit an audit event

**Audit:**
- Every successful write inserts a `lifecycle_events` row with `event_scope: 'config'` (new scope value if needed; otherwise reuse `'system'` with a `kind: 'fleet_config_change'` payload field). Payload includes `key`, `before`, `after`, `actor_id`, `rationale`.
- Audit rows are the data source for PR 7.1's Activity History panel.

**API:**
- `GET /api/fleet-config?fleetId=…` — returns the fleet's current overrides
- `PATCH /api/fleet-config` — single override write
- `POST /api/fleet-config/save-session` — commits a draft session as a single atomic transaction with one audit row carrying multiple field diffs

### Acceptance Criteria

- `fleet_overrides` table exists with the documented shape after migration
- `engagements.fleet_config_pin_at` column exists, defaults to null
- `loadFleetOverrides('owners-fleet-id')` returns empty map for a fresh tenant; returns the persisted map after writes
- `resolveLayered` correctly applies fleet overrides above template defaults and below portal overrides
- Writing a `category: 'brand'` slot rejects with a typed error, no row inserted
- Writing a `category: 'engagement'` slot rejects with a typed error
- Writing a `category: 'audience'` slot succeeds and emits an audit event
- RLS prevents writes from a user not in the tenant's admin role
- Per-engagement pin: an engagement with `fleet_config_pin_at = T` reads the fleet config as it existed at T, even if newer overrides exist

### Reject If

- the PR ships configure mode UI (that's PR 7.1)
- the PR allows tenant writes to `category: 'brand'` or template-locked slots
- the PR allows fleet-level writes for `category: 'engagement'` slots
- the PR makes failed writes silently no-op instead of throwing
- the PR introduces a new ownership category or scope value
- the PR widens `Audience` or modifies the seeded fleets
- the PR introduces a generic JSONB blob without the `ScopeOwnershipKey`-keyed shape
- the PR adds a fleet-layer cache that doesn't invalidate on write

### Required Tests

- migration test: `fleet_overrides` table exists, indexes present, RLS active
- migration test: `engagements.fleet_config_pin_at` column added, nullable, defaults null
- writer test: `category: 'brand'` write throws and inserts no row
- writer test: `category: 'engagement'` write throws and inserts no row
- writer test: `category: 'audience'` write inserts and emits audit
- writer test: cross-tenant write rejected by RLS
- reader test: returns empty map for unset fleet
- reader test: returns correctly typed overrides
- reader test: temporal query honors `fleet_config_pin_at` snapshot
- resolver test: fleet override applied via cascade with provenance `'fleet'`
- resolver test: portal override still wins over fleet for `category: 'engagement'` (compile-time enforcement)
- resolver test: locked template field is not overridden by fleet write attempt
- audit test: every successful write produces a `lifecycle_events` row with the correct payload
- API test: `PATCH /api/fleet-config` requires tenant-admin role

### Cannot Open Until

PR 4.75 merges (audience enum, category rules, ownership table all locked). PR 7 and PR 8 can develop in parallel.

### Must Merge Before

PR 7.1 (configure mode UI) opens. Configure mode has nowhere to write without this storage.

### Notes for downstream PRs

- PR 7.1 consumes `loadFleetOverrides` for read and `saveFleetOverride` (or the `/api/fleet-config` endpoint) for write. No new persistence in PR 7.1.
- PR 5 (real document truth) does not depend on PR 8 — PR 5's three-layer document logic uses `getLifecycleDefinition` (template) + audience-visibility filter (fleet-via-this-PR) + `documentGroups` (portal). After PR 8, the audience-visibility filter has actual persistence to read from.

---

## Next Round — Feature Follow-Ons + Production Hardening (PR 9–48)

The first sequence (PRs 1–8) gets the system to feature-complete. Production-ready needs more — observability, compliance, operational guardrails, tenant-management primitives, capability gaps that operators expect from B2B SaaS, and a final compliance/safety/operational tranche covering KYC, multi-currency, payouts, AI safety, audit immutability, status page, sandbox, customer migration, and DDoS protection. Numbering continues from PR 8 through PR 48.

### Summary table

| # | Title | Goal | Depends on | Severity |
|---|---|---|---|---|
| 9 | **Operator Triage Dashboard** | Cross-fleet "what needs me?" entry surface at `/dashboard/triage` | PR 7, PR 4.8 | 🟡 High |
| 10 | **Stage-driven Operator Workspace Refactor** | `OperatorWorkspace.tsx` from flat 11-section menu to stage-aware primary view | PR 4.8, PR 8 | 🟢 Medium |
| 11 | **Notifications & Reminders Engine** | Stage-bound notifications + stuck-engagement reminders, configurable per fleet | PR 7.1, PR 13, PR 25 | 🟡 High |
| 12 | **CI/CD Pipeline** | Automated test + typecheck + lint + migration gates on every PR | none | 🔴 Critical |
| 13 | **Observability Foundation** | Sentry + structured logging (pino) wired into routes + workers | PR 12 | 🔴 Critical |
| 14 | **Test Suite Stabilization** | Fix the 14 tsc errors; full suite green in CI | PR 12 | 🔴 Critical |
| 15 | **Webhook Security + Rate Limiting** | Composio/WhatsApp/Resend signature verification + replay protection + edge rate limits on public endpoints | PR 13 | 🔴 Critical |
| 16 | **GDPR / Privacy Primitives** | Right-to-deletion, data export per subject, consent tracking, audit log retention policy | PR 8 | 🟡 High |
| 17 | **Tenant Onboarding (Cold Start)** | First-five-minute experience: guided fleet setup, sample data, default content | PR 7.1, PR 8, PR 22 | 🟡 High |
| 18 | **Disaster Recovery Runbook + Tested Restore** | Documented + *tested* restore procedure; PITR validation; region-failure plan | PR 8 | 🟡 High |
| 19 | **Feature Flag Infrastructure** | GrowthBook or equivalent; gates risky rollouts (PR 7's URL reconciliation, PR 4.8's stage migration) | none | 🟢 Medium |
| 20 | **Accessibility Audit + Fixes** | WCAG 2.1 AA on the customer portal; keyboard nav on operator surfaces | PR 6 | 🟢 Medium |
| 21 | **Performance Monitoring + Budgets** | Query-level observability, budget enforcement in CI, slow-query alerts | PR 13 | 🟢 Medium |
| 22 | **Tenant Team Management** | Tenant-facing UI to invite team members, assign roles, manage permissions | none | 🔴 Critical |
| 23 | **Enterprise Auth (SSO + MFA)** | SSO via Supabase enterprise providers + optional MFA enforcement for tenant admins | PR 22 | 🟡 High |
| 24 | **Tenant Audit Log UI** | Tenant-facing view of all operator actions on engagements (not just config) | PR 8 | 🟡 High |
| 25 | **Job Queue Foundation** | Managed queue (Inngest / Trigger.dev / BullMQ) replacing ad-hoc workers | PR 13 | 🔴 Critical |
| 26 | **Search Index Foundation** | Postgres FTS v1; index sync on engagement/document writes; Typesense-ready interface | PR 25 | 🟡 High |
| 27 | **Document Generation Pipeline** | Centralized generate → store → audit → signed-URL serve (replaces ad-hoc per-route) | PR 25, PR 13 | 🟡 High |
| 28 | **E-Signature Integration** | DocuSign / Adobe Sign / Yousign with webhook + audit; legally-binding signatures on owner/investor/corporate agreements | PR 25, PR 27 | 🟡 High |
| 29 | **Customer Portal i18n** | ES + EN at minimum; localized fleet-scope content keys (display labels, guidance text, next-step lists) | PR 7.1, PR 8 | 🟡 High |
| 30 | **Billing / Subscription Infrastructure** | Stripe Checkout + Customer Portal + subscription state + dunning + usage tracking | PR 25 | 🔴 Critical |
| 31 | **Internal Admin Tools** | Employee-only surface: tenant impersonation, user lookup, manual subscription override, kill switch | PR 22, PR 23 | 🔴 Critical |
| 32 | **Customer Support Surface** | In-app help center + ticketing (Intercom / Plain) + status indicator | PR 13 | 🟡 High |
| 33 | **Tenant Data Export at Termination** | Whole-tenant archive within 30 days of cancellation; documented retention policy | PR 16, PR 25 | 🟡 High |
| 34 | **PMS Integration (Hostaway First)** | Read-only sync of properties, bookings, owner data from operator's existing PMS | PR 25, PR 15 | 🟡 High |
| 35 | **Outbound Webhook API for Tenants** | Tenants subscribe to engagement events and receive HMAC-signed HTTPS callbacks | PR 25, PR 15 | 🟢 Medium |
| 36 | **Email Deliverability Hardening** | SPF/DKIM/DMARC + suppression list + bounce handling + reputation monitoring | PR 25, PR 15 | 🟡 High |
| 37 | **Investor KYC + Sanctions Screening** | Reg D/S compliance: accreditation tracking, identity verification (Persona/Onfido), OFAC screening | PR 25, PR 4.8 | 🟡 High |
| 38 | **Multi-currency / VAT / Tax** | Typed `Money` with currency code; FX snapshots; per-jurisdiction tax engine; tax-aware invoices | PR 30, PR 27 | 🟡 High |
| 39 | **Payouts Infrastructure** | Stripe Connect / SEPA / wire for owner distributions + investor commitments; double-entry ledger; reconciliation | PR 25, PR 30, PR 38 | 🟡 High |
| 40 | **Tax Form Generation** | Annual 1099 / W-9 / W-8 + EU equivalents; e-filing integration | PR 27, PR 39 | 🟡 High |
| 41 | **AI Safety + Cost Controls** | Centralized AI client; prompt-injection defenses; per-tenant cost ceilings; LLM audit log; opt-out flag | PR 13 | 🔴 Critical |
| 42 | **GDPR Article 22 Compliance** | Disclosure + human-review workflow for automated decisions affecting customers | PR 16, PR 41 | 🟡 High |
| 43 | **Content Moderation** | Moderation API on user-authored text; hold-and-review for flagged content; report affordance | PR 25 | 🟡 High |
| 44 | **Audit Log Immutability** | Insert-only RLS on audit tables; no DELETE privilege; daily archive to S3 Object Lock; chain verification | none | 🔴 Critical |
| 45 | **Status Page** | Public status surface pulling from observability; incident posting workflow; subscriber notifications | PR 13 | 🟡 High |
| 46 | **Sandbox / Demo Tenant** | Realistic-data sandbox tenant for sales demos; reset-able; detached from production | PR 4.8, PR 8, PR 22 | 🟡 High |
| 47 | **Customer Migration Tooling** | CSV / PMS / CRM import with validation, dry-run, transactional commit, audit per row | PR 25, PR 22 | 🟡 High |
| 48 | **DDoS / WAF Layer** | Cloudflare in front of Vercel; WAF rules; edge rate limiting; bot detection on public portal | none | 🔴 Critical |
| 7.2 | **Fleet Analytics** | Conversion rates per stage, time-in-stage trends, stage-velocity (read-only) | PR 7, PR 13 | 🟢 Medium |

🔴 **Pre-launch baseline** — must ship before any paying tenant.
🟡 **Pre-customer-launch** — must ship before signing the first real customer.
🟢 **Pre-scale** — must ship before broad rollout / second customer.

### Updated production-ready math

- **Pre-launch baseline (~20 PRs):** 1–8 architectural + PR 12, 13, 14, 15 hardening + PR 22 tenant teams + PR 25 job queue + PR 30 billing + PR 31 admin tools + **PR 41 AI safety + PR 44 audit immutability + PR 48 DDoS / WAF**.
- **Pre-customer launch (~40 PRs total):** add PR 9, 11, 16, 17, 18, 24, 26, 27, 28, 29, 32, 33, 34, 36 + **PR 37, 38, 39, 40, 42, 43, 45, 46, 47**.
- **Pre-scale (~46 PRs total):** add PR 6, 10, 19, 20, 21, 7.2, 23, 35.

ICP-conditional PRs:
- **PR 37 KYC** — only blocks investor-audience customers
- **PR 39 payouts** — only blocks if revenue distribution flows through CoArray (vs. operator paying owners direct from PMS)
- **PR 40 tax forms** — only blocks first US fiscal year with payouts
- **PR 38 multi-currency** — blocks first non-domicile-jurisdiction customer

A pure-corporate-bookings ICP can defer 37, 39, 40 to post-launch. An owner+investor+corporate ICP needs all three pre-customer-launch.

Calendar estimate: **~16–20 weeks** if PRs ship at one per week with two parallel tracks. The earlier 8/10–12/14–16-week estimates undercounted compliance + AI safety + financial infrastructure — all of which are real launch blockers, not nice-to-haves.

Out-of-PR work that runs in parallel and must land before paying-customer launch:
- **Legal documents** — ToS, Privacy Policy, DPA, Subprocessor list, Cookie policy (drafted by lawyer; EU-required)
- **Penetration test** — third-party security assessment (~2–4 weeks)
- **Marketing site + signup flow** — separate property; not the dashboard
- **Sales enablement** — demo tenant, sandbox environment
- **Documentation / knowledge base** — operator-facing docs, video walkthroughs

Compliance certifications (SOC 2 Type II, ISO 27001) run on a 6-month minimum track and don't block launch unless enterprise pipeline demands them. Start the SOC 2 process early; it'll be ready when sales needs it.

### Recommended ship order (by calendar week, not by PR number)

```
Week 1 ─── PR 12 CI/CD          ─┐
           PR 13 Observability   ├─ baseline
           PR 14 Test stabilization ┘

Week 2-3 ─ PR 4.8 + PR 8 (parallel architectural)

Week 4-5 ─ PR 5 + PR 7 (parallel)
           PR 15 Webhook security (parallel)

Week 6 ─── PR 7.1 (after PR 7 + PR 8)
           PR 6 visual polish (parallel)

Week 7 ─── PR 9 triage
           PR 16 GDPR primitives (parallel)

Week 8 ─── PR 17 Tenant onboarding
           PR 18 DR runbook (parallel)
           PR 20 Accessibility (parallel)

Post-launch iteration:
           PR 10 stage-driven workspace
           PR 11 notifications
           PR 7.2 analytics
           PR 19 feature flags
           PR 21 perf monitoring
```

PR numbers are identifiers, not ship order. The hardening PRs (12–15) ship first chronologically even though they're numbered after the feature follow-ons (9–11).

---

## PR 9: Operator Triage Dashboard

### Goal

Build the cross-fleet "what needs me?" entry surface at `/dashboard/triage`. PR 7 explicitly excluded triage from the fleet workspace; this PR fills the gap.

### Allowed New Files

- `src/app/dashboard/triage/page.tsx`
- `src/components/dashboard/triage/*`
- `src/lib/hospitality/triage/{selectors,ranking}.ts`

### Banned Files

- All renderers from prior PRs
- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*` — read-only consumers
- New schema migrations (triage reads existing tables only)

### Reject If

- the PR puts per-fleet roster work here (PR 7's scope)
- the PR hard-codes urgency thresholds (must read from fleet config)
- the PR ships a separate ranking system per audience

### Cannot Open Until

PR 7 + PR 4.8 merge.

---

## PR 10: Stage-driven Operator Workspace Refactor

### Goal

Refactor [src/components/dashboard/hospitality/OperatorWorkspace.tsx](../src/components/dashboard/hospitality/OperatorWorkspace.tsx) from a flat 11-section menu (`overview | qualification | timeline | proposals | documents | notes | actions | billing | connectors | generator | packet`) to a stage-aware primary view that surfaces gate progress + next steps + required documents for the active stage.

### Allowed Existing Files

- [src/components/dashboard/hospitality/OperatorWorkspace.tsx](../src/components/dashboard/hospitality/OperatorWorkspace.tsx)
- `src/components/dashboard/hospitality/operator-workspace/*`

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*` — read-only
- `src/lib/control-room/operator-actions.ts` — read-only

### Reject If

- the PR removes the section menu without a replacement view
- the PR introduces new persistence
- the PR hard-codes stage names

### Cannot Open Until

PR 4.8 + PR 8 merge.

---

## PR 11: Notifications & Reminders Engine

### Goal

Stage-bound notifications + stuck-engagement reminders, configurable per fleet via PR 7.1's configure mode. Email + in-app; SMS deferred.

### Adds two fleet-scope ownership keys per stage

- `field.fleet.stage_notifications.{stage_key}` — `{ on: 'enter' | 'exit' | 'stuck'; channels: ('email'|'in_app')[]; recipients: 'operator'|'customer'|'both'; }[]`
- `field.fleet.stage_reminders.{stage_key}` — `{ trigger: 'stuck_after_days'; days: number; channels: ... }[]`

### Allowed New Files

- `supabase/migrations/{next}_notifications_engine.sql` (delivery log table, suppression list)
- `src/lib/hospitality/notifications/*`
- `src/workers/notifications-runner.ts`
- `src/app/api/notifications/route.ts`

### Reject If

- the PR sends real notifications without a tenant-admin opt-in flag
- the PR doesn't honor unsubscribe / suppression
- the PR doesn't deduplicate (same engagement, same trigger, same day)

### Cannot Open Until

PR 7.1 merges. PR 13 (observability) should be in.

---

## PR 12: CI/CD Pipeline

### Goal

Automated gates on every PR: `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm exec eslint`, migration dry-run against an ephemeral database. **Without this, one bad merge ships to prod.**

### Allowed New Files

- `.github/workflows/ci.yml`
- `.github/workflows/migration-dry-run.yml`
- `scripts/ci/migration-dry-run.ts`

### Acceptance Criteria

- every PR shows green/red status across test, typecheck, lint, migration
- main branch is protected behind passing CI
- failing test or tsc error blocks merge

### Reject If

- the workflow uses `--no-verify` or skips a gate to "move faster"
- the workflow lacks the migration dry-run

### Severity

🔴 **Critical** — first thing to ship chronologically. Blocks every other PR conceptually because nothing else is verifiable without it.

---

## PR 13: Observability Foundation

### Goal

Wire Sentry (or equivalent) into Next.js + workers. Replace `console.*` with structured logging (pino) carrying tenant + request correlation IDs.

### Allowed New Files

- `src/lib/observability/sentry.ts`
- `src/lib/observability/logger.ts`
- `instrumentation.ts` (Next.js Sentry instrumentation hook)

### Acceptance Criteria

- unhandled errors in API routes + workers reach Sentry within 60s
- every log line carries `{ tenantId, requestId, route }`
- log level configurable via env var; defaults to `info` in prod, `debug` in dev

### Reject If

- the PR leaves `console.error` in API or worker code paths (lint rule should catch)
- the PR sends PII to Sentry / log aggregator without redaction

### Severity

🔴 **Critical** — without this, production failures are invisible.

---

## PR 14: Test Suite Stabilization

### Goal

Fix the 14 tsc errors surfaced in the audit (`'recommendation'`, `'ready'`, `'tok'`, `'title'` references in test fixtures + 2 src/ errors). Make `pnpm test && pnpm exec tsc --noEmit` green so CI gates from PR 12 can be turned on.

### Files

- [tests/unit/operator-workspace-{rendering,selectors}.test.ts](tests/unit/)
- [tests/unit/hospitality-owner-portal-rendering.test.ts](tests/unit/)
- [tests/unit/hospitality-preview-foundation.test.ts](tests/unit/)
- [src/lib/portal/published-room-snapshot.ts](src/lib/portal/published-room-snapshot.ts)
- [src/lib/support/workspace-report.ts](src/lib/support/workspace-report.ts)

### Reject If

- the PR loosens types to make tests pass (e.g., `string` instead of the closed union)
- the PR skips/disables tests instead of fixing them

### Severity

🔴 **Critical** — green CI is a precondition for trust.

---

## PR 15: Webhook Security + Rate Limiting

### Goal

Verify signatures on Composio, WhatsApp, and Resend webhooks. Add edge rate limiting to public portal routes + webhook endpoints.

### Allowed Existing Files

- [src/app/api/webhooks/composio/route.ts](../src/app/api/webhooks/composio/route.ts)
- [src/app/api/webhooks/whatsapp/route.ts](../src/app/api/webhooks/whatsapp/route.ts)
- [src/middleware.ts](../src/middleware.ts) — rate limit gate

### Allowed New Files

- `src/lib/security/webhook-signatures.ts`
- `src/lib/security/rate-limit.ts`

### Reject If

- a webhook accepts unsigned/replay-able requests
- public endpoints lack a rate limit
- rate limits are stored in process memory (must be persistent — Upstash, Redis, or Supabase)

### Severity

🔴 **Critical** — production webhooks are an attack surface.

---

## PR 16: GDPR / Privacy Primitives

### Goal

Right-to-deletion (subject access request), data export per subject, consent tracking surfaced in the UI, audit log retention policy.

### Allowed New Files

- `supabase/migrations/{next}_data_subject_requests.sql`
- `src/lib/privacy/{deletion,export,consent}.ts`
- `src/app/api/privacy/{deletion,export}/route.ts`

### Acceptance Criteria

- a tenant admin can submit a deletion request for any engagement subject; subject's PII purged within 30 days; verifiable
- subject can export all their data as a single JSON bundle
- audit log retention configurable per tenant (default 7y for financial, 30d for low-risk)

### Reject If

- deletion is hard-deletes that violate financial-record retention requirements without an explicit override
- export omits operator notes about a subject (notes are subject data)
- consent UI is buried

### Severity

🟡 **High** — EU operators legally require this; not optional.

---

## PR 17: Tenant Onboarding (Cold Start)

### Goal

First-five-minute experience for a new tenant. Guided fleet setup with sane defaults, sample engagement data, default lifecycle content already populated. Without this, new tenants land on a blank dashboard and bounce.

### Allowed New Files

- `src/app/dashboard/onboarding/*`
- `src/lib/onboarding/{steps,defaults}.ts`

### Reject If

- the PR creates real engagements as "samples" (use a clearly-marked demo flag)
- the PR skips configure mode entirely (tenants should at least see what's configurable)

### Severity

🟡 **High** — affects activation rate, not architecture.

---

## PR 18: Disaster Recovery Runbook + Tested Restore

### Goal

Documented restore procedure validated against staging. Region-failure failover plan. PITR (point-in-time recovery) tested.

### Deliverables

- `docs/runbooks/disaster-recovery.md`
- A scheduled monthly restore drill in CI (against staging)
- Documented RPO and RTO

### Severity

🟡 **High** — premium hospitality operators with signed agreements have low tolerance for data loss.

---

## PR 19: Feature Flag Infrastructure

### Goal

GrowthBook or equivalent. Gates risky rollouts (PR 7's URL reconciliation, PR 4.8's stage migration, PR 11's first notification). Per-tenant flag scopes for staged rollouts.

### Severity

🟢 **Medium** — risk reduction, not a blocker.

---

## PR 20: Accessibility Audit + Fixes

### Goal

WCAG 2.1 AA on the customer portal. Keyboard navigation on operator surfaces (roster, configure mode). Screen reader support on key flows.

### Reject If

- the PR ships AA "checklists" without a real audit (manual or via axe)
- the PR claims AA without keyboard testing

### Severity

🟢 **Medium** — fold into PR 6 if scope permits, otherwise standalone.

---

## PR 21: Performance Monitoring + Budgets

### Goal

Query-level observability (Supabase logs piped to a metric store). Budget enforcement in CI (e.g., bundle size, route p95 latency target). Slow-query alerts.

### Severity

🟢 **Medium** — pre-scale concern.

---

## PR 7.2: Fleet Analytics

### Goal

Read-only analytics on the fleet workspace: conversion rates per stage, time-in-stage distributions, stage-velocity trends. The aggregate strip in PR 7 shows current snapshots; this PR adds historical depth.

### Allowed New Files

- `src/components/dashboard/fleet-workspace/FleetAnalyticsPanel.tsx`
- `src/lib/hospitality/fleet-workspace/analytics.ts`
- materialized views or scheduled aggregation jobs as needed

### Reject If

- the PR adds writes (analytics is read-only)
- the PR runs heavy queries on the request path (must be precomputed)

### Cannot Open Until

PR 7 merges.

---

## PR 22: Tenant Team Management

### Goal

Tenant-facing UI to invite team members, assign roles (admin / member / read-only), revoke access, and rotate seats. Without this the permission model from PR 4.5/4.75 has no human-facing surface — and tenant onboarding (PR 17) cannot complete.

### Allowed Existing Files

- [src/middleware.ts](../src/middleware.ts) — role checks
- [src/lib/auth/requireAuth.ts](../src/lib/auth/requireAuth.ts) — role enforcement
- existing `workspace_members` migration (036) and tenant tables

### Allowed New Files

- `supabase/migrations/{next}_tenant_invitations.sql`
- `src/app/dashboard/team/*`
- `src/lib/team/{invitations,roles,permissions}.ts`
- `src/app/api/team/{invite,revoke,roles}/route.ts`
- email templates for invite + revoke notifications

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*` — read-only
- `src/components/dashboard/hospitality/*` — out of scope
- `src/components/dashboard/fleet-workspace/*` — out of scope

### Deliverables

- `tenant_invitations` table with token, expiry, role, inviter
- invite-by-email flow with magic-link acceptance
- role assignment UI (admin / member / read-only at minimum)
- revoke / re-invite affordances
- audit emit on every role change (consumes PR 8's audit infrastructure)

### Acceptance Criteria

- a tenant admin can invite N users and see pending invitations
- accepted invitations create `workspace_members` rows with the assigned role
- revocation immediately invalidates active sessions for the revoked user
- every role change emits an audit event with `actor_id`, `subject_id`, `before`, `after`
- non-admins cannot reach the team management UI; if they navigate to it, they see a permission-denied page (not a 404)

### Reject If

- the PR allows non-admins to change roles
- role changes don't emit audit events
- invitation tokens are guessable (must be `nanoid` or equivalent)
- revoked users keep access until next session expiry (must invalidate immediately)

### Required Tests

- migration test: `tenant_invitations` table with required columns
- API test: invite as admin succeeds; invite as member rejected
- API test: revoke as admin succeeds; revoke as member rejected
- API test: accepting an expired token returns 410 Gone
- audit test: every role change produces an audit row
- session test: revoke invalidates the target user's active sessions

### Severity

🔴 **Critical** — pre-launch baseline. The whole permission model is theoretical without this.

### Cannot Open Until

None. Can run in parallel with PR 4.8 / PR 8.

---

## PR 23: Enterprise Auth (SSO + MFA)

### Goal

SSO via Supabase Auth's enterprise providers (Google Workspace, Microsoft Entra, Okta) for tenant logins. Optional MFA enforcement for tenant admins (TOTP minimum, WebAuthn ideal).

### Allowed Existing Files

- [src/middleware.ts](../src/middleware.ts)
- [src/lib/auth/requireAuth.ts](../src/lib/auth/requireAuth.ts)

### Allowed New Files

- `src/lib/auth/sso/*` — provider configuration, callback handlers
- `src/lib/auth/mfa/*` — TOTP enrollment, verification
- `src/app/api/auth/sso/{login,callback}/route.ts`
- `src/app/api/auth/mfa/{enroll,verify,disable}/route.ts`
- `src/app/dashboard/security/*` — tenant security settings UI
- `supabase/migrations/{next}_mfa_enforcement.sql` — per-tenant MFA policy

### Banned Files

- application-domain code (`src/lib/hospitality/*`, `src/lib/control-room/*`)
- migrations outside the auth/security boundary

### Deliverables

- per-tenant SSO provider configuration (admin-managed)
- MFA enrollment for any user; per-tenant policy to *require* MFA for admins
- backup codes generation + display once
- "trust this device" with auditable scope

### Acceptance Criteria

- a tenant can configure their SSO provider via the security settings page; users land on the configured provider
- MFA enforcement, when enabled, blocks login until enrolled
- backup codes are single-use and audited

### Reject If

- the PR stores TOTP secrets unencrypted
- the PR allows MFA bypass via "remember me" cookies that don't expire
- the PR doesn't audit MFA enrollment / disable / backup-code use

### Required Tests

- SSO callback test: valid provider response → session; tampered response → rejected
- MFA test: enrolled user without code rejected; with valid code accepted
- backup code test: each code single-use; audit row per use
- enforcement test: tenant policy = MFA required → admin without MFA cannot reach admin routes

### Severity

🟡 **High** — enterprise deal blocker. Premium hospitality operators (especially anyone investor-adjacent) expect SSO. Without it, sales will lose deals.

### Cannot Open Until

PR 22 merges (role management is a prerequisite for "MFA required for admins").

---

## PR 24: Tenant Audit Log UI

### Goal

Tenant-facing view of all operator actions on engagements (not just config). PR 7.1's Activity History panel covers fleet config changes only; this PR surfaces *every* operator action — stage advances, document uploads, note adds, reassignments — with filtering, search, and export.

### Allowed Existing Files

- [src/lib/hospitality/operator-workspace/actions.ts](../src/lib/hospitality/operator-workspace/actions.ts) — read-only; consume existing audit emits
- `lifecycle_events` table (migration 071) — read-only

### Allowed New Files

- `src/app/dashboard/audit/*`
- `src/lib/hospitality/audit/{selectors,filters,export}.ts`
- `src/app/api/audit/{list,export}/route.ts`
- `src/components/dashboard/audit/*`

### Banned Files

- writers — this PR is read-only
- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*` — read-only

### Deliverables

- chronological audit feed across the tenant, paginated
- filters: by actor, by event type, by engagement, by date range, by audience
- search over event payload (event kind + diff snippets)
- export to CSV / JSON for compliance archives
- click-through from audit row to the affected engagement

### Acceptance Criteria

- an admin can answer "who advanced engagement X to stage Y on date Z" in under 30 seconds
- export includes: `event_id`, `actor_id`, `actor_email`, `tenant_id`, `engagement_id`, `event_kind`, `payload_diff`, `created_at`
- filters compose correctly (actor + date + engagement narrows progressively)
- non-admins see only events they actor'd or events on engagements they own

### Reject If

- the PR exposes other tenants' events (cross-tenant leak)
- the PR adds writes (audit is read-only)
- the PR runs heavy queries on the request path (must be paginated server-side)

### Required Tests

- selector test: cross-tenant events not returned
- filter test: each filter narrows correctly; combined filters intersect
- pagination test: stable ordering across pages
- permission test: non-admin sees only their actor'd events
- export test: CSV and JSON shapes match documented schema

### Severity

🟡 **High** — required for compliance, support, and trust.

### Cannot Open Until

PR 8 merges (audit emits from fleet-config writes need to be in `lifecycle_events`).

---

## PR 25: Job Queue Foundation

### Goal

Managed job queue replacing the ad-hoc workers (`worker:deal-room`, `worker:automation-events`). Queue handles delayed execution, retries with backoff, dead-letter handling, scheduled crons. PR 11's notifications, PR 8's audit emits, PR 27's document generation, and the projector all gain reliable async execution.

### Allowed Existing Files

- [src/workers/automation-events.ts](../src/workers/automation-events.ts) — migrate to queue
- [src/workers/deal-room-runtime.ts](../src/workers/deal-room-runtime.ts) — migrate to queue
- worker invocations across the codebase

### Allowed New Files

- `src/lib/queue/{client,types,wrappers}.ts`
- `src/jobs/*` — one file per job type
- queue provider configuration (Inngest, Trigger.dev, or BullMQ + Upstash Redis)

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*` — consume queue, don't define it
- application UI

### Deliverables

- typed job-enqueue API: `enqueue(jobName, payload, options)`
- retry with exponential backoff (default 3 retries)
- dead-letter queue with audit + alert
- cron support for scheduled jobs (e.g., reminder runner, restore drill)
- existing workers migrated to queue jobs

### Acceptance Criteria

- a job that throws is retried with exponential backoff; final failure goes to DLQ + Sentry alert
- jobs run in tenant-context (scoped DB client, RLS applies)
- enqueue is durable — process crash mid-enqueue doesn't lose the job
- cron jobs run within ±60s of scheduled time

### Reject If

- the PR uses in-memory queues (must be persistent / external)
- the PR runs jobs with elevated privileges that bypass tenant isolation
- the PR doesn't emit observability hooks for job lifecycle (queued / running / failed / dead-lettered)

### Required Tests

- retry test: failing job retries N times, then dead-letters
- tenant-context test: job runs with correct tenant scope; cross-tenant access rejected
- cron test: scheduled job fires within tolerance window
- crash test: process killed mid-enqueue does not drop the job (durable enqueue)

### Severity

🔴 **Critical** — pre-launch baseline. Every async feature (notifications, document generation, audit emits, projector) becomes fragile without it.

### Cannot Open Until

PR 13 merges (observability needed to trace job execution).

---

## PR 26: Search Index Foundation

### Goal

Real search infrastructure backing the global search bar and per-fleet search box. Postgres FTS for v1 (no new infra cost), with the indexer abstraction designed so a future swap to Typesense / Algolia is a configuration change.

### Allowed Existing Files

- engagement, document, note, lifecycle_record tables (read-only)

### Allowed New Files

- `supabase/migrations/{next}_search_indexes.sql` — Postgres FTS columns + GIN indexes
- `src/lib/search/{indexer,query,types}.ts`
- `src/app/api/search/route.ts`
- index-sync triggers (DB triggers or queue jobs depending on consistency needs)

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*` — search is orthogonal

### Deliverables

- searchable surfaces in v1: engagements (name, email, company), documents (filename, type), notes (body), tags
- index sync on writes via PR 25's job queue (eventual consistency, ~5s lag acceptable)
- ranked results with snippet highlights
- per-tenant + per-fleet scope on every query (cross-tenant leak impossible)

### Acceptance Criteria

- search returns results within 500ms p95 for fleets up to 5,000 records
- non-admin search returns only records the user is permitted to see
- adding a new engagement / document is searchable within 5s

### Reject If

- the PR runs `ILIKE '%query%'` against unindexed columns
- the PR allows cross-tenant search results
- the PR doesn't paginate results (all-records-in-one-response is rejected)
- the PR couples the search interface to a specific provider (must be swappable)

### Required Tests

- indexer test: write triggers index update via queue
- query test: cross-tenant results never returned
- permission test: non-admin search excludes restricted records
- performance test: query under 500ms p95 against a 5k-row fixture

### Severity

🟡 **High** — global search is in every reference design. Postgres `ILIKE` doesn't scale past a few hundred per tenant.

### Cannot Open Until

PR 25 merges (indexer uses the queue for sync).

---

## PR 27: Document Generation Pipeline

### Goal

Centralized document generation: generate → store → audit → serve via short-TTL signed URLs. Replaces ad-hoc per-route generation that's currently scattered (`pdf-parse`, `pptxgenjs`, `qrcode`, `unpdf` are deps but no centralized pipeline). Used by every audience-specific document type (PPM, management agreement, distribution statement, MSA, invoice).

### Allowed Existing Files

- existing per-route document code (consolidating, not extending)
- [supabase/storage/*](../supabase/) — engagement-files bucket

### Allowed New Files

- `src/lib/documents/{generator,storage,signing,audit}.ts`
- `src/jobs/document-generate.ts` (PR 25 queue job)
- `src/app/api/documents/{generate,download}/route.ts`
- per-document-type templates under `src/lib/documents/templates/*`

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*`
- application UI (consumed by the workspaces, not built here)

### Deliverables

- async generation via PR 25 queue job; tenant sees progress in PR 24's audit feed
- generated documents stored with `engagement_id`, `document_type`, `template_version`, `actor_id`, `generated_at`
- short-TTL (15 min) signed URLs for download; never long-lived public URLs
- audit emit on generation, download, and deletion
- replay protection: the same generation request twice in 60s returns the existing file

### Acceptance Criteria

- generation runs out-of-band; UI shows pending/done/failed states
- signed URLs expire after 15 minutes; expired URLs return 410
- every download produces an audit row with `actor_id`, `document_id`, `accessed_at`
- non-permitted users cannot generate or download documents for engagements they don't own

### Reject If

- the PR generates documents synchronously on the request path (slow + fragile)
- the PR uses long-lived public URLs
- the PR doesn't audit downloads
- the PR allows cross-tenant document access via guessable IDs

### Required Tests

- generation test: queue job produces expected document; failure dead-letters
- signed URL test: 15 minutes after issuance, URL returns 410
- audit test: download produces audit row
- replay test: duplicate generation request within 60s returns existing file
- permission test: cross-tenant document access rejected

### Severity

🟡 **High** — document integrity matters legally (signed agreements, financial reports).

### Cannot Open Until

PR 25 (queue) and PR 13 (observability) merge.

---

## PR 28: E-Signature Integration

### Goal

Real e-signature provider integration (DocuSign, Adobe Sign, or Yousign — pick one) for owner management agreements, investor commitment letters, corporate MSAs. Today's `I signed: true` boolean in JSONB is not legally adequate for B2B contracts.

### Allowed Existing Files

- [src/lib/composio/client.ts](../src/lib/composio/client.ts) — Composio is the natural integration surface
- [src/app/api/webhooks/composio/route.ts](../src/app/api/webhooks/composio/route.ts) — webhook ingestion (extend with signature provider events)

### Allowed New Files

- `src/lib/signatures/{client,types,events}.ts`
- `src/app/api/signatures/{request,callback,status}/route.ts`
- `src/app/api/webhooks/signatures/route.ts` — provider webhook
- `supabase/migrations/{next}_signature_envelopes.sql`

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*` — read-only consumers
- the e-signature event becomes a stage gate via PR 7.1's existing `gate_requirements` infrastructure; do not build a parallel gate model

### Deliverables

- `signature_envelopes` table linking engagement → envelope_id → signer(s) → status (`pending | sent | viewed | signed | declined | expired`)
- generate signing request via PR 27's document pipeline (the document is what gets signed)
- webhook ingestion verifying provider signature + replaying status updates into `lifecycle_events`
- "view envelope" affordance in the operator workspace
- gate proof: a stage that requires "signed [doc]" reads from this table, not from a hand-toggled boolean

### Acceptance Criteria

- a generated agreement can be sent for signature; signer receives provider email
- webhook callback updates envelope status; status visible in operator workspace within 60s
- a stage gated on "agreement signed" is satisfied automatically on webhook receipt
- envelope status is auditable per PR 24's audit log

### Reject If

- the PR stores envelope state only in JSONB without provider audit linkage
- the PR doesn't verify webhook signatures (replay attack surface)
- the PR makes the "signed" status a hand-toggled boolean
- the PR couples to one provider without an abstraction (vendor lock-in)

### Required Tests

- webhook test: signed callback flips envelope status; unsigned callback rejected
- signature verification test: invalid HMAC rejected
- gate-integration test: signed envelope satisfies the corresponding fleet gate requirement
- replay test: same callback twice doesn't double-fire downstream events

### Severity

🟡 **High** — legally adequate signatures are non-negotiable for owner / investor contracts.

### Cannot Open Until

PR 25 (queue), PR 27 (document pipeline) merge.

---

## PR 29: Customer Portal i18n

### Goal

Multi-language support for the customer portal. Spanish + English at launch (Spain-focused operator ICP); French + Portuguese soon. Localized fleet-scope content keys so per-tenant copy can be authored in multiple languages.

### Allowed Existing Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx) — extends with `t()` calls
- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx) — locale-aware rendering
- [src/lib/hospitality/scope/types.ts](../src/lib/hospitality/scope/types.ts) — extends `LayeredValue<T>` shape for localized strings

### Allowed New Files

- `src/lib/i18n/{config,client,server}.ts`
- `src/locales/{en,es}/*.json` — static UI strings
- locale switching middleware
- migration to extend fleet-scope content keys with `Record<Locale, string>` shape

### Banned Files

- `src/lib/hospitality/scope/resolver.ts` — locale resolution happens above the cascade, not inside it
- `src/lib/hospitality/lifecycles/*`, `projector/*`

### Deliverables

- locale detection: URL path (`/es/portal/...`) > user preference > tenant default > `en`
- per-fleet content keys (`stage_label`, `stage_guidance`, `next_steps`) become `Record<Locale, string>`; configure mode (PR 7.1) gains a language toggle
- static UI strings extracted to `src/locales/{locale}/*.json` with type-safe keys
- fallback: missing translation → tenant default → `en` (with audit-grade warning logged once per missing key)

### Acceptance Criteria

- a customer with Spanish locale lands on `/es/portal/[slug]` and sees ES content
- tenant admin can enter Spanish copy in configure mode; Spanish customers see it; English customers see the English version
- missing translations fall back gracefully without breaking the page
- locale switching preserves the engagement context (no redirect to `/`)

### Reject If

- the PR hardcodes English strings in JSX without `t()` extraction
- the PR forces tenants to author every string in every locale (must support partial localization with fallback)
- the PR couples to a specific i18n library without a thin wrapper (must be swappable)
- the PR breaks the cascade contract — the localized value is still a `LayeredValue<Record<Locale, string>>`, not a parallel localization-only cascade

### Required Tests

- routing test: `/es/portal/...` resolves and renders Spanish content
- fallback test: missing Spanish translation falls back to tenant default, then English
- configure mode test: tenant can save Spanish copy; resolver returns it for Spanish customers
- accessibility test: `lang` attribute on `<html>` matches active locale

### Severity

🟡 **High** — Spain-based ICP requires Spanish minimum.

### Cannot Open Until

PR 7.1 (configure mode) and PR 8 (fleet storage) merge.

---

## PR 30: Billing / Subscription Infrastructure

### Goal

Stripe-based billing. Per-tenant subscription state mirrored locally. Usage tracking for usage-priced tiers. Dunning on payment failure with grace period. Without this you literally cannot charge customers.

### Allowed Existing Files

- [src/middleware.ts](../src/middleware.ts) — subscription gating
- [src/lib/auth/requireAuth.ts](../src/lib/auth/requireAuth.ts) — tenant identity for billing context
- existing tenant tables — extended with subscription state

### Allowed New Files

- `supabase/migrations/{next}_billing_subscriptions.sql`
- `src/lib/billing/{stripe,subscriptions,usage,webhook}.ts`
- `src/app/api/billing/{checkout,portal,webhook}/route.ts`
- `src/app/dashboard/billing/*`
- `src/jobs/billing-{daily-usage-rollup,dunning-reminder}.ts`

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*`
- application UI beyond billing settings

### Deliverables

- Stripe Checkout for new subscriptions
- Stripe Customer Portal for plan changes / payment-method updates
- Webhook handlers for subscription events (created, updated, payment_failed, payment_succeeded, canceled)
- Per-tenant `subscription_status` mirrored from Stripe (don't query Stripe on every request)
- Plan-gated feature flags (integrates with PR 19)
- Daily usage rollup job (engagements created, documents generated, etc.) for usage-priced tiers
- Dunning sequence on payment failure: emails at day 1, day 3, day 7; access suspension at day 14
- Grace period before hard suspension; admin can extend manually via PR 31

### Acceptance Criteria

- a new tenant signs up via Stripe Checkout; webhook creates the local subscription record within 5s
- failed payment triggers dunning sequence; grace period before suspension
- usage rollup runs daily and is queryable for billing-tier enforcement
- access termination is reversible (resume payment → resume access without manual intervention)
- subscription state is queryable locally without hitting Stripe

### Reject If

- the billing webhook accepts unsigned events (Stripe HMAC verification required)
- subscription state is stored only in Stripe (must mirror locally for queries)
- access termination is hard cutover with no grace period
- usage tracking happens on the request hot path (must be precomputed via PR 25 queue)
- the PR couples to one provider without an abstraction layer (`src/lib/billing/provider.ts` interface, Stripe as the first impl)

### Required Tests

- webhook signature verification: invalid HMAC rejected
- subscription state sync: Stripe events update local mirror correctly
- dunning test: payment failure triggers email sequence + grace period
- usage rollup test: daily job aggregates correctly across tenants
- suspension/restoration test: payment recovery restores access without manual intervention

### Severity

🔴 **Critical** — without this, you can't charge customers.

### Cannot Open Until

PR 25 (queue) merges. Stripe webhooks + dunning need durable async handling. PR 13 (observability) should be in to trace billing failures.

---

## PR 31: Internal Admin Tools

### Goal

Employee-only surface (separate from tenant dashboard) for tenant impersonation, user lookup, manual subscription override, force-MFA-reset, and per-tenant kill switch. Without this, every support request requires SQL.

### Allowed Existing Files

- [src/middleware.ts](../src/middleware.ts) — admin role gate
- [src/lib/auth/requireAuth.ts](../src/lib/auth/requireAuth.ts)

### Allowed New Files

- `src/app/admin/*` — separate route tree; employee SSO required
- `src/lib/admin/{impersonation,user-lookup,kill-switch,subscription-override}.ts`
- `src/app/api/admin/*/route.ts`
- `supabase/migrations/{next}_admin_audit_log.sql` — separate from tenant audit log

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*`
- `src/components/dashboard/*` — employee admin is its own tree, not a tenant-facing dashboard

### Deliverables

- Employee SSO (different identity domain from tenant SSO in PR 23) — Google Workspace / Okta for the company
- Tenant impersonation: employee can act-as a tenant admin with strong audit + automatic tenant-side notification (banner + email)
- User lookup by email / engagement ID / tenant ID
- Manual subscription override (extend trial, comp month, force downgrade) — writes to PR 30's billing tables
- Force MFA reset (admin-mediated; rare; audited)
- Per-tenant feature flag override (works with PR 19)
- Per-tenant kill switch — suspend / unsuspend without code deploy
- Admin audit log separate from tenant audit log; never visible to tenants

### Acceptance Criteria

- employee logs in via company SSO; tenant SSO does not grant employee access
- impersonation produces a visible banner in the impersonated tenant's UI within 5s and an email to the tenant admin
- every admin action emits a row in the admin audit log
- impersonation tokens have a 1h expiry; expiring mid-session forces re-auth
- kill switch is reversible without redeploy

### Reject If

- a non-employee can reach `/admin` (route guard must check employee-domain identity)
- impersonation lacks tenant-side notification
- admin audit log is the same table as tenant audit log
- impersonation tokens are long-lived
- subscription override bypasses Stripe (must update both local mirror and Stripe)

### Required Tests

- access control: tenant user cannot reach `/admin` even with role manipulation
- impersonation test: emit banner + email within 5s; token expires at 1h
- audit test: every admin action produces a row in the admin audit log
- kill switch test: suspended tenant cannot access dashboard; restoration works without redeploy
- subscription override test: local mirror and Stripe both reflect the change

### Severity

🔴 **Critical** — pre-launch baseline. The first support issue without this is unbearable.

### Cannot Open Until

PR 22 (tenant teams — for the role model) and PR 23 (enterprise auth — for employee SSO) merge.

---

## PR 32: Customer Support Surface

### Goal

In-app help center, ticket creation, integration with a help desk (Intercom / Plain / Zendesk). Tenant-facing status indicator pulling from operator-side observability.

### Allowed Existing Files

- [src/components/dashboard/*](../src/components/dashboard/) — help affordances added at the layout level
- [src/middleware.ts](../src/middleware.ts) — auth context for ticket attachment

### Allowed New Files

- `src/lib/support/{client,ticket-creation,help-center}.ts`
- `src/components/dashboard/help-center/*`
- `src/app/api/support/route.ts`
- `src/app/dashboard/help/*`

### Banned Files

- writers in any product code path
- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*`

### Deliverables

- embedded help-center widget (Intercom / Plain / Crisp — pick one)
- "Submit a ticket" affordance with auto-attached context: `tenant_id`, current route, recent error correlation IDs from PR 13
- status indicator pulling from a status page or internal availability metric
- markdown-driven help-content surface for self-serve

### Acceptance Criteria

- ticket submission attaches tenant + correlation context automatically
- help center reachable from every authenticated route via a consistent affordance (header button or floating widget)
- status indicator updates within 60s of an upstream incident

### Reject If

- the PR sends PII to the support tool without redaction
- the PR doesn't attach correlation IDs (support has no way to debug)
- the PR makes help content tenant-specific without a clear authoring surface (use the markdown system)

### Required Tests

- correlation ID attachment: ticket payload includes recent request IDs
- redaction: PII fields scrubbed before sending to the support provider
- isolation: a ticket from tenant A is never visible to tenant B

### Severity

🟡 **High** — operational blocker. Without this, every support email is a from-scratch debug.

### Cannot Open Until

PR 13 (observability — for correlation IDs) merges.

---

## PR 33: Tenant Data Export at Termination

### Goal

When a tenant cancels, they receive a complete archive of their data in a documented format within 30 days. Different from PR 16's per-subject GDPR export — this is whole-tenant: all engagements, documents, audit trail, configuration history, media files.

### Allowed Existing Files

- `src/lib/privacy/*` (from PR 16) — extends with tenant-level export
- existing engagement / document / audit tables (read-only)

### Allowed New Files

- `src/lib/privacy/tenant-export.ts`
- `src/jobs/tenant-export.ts` (PR 25 queue job)
- `src/app/api/privacy/tenant-export/route.ts`
- `src/app/dashboard/billing/export/*` — tenant-facing trigger

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*` — read-only
- writers — this PR is read-only on the application side

### Deliverables

- tenant admin can request a full export from billing settings
- export job (queue-driven) produces a multi-gigabyte archive: engagements (JSON), documents (actual file contents in archive), audit log (CSV + JSON), config snapshots (JSON), media files
- archive delivered via signed URL (24h TTL) emailed to admin
- documented retention: tenant data deleted 30 days after cancellation unless legally required to retain (financial records — see PR 16 retention policy)

### Acceptance Criteria

- export completes within 24h for fleets up to 10k engagements
- archive structure documented in tenant-facing docs
- non-admins cannot trigger export
- failed export retries with backoff via PR 25 queue; final failure dead-letters and alerts engineering
- scheduled deletion job removes archived tenant data after the retention window

### Reject If

- export runs synchronously on the request path
- archive includes other tenants' data (cross-tenant leak in the export — career-ending bug)
- archive lacks document file contents (signed URLs in the archive don't survive cancellation)
- retention deletion happens without explicit confirmation from billing state (must verify the tenant is actually canceled)

### Required Tests

- export shape test: archive contains all expected paths
- isolation test: archive includes only the requesting tenant's data
- permission test: non-admin cannot trigger export
- retention test: scheduled deletion job removes archived data after 30 days
- failure test: failed export dead-letters and alerts

### Severity

🟡 **High** — required for cancellation flow. Without it, "my contract is up; give me my data" is a migration nightmare.

### Cannot Open Until

PR 16 (GDPR primitives) and PR 25 (queue) merge.

---

## PR 34: PMS Integration (Hostaway First)

### Goal

First PMS (Property Management System) integration. Premium hospitality operators use Hostaway / Guesty / Mews as their system of record. Without integration, this product duplicates data they're already maintaining. Pick **Hostaway first** based on EU operator distribution; subsequent PMS integrations are sales-driven.

### Allowed Existing Files

- [src/lib/composio/client.ts](../src/lib/composio/client.ts) — natural integration surface
- [src/app/api/webhooks/composio/route.ts](../src/app/api/webhooks/composio/route.ts) — extend with PMS webhook handlers
- existing engagement / property / lifecycle code (read-only consumer)

### Allowed New Files

- `supabase/migrations/{next}_pms_integrations.sql`
- `src/lib/pms/{client,sync,reconciliation,types}.ts`
- `src/lib/pms/providers/hostaway.ts` (provider-specific adapter; future: `guesty.ts`, `mews.ts`)
- `src/app/api/webhooks/pms/route.ts`
- `src/app/api/integrations/pms/route.ts` — tenant connect/disconnect
- `src/jobs/pms-{sync,reconciliation}.ts` (PR 25 queue)
- `src/app/dashboard/integrations/pms/*`

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*` — read-only consumers
- application UI beyond integration settings

### Deliverables

- `pms_connections` table per tenant: provider, encrypted credentials, last_synced, status
- Hostaway adapter: sync properties, bookings, owner contact data (read-only direction in v1)
- Webhook ingestion verifying provider HMAC signature
- Conflict resolution policy: PMS is source of truth for property/booking; CoArray augments with relationship data (notes, lifecycle stage, audit trail)
- Reconciliation job (nightly): diff between PMS and CoArray; mismatches surfaced in PR 31's admin tools
- Provider abstraction so PR 34's Hostaway implementation is the first of N providers, not the only one

### Acceptance Criteria

- tenant connects Hostaway via OAuth; properties appear in CoArray within 5 minutes
- bookings created in Hostaway create or update engagements in CoArray
- credentials stored encrypted with per-tenant key (never plain text in DB)
- bidirectional sync (CoArray → PMS) is **not** in v1; this is read-only direction
- reconciliation job catches drift; admin tools surface mismatches

### Reject If

- the PR stores PMS credentials in plain text
- the PR couples to Hostaway specifically without a provider abstraction (must be swappable)
- the PR pushes data back to PMS in v1 (read-only direction; bidirectional sync is a separate PR)
- the PR doesn't reconcile (silent drift between PMS and CoArray is a data-integrity nightmare)
- the PR allows cross-tenant PMS data visibility

### Required Tests

- credential encryption test: stored credentials are not readable from DB without per-tenant key
- webhook signature verification test: invalid HMAC rejected
- sync test: properties from Hostaway appear as CoArray records within 5 minutes
- isolation test: cross-tenant PMS data never visible
- reconciliation test: drift detected and surfaced in admin tools

### Severity

🟡 **High** — feature gap that will be felt in week one of any premium hospitality customer.

### Cannot Open Until

PR 25 (queue), PR 15 (webhook security) merge. PR 13 (observability) should be in to trace sync failures.

---

## PR 35: Outbound Webhook API for Tenants

### Goal

Let tenants subscribe to engagement events and receive HMAC-signed HTTPS callbacks. Lets them build their own automations (Zapier, n8n, custom internal tools). B2B SaaS table-stakes.

### Allowed Existing Files

- existing engagement / lifecycle event tables (read-only consumer)
- [src/lib/security/webhook-signatures.ts](../src/lib/security/) (from PR 15) — reuse signing logic

### Allowed New Files

- `supabase/migrations/{next}_tenant_webhooks.sql`
- `src/lib/webhooks/{registry,delivery,signing}.ts`
- `src/jobs/webhook-delivery.ts` (PR 25 queue)
- `src/app/api/webhooks/tenant/route.ts` — CRUD endpoints
- `src/app/dashboard/integrations/webhooks/*`

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*` — emit events only; do not consume webhooks
- application UI beyond webhook settings

### Deliverables

- `tenant_webhooks` table: tenant_id, url, secret, event_subscriptions (jsonb), is_active
- outbound delivery via PR 25 queue with retries + exponential backoff + dead-letter
- per-event-type subscriptions (`engagement.advanced`, `document.uploaded`, `audit.config_changed`, etc.)
- HMAC signing on every payload (tenant verifies via documented signing scheme)
- tenant UI to register / test / disable webhooks
- delivery history visible to tenant for debugging

### Acceptance Criteria

- registered webhook URL receives event within 60s of trigger
- retries on 5xx and 4xx (excluding 410 Gone) with exponential backoff
- HMAC signature verifiable per documented spec
- failed deliveries dead-letter after N retries and alert tenant via email
- delivery history queryable by tenant admin

### Reject If

- the PR sends webhooks without HMAC signing
- the PR retries indefinitely without dead-lettering
- the PR doesn't expose delivery history to tenants
- a tenant can subscribe to events on engagements they don't own (cross-tenant leak)

### Required Tests

- signature test: HMAC verifiable; invalid signatures rejected on receiver simulation
- retry test: 5xx triggers retry with exponential backoff
- dead-letter test: persistent failure dead-letters and alerts
- isolation test: only events for the subscribing tenant are delivered

### Severity

🟢 **Medium** — table-stakes for B2B SaaS but not a launch blocker.

### Cannot Open Until

PR 25 (queue) and PR 15 (webhook security primitives — to reuse signing logic) merge.

---

## PR 36: Email Deliverability Hardening

### Goal

Beyond the Resend dependency: SPF / DKIM / DMARC properly set up, suppression list management, bounce handling, reputation monitoring. Without this, sending reputation degrades and emails stop landing.

### Allowed Existing Files

- existing Resend client wrapper (if any)
- [src/middleware.ts](../src/middleware.ts) — webhook auth

### Allowed New Files

- `supabase/migrations/{next}_email_suppressions_and_events.sql`
- `src/lib/email/{client,suppression,bounces,reputation}.ts`
- `src/app/api/webhooks/resend/route.ts` — Resend delivery webhooks
- `src/jobs/email-reputation-check.ts` (scheduled, PR 25 queue)
- `src/app/dashboard/integrations/email/*` — suppression list view

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*` — read-only consumers

### Deliverables

- `email_suppressions` table: bounced/complained addresses, never email again (with reason + suppressed_at)
- bounce + complaint webhook ingestion verifying Resend HMAC
- per-tenant sending domain support (SPF/DKIM authored via Resend Domains API)
- daily reputation monitoring job (delivery rate, bounce rate, spam complaints)
- suppression list visible to tenant admin with audit trail on additions/removals
- bounce categorization: hard (permanent suppression), soft (retry up to N times then suppress), spam complaint (permanent + alert)

### Acceptance Criteria

- bouncing addresses are auto-suppressed within 5 minutes of webhook receipt
- tenant admin can view + remove from suppression list (with audit row per change)
- reputation drop triggers an alert to engineering via PR 13 observability
- DMARC records published; SPF passes for sending domains
- send attempts to suppressed addresses abort before hitting Resend (cost + reputation)

### Reject If

- the PR doesn't suppress hard bounces (will damage sending reputation)
- the PR allows tenant to bypass suppression for a hard-bounced address without justification + audit
- the PR sends to addresses on the suppression list (must short-circuit before provider call)
- the PR doesn't verify Resend webhook signatures

### Required Tests

- suppression test: hard bounce adds to list; subsequent send aborts before provider call
- webhook signature test: invalid HMAC rejected
- reputation test: simulated reputation drop triggers alert
- audit test: suppression-list changes produce audit rows

### Severity

🟡 **High** — without this, sending reputation degrades and customer-facing emails stop landing.

### Cannot Open Until

PR 25 (queue) and PR 15 (webhook security) merge.

---

## PR 37: Investor KYC + Sanctions Screening

### Goal

Reg D / Reg S compliance for the investor audience: accreditation status tracking, identity verification (Persona / Onfido / SumSub), OFAC + EU sanctions screening with monthly rescreen.

### Allowed New Files

- `supabase/migrations/{next}_investor_kyc.sql`
- `src/lib/kyc/{client,verification,sanctions,types}.ts`
- `src/lib/kyc/providers/persona.ts` — provider abstraction; future: `onfido.ts`, `sumsub.ts`
- `src/app/api/kyc/{verify,callback,sanctions}/route.ts`
- `src/jobs/kyc-{poll,sanctions-rescreen}.ts`
- `src/app/dashboard/integrations/kyc/*`

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*`
- application UI beyond KYC settings + status display

### Deliverables

- `investor_verifications` table with status (`pending | verified | failed | expired`), accreditation tier, last_screened_at
- Persona-first OAuth verification flow with provider abstraction
- monthly OFAC + EU sanctions rescreen on existing verified investors
- gate enforcement: investor cannot advance past `commitment` stage without verified KYC (extends PR 4.8 lifecycle)
- audit emit on every verification + sanctions check (consumes PR 8 audit infra)

### Acceptance Criteria

- investor cannot reach `commitment` stage without verified KYC
- monthly rescreen flags newly-sanctioned individuals and pauses their access
- non-admin operators cannot bypass the KYC gate
- audit log retains verification provenance for 7y (consumes PR 16 retention policy)

### Reject If

- the PR allows investor lifecycle advancement past `commitment` without KYC
- the PR stores raw verification payloads (must reference provider record only — PII minimization)
- the PR lacks sanctions rescreen on existing investors
- the PR couples to one provider without an abstraction layer

### Required Tests

- gate test: unverified investor cannot advance past `commitment` stage
- sanctions test: simulated OFAC match flags + suspends investor
- permission test: only admins can override KYC status (with audit row)
- provider abstraction test: swapping Persona for Onfido is a configuration change

### Severity

🟡 **High** — launch blocker for investor-audience customers; non-blocking for owner-only or corporate-only ICP.

### Cannot Open Until

PR 25 (queue), PR 4.8 (lifecycles).

---

## PR 38: Multi-currency / VAT / Tax

### Goal

Currency code on every monetary field; FX conversion at point-in-time, not write-time; per-jurisdiction tax engine (VAT for EU, sales tax for US, GST for AU/CA); tax-aware invoice generation through PR 27's pipeline.

### Allowed Existing Files

- existing financial fields scattered across JSONB payloads — migrated to typed `Money`
- billing migrations from PR 30

### Allowed New Files

- `supabase/migrations/{next}_multi_currency_tax.sql` — adds currency codes + FX snapshot tables
- `src/lib/money/{currency,fx,tax,jurisdiction}.ts`
- `src/lib/money/providers/{open-exchange-rates,taxjar}.ts`
- `src/jobs/fx-rate-snapshot.ts` (PR 25 queue)

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*`

### Deliverables

- typed `Money = { amount: number; currency: ISO4217 }` enforced everywhere; bare numbers fail compile
- daily FX-rate snapshots for audit-time conversion (Open Exchange Rates or ECB)
- per-jurisdiction tax engine via TaxJar / Avalara abstraction
- tax-aware invoice templates extending PR 27's document pipeline
- migration to upgrade existing money fields with currency code (default operator's home currency)

### Acceptance Criteria

- every monetary field has a currency code in DB and TypeScript
- FX conversion uses point-in-time rate from snapshot, never current
- VAT computed correctly for EU B2B (reverse charge), B2C (operator's rate), B2C cross-border (destination rate per OSS rules)
- US sales tax computed via TaxJar / Avalara
- migration audit: every field upgraded leaves an audit row

### Reject If

- the PR keeps any bare-number money fields
- the PR does FX at write time (must store original currency + convert at read with snapshot rate)
- the PR hardcodes tax rates (must come from provider)
- the PR doesn't surface currency in invoices, payouts, or ledger entries

### Required Tests

- type test: bare-number money fields fail compile
- FX test: snapshot rate used for historical conversion; current rate never used for past records
- VAT test: EU B2B / B2C / cross-border scenarios all correct
- migration test: existing fields default to operator's home currency with audit row per upgrade

### Severity

🟡 **High** — launch blocker for first non-domicile-jurisdiction customer.

### Cannot Open Until

PR 30 (billing infrastructure) merges. PR 27 (documents) needed for tax-aware invoices.

---

## PR 39: Payouts Infrastructure

### Goal

Distribute revenue to property owners (or commitments to investors) via ACH / SEPA / wire. Stripe Connect or equivalent. Audit-grade double-entry ledger. Nightly reconciliation against provider reports.

### Allowed New Files

- `supabase/migrations/{next}_payouts_and_ledger.sql`
- `src/lib/payouts/{stripe-connect,reconciliation,ledger,types}.ts`
- `src/app/api/payouts/{schedule,execute,status,callback}/route.ts`
- `src/jobs/payouts-{schedule,execute,reconciliation}.ts`
- `src/app/dashboard/payouts/*`

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*`

### Deliverables

- Stripe Connect onboarding for owners receiving distributions
- payout scheduling: monthly default cadence with per-fleet override
- **double-entry ledger** with immutable rows; corrections via offsetting entries, never modifications
- reconciliation job nightly: flag mismatches between expected and actual provider state
- payout statements as documents in PR 27's pipeline (signed URL delivery)
- failed payouts: dunning + retry with exponential backoff

### Acceptance Criteria

- owner connects bank via Stripe Connect; status visible to operator
- payout statements generated automatically on schedule
- ledger is balanced after every transaction (debits = credits)
- reconciliation job flags drift > $0.01 between ledger and provider state
- failed payouts retry; persistent failure dead-letters and alerts

### Reject If

- the PR uses a single-entry ledger
- the PR allows ledger entries to be modified or deleted
- the PR doesn't reconcile against provider reports
- the PR lacks audit trail for every payout
- the PR couples to Stripe Connect specifically without a provider abstraction

### Required Tests

- ledger test: double-entry balanced after every transaction
- reconciliation test: simulated provider drift flagged
- failure test: failed payout retries with backoff; dead-letters after N
- audit test: every payout produces an audit row
- immutability test: attempting to UPDATE a ledger row is rejected

### Severity

🟡 **High** — depends on product motion. If owner distributions flow through CoArray, launch blocker. If owners get paid direct from PMS, defer.

### Cannot Open Until

PR 25 (queue), PR 30 (billing), PR 38 (multi-currency).

---

## PR 40: Tax Form Generation (1099 / W-9 / W-8 + EU Equivalents)

### Goal

Annual tax form generation for US contractors and owners (1099-MISC / 1099-NEC / W-9 collection / W-8BEN for non-US owners); EU equivalents per jurisdiction. IRS e-filing via Track1099 or equivalent.

### Allowed New Files

- `supabase/migrations/{next}_tax_forms.sql`
- `src/lib/tax-forms/{us-1099,us-w9,us-w8,eu-equivalents}.ts`
- `src/lib/tax-forms/providers/track1099.ts`
- `src/jobs/annual-tax-form-{generate,file}.ts`
- `src/app/dashboard/tax-forms/*`

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*`

### Deliverables

- W-9 / W-8 collection at owner onboarding (gating first payout)
- annual 1099 generation per US owner above threshold ($600 / $5000 depending on form)
- delivery via PR 27 documents pipeline + e-delivery consent (1099 e-delivery requires opt-in)
- IRS e-filing via Track1099 (or third-party)
- EU equivalents triggered by jurisdiction (e.g., Spain: Modelo 184; France: DAS-2)

### Acceptance Criteria

- W-9 collected before first payout to US owner
- 1099 generated by Jan 31 deadline
- recipient receives form via portal + email (with e-delivery consent on file)
- IRS / authority receives filing per deadline

### Reject If

- the PR allows payouts without W-9/W-8 on file (US recipients)
- the PR generates forms with stale TINs (must validate against IRS TIN-matching)
- the PR doesn't audit form generation + delivery + filing
- the PR e-files without opt-in consent

### Required Tests

- gate test: payout to US owner without W-9 rejected
- form test: 1099 generated correctly for sample data
- e-delivery test: form delivered when consent on file; mailed when not
- audit test: every form generation + delivery + filing produces audit rows

### Severity

🟡 **High** — annual deadline; non-compliance triggers IRS penalties.

### Cannot Open Until

PR 27 (documents), PR 39 (payouts).

---

## PR 41: AI Safety + Cost Controls

### Goal

Centralize AI client (replacing direct Anthropic / OpenAI calls scattered through the codebase). Prompt-injection defenses on tenant input. Per-tenant LLM rate limits and cost ceilings. Audit log of every LLM interaction. Per-tenant opt-out.

### Allowed Existing Files

- existing files importing `@anthropic-ai/sdk` or `openai` — refactored to use centralized client

### Allowed New Files

- `src/lib/ai/{client,guardrails,cost-tracker,audit,types}.ts`
- `supabase/migrations/{next}_ai_interactions.sql`
- `src/jobs/ai-cost-rollup.ts`

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*`
- direct LLM SDK imports outside the centralized client (lint rule should enforce after this PR)

### Deliverables

- centralized AI client wrapping Anthropic + OpenAI; provider-agnostic interface
- prompt-injection sanitization: system-prompt isolation; tenant input never overrides system instructions
- per-tenant LLM cost ceiling with monthly budget; soft alert at 80%, hard cutoff at 100%
- per-interaction audit row: `tenant_id`, `model`, `tokens_in`, `tokens_out`, `cost_usd`, `purpose`
- per-tenant `ai_features_enabled` flag for jurisdictional / regulatory opt-out

### Acceptance Criteria

- tenant input cannot inject system-level instructions (red-team test passes)
- monthly cost ceiling enforced; soft alert at 80%, hard cutoff at 100%
- every LLM call audited; cross-tenant audit access rejected
- opt-out tenants get no LLM calls made for their data
- centralized client is the only path; direct SDK imports caught by lint

### Reject If

- the PR makes LLM calls outside the centralized client
- the PR allows tenant input to override system prompts
- the PR has no cost ceiling or alerting
- the PR doesn't audit every LLM interaction

### Required Tests

- injection test: malicious tenant input doesn't escape system prompt
- cost ceiling test: monthly budget enforced; soft alert + hard cutoff
- audit test: every LLM call produces a row
- opt-out test: opted-out tenant gets zero calls
- lint test: direct SDK import flagged

### Severity

🔴 **Critical** — exposure exists today. Anthropic + OpenAI deps are live; tenant input flows somewhere.

### Cannot Open Until

PR 13 (observability) merges.

---

## PR 42: GDPR Article 22 Compliance (Automated Decisions)

### Goal

If AI features make decisions affecting customers (qualification scoring, automatic stage advancement, generated documents), Article 22 requires disclosure + human-in-the-loop. Build the registry, the disclosure UI, and the right-to-human-review workflow.

### Allowed New Files

- `src/lib/privacy/automated-decisions.ts`
- `src/app/dashboard/automated-decisions/*` — tenant-facing registry
- `src/app/(public)/portal/[slug]/data-rights/*` — customer-facing disclosure + review request
- `src/app/api/automated-decisions/{review-request,review}/route.ts`

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*`

### Deliverables

- registry of automated decisions in the system (qualification scoring, auto-advance, AI-generated documents, etc.)
- per-tenant flag to require human review on each category
- customer-facing disclosure in privacy policy + portal
- right-to-human-review workflow: customer requests review; operator must address within statutory window (30 days EU)

### Acceptance Criteria

- every automated decision has a registered category and disclosure
- customer can request human review of any automated decision affecting them
- tenant admin can disable automated decisions per category for their fleet
- review requests audited; statutory deadline tracked

### Reject If

- the PR ships an automated decision without a registry entry
- the PR lacks customer-facing disclosure
- the PR doesn't track review requests against statutory deadlines

### Severity

🟡 **High** — depends on whether the product makes automated decisions affecting customers. EU launch blocker if yes.

### Cannot Open Until

PR 16 (GDPR primitives), PR 41 (AI safety registry).

---

## PR 43: Content Moderation

### Goal

Basic content moderation on operator notes, customer messages, document filenames. Especially needed when customer-authored content gets surfaced back to operators (or to other customers in any aggregated view).

### Allowed New Files

- `src/lib/moderation/{client,filters,reports}.ts`
- `src/lib/moderation/providers/{openai-moderation,perspective}.ts`
- `src/jobs/moderation-rescan.ts`
- `src/app/api/moderation/{review,report}/route.ts`
- `src/app/dashboard/moderation/*` — admin review queue

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*`

### Deliverables

- moderation API call on user-authored text at write time (OpenAI Moderation, Perspective, or self-hosted classifier)
- flagged content held for review (not displayed) — explicit "pending review" state
- tenant admin review queue with approve / reject affordances
- "report" affordance for operators / customers to flag missed content
- audit emit on every moderation decision
- async rescan job for legacy content via PR 25 queue

### Acceptance Criteria

- abusive content detected at write time enters pending-review state
- false positives reviewable + approvable by admin
- reported content goes to review queue
- moderation runs synchronously on write but caches results to avoid duplicate calls

### Severity

🟡 **High** — content liability risk if customer-authored text is surfaced to other parties.

### Cannot Open Until

PR 25 (queue) for async rescan.

---

## PR 44: Audit Log Immutability

### Goal

`lifecycle_events` and other audit tables become **append-only at the DB level**. Insert-only RLS, no UPDATE / DELETE privilege. Daily archive to S3 Object Lock for 7-year legal retention. Cryptographic chain over audit rows for tamper detection.

### Allowed Existing Files

- [supabase/migrations/071_lifecycle_events.sql](../supabase/migrations/071_lifecycle_events.sql) — referenced
- existing audit tables across the codebase

### Allowed New Files

- `supabase/migrations/{next}_audit_immutability.sql` — RLS + privilege revocations + chain column
- `src/lib/audit/{archival,verification,chain}.ts`
- `src/jobs/audit-{archive,verify-chain}.ts`
- `infrastructure/s3/object-lock-policy.json`

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*`

### Deliverables

- audit tables: insert-only RLS; UPDATE / DELETE privileges revoked from all roles except a single `audit_admin` superuser role with break-glass-only use
- daily archive job ships audit rows to S3 with Object Lock (legal hold) for 7y
- cryptographic chain: each audit row's hash includes the prior row's hash; chain break detectable
- nightly verification job alerts on any chain break

### Acceptance Criteria

- attempt to UPDATE / DELETE an audit row from any application role is rejected by Postgres
- daily archive ships to immutable storage; archived rows match DB rows
- verification job runs nightly and alerts on any chain break
- break-glass admin actions on audit tables themselves emit a separate audit event in a different store

### Reject If

- the PR allows DELETE on audit rows from any application-accessible role
- the PR doesn't archive to immutable storage
- the PR doesn't verify chain integrity
- the PR uses application-level enforcement instead of DB-level (defeats the purpose)

### Required Tests

- DELETE rejection test: attempt as application role fails
- archive test: daily job ships rows correctly
- chain test: tampered row triggers verification alert
- break-glass test: superuser action emits separate audit event

### Severity

🔴 **Critical** — small change, big compliance posture upgrade. Block before any regulator-relevant audience signs.

### Cannot Open Until

None. Can run anytime after PR 8 (which created `lifecycle_events`).

---

## PR 45: Status Page

### Goal

Public-facing status page at `status.coarray.com` (or equivalent). Pulls real-time indicators from PR 13's observability layer. Operations workflow for posting incidents.

### Allowed New Files

- `src/app/(public)/status/*` (if self-hosted) OR external provider (Statuspage.io, BetterStack, Instatus)
- `src/lib/status/{indicators,incidents,subscribers}.ts`
- `src/app/api/status/route.ts`
- `src/jobs/status-availability-rollup.ts`

### Banned Files

- application code paths

### Deliverables

- status page with real-time indicators per major surface (portal, dashboard, webhooks, document generation)
- incident posting workflow for engineering on-call
- subscriber notifications via email + RSS
- 90-day historical uptime per surface

### Acceptance Criteria

- status page live at a public URL
- incident updates reach subscribers within 5 minutes of post
- indicators reflect actual availability within 60s of upstream change

### Severity

🟡 **High** — trust signal; one-day setup; immediate ROI on first incident.

### Cannot Open Until

PR 13 (observability — for the underlying availability signals).

---

## PR 46: Sandbox / Demo Tenant

### Goal

Realistic-data sandbox tenant for sales demos. Reset-able between demos. Detached from production data so prospects can't accidentally see real customers.

### Allowed New Files

- `scripts/seed-sandbox-tenant.ts`
- `src/lib/sandbox/{seed,reset,fixtures}.ts`
- `supabase/migrations/{next}_sandbox_tenant_marker.sql`
- `src/app/api/sandbox/reset/route.ts` (admin-only)

### Banned Files

- production code paths
- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*`

### Deliverables

- seed script generating ~50 realistic engagements across all four audiences (or three if cleaners cut)
- reset-able sandbox tenant that can be reseeded between demos in under 5 minutes
- isolated sandbox URL distinct from production tenant URLs
- demo-mode banner on every page when accessing sandbox tenant
- audit emits flagged with `is_sandbox: true` so they never pollute real metrics

### Acceptance Criteria

- sandbox tenant seeded with realistic data in under 5 minutes
- reset wipes sandbox data without affecting other tenants (isolation guarantee tested)
- demo-mode banner clearly visible
- one hour of demo doesn't exhaust realistic content

### Severity

🟡 **High** — sales-enablement blocker. Without a sandbox, every prospect demo risks exposing production data.

### Cannot Open Until

PR 4.8 (lifecycles), PR 8 (fleet storage), PR 22 (tenant teams) all merge.

---

## PR 47: Customer Migration Tooling

### Goal

Importing engagements from a CRM, owner agreements from a signature provider, properties from a PMS or spreadsheet. First customer comes with their own data; importing it manually burns engineering for 40 hours per customer.

### Allowed New Files

- `src/lib/migration/{csv-import,pms-import,crm-import,validation,types}.ts`
- `src/app/api/migration/{validate,execute,rollback}/route.ts`
- `src/jobs/migration-{validate,execute}.ts`
- `src/app/dashboard/onboarding/import/*`

### Banned Files

- `src/lib/hospitality/scope/*`, `lifecycles/*`, `projector/*`

### Deliverables

- CSV import for engagements + properties + contacts with column-mapping UI
- validation step: row-by-row validation with errors before commit
- dry-run mode to preview impact (count of rows, conflicts, generated IDs)
- transactional commit; full rollback on partial failure
- audit row per row imported
- progress feedback for long-running imports (1k+ rows)

### Acceptance Criteria

- importing 1k engagements completes within 5 minutes
- validation catches missing required fields, invalid formats, cross-tenant references
- dry-run preview is accurate (no surprises on commit)
- rollback on failure leaves no partial state in the DB
- progress bar reflects actual completion

### Reject If

- import runs synchronously on the request path (must be queue-driven)
- import allows cross-tenant references (must validate every FK against the requesting tenant)
- import lacks rollback
- import lacks audit trail

### Required Tests

- 1k-row import test: completes in < 5 minutes
- validation test: errors caught before commit
- isolation test: cross-tenant references rejected
- rollback test: failure leaves no partial state
- audit test: every imported row produces audit emit

### Severity

🟡 **High** — first-customer enabler. Without it, onboarding any customer with existing data is bespoke engineering rescue.

### Cannot Open Until

PR 25 (queue), PR 22 (tenant teams).

---

## PR 48: DDoS / WAF Layer

### Goal

Cloudflare (or equivalent) in front of Vercel for portal + webhook + public API routes. WAF rules block common attack patterns. Edge rate limiting complements PR 15's app-level limits. Bot detection on the customer portal.

### Allowed New Files

- `infrastructure/cloudflare/*` (Terraform or similar IaC)
- `docs/runbooks/ddos.md`
- `src/middleware.ts` — extended with edge-trust verification (only accept Cloudflare-routed requests on protected origins)

### Banned Files

- application code paths beyond the middleware extension

### Deliverables

- Cloudflare proxy in front of Vercel for portal + webhook + public API routes
- WAF rules for SQL injection, XSS, path traversal, common bot patterns
- edge rate limiting (complements PR 15's app-level limiting; defense in depth)
- bot detection on `/portal/[slug]` and signup pages
- runbook for handling active DDoS

### Acceptance Criteria

- public traffic routes through Cloudflare; direct-to-Vercel access requires verified header
- WAF blocks known attack patterns in test
- legitimate traffic isn't degraded (verified via synthetic monitoring)
- runbook documents who-pages-who during an attack

### Reject If

- direct-to-origin access bypasses Cloudflare for protected routes
- WAF rules are off (must be in production-blocking mode)
- bot detection is so aggressive it breaks legitimate users

### Required Tests

- WAF test: known attack patterns blocked
- direct-access test: bypass attempt rejected at origin
- legitimate-traffic test: synthetic checks pass at expected p95

### Severity

🔴 **Critical** — public attack surface; cheap insurance.

### Cannot Open Until

None.

---

## Senior Sign-Off Checklist Per PR

The reviewer must answer `yes` to all of these before merge:

1. Did the PR stay inside its allowed file set?
2. Did the PR avoid all banned files?
3. Did the PR narrow, preserve, or cleanly separate responsibilities?
4. Did the PR avoid `PrototypeRegistry*` reuse in live paths?
5. Did the PR avoid seeded or invented customer content?
6. Did the PR add the tests required for its step?
7. Can the next PR proceed without undoing this one?

If any answer is `no`, the PR should not merge.

## Hard Stop Conditions

Pause implementation and reopen the audit if any of these happen:

- the operator workspace cannot be built without adding logic to `CorporateBlockTree`
- `PortalControlsPanel` keeps growing because extracted selectors are insufficient
- the preview route needs another mode beyond `client | operator | controls`
- the live surface catalog cannot be expressed without prototype registry concepts
- document grouping cannot stay persisted and canonical

These are signals that the architecture is drifting again.

## Bottom Line

This sequence is intentionally strict.

The junior should not be allowed to "just move faster" by:

- adding operator mode into the client renderer
- reusing prototype registry semantics
- faking data until the backend catches up
- stretching `PortalControlsPanel` into a second application

Each PR should make the system simpler and more explicit than before.
