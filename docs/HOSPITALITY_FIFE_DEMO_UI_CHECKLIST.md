# Fife First-Stage UI Checklist — Strict PRs to Make Santiago's First Engagement Real

Status: Active — supersedes the prior "Demo" framing
Audience: Tech lead, senior reviewer, junior implementer
Last Updated: 2026-04-27

Related docs:
- [HOSPITALITY_SANTIAGO_V1_CHECKLIST.md](./HOSPITALITY_SANTIAGO_V1_CHECKLIST.md) — first-customer scope
- [HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md](./HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md) — full master sequence
- [HOSPITALITY_FIFE_FIRST_STAGE_SENIOR_REVIEW.md](./HOSPITALITY_FIFE_FIRST_STAGE_SENIOR_REVIEW.md) — review that produced this v2
- [tests/e2e/fife-run.spec.ts](../tests/e2e/fife-run.spec.ts) — end-to-end Fife journey harness

## Purpose

Santiago is going to **operate his business on this surface**. The first owner who fills the intake form is a real owner with a real management agreement, real money moving through Stripe, real legal exposure, and real expectations about availability and recovery.

This is not a demo. The success bar is **"if Santiago closes Fife, can he survive month two?"** — not "the slides flow." The earlier version of this checklist optimized for the wrong bar; this v2 corrects it.

Scope: every UI surface and supporting engine required for Santiago to run his first paying engagement end-to-end without engineering rescue. PRs not on this list are out of scope until v2 of the journey runs cleanly.

## Prerequisites — unmerged dependencies

The PRs below assume the following work is on `main` first. Any PR here that needs an unmerged prerequisite is gated until that prerequisite lands or a temporary admin path is explicitly carved out.

| Prereq | What it provides | Status |
|--------|------------------|--------|
| Master PR 1 | Preview-route mode cleanup (`client/operator/controls`) | unmerged — gates the operator-workspace surface that F4c/F4d/F4e/F5b/F6b/F6c/F7c/F7d compose into |
| Master PR 2 | Extracted operator selectors and actions | unmerged — gates F4c/F4d/F5b/F6b consuming clean contracts |
| Master PR 3 | `OperatorWorkspace.tsx` renderer | unmerged — gates every operator-workspace-targeted F-PR |
| PR 4.8 | Per-audience lifecycle modules (owner v1) | unmerged — gates F4a rule schema and F3a slot schema in the lifecycle definition |
| PR 7 | Fleet workspace operator UI | unmerged — gates F0c (without it, fleet config has no editor) |
| PR 7.1 | Configure mode for fleets | unmerged — gates F3a/F4a being editable, not just readable |
| PR 8 | Fleet override storage UI | unmerged — gates F4a fleet-level checkpoint customization |
| PR 28 | E-signature integration | unmerged — gates F6c "Send to Fife" + signed acknowledgement |
| PR 34 | PMS integration (Hostaway/Guesty) | unmerged — gates the booking lifecycle in F2c notifications |
| PR 38 | Multi-currency + tax foundations | merged — F6a + F7a/b/c consume it |
| PR 11 | Notifications & reminders engine | merged — F2c, F5b/c, F6c, F7b/c consume it |
| PR 25 | Job queue foundation | merged — F1a (thumbnails), F4b (checkpoint engine), F7b/c (Stripe webhook reconciliation) consume it |
| PR 44 | Audit log immutability | merged — every PR below writes through it |

**If a Foundation PR depends on an unmerged prereq**, the implementer must either (a) wait for the prereq to land or (b) include a senior-approved temp-admin escape hatch. No silent waivers.

## Architectural Boundaries — Template · Fleet · Portal

Every PR in this checklist must respect the layered model:

```
TEMPLATE  (operator-owned, audience-shaped)
   │   defines: stages, slot catalog, widget catalog
   │   owned by: tenant
   │   tables: hospitality_templates / hospitality_lifecycle_definitions
   ▼
FLEET     (audience-scoped configuration of a template)
   │   configures: which slots required, which widgets render,
   │               checkpoint rules for auto-transitions
   │   one fleet per audience (owners / investors / corporate / cleaners)
   │   tables: hospitality_fleets, fleet_overrides,
   │           lifecycle_definitions (per fleet), fleet_sections
   ▼
INDIVIDUAL PORTAL  (one engagement, bound to one fleet)
       data: ledger entries, observations, transitions
       binding: engagements.fleet_id (082_engagement_fleet_config_pin)
       fleet config pinning: snapshot at phase entry, not live
       phase moves via: fleet checkpoints (auto) OR operator force-push (manual)
                        OR system_correction (backfill / migration / rollback)
```

Three legitimate transition modes — all auditable:

- **Auto-checkpoint** — fleet rule passes, engine advances. `reason_kind = 'checkpoint_auto'`
- **Force advance** — operator override with reason. `reason_kind = 'operator_override'`
- **System correction** — backfill / migration / rollback. `reason_kind = 'system_correction'`. Only fired by service-role workers, never by user actions.

## Design System Anchor — `docs/references/hospitality-portal-surface-system/`

**Every UI surface in this checklist composes into one of four locked design references.** Inventing a new route, page shell, or top-level component tree is a hard reject. If a PR feels like it needs a new surface, the answer is "fold it into the existing one."

| Surface | Locked reference | Live route(s) | Owns these PRs' UI |
|---------|------------------|--------------|-------------------|
| **Client workspace** (owner portal) | [client-workspace-reference.png](./references/hospitality-portal-surface-system/client-workspace-reference.png), [client-workspace-alt-reference.png](./references/hospitality-portal-surface-system/client-workspace-alt-reference.png) | `/portal/[slug]` rendered by `CorporateBlockTree` | F1b photo picker, F1c delete/reorder, F2b stage banner + stage-progress dots, F3c data-filler cards, F5c Q&A thread (chat widget bottom-right), F6c contract preview at proposal stage, F7b Stripe widget at agreement stage |
| **Operator workspace** (engagement detail) | [operator-workspace-reference.png](./references/hospitality-portal-surface-system/operator-workspace-reference.png) | extension of `/dashboard/portal-preview/[engagementId]` operator mode (per master PR 1/3) | F4c data-packet panel (left rail + center recommendation), F4d dual-transition buttons (bottom checkpoint list), F5b Q&A composer (note composer at bottom), F6b doc generator (recommendation/agreement tab), F7d refund/dispute UI |
| **Fleet workspace** | [FLEET_WORKSPACE_VISUAL_REFERENCE.md](./references/hospitality-portal-surface-system/FLEET_WORKSPACE_VISUAL_REFERENCE.md) §1, [fleetpage.png](./references/hospitality-portal-surface-system/fleetpage.png) | `/dashboard/fleet/[audience]` | F0c minimal fleet provisioning (only if PR 7 hasn't shipped); roster-level entry into operator-workspace |
| **Configure lifecycle** | [FLEET_WORKSPACE_VISUAL_REFERENCE.md](./references/hospitality-portal-surface-system/FLEET_WORKSPACE_VISUAL_REFERENCE.md) §2, [fleetcycleedit.png](./references/hospitality-portal-surface-system/fleetcycleedit.png) | `/dashboard/fleet/[audience]/configure-lifecycle` (PR 7.1) | F3a slot schema editor (already designed: "Required engagement fields" block + "Document library at this stage"), F4a checkpoint rule editor (extends "Required engagement fields" + "Stage advances when…" footer), F2b copy editor ("Guidance for clients" textarea), F5b template library ("Next steps for operators/clients"), F6a term/document config ("Document library" rows) |

**What this means concretely:**

- The "control-room route" I had earlier as `/dashboard/engagements/[id]/control-room` does not exist. The data-packet panel composes into the **operator workspace**, which is the operator mode of the existing portal-preview route.
- The "stage banner" composes into the existing welcome header + stage-progress dots in the client workspace; not a new banner component above `CorporateBlockTree`.
- The photo upload picker integrates with the existing photo grid + `6/8` counter that's already in the client-workspace reference; not a new sidebar.
- The Q&A thread is the existing chat widget bottom-right of the client workspace; the operator's composer is the existing note composer at the bottom of the operator workspace.
- The Stripe widget composes into the proposal/agreement panel that the client workspace already reserves space for; not a new modal.
- All fleet config UI (slot schemas, checkpoint rules, copy, term defaults) lands in **configure-lifecycle**, not anywhere else.

If a PR's `Allowed New Files` specifies a top-level route or a new page shell, it is wrong and must be revised to compose into the right surface from the table above.

## Cross-Cutting Required Hooks — apply to every PR

Every PR below must satisfy each hook in its description, deliverables, and tests. A PR that omits any hook without a senior-approved waiver is incomplete.

| Hook | Requirement | Test |
|------|-------------|------|
| RLS | Every new table has tenant + engagement scoped policies | Migration test: cross-tenant read denied; cross-engagement write denied |
| Audit (PR 44) | Every state mutation writes an immutable audit row including actor, IP, source, before/after | API test: audit row present after each mutation; row is read-only |
| Notifications (PR 11) | State changes that the *other side* needs to know about emit through the notification engine | API test: notification row enqueued on the relevant transition |
| Webhook security (PR 15) | Public webhooks use the verifier with replay protection | API test: unsigned + replayed requests rejected |
| Background jobs (PR 25) | Async / fan-out / external-service work hits the queue with retry + DLQ | Smoke test: failure path reaches DLQ within retry budget |
| Observability (PR 13) | Endpoints carry tenant + engagement correlation IDs in pino logs; client surfaces report to Sentry | Manual: log line contains both IDs; Sentry breadcrumb on client error |
| Rate limit (PR 15) | Public endpoints rate-limited; auth'd endpoints rate-limited per tenant | Manual: burst test rejects 429 |
| Idempotency | Retry-safe with idempotency keys where the action is non-idempotent (uploads, payments, transitions) | Test: duplicate request produces same result, no double effect |
| i18n | All UI strings keyed for translation; `en` default; `es` + `fr` translation files stubbed | Lint: no unkeyed strings in JSX |
| Mobile + a11y | 390px viewport supported; keyboard nav full; ARIA-live for transient state; `prefers-reduced-motion` respected; WCAG AA contrast | Playwright a11y probe + 390px overflow check |
| Privacy (PR 16) | New tables included in DSAR export and delete sweep | API test: DSAR returns rows; delete sweep removes them |
| DR (PR 18) | New tables added to verify-restore script | Script run includes the new tables |

When a sub-PR section below says "Standard Hooks" without further qualification, it means all twelve apply. Exceptions or specifics are called out per-PR.

## Global Rules

In addition to the master checklist's global rules:

1. Every owner-portal addition reads from `engagement.phase` truth, never local-only state.
2. Every operator-side addition reads/writes real Supabase rows, not seeded fixtures.
3. No widget here may reuse `PrototypeRegistry*` builders.
4. No PR may move `CorporateBlockTree` past its current responsibility — render the lifecycle. New surfaces compose alongside it, not inside it.
5. Stripe surfaces use **owner-tier** payment intents (operator's connected Stripe account), never the workspace subscription product.
6. Every observation surface respects `share_token` access control on the owner side and engagement workspace roles on the operator side.
7. **Boundary discipline** — owner-portal widgets read slot catalog and visibility from *fleet config*, not hardcoded lists. Operator-side surfaces read template + fleet config and write only fleet/engagement scoped rows. Crossing boundaries is auto-reject.
8. **Transition modes are explicit** — every phase advance records `reason_kind ∈ {checkpoint_auto, operator_override, system_correction}` and a structured payload (failing rules at override time, evaluator id at auto time, migration id at system time).
9. **Fleet-config pinning** — engagements snapshot fleet config at phase entry. Mid-phase fleet edits do not retro-apply unless the engagement is explicitly re-pinned.
10. **No silent shortcuts** — any deviation from cross-cutting hooks is documented with a senior-approved waiver in the PR body.

## Review Contract

Every PR description must include:

1. `Goal`
2. `Workflow stage unblocked`
3. `Allowed files touched`
4. `Banned files intentionally not touched`
5. `Live source of truth used`
6. `Cross-cutting hooks satisfied` (table — checked or N/A with reason)
7. `What was explicitly deferred to avoid scope creep`
8. `Prerequisite PRs that must be merged first`

Missing any field = incomplete.

## Critical-Path Graph — Foundations Before Surfaces

**Master-checklist PRs are hard prerequisites for the operator-workspace surface.** Master PR 1 (preview-mode cleanup), PR 2 (extracted operator selectors), PR 3 (`OperatorWorkspace.tsx`), and PR 7.1 (configure lifecycle) must land first. Any F-PR that composes into operator-workspace or configure-lifecycle blocks behind them. The chart below assumes those prereqs are in place; if they're not, the gating PRs become meta-blockers.

```
═══════════ FOUNDATIONS (engines + schemas) ═══════════════════════════════

   PR F0a  fleet resolver + schema cutover
      │
      ├─→ F0b  intake form fleet awareness
      └─→ F0c  operator fleet-setup escape hatch (or wait for PR 7)

   PR F1a  photo storage + processing pipeline (bytes + thumbnails + EXIF)

   PR F3a  slot schema extension to lifecycle definitions

   PR F4a  checkpoint rule schema + evaluator library
      │
      └─→ F4b  checkpoint engine worker (PR 25 queue)

   PR F5a  Q&A schema + API (with attachments + threading)

   PR F6a  document term model (full term schema, multi-currency, locale,
                                version, supersede semantics)

   PR F7a  Stripe Connect onboarding for operator's connected account


═══════════ SURFACES (UIs + workflows) ════════════════════════════════════

   F0a + F1a ─→ F1b  photo upload picker UI
                  └─→ F1c  delete + reorder + EXIF view

   F0a ─→ F2a  server-side last-seen tracking per portal access
            └─→ F2b  banner + toast (i18n + a11y)
                  └─→ F2c  phase-change notification fan-out

   F0a + F3a ─→ F3b  pending-slot resolver + write API
                  └─→ F3c  data-filler UI + draft persistence

   F0a + F4a + F4b ─→ F4c  control-room data-packet route
                        ├─→ F4d  dual transition mode UI
                        └─→ F4e  phase regression policy + UI

   F0a + F5a ─→ F5b  operator composer + thread UI
            └─→ F5c  owner-side thread UI

   F0a + F6a ─→ F6b  generator UI (template + term form + render preview)
                  └─→ F6c  approval + send + recall workflow

   F0a + F6a + F7a ─→ F7b  one-time owner payment widget
                        ├─→ F7c  recurring management-fee billing
                        └─→ F7d  refund + dispute + failed-payment UI
```

**27 sub-PRs across 10 Foundations and 17 Surfaces.** At one focused engineer this is 6–8 weeks of work, not the two implied by the v1 framing. At two engineers with parallelization, 4–5 weeks. Below this graph, every PR's specifics.

---

# FOUNDATIONS

The engines and schemas. None of these ship visible UI; all of them are prerequisites to the surfaces.

## PR F0a — Fleet Resolver + Schema Cutover

### Goal

Make `engagements.fleet_id` non-null for new engagements and ship the resolver that picks the fleet at intake time. Backfill existing engagements deterministically.

### Workflow Stage Unblocked

Foundation for every later PR — the fleet binding must be real before any UI can read fleet config.

### Allowed Existing Files

- [supabase/migrations/082_engagement_fleet_config_pin.sql](../supabase/migrations/082_engagement_fleet_config_pin.sql) — column already added; this PR adds the constraint
- [src/lib/hospitality/create-portal.ts](../src/lib/hospitality/create-portal.ts) — must call resolver and write `fleet_id`
- [src/app/api/intake/owner/route.ts](../src/app/api/intake/owner/route.ts) — invokes resolver

### Allowed New Files

- `src/lib/hospitality/intake-fleet-resolver/*`
- `supabase/migrations/<next>_intake_fleet_required.sql` — backfill + NOT NULL cutover
- `scripts/backfill-engagement-fleet-id.ts` — one-shot backfill runner

### Banned Files

- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx) — boundary stays clean
- any UI component file

### Deliverables

- resolver supporting: `?fleet=<slug>` (signed token preferred for production), `?ref=<code>` (existing referral code), single-fleet auto-bind for tenants with exactly one fleet of the audience, ambiguous-multi-fleet rejection, zero-fleet rejection
- migration that backfills existing engagements:
  - per-tenant default fleet picked by `audience` and most-recent fleet creation
  - tenants with no owner fleet get a no-op default fleet seeded by the migration with a `seed_origin = 'auto_default'` flag
- migration constraint: `engagements.fleet_id NOT NULL` post-backfill
- audience-mismatch validation: owner intake refuses fleet whose `audience != 'owner'`
- referral-code → fleet mapping (existing referral codes get tied to fleets via a new `referral_codes.fleet_id` column or lookup table)

### Live Source Of Truth

- `hospitality_fleets` for fleet identity
- `engagements.fleet_id` post-cutover

### Cross-Cutting Hooks

- RLS: backfill respects tenant boundaries
- Audit: every fleet binding writes an audit row (`engagement.fleet_bound`)
- Observability: resolver decisions logged with reason
- Rate limit: intake endpoint hardened against fleet-slug enumeration (signed token recommended)
- Privacy: backfill records do not introduce PII
- DR: verify-restore covers `fleet_id` integrity

### Acceptance Criteria

- new intake submission writes non-null `fleet_id` for every resolver path
- backfill leaves zero engagements with null `fleet_id` and the migration is dry-run-tested
- migration rolls back cleanly if executed in error (downgrade path tested)
- audience mismatch returns HTTP 422 with the audience names
- enumeration probe returns same error shape regardless of slug existence (no info leak)
- per-tenant default fleet from backfill is auditable and tagged

### Reject If

- the migration leaves any engagement with null `fleet_id` and no remediation
- the resolver auto-picks among multiple fleets without referral
- the cutover skips dry-run testing
- referral code → fleet mapping is undocumented
- enumeration leaks fleet slug existence via timing or status code

### Required Tests

- migration test: backfill is idempotent and complete
- migration test: NOT NULL constraint blocks future null inserts
- unit test for resolver: each path (single, ambiguous, zero, audience-mismatch, signed token, raw slug)
- API test: `/api/intake/owner` rejects ambiguous fleet without 500
- DR test: verify-restore script asserts `fleet_id` populated

### Deferred

- signed-token format if the team picks raw slugs initially (must be tracked as F0a-followup)
- multi-tenant intake (still single-tenant `thehospitalitybrand` for v1)

---

## PR F0b — Intake Form Fleet Awareness

### Goal

Make the intake form display the resolved fleet to Fife so he understands which onboarding track he's entering, and surface clear errors when the resolver fails.

### Allowed Existing Files

- [src/app/intake/owner/page.tsx](../src/app/intake/owner/page.tsx)

### Allowed New Files

- `src/components/intake/fleet-banner/*`

### Banned Files

- [src/app/api/intake/owner/route.ts](../src/app/api/intake/owner/route.ts) — schema work belongs in F0a

### Deliverables

- a resolved-fleet banner on the contact step ("You're being onboarded into the **Premium Owners** fleet")
- error states for each resolver failure (ambiguous → "Need a fleet-tagged link; contact your operator", zero-fleet → "Operator hasn't set up onboarding yet"; audience mismatch → "This link is for an investor onboarding")
- referral-code preservation across page navigation (existing) extended to fleet param

### Cross-Cutting Hooks

Standard Hooks. **i18n:** all banner copy keyed; English + Spanish stubs at minimum.

### Acceptance Criteria

- contact step shows fleet name when resolved
- error states render fully (no white screen on resolver failure)
- multi-step navigation preserves both `ref` and `fleet` params
- mobile layout fits without overflow

### Reject If

- fleet name is hidden until submit
- error states crash the form
- params are lost on navigation
- copy is not i18n-keyed

### Required Tests

- e2e: spec step A1 reads the fleet banner copy
- unit: param-preservation across step navigation

---

## PR F0c — Operator Fleet-Setup Escape Hatch

### Goal

For tenants without any fleet of the requested audience, expose a *minimum-viable* fleet creation path so the operator can unblock intake without waiting for PR 7. If PR 7 lands first, this PR collapses into a redirect to the fleet workspace.

### Surface

**No new UI surface.** This is a service-role admin endpoint + a minimal API-driven row insert, not a page. The eventual UI lives in the fleet workspace per master PR 7 ([fleetpage.png](./references/hospitality-portal-surface-system/fleetpage.png)). Until then, F0c is API-only — operators bootstrap via documented cURL or the admin support console (PR 31, merged).

### Allowed Existing Files

- [src/app/api/intake/owner/route.ts](../src/app/api/intake/owner/route.ts) — error message includes the bootstrap path
- platform-admin support console (PR 31) — extend if it has a fleet-list view

### Allowed New Files

- `src/app/api/admin/fleets/route.ts` — POST handler, platform-admin gated
- `scripts/bootstrap-default-fleet.ts` — runnable for ops if API path isn't enough

### Banned Files

- any new page route — fleet UI is owned by master PR 7
- [src/components/dashboard/fleet-workspace/](../src/components/dashboard/fleet-workspace/) — PR 7 territory

### Deliverables

- gated to platform-admin role (PR 31 admin tools merged)
- creates a fleet with audience + name + default lifecycle definition copy
- redirects operator back to intake
- displayed in `/admin/fleets/new` only when PR 7 is not yet on main; flag-gated

### Cross-Cutting Hooks

Standard Hooks. Audit row includes `seed_origin = 'admin_escape_hatch'`.

### Acceptance Criteria

- only platform-admins can reach the route
- created fleet has a sensible default lifecycle definition (owner template baseline)
- created fleets are flagged so PR 7 can identify them later

### Reject If

- the route is reachable by non-admins
- the created fleet lacks a default lifecycle definition
- this PR ships UI that conflicts with the upcoming PR 7 surface

### Required Tests

- API test: non-admin POST rejected
- API test: created fleet has the default lifecycle linked

---

## PR F1a — Photo Storage + Processing Pipeline

### Goal

Persist actual photo bytes (not just metadata) and produce thumbnails. Today [/api/portal/owner/upload](../src/app/api/portal/owner/upload/route.ts) only writes filename + size + mime. The control room cannot show photos that were never stored.

### Workflow Stage Unblocked

Stage B (Fife uploads photos) and the operator-side review of photos in F4c.

### Allowed Existing Files

- [src/app/api/portal/owner/upload/route.ts](../src/app/api/portal/owner/upload/route.ts) — extend to write to Storage and enqueue thumbnail
- [src/lib/live-deal-room/commands/create-observation.ts](../src/lib/live-deal-room/commands/create-observation.ts) — observation row already created; extend payload with storage keys

### Allowed New Files

- `src/lib/portal/photo-storage/*`
- `src/workers/photo-thumbnail-worker.ts`
- `supabase/migrations/<next>_portal_photo_assets.sql` — storage-key table
- `supabase/storage/policies/portal-photos.sql` — bucket policies

### Banned Files

- any UI component (UI is F1b)

### Deliverables

- new Supabase Storage bucket `portal-photos` with private access; signed URLs for retrieval
- new table `portal_photo_assets` with `id`, `engagement_id`, `tenant_id`, `observation_id`, `storage_key`, `thumbnail_storage_key`, `width`, `height`, `original_size`, `content_hash`, `created_at`
- upload flow:
  - validates MIME via magic-byte sniff (don't trust `Content-Type`)
  - max size enforced (10 MB default, configurable per fleet later — but global cap from PR 25 limits)
  - HEIC → JPEG conversion server-side
  - EXIF orientation applied; GPS + most identifying EXIF stripped
  - SHA-256 content hash for dedup
  - signed-URL upload to bucket
  - enqueues thumbnail generation job (PR 25)
- thumbnail worker generates 400x400 webp + 1200x1200 jpeg variants
- cleanup job removes orphaned uploads after 24h (worker-driven)

### Live Source Of Truth

- `portal_photo_assets` rows (CoArray's mirror)
- Supabase Storage bucket (file bytes)

### Cross-Cutting Hooks

Standard Hooks. **Idempotency:** dedupe by content hash; second upload of same file returns existing observation_id. **Privacy:** GPS + identifying EXIF stripped; documented in DSAR export.

### Acceptance Criteria

- uploaded photo arrives in `portal-photos` bucket
- `portal_photo_assets` row created with content hash
- duplicate upload returns existing row (idempotent)
- HEIC files convert to JPEG without loss
- EXIF GPS is stripped (verified by re-reading the saved file)
- thumbnail generated within 60s p95
- signed URL retrieval works for both original and thumbnail

### Reject If

- bytes are stored only in `engagement_observations.payload`
- MIME validation trusts `Content-Type` header alone
- EXIF GPS leaks to the saved file
- HEIC files are rejected outright
- thumbnail generation runs synchronously in the request path

### Required Tests

- unit: magic-byte sniff for png/jpg/heic/pdf-not-allowed
- unit: EXIF strip leaves orientation intact
- API: upload returns expected shape; duplicate is idempotent
- worker: thumbnail job processes a fixture in budget
- DR: verify-restore covers `portal_photo_assets`

### Deferred

- per-fleet size limits (relies on F4a config schema)
- video uploads (out of v1 scope)
- per-photo annotations / tags (F1c follow-up)

---

## PR F3a — Slot Schema Extension to Lifecycle Definitions

### Goal

Define the canonical slot schema in the lifecycle definition so F3b/F3c (and F4a) can read structured slot requirements per phase per fleet, instead of inventing a parallel system.

The schema is *consumed by configure-lifecycle's "Required engagement fields" block* (already designed: see [FLEET_WORKSPACE_VISUAL_REFERENCE.md §2](./references/hospitality-portal-surface-system/FLEET_WORKSPACE_VISUAL_REFERENCE.md#2-configure-lifecycle--dashboardfleetaudienceconfigure-lifecycle) — checkbox list of "Owner name ✓, Property address ✓, Estimated units ✓, Target monthly revenue ✓, Ownership structure, Year built" + `+ Add field`). F3a's job is to make that block configurable beyond the demoed shape.

### Workflow Stage Unblocked

Stage D/E (mid-lifecycle data collection) and Stage F's checkpoint rules that reference required slots.

### Allowed Existing Files

- [src/lib/hospitality/repositories/lifecycle-definition-repository.ts](../src/lib/hospitality/repositories/lifecycle-definition-repository.ts)
- [src/lib/hospitality/repositories/lifecycle-definition-repository.types.ts](../src/lib/hospitality/repositories/lifecycle-definition-repository.types.ts)
- [supabase/migrations/080_lifecycle_definitions_per_fleet.sql](../supabase/migrations/080_lifecycle_definitions_per_fleet.sql)

### Allowed New Files

- `src/lib/hospitality/slot-schema/*` — type definitions and validators
- `supabase/migrations/<next>_lifecycle_slot_schema.sql` — JSONB column shape + constraints

### Deliverables

- slot schema types: `text | number | single_select | multi_select | file | date | currency | boolean`
- per-slot fields: `key`, `type`, `required_at_phase[]`, `validation` (JSON Schema), `options[]` (for selects), `dependencies[]` (other slots), `helper_text`, `i18n_key`
- "filled" semantics: `null` (untouched), `""` (explicitly empty), `{decline: true}` (declined), `{not_applicable: true}` (n/a). Each has explicit downstream meaning.
- versioning: lifecycle definitions get `version` and `superseded_by` columns so engagements can pin to a snapshot
- migration: existing lifecycle definitions migrated to the new schema with `version = 1`

### Cross-Cutting Hooks

Standard Hooks. **Audit:** schema changes write a definition-version audit row.

### Acceptance Criteria

- a slot can express "required at proposal phase, accepts decline-with-reason, depends on `property.tier == 'premium'`"
- existing lifecycle definitions migrate without data loss
- engagement pinning logic reads version
- JSON Schema validation works server-side

### Reject If

- the schema cannot express dependencies between slots
- "filled" semantics conflate null and empty
- existing definitions break post-migration
- versioning is not implemented (engagements would silently re-target on edit)

### Required Tests

- migration: existing definitions roundtrip
- unit: each "filled" semantic resolves correctly
- unit: dependency evaluation
- unit: JSON Schema validators reject malformed payloads

### Deferred

- per-slot conditional visibility based on previous answers (deferred to F3c)

---

## PR F4a — Checkpoint Rule Schema + Evaluator Library

### Goal

Define checkpoint rules as data (not code) and ship a library that evaluates a rule set against engagement state. The library is what F4b worker and F4c UI consume; F4d's "Run checkpoint" button calls it.

The rule editor surface is **configure-lifecycle**'s existing footer copy `Stage advances when all required documents and fields are complete.` plus the impact-preview right-rail (already designed). F4a extends this so the rule set is editable beyond just "all required fields complete" to include the full predicate library.

### Workflow Stage Unblocked

Stage F (operator-side qualification) auto-checkpoint mode.

### Allowed Existing Files

- [src/lib/hospitality/repositories/lifecycle-definition-repository.ts](../src/lib/hospitality/repositories/lifecycle-definition-repository.ts)

### Allowed New Files

- `src/lib/hospitality/checkpoints/*` — rule types, evaluator, plain-English renderer
- `supabase/migrations/<next>_lifecycle_checkpoint_rules.sql` — rule storage in the lifecycle definition

### Deliverables

- rule types (initial set):
  - `slot_filled` — slot key + filled semantic
  - `slot_value_predicate` — slot key + comparator + value
  - `observation_count` — source kind + minimum count
  - `time_elapsed` — since phase entry
  - `signature_status` — value
  - `payment_settled` — references owner_payment row
  - `q_a_resolved` — references engagement_questions
- composite operators: `AND`, `OR`, `NOT`
- per-rule evaluator that returns `{ pass: bool, reason: string }`
- plain-English renderer for the UI ("Photos uploaded: 3 / required 3 ✓")
- rules stored on the lifecycle definition per phase

### Cross-Cutting Hooks

Standard Hooks. **Idempotency:** evaluator is pure; no side effects.

### Acceptance Criteria

- a rule set can express "intake → qualification when photos ≥ 3 AND all required slots filled AND no pending operator question"
- evaluator runs in <50ms p95 against typical engagement state
- plain-English renderer produces readable strings
- rule additions backward-compatible (unknown rule type returns `pass: false` with explanation)

### Reject If

- evaluator has side effects
- evaluator's runtime scales worse than O(rules * slots)
- the schema can't express composite rules
- backward compatibility is not preserved

### Required Tests

- unit: each rule type evaluates against fixtures
- unit: composite logic (AND/OR/NOT)
- unit: unknown rule type returns soft-fail
- benchmark: 50-rule set evaluates under 50ms

### Deferred

- custom JS rule expressions (deferred indefinitely; data-driven rules only for v1)

---

## PR F4b — Checkpoint Engine Worker

### Goal

Run the checkpoint evaluator from F4a on every relevant engagement event and auto-advance phase when rules pass. Hooks into PR 25 queue.

### Allowed Existing Files

- [src/workers/](../src/workers/) — sibling workers
- [src/lib/jobs/](../src/lib/jobs/) — queue primitives (PR 25)
- [src/app/api/engagements/[id]/phase/route.ts](../src/app/api/engagements/%5Bid%5D/phase/route.ts) — service-role variant

### Allowed New Files

- `src/workers/checkpoint-engine.ts`
- `src/lib/hospitality/checkpoints/engine.ts`

### Deliverables

- worker subscribes to events: slot fills, observation drops, signature transitions, payment confirms, question answers
- on event, loads engagement's bound fleet rules for current phase, runs evaluator
- if pass, posts phase advance with `reason_kind = 'checkpoint_auto'` and `evaluator_id`
- scheduled re-evaluation every 6h for time-elapsed rules
- DLQ on persistent failure with operator notification

### Cross-Cutting Hooks

Standard Hooks. **Idempotency:** evaluator is pure but advance-phase must be idempotent across worker retries. **Audit:** transition row records evaluator run id and rule snapshot.

### Acceptance Criteria

- events trigger re-evaluation within 30s p95
- duplicate events do not double-advance
- DLQ failures alert operator
- scheduled re-eval covers time-elapsed rules
- worker scales to 100 concurrent engagements without backlog

### Reject If

- worker advances phase via raw UPDATE bypassing the phase API
- duplicate events cause double advance
- DLQ is silent (no operator visibility)
- scheduled re-eval is missing

### Required Tests

- unit: idempotency under duplicate events
- integration: full event → eval → advance round-trip
- failure: bad rule data lands in DLQ, alert fires

### Deferred

- ML-driven anomaly detection (out of scope)

---

## PR F5a — Q&A Schema + API

### Goal

Ship the data model and endpoints for bidirectional Q&A. UI in F5b/F5c.

### Allowed Existing Files

- [src/app/api/engagements/[id]/portal-state/route.ts](../src/app/api/engagements/%5Bid%5D/portal-state/route.ts)

### Allowed New Files

- `src/app/api/engagements/[id]/questions/route.ts` — operator post + list
- `src/app/api/engagements/[id]/questions/[questionId]/route.ts` — operator edit (pre-answer) + cancel
- `src/app/api/portal/[slug]/answers/route.ts` — owner answer
- `supabase/migrations/<next>_engagement_questions.sql` — `engagement_questions` + `engagement_question_messages` for threading + `engagement_question_attachments`
- `src/lib/hospitality/qa/*`

### Deliverables

- threading: each question is a thread; question + answer are messages in the thread; multi-message threads supported
- attachments: messages can have file attachments (reuses F1a storage pipeline for images, separate `document_uploads` source kind for PDFs)
- assignee on question (multi-operator support)
- read receipts per side
- "required for advance" flag on a question — when true, F4a checkpoint evaluator references it
- edit window: question editable for 5 minutes pre-answer; immutable after first reply
- SLA fields: `answer_due_at`, surfaces in operator UI for overdue tracking

### Cross-Cutting Hooks

Standard Hooks. **RLS:** owner-side endpoint share-token gated; operator-side workspace-role gated. **Notifications:** post → notify owner; answer → notify operator. **Privacy:** message content covered by DSAR.

### Acceptance Criteria

- operator can post, owner can answer, messages thread properly
- attachments persist via F1a storage path
- read receipts update reactively
- "required for advance" surfaces in F4a evaluator
- edit window enforced server-side

### Reject If

- schema piggybacks on `engagement_observations`
- owner-side accepts writes without share token
- thread can be edited after first reply
- attachments bypass F1a's storage validation

### Required Tests

- migration: tables + RLS exist
- API: full ask-answer-followup cycle
- API: edit window enforcement
- API: assignee assignment + read receipts
- API: F4a evaluator sees "required" questions

### Deferred

- AI-suggested replies for operator (out of scope)
- operator-to-operator internal notes on a thread (deferred to F5b extension)

---

## PR F6a — Document Term Model + Multi-Currency + Locale

### Goal

Replace the implied 2-field term model (commission %, term) with a structured term schema that captures everything a real management agreement needs. Drives F6b's form and F7's payment amount.

### Allowed Existing Files

- [src/app/api/engagements/[id]/document-runs/route.ts](../src/app/api/engagements/%5Bid%5D/document-runs/route.ts)
- [src/app/api/documents/generate/route.ts](../src/app/api/documents/generate/route.ts)

### Allowed New Files

- `supabase/migrations/<next>_document_runs_terms_v2.sql` — extend `document_runs` with structured term fields
- `src/lib/documents/term-model/*`

### Deliverables

- term schema fields:
  - `commission_percent`
  - `term_months`
  - `exclusivity` (boolean + scope)
  - `deposit_amount` + `deposit_currency`
  - `payout_schedule` (monthly / quarterly / on-booking)
  - `setup_fee` + `setup_fee_currency`
  - `recurring_management_fee` + `currency` (if not commission-based)
  - `scope_of_services[]` (cleaning, restocking, photography, listing management, etc.)
  - `force_majeure_clause` (template variant id)
  - `jurisdiction` + `governing_law`
  - `termination_notice_days`
  - `late_fee_policy` (template variant id)
  - `tax_treatment` (links to PR 38)
  - `locale` (en | es | fr — drives template variant)
- `version` + `superseded_by` on document_runs
- "approval state" enum: `draft | pending_review | approved | sent | signed | superseded`
- `payment_amount` + `payment_currency` resolver (from setup fee or deposit) consumed by F7

### Cross-Cutting Hooks

Standard Hooks. **i18n:** term values themselves are language-neutral; rendered template uses locale.

### Acceptance Criteria

- term schema captures the 13+ fields above
- multi-currency works (CAD/COP/USD/GBP minimum)
- locale drives template variant selection
- supersede semantics: regenerated doc marks prior as `superseded`, only one `approved` or `sent` per engagement
- F7 reads `payment_amount` + `payment_currency` from this PR

### Reject If

- term model is flatter than the 13-field minimum
- single-currency assumed
- approval state machine is missing
- F7 has to invent its own amount

### Required Tests

- migration: extended schema + RLS
- unit: state machine transitions
- unit: supersede rule (only one active)
- API: multi-currency round-trips correctly

### Deferred

- contract-clause AI suggestions
- template marketplace

---

## PR F7a — Stripe Connect Onboarding for Operator

### Goal

Operator's connected Stripe account must exist before any owner can pay. This PR ships the onboarding flow.

### Surface

Operator settings — composes into the **existing tenant billing settings page** at `/dashboard/billing/`. No new top-level route. The connected-account onboarding renders as a section ("Owner payments") within the existing billing settings, distinct from the workspace subscription area.

### Allowed Existing Files

- [src/app/dashboard/billing/](../src/app/dashboard/billing/) — extend with an "Owner payments" section
- [src/app/api/billing/](../src/app/api/billing/) — adjacent surface; do not entangle subscription endpoints with Connect endpoints

### Allowed New Files

- `src/components/dashboard/billing/owner-payments-setup/*` — sub-components inside the billing settings page
- `src/app/api/tenant/stripe-connect/route.ts`
- `src/app/api/webhooks/stripe-connect/route.ts`
- `supabase/migrations/<next>_stripe_connect_accounts.sql`

### Deliverables

- `tenant_stripe_connect_accounts` table: `id`, `tenant_id`, `stripe_account_id`, `account_type` (express | standard), `onboarding_status`, `charges_enabled`, `payouts_enabled`, `requirements_due[]`, `created_at`, `updated_at`
- onboarding flow: tenant clicks "Set up owner payments" → redirected to Stripe Connect onboarding → webhook reconciles status
- requirements-due UI surfaces what Stripe needs (KYC docs, tax forms)
- disconnect path with explicit warning about pending payments

### Cross-Cutting Hooks

Standard Hooks. **Webhook security:** PR 15 verifier required. **Audit:** onboarding state changes audited. **Privacy:** Stripe IDs covered by DSAR.

### Acceptance Criteria

- onboarding flow completes for Express + Standard accounts
- webhook reconciles status changes
- charges_enabled gates F7b/c rendering
- disconnect warns and (optionally) blocks if pending payments

### Reject If

- F7b/c can charge without `charges_enabled = true`
- webhook bypasses verifier
- disconnect happens silently
- Stripe IDs leak to non-tenant-admin roles

### Required Tests

- migration: table + RLS
- API: onboarding redirect URL
- API: webhook reconciliation
- API: disconnect requires confirmation

---

# SURFACES

The UIs that consume the foundations. None of these can ship before their foundation prereqs.

## PR F1b — Photo Upload Picker UI

### Goal

Compose the picker into the **client-workspace property images grid** (already designed: `Property images: 6/8` strip in the reference). Uses F1a's storage pipeline for bytes.

### Prereqs

F0a (fleet binding), F1a (storage)

### Surface

Client workspace — extends the existing `Property images: 6/8` strip in [client-workspace-reference.png](./references/hospitality-portal-surface-system/client-workspace-reference.png).

### Allowed Existing Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx) — extend the existing photo grid affordance; do not add a new section
- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx) — pass-through wiring

### Allowed New Files

- `src/components/dashboard/hospitality/widgets/photo-grid/*` — sub-components composed *inside* `CorporateBlockTree`'s existing photo-grid section

### Deliverables

- visibility gated by **fleet config** (`requires_photos_at_phase[]`), not hardcoded
- min/max from fleet config, not hardcoded
- multiple-file selection, drag-and-drop, paste-from-clipboard, camera-direct on mobile
- per-file progress (0-100%), success/error per file
- queue UX with concurrency cap (3 parallel by default)
- resumable upload on network drop (uses idempotency key)
- counter "X / Y photos uploaded" reactive to F1a

### Cross-Cutting Hooks

Standard Hooks. **Mobile:** camera-direct on iOS Safari + Android Chrome. **a11y:** `role="status"` for progress, focus management on retry. **i18n:** all strings keyed.

### Acceptance Criteria

- picker visible at fleet-configured phases
- min/max comes from fleet config
- camera-direct works on mobile
- network drop resumes without dupe
- counter reactive without page reload

### Reject If

- min/max hardcoded
- visibility hardcoded to phases
- no resumable upload path
- counter reads from local state instead of server

### Required Tests

- unit: visibility predicate from fleet config
- e2e: spec step B1 finds and uses the picker
- mobile e2e: 390px tap target works

---

## PR F1c — Photo Delete + Reorder + EXIF View

### Goal

Owners need to delete misclicks and reorder for operator review. Operators need to see (sanitized) EXIF for property verification.

### Prereqs

F1b

### Surface

- Owner side: extends the same client-workspace photo grid that F1b ships into. No new region.
- Operator side: composes into the **operator-workspace left rail property strip** (visible in [operator-workspace-reference.png](./references/hospitality-portal-surface-system/operator-workspace-reference.png) — the photo strip below the property summary). EXIF metadata appears on hover/click, sanitized.

### Allowed Existing Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx) — owner-side delete/reorder
- `src/components/dashboard/hospitality/OperatorWorkspace.tsx` (master PR 3) — operator-side EXIF view

### Allowed New Files

- `src/components/dashboard/hospitality/widgets/photo-grid/exif-panel/*` — composed inside both surfaces' photo regions

### Deliverables

- delete affordance (soft-delete with 24h restore window)
- reorder via drag-and-drop on portal
- operator-side EXIF view (sanitized: timestamp, dimensions, camera model — no GPS) in F4c control room
- order persisted in `portal_photo_assets.sort_order`

### Cross-Cutting Hooks

Standard Hooks. **Audit:** delete + reorder both audited.

### Acceptance Criteria

- soft-delete restores within 24h
- reorder persists across reloads
- operator EXIF view shows safe fields only

### Reject If

- delete is hard (no restore)
- GPS surfaces anywhere on operator side

### Required Tests

- API: soft-delete + restore
- unit: EXIF sanitizer

---

## PR F2a — Server-Side Last-Seen Tracking

### Goal

Track last phase seen per portal access (not session) so cross-device toasts work correctly.

### Prereqs

F0a

### Allowed New Files

- `supabase/migrations/<next>_portal_access_tracking.sql`
- `src/lib/portal/last-seen/*`

### Deliverables

- table: `portal_access_phase_seen` (`engagement_id`, `share_token_hash`, `last_phase_seen`, `last_seen_at`)
- update on every portal load
- consumed by F2b banner

### Cross-Cutting Hooks

Standard Hooks. **Privacy:** `share_token_hash` not reversible.

### Acceptance Criteria

- last-seen survives device switch
- token-hashed for privacy

### Reject If

- raw token stored
- session-only tracking

### Required Tests

- API: cross-device test simulates phone → laptop, toast fires once

---

## PR F2b — Stage-State Banner + Toast

### Goal

Wire the **existing client-workspace welcome header + stage-progress dots** to read live phase state and emit a transient toast on change. Copy from template/fleet config.

### Prereqs

F0a, F2a

### Surface

Client workspace — extends the existing `Welcome, {owner}` header and stage-progress dots row at the top of [client-workspace-reference.png](./references/hospitality-portal-surface-system/client-workspace-reference.png). No new banner component above `CorporateBlockTree`.

### Allowed Existing Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx) — extend the existing welcome/stage-progress region
- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx) — pass-through

### Allowed New Files

- `src/components/dashboard/hospitality/widgets/stage-progress/*` — sub-components composed *inside* the existing region
- `src/lib/portal/toast/*` — toast primitive (or reuse if one exists in `src/components/ui/`)

### Deliverables

- banner reads copy from **template config** (`stage_copy[phase][locale]`); fleet can override
- toast on phase change (uses F2a last-seen)
- `aria-live="polite"` for announcement
- `prefers-reduced-motion` variant
- fallback copy for unknown phases

### Cross-Cutting Hooks

Standard Hooks. **i18n:** all copy keyed; en + es + fr present. **a11y:** screen reader announcement.

### Acceptance Criteria

- banner copy comes from config, not hardcoded
- toast fires once per phase change across devices
- a11y full

### Reject If

- copy hardcoded
- toast double-fires
- no reduced-motion variant

### Required Tests

- unit: copy resolver
- e2e: spec step D1 reads banner + toast
- a11y probe

---

## PR F2c — Phase-Change Notification Fan-out

### Goal

Email + in-portal inbox notification on every phase change. Banner is one channel; notifications are the others.

### Prereqs

F0a, PR 11 (merged)

### Allowed Existing Files

- [src/lib/notifications/](../src/lib/notifications/) — PR 11 surface

### Deliverables

- subscribe to phase-change events
- emit notification with templated copy (multi-locale)
- in-portal inbox surface
- email via existing PR 11 + PR 36 hardening
- (deferred) push + SMS

### Cross-Cutting Hooks

Standard Hooks. **i18n:** notification templates per locale. **Background jobs:** fan-out via PR 25 queue.

### Acceptance Criteria

- email lands within 5 min of phase change
- inbox row appears on portal
- locale resolved from owner's preference (default tenant locale)

### Reject If

- fan-out runs synchronously in the API path
- locale not resolved

### Required Tests

- worker test: phase change enqueues notifications
- email render test

---

## PR F3b — Pending-Slot Resolver + Write API

### Goal

Resolver returns pending slots from fleet config; write API accepts owner submissions.

### Prereqs

F0a, F3a

### Allowed Existing Files

- [src/app/api/portal/[slug]/route.ts](../src/app/api/portal/%5Bslug%5D/route.ts) — extend payload with `pendingSlots`

### Allowed New Files

- `src/app/api/portal/[slug]/slots/route.ts`
- `src/lib/portal/data-fillers/*`

### Deliverables

- resolver pulls slot definitions from engagement's pinned lifecycle definition (F3a)
- subtracts already-filled slots based on F3a "filled" semantics
- write API validates against JSON Schema
- accepts decline + n/a explicit values
- rejects writes for slots not on current phase's pending list

### Cross-Cutting Hooks

Standard Hooks. **Idempotency:** writes are upserts keyed by slot.

### Acceptance Criteria

- two engagements on different fleets see different pendingSlots for same phase
- decline + n/a recorded distinctly
- out-of-phase writes rejected

### Reject If

- catalog hardcoded
- decline collapsed into null

### Required Tests

- unit: resolver per fleet
- API: decline/n/a/value paths
- API: out-of-phase rejection

---

## PR F3c — Data-Filler UI + Draft Persistence

### Goal

Render pending slots inside the **client-workspace action-list region** (the bottom-left checkbox list / "to do" pattern visible in [client-workspace-reference.png](./references/hospitality-portal-surface-system/client-workspace-reference.png)) and the right-side action items column. Auto-save drafts.

### Prereqs

F3b

### Surface

Client workspace — extends the existing action/checklist regions. Pending slots compose into the same widget family as task items already shown there.

### Allowed Existing Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx) — extend existing action-list region

### Allowed New Files

- `src/components/dashboard/hospitality/widgets/data-fillers/*` — composed inside the action-list region

### Deliverables

- one card per pending slot, rendering matched widget for slot type
- auto-save draft on blur (debounced 1s)
- explicit submit per slot or batched
- decline + n/a buttons
- empty state ("you're all caught up")
- conditional visibility based on F3a dependencies

### Cross-Cutting Hooks

Standard Hooks. **a11y:** keyboard nav between cards; reduced motion. **Mobile:** sheet-style on 390px.

### Acceptance Criteria

- drafts survive reload
- submit refreshes pendingSlots count
- conditional slots show/hide reactively

### Reject If

- no draft persistence
- conditional logic client-only

### Required Tests

- e2e: spec step E2 fills + submits a slot
- unit: dependency evaluator

---

## PR F4c — Operator Workspace Data Packet

### Goal

Wire ledger + observations + photos + transitions into the **operator workspace** (per [operator-workspace-reference.png](./references/hospitality-portal-surface-system/operator-workspace-reference.png)). No new route — the operator workspace IS the engagement detail surface, reached via operator-mode of `/dashboard/portal-preview/[engagementId]` per master PR 1/3.

### Prereqs

F0a, F1a, F4a, F4b, master PR 1 (preview-mode cleanup) + PR 3 (OperatorWorkspace.tsx) merged

### Surface

Operator workspace — composes into the existing left rail (property summary + photos), center (recommendation + revenue chart), and impact/timeline regions visible in the reference.

### Allowed Existing Files

- [src/app/api/engagements/[id]/control-room/route.ts](../src/app/api/engagements/%5Bid%5D/control-room/route.ts) — already returns case file
- `src/components/dashboard/hospitality/OperatorWorkspace.tsx` (master PR 3) — extend with data-packet regions
- [src/app/dashboard/portal-preview/[engagementId]/page.tsx](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx) — already routes operator mode here

### Allowed New Files

- `src/components/dashboard/hospitality/operator-workspace/data-packet/*` — sub-components composed inside `OperatorWorkspace`

### Banned Files

- new top-level route — operator workspace IS the surface; do not invent `/dashboard/engagements/[id]/control-room`
- [src/components/dashboard/portal-controls/PortalControlsPanel.tsx](../src/components/dashboard/portal-controls/PortalControlsPanel.tsx)

### Deliverables

- left rail: ledger by section + property photo strip (matches reference layout)
- center: recommendation panel + revenue analysis chart (uses F1a signed URLs for photos)
- right rail: estimated annual revenue card with strong/weak-fit signals + impact preview (mirrors reference)
- timeline merge: transitions + observations + slot fills + questions + payments
- checkpoint panel reading F4a rules + F4b evaluator state, per-rule pass/fail in plain English
- "Preview as client" link (consistent with configure-lifecycle's escape hatch pattern)

### Cross-Cutting Hooks

Standard Hooks. **Performance:** P95 load <2s on a 6-month-old engagement (200 obs, 50 slots, 10 transitions).

### Acceptance Criteria

- page loads under perf bar
- rules from bound fleet shown
- timeline merged correctly

### Reject If

- builds own data packet
- photos as base64
- panel inside `PortalControlsPanel`

### Required Tests

- unit: section grouper
- unit: timeline merger
- e2e: spec step F1 renders

---

## PR F4d — Dual Transition Mode UI

### Goal

"Run checkpoint" + "Force advance" buttons land in the **bottom checkpoint list region of the operator workspace** (visible in the reference as the checked/unchecked task list with score). Audit shape from F4a/F4b.

### Prereqs

F4a, F4b, F4c

### Surface

Operator workspace — extends the existing checkpoint-list region at the bottom. The two buttons sit alongside the existing checked/unchecked items, matching the action-button styling already in the reference.

### Allowed Existing Files

- `src/components/dashboard/hospitality/OperatorWorkspace.tsx` (master PR 3) — extend the checkpoint region
- [src/app/api/engagements/[id]/phase/route.ts](../src/app/api/engagements/%5Bid%5D/phase/route.ts) — extend with `reason_kind` payload

### Allowed New Files

- `src/components/dashboard/hospitality/operator-workspace/checkpoint-actions/*` — sub-components inside the existing region

### Deliverables

- "Run checkpoint" disabled when rules failing; tooltip lists failing rules; reactive (not polling)
- "Force advance" requires confirm + reason + (optional) failing-rules acknowledgement; logs `reason_kind = 'operator_override'`
- reactive subscription to F4b state via realtime / SSE / polling-with-backoff (decision documented in PR description)

### Cross-Cutting Hooks

Standard Hooks. **Audit:** full audit shape — actor, IP, source, original phase, target phase, rule snapshot, reason text, failing rules.

### Acceptance Criteria

- buttons reflect engine state correctly
- override audit captures the listed fields

### Reject If

- run-checkpoint can fire when rules fail
- audit row missing fields

### Required Tests

- API: phase advance API persists `reason_kind` + payload
- e2e: spec step C2 records override mode

---

## PR F4e — Phase Regression Policy + UI

### Goal

Allow operators to roll back phase when needed; record as `system_correction` or `operator_override` (regression).

### Prereqs

F4d

### Surface

Operator workspace — composes into the **same checkpoint-actions region as F4d**. The regression action sits as a tertiary affordance ("Roll back to previous stage") under the primary "Run checkpoint" / "Force advance" buttons. No new region.

### Allowed Existing Files

- `src/components/dashboard/hospitality/OperatorWorkspace.tsx` (master PR 3)

### Allowed New Files

- extend `src/components/dashboard/hospitality/operator-workspace/checkpoint-actions/*` from F4d

### Deliverables

- allowed-transition matrix in lifecycle definition (configurable in configure-lifecycle alongside F4a rules)
- regression UI in operator workspace, gated by matrix
- audit clearly distinguishes regression from advance

### Cross-Cutting Hooks

Standard Hooks. **Audit:** regression has its own event type.

### Acceptance Criteria

- arbitrary regressions blocked unless matrix allows
- audit captures regression reason

### Reject If

- regression silent in audit

### Required Tests

- unit: matrix validation
- API: regression audit shape

---

## PR F5b — Operator Composer + Thread UI

### Goal

Wire the **existing "Add a note" composer at the bottom of the operator workspace** (visible in [operator-workspace-reference.png](./references/hospitality-portal-surface-system/operator-workspace-reference.png)) to post questions visible to Fife. Templates, assignee, read receipts, SLA.

### Prereqs

F5a

### Surface

Operator workspace — extends the existing note composer region at the bottom. Threading reuses the activity panel's visual pattern.

### Allowed Existing Files

- `src/components/dashboard/hospitality/OperatorWorkspace.tsx` (master PR 3) — extend the note-composer region

### Allowed New Files

- `src/components/dashboard/hospitality/operator-workspace/qa-composer/*` — sub-components inside the existing composer region

### Deliverables

- composer with quick-reply templates (per fleet)
- assignee picker (multi-operator)
- "required for advance" toggle
- thread view with SLA overdue badge
- attachment upload (uses F1a)
- markdown formatting (no HTML)

### Cross-Cutting Hooks

Standard Hooks. **i18n:** templates per locale.

### Acceptance Criteria

- post + thread + assign + receipts work
- "required" hooks F4a evaluator

### Reject If

- markdown allows HTML
- attachments bypass F1a

### Required Tests

- e2e: spec G1 posts question
- unit: SLA computation

---

## PR F5c — Owner-Side Q&A Thread UI

### Goal

Wire the **existing chat widget at the bottom-right of the client workspace** (visible in [client-workspace-reference.png](./references/hospitality-portal-surface-system/client-workspace-reference.png)) to surface operator questions and accept Fife's answers. Integrates with stage banner from F2b for unread badge.

### Prereqs

F5a, F2b

### Surface

Client workspace — the existing floating chat widget bottom-right. Already appears in the design as the assistant; F5c extends it (or replaces if the existing assistant is not the right semantic) to host the operator-question thread.

### Allowed Existing Files

- [src/components/portal/FloatingPortalAssistant.tsx](../src/components/portal/FloatingPortalAssistant.tsx) — already lives bottom-right; extend to host the operator-question thread tab alongside the AI assistant

### Allowed New Files

- `src/components/portal/FloatingPortalAssistant/qa-thread/*` — sub-components inside the existing assistant widget

### Deliverables

- thread list on portal
- answer composer with attachments (F1a)
- banner integration: open question count badge
- read receipt back to operator

### Cross-Cutting Hooks

Standard Hooks. **a11y:** keyboard-accessible thread navigation. **i18n.**

### Acceptance Criteria

- owner sees + answers within share-token gate
- read receipts flow

### Reject If

- requires login
- attachments bypass F1a

### Required Tests

- e2e: spec G2 answers
- API: share-token gating

---

## PR F6b — Generator UI

### Goal

Operator picks template + fills term form + generates contract preview inside the **operator workspace recommendation/agreement region**. The reference already reserves space for the recommendation panel; F6b extends it with the agreement builder when the engagement is at proposal/negotiation phase.

### Prereqs

F0a, F6a

### Surface

Operator workspace — extends the existing center-panel recommendation region. Template picker, term form, and PDF preview compose where the reference shows "Our recommendation" + revenue chart + comparison cards.

### Allowed Existing Files

- `src/components/dashboard/hospitality/OperatorWorkspace.tsx` (master PR 3)
- [src/app/api/engagements/[id]/document-runs/route.ts](../src/app/api/engagements/%5Bid%5D/document-runs/route.ts)

### Allowed New Files

- `src/components/dashboard/hospitality/operator-workspace/agreement-builder/*` — sub-components inside the recommendation region

### Deliverables

- template picker (filtered by fleet + locale)
- structured term form (all 13+ F6a fields)
- multi-currency aware (PR 38)
- "Generate" button → `document_runs` insert → poll → render preview
- preview embedded PDF
- supersede prior `document_runs` for same engagement

### Cross-Cutting Hooks

Standard Hooks. **i18n:** form labels keyed.

### Acceptance Criteria

- form captures all term fields
- generated PDF renders inline
- supersede rule enforced

### Reject If

- form posts directly to generator without `document_runs`
- supersede missing
- single-currency

### Required Tests

- unit: term form validation
- API: generate → poll → preview

---

## PR F6c — Approval + Send + Recall Workflow

### Goal

Legal review state, "Send to Fife" advances phase, recall + amend flow.

### Prereqs

F6b, PR 28 (e-signature) — gated

### Surface

- Operator side: composes into the **same operator-workspace recommendation/agreement region as F6b**. Approval workflow appears as state pills on the existing agreement card; "Send to Fife" / "Recall" are buttons in that region.
- Owner side: composes into the client-workspace "Proposal ready" panel — sent contract appears here for review/sign.

### Allowed Existing Files

- `src/components/dashboard/hospitality/OperatorWorkspace.tsx` (master PR 3)
- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx) — owner-side preview

### Allowed New Files

- extend `src/components/dashboard/hospitality/operator-workspace/agreement-builder/*` from F6b with approval state UI

### Deliverables

- approval state machine (`draft → pending_review → approved → sent → signed`)
- `pending_review` requires another operator with reviewer role
- "Send to Fife" advances `negotiation` (force-mode if checkpoint not configured)
- recall: marks current as `superseded`, reverts engagement phase, generates new version
- send notification (PR 11)

### Cross-Cutting Hooks

Standard Hooks. **Notifications:** owner notified on send.

### Acceptance Criteria

- send disabled until approved
- recall preserves audit chain
- second operator required for review

### Reject If

- send without approval
- recall loses prior version

### Required Tests

- unit: state machine
- API: review requires distinct user
- e2e: spec H1 generate → approve → send

---

## PR F7b — One-Time Owner Payment Widget

### Goal

Stripe Elements widget composes into the **client-workspace proposal/agreement region** (the right-side "Proposal ready" panel visible in [client-workspace-reference.png](./references/hospitality-portal-surface-system/client-workspace-reference.png)). Reads amount from F6a.

### Prereqs

F6a, F7a

### Surface

Client workspace — extends the existing "Proposal ready" / agreement region. The widget appears below the contract preview at agreement stage (after `signature.status === 'signed'`).

### Allowed Existing Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx) — extend the existing proposal/agreement region

### Allowed New Files

- `src/components/dashboard/hospitality/widgets/owner-payment/*` — sub-components inside the agreement region
- `src/app/api/portal/[slug]/payment-intent/route.ts`
- `src/app/api/webhooks/stripe-owner/route.ts`
- `supabase/migrations/<next>_owner_payments.sql`

### Deliverables

- `owner_payments` table (full shape: id, engagement_id, tenant_id, stripe_payment_intent_id, amount_cents, currency, status, source ('setup_fee' | 'deposit'), created_at, confirmed_at)
- payment intent creation in operator's connected account (F7a)
- Stripe Elements widget on portal at negotiation + signed-signature
- 3DS / SCA support
- multi-currency (CAD/COP/USD/GBP)
- Stripe Tax integration (PR 38)
- save card on file (Customer + PaymentMethod)
- payment methods: card + ACH (US) + SEPA (EU) where applicable
- success advances `negotiation → signed`
- failure stays at negotiation with retry CTA
- webhook reconciliation idempotent

### Cross-Cutting Hooks

Standard Hooks. **Webhook security:** PR 15 verifier. **Idempotency:** webhook + advance idempotent. **Privacy:** Stripe IDs in DSAR; deletion preserves financial-record retention.

### Acceptance Criteria

- widget renders only when signed + connected account ready
- successful payment advances phase exactly once
- failed payment surfaces retry; no phase advance
- 3DS challenge handled
- multi-currency works

### Reject If

- workspace-subscription product reused
- phase advanced from client
- single-currency
- webhook bypasses verifier

### Required Tests

- migration: table + RLS
- API: payment intent + webhook reconciliation
- API: idempotent webhook
- e2e: spec I2 detects iframe + observes phase advance

---

## PR F7c — Recurring Management-Fee Billing

### Goal

For ongoing management fees (per F6a `recurring_management_fee`), use Stripe Subscriptions to charge owner monthly/quarterly.

### Prereqs

F7b

### Surface

- Owner side: status renders inside the same **client-workspace agreement region** as F7b ("Next charge: Apr 27, 2026 · $850 CAD"). No new region.
- Operator side: subscription health surfaces in the **operator-workspace right rail** (the financial card visible in the reference) — failed-renewal alerts appear as a state pill there.

### Allowed Existing Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx) — owner-side status
- `src/components/dashboard/hospitality/OperatorWorkspace.tsx` (master PR 3) — operator-side health

### Allowed New Files

- extend `src/components/dashboard/hospitality/widgets/owner-payment/*` from F7b

### Deliverables

- `owner_subscriptions` table
- Subscription created at signed phase using saved card
- Auto-retry on failed renewal with operator alert
- Cancel flow on engagement termination
- Multi-currency
- Tax via PR 38

### Cross-Cutting Hooks

Standard Hooks. **Notifications:** owner + operator on renewal events.

### Acceptance Criteria

- subscription bills on schedule
- failed renewal alerts operator
- cancel preserves audit

### Reject If

- subscription tied to workspace-subscription product

### Required Tests

- migration + RLS
- failed-renewal flow

---

## PR F7d — Refund + Dispute + Failed-Payment UI

### Goal

Operator UI to issue refunds, respond to disputes, and view failed payments. Owner sees status updates.

### Prereqs

F7b

### Surface

- Operator side: composes into the **operator-workspace right-rail financial card** (the "Estimated annual revenue" / financial summary region in the reference). Refund + dispute actions appear as buttons on the failed payment row.
- Owner side: status pill on the **client-workspace agreement region** with retry CTA when failed. No modal — inline status only.

### Allowed Existing Files

- `src/components/dashboard/hospitality/OperatorWorkspace.tsx` (master PR 3) — operator-side actions
- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx) — owner-side status

### Allowed New Files

- extend `src/components/dashboard/hospitality/widgets/owner-payment/*` from F7b/F7c

### Deliverables

- refund flow with reason + amount; partial allowed
- dispute response collection (evidence upload via F1a)
- failed-payment retry CTA on owner side
- compliance retention: refunds + disputes tracked 7 years (PR 16 privacy carve-out)

### Cross-Cutting Hooks

Standard Hooks. **Privacy:** retention carve-out documented.

### Acceptance Criteria

- refund issued via operator UI lands in Stripe
- dispute evidence uploads via F1a
- retention covered

### Reject If

- refund bypasses operator UI
- evidence bypasses F1a
- retention not documented

### Required Tests

- API: refund flow
- API: dispute evidence upload

---

# Bottom Line

27 sub-PRs grouped into 10 Foundations and 17 Surfaces, **all composing into the four locked design surfaces** (client-workspace, operator-workspace, fleet-workspace, configure-lifecycle). No new top-level routes; no parallel component trees. If a PR feels like it needs a new surface, the answer is "fold it into the existing one."

| Group | Count | Lands in surface | Production-required |
|-------|-------|------------------|---------------------|
| F0 (intake → fleet binding) | 3 | intake form (existing) + admin API | yes |
| F1 (photos: storage + UI + delete) | 3 | client-workspace photo grid + operator-workspace photo strip | yes |
| F2 (banner + last-seen + notifications) | 3 | client-workspace welcome/stage-progress region | yes |
| F3 (slot schema + resolver + UI) | 3 | configure-lifecycle (schema) + client-workspace action list (UI) | yes |
| F4 (checkpoint engine + data packet + dual mode + regression) | 5 | configure-lifecycle (rules) + operator-workspace (panel + buttons) | yes |
| F5 (Q&A schema + operator + owner) | 3 | operator-workspace note composer + client-workspace floating assistant | yes |
| F6 (term model + generator + approval) | 3 | operator-workspace recommendation/agreement region + client-workspace proposal panel | yes |
| F7 (Stripe Connect + one-time + recurring + refund) | 4 | tenant billing settings (Connect) + client-workspace agreement region (widget) + operator-workspace right rail (financial card) | yes |

**Master-checklist prereqs are non-negotiable.** Master PR 1, PR 2, PR 3 (operator workspace), PR 7, and PR 7.1 (fleet + configure surfaces) must land before the F-PRs that compose into them. Until they do, the operator-side F-PRs sit gated. The demo critical path is "master PR 1 → PR 3 → PR 7 → PR 7.1 → then F-PRs unlock."

**Compressed sequencing for a 4-week window** (assumes master PRs 1/2/3/7/7.1 already merged):
- Sprint 1 — Foundations: F0a, F1a, F2a, F4a, F4b, F6a, F7a
- Sprint 2 — Surfaces: F0b, F1b, F2b, F2c, F4c, F4d, F6b, F7b
- Sprint 3 — Polish: F0c, F1c, F3*, F4e, F5*, F6c, F7c, F7d

Anything not on this list is out of scope until Santiago's first paying engagement runs cleanly on these surfaces. The original "demo" framing has been retired; this is the production v1 plan, anchored to the locked design system.
