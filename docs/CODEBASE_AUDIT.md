
# CoArray Senior Engineering Audit

**Scope:** Code quality, logic correctness, cascading architecture, surgical-cleanup atlas.
**Repo state at audit:** ~239k LOC across 892 source files / 131 test files. 27 files >1,000 LOC = ~22% of all source.
**Branch:** `main`

---

## Executive Summary

**Severity: Yellow trending Red.** Real product, not slop — but four hotspots accrue critical-path debt faster than the rest of the repo absorbs.

- **Type discipline outside API routes is strong** (rare `any`, near-zero `@ts-ignore` in components).
- **Three structural problems**: state architecture, helper duplication, test coverage.
- **Ratings:**
  - Overall code structure: **6/10**
  - Overall logic correctness: **5.5/10**
  - Cascading architecture (CSS/K8s standards): **6/10** — conceptually correct, leaky at seams
  - Boundary discipline (auth, crypto, money, webhooks, version locking): **8-9/10**
  - Interior business logic (state, recovery, validation): **3-5/10**

**The asymmetry is the story:** boundaries are well-defended, interiors are fragile.

---

# Part 1 — Code Quality Audit

## Tier 1: Files That Are Actively Dangerous

### 🔴 [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx) — 6,415 LOC

- **12 inner components** packed into one file; the inner `HospitalityOwnerBlockTree` at line 1085 is itself **3,530 LOC**.
- **14 distinct concerns** mixed in one closure: data fetching, branding/theming, edit state, lifecycle projection, document handling, form validation (`JSON.stringify` dirty diff at 2057), modal management, tree building, drag/drop, token resolution, render dispatch, booking iframe, etc.
- **9 helpers** that should live in `lib/` defined inline: `isNonArrayRecord:102`, `humanizeToken:258`, `formatCompactCurrency:127`, `formatMonthYear:136`, `asString`, `asStringArray`, `parseCurrencyNumber`, `getInitials`, `summarizeRoomName`.
- **Comment density: 0.015%.** One inline comment in 6,400 lines.
- **Test coverage:** name-only smoke import in `tests/unit/hospitality-workspace-rendering.test.ts:35`. Zero behavioral tests.

**Verdict:** Highest-risk file in the repo. A bug here can affect every hospitality customer with almost no safety net.

### 🔴 [src/components/create/ArtefactDashboard.tsx](../src/components/create/ArtefactDashboard.tsx) — 4,659 LOC

- **76 useState calls, 21 useEffect, 27 fetch() sites.**
- **3 confirmed stale-closure bugs**:
  - L1238 — AI extraction POST reads `engagementId`/`draftRoom` without declaring them as deps.
  - L2328 — Notion source sync uses **empty `[]` deps** but does an async fetch.
  - L3702 + L3665 — auto-sync useEffect mutates `evidenceRefreshKey` which retriggers evidence fetch. **Re-entry loop in waiting.**
- **Email-scope endpoint called from 5 places** with no AbortController, no dedup.
- **State variable shadowing:** `loading`/`saving`/`error` declared in both `ParticipantsView:666` and `EngagementSettingsView:817`.
- **Test coverage: zero.**

### 🟠 [src/components/dashboard/ClientPortalWidgets.tsx](../src/components/dashboard/ClientPortalWidgets.tsx) — 4,320 LOC

- 26 useState, 4 useEffect, 5 fetch.
- `JSON.stringify` deep-diff dirty detection at 1565 + snapshot diff at 2059. Runs on render path. Brittle on key-order changes.
- Type safety actually clean (no `any`, no `@ts-ignore`).
- **Test coverage: zero.**

### 🟠 [src/app/dashboard/portal-editor/page.tsx](../src/app/dashboard/portal-editor/page.tsx) — 3,957 LOC

- 21 useState, 7 fetch sites, dirty-state diff at 652 re-runs `normalizeDraft()` on every comparison.
- Local `isNonArrayRecord:1328`, `humanizeSlug:1332`, `humanizeBlockPropKey:1338`, `slugify:284`, `formatRelative:292` — all duplicates of helpers elsewhere.

### 🟠 [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts) — 3,680 LOC

- **Pure transforms interleaved with Supabase I/O.** Pure builders sit beside DB writes (`provisionMeetingTranscriptSupport:3524`, `hydrateHospitalityRoom:3582`).
- **Regex-based error recovery** at 3635-3639: `/persona/i.test(error.message ?? "")`. Will silently break if Supabase changes its error format.
- All Supabase errors throw with no operation/tenant context.

## Tier 2: Systemic Smells

### Helper Duplication — the worst single problem

| Helper | Redefinitions | Notable locations |
|---|---|---|
| `isNonArrayRecord` | **16** | portal-editor:1328, CorporateBlockTree:102, templates:169, block-migration:9, token-resolver:17, editor-preview:12, +10 more |
| `humanizeToken` | **11** | CorporateBlockTree:258, automation-room:227, notifications/runtime:167, fleet-workspace/selectors:28, operator-workspace/selectors:36, +6 more |
| `formatDate` | 9 | each variant slightly different |
| `isExpired` | 4 | token-refresh:169 is exported, but 3 API routes ignore it and rewrite |
| `humanize*` (general) | 23 | scattered |
| `slugify` | 7 | scattered |

### Type Safety — API Routes Are the Soft Underbelly

Outside API routes, `any`/`@ts-ignore` is rare. Inside API routes:

- `src/app/api/artefact/publish/route.ts` — 7 ignores
- `src/app/api/apply/route.ts` — 6 ignores, 5 `any`
- `src/app/api/ingest/document/route.ts` — 4 ignores, 4 `any`
- `src/app/api/decisions/route.ts` — 3 of each
- `src/app/api/webhooks/composio/route.ts` — heavy Composio-SDK casting

**Pattern:** none cast user input — they cast **Supabase query-builder responses**. No typed Supabase wrapper. Fix this once, kill all 30+ ignores in one sweep.

### Test Coverage Gaps (>800 LOC + zero direct test imports)

| File | LOC | Tests |
|---|---|---|
| `CorporateBlockTree.tsx` | 6,415 | name-only |
| `ArtefactDashboard.tsx` | 4,659 | **none** |
| `ClientPortalWidgets.tsx` | 4,320 | **none** |
| `portal-editor/page.tsx` | 3,957 | **none** |
| `EngagementComposer.tsx` | 3,027 | **none** |
| `CommunityCreateWizard.tsx` | 2,524 | **none** |
| `blocks.ts` | 2,257 | **none** |
| `revenue-room/builders.tsx` | 2,543 | 2 refs only |

**~28k LOC of stateful client code with no behavioral test coverage.**

### Production Hygiene

- **Debug logs left in prod**: `WidgetCard.tsx` lines 220-319 — 12 `console.log` calls prefixed `[upload]`/`[generate]`/`[auto]`. `RevenueRoomClientPortal.tsx:940-976` — 5 `[autosave]` logs.
- **Mock fixtures bundled into prod**: `src/components/dashboard/mock.ts` (1,296 LOC) imported by 6 non-test files including `src/app/api/engagements/[id]/portal-state/route.ts`.

### What Is Genuinely Good

- Type discipline outside API routes is strong.
- Hospitality `lib/` layer has real test coverage for the projector and templates.
- Sanitizers in portal-editor are defensive and well-isolated.
- `templates.ts` is the cleanest large file in the repo.
- Three TODO/FIXME markers in 239k LOC (debt is structural, not abandoned).

---

# Part 2 — Logic Audit (Rated)

## Scorecard

| Domain | Score | One-line verdict |
|---|---|---|
| Hospitality lifecycle / projector logic | **4/10** | Works on happy path; silent fallbacks and unbounded recursion under stress |
| Client-side concurrency (UI effects) | **4/10** | `cancelled` flags everywhere but **no AbortControllers**; one confirmed re-entry loop |
| Dirty-state diffing | **3/10** | `JSON.stringify` against non-idempotent normalizers — false positives waiting to fire |
| Error recovery (UI) | **3/10** | Optimistic updates with no rollback. Errors set status flags but leave state mutated |
| API route business logic | **6/10** | Mixed: webhooks excellent, public mutations leaky |
| Input validation (Zod coverage) | **4/10** | ~15 of 40+ routes use schemas; rest trust JSON shape |
| Auth & tenant isolation | **6/10** | Admin path is clean; many queries trust RLS without explicit `tenant_id` filters |
| Idempotency (automation API) | **9/10** | `Idempotency-Key` enforced + stored. Genuinely solid |
| Idempotency (hospitality hydrate) | **3/10** | `hydrateHospitalityRoom` regenerates share token on every call |
| Optimistic concurrency on blocks | **8/10** | Dual-check version locking with replay-on-conflict — exemplary |
| Token refresh races | **6/10** | No mutex; two simultaneous expired-token requests both refresh |
| Webhook signature verification | **9/10** | Composio uses timing-safe compare with tolerance window |
| Crypto / secrets discipline | **9/10** | `crypto.timingSafeEqual`, `crypto.randomUUID`, no hardcoded keys |
| Money / currency | **9/10** | No float arithmetic anywhere. Safe by construction |
| Date/time correctness | **6/10** | UTC comparisons; one demo session uses naive `new Date()` |
| Domain modeling (3 hospitality personas) | **4/10** | Same state machine, semantically different stages, bolted on |
| State machine guards / illegal-state representation | **3/10** | Anything can transition to anything; switches have silent default cases |

**Aggregate: 5.5 / 10.** Boundaries solid, interior fragile.

## Critical Logic Issues

### Hospitality Lifecycle / Projector

- **`mapPhaseToRevenueStage:234`** silently maps unknown input to `"discovery"`. A typo "delievery" reverts to intake stage.
- **`resolveLifecycleStage:576`** has no guard rails. Immigration template can reach any of 4 stages, owner can reach any of 4 — but they're semantically different sets. Code doesn't model this constraint.
- **`hydrateHospitalityRoom` is NOT idempotent** — share token regenerated each call (3599-3601), upsert at 3629 doesn't include share_token in conflict key, so old token is invalidated.
- **`mergeHospitalityTemplateDraft:412-462` is lossy** — implementation is `{ ...next }`. If base has fields not in next, deleted. Arrays of different lengths silently truncated.
- **`normalizeTemplateBlock:182-203`** recurses on children with no depth bound. Stack-overflow possible.

### UI Concurrency

- **No AbortControllers anywhere.** All async useEffect cleanup uses `cancelled` boolean flags. Slow network requests can't be cancelled at HTTP layer.
- **`ClientPortalWidgets.tsx:1682-1714`** — 450ms debounced save with `setTimeout`. If component unmounts mid-debounce, timeout still fires and mutates unmounted state.
- **`portal-editor/page.tsx:687`** — `publish()` calls `save()` inside `if (isDirty)`, but `isDirty` not in `publish()`'s deps. Stale closure.

### Dirty-State Diff Failures

- `ClientPortalWidgets:1565`: ref reset works after save, but if nested objects are cloned differently per render (spread operator), string differs even when content identical → spurious save loop.
- `portal-editor:652`: doesn't reset after save. Calls `normalizeDraft()` on every comparison. Asymmetry: normalize on load, send raw on save → server receives incomplete data.

### API Route Logic

| Route | Score | Primary Risk |
|-------|-------|--------------|
| `artefact/publish` | 4 | Race conditions (slug collision, atomic write) |
| `apply` | 5 | No auth, orphaned records if cascade fails |
| `ingest/document` | 6 | **No auth, multi-tenant leak, no size limits** |
| `decisions` | 5 | **No auth, race on stage transition** |
| `webhooks/composio` | 7 | Solid; webhook signature verified, idempotent |
| `engagements/.../portal-invites` | 6 | Race on create/update, no transaction |
| `portal/[slug]/access` | 7 | Read-only, parallel queries, good multi-tenant |
| `tenant/.../share-token` | 6 | Race on POST (last-write-wins), error leaks |

**Critical fixes:**
1. `ingest/document/route.ts:26` — Add `requireAuth()` and ownership check on `artefactId`.
2. `artefact/publish/route.ts:70-111` — Wrap slug collision + insert in single DB transaction.
3. `decisions/route.ts:47-52` — Use conditional update: `.update().eq("stage", "pending")` to prevent race.
4. `apply/route.ts:108-202` — Wrap member + profile + artefact + rooms + sections in transaction or RPC.

### Cross-Cutting

- **Input validation:** ~15 of 40+ routes use Zod. Worst: `demo/[token]/program/route.ts:49-50` does `const body = await request.json(); const { room_schema, section_schema, stage_config } = body;` then applies directly to `.update()`.
- **Silent catch blocks:** 30+ instances. Worst: `portal/[slug]/claim/route.ts` does `body = {}` on catch — silently swallows parse errors.
- **State sync UI ↔ Server:** No refetch pattern visible. Portal editor mutates locally, no server reconciliation after save.

## The Six Slop-Tumour Patterns

### 🦠 1. Silent default fallback

```ts
// automation-room.ts:234
switch (phase) {
  case "proposal": return "recommendation";
  // ...
  default: return "discovery";  // typo silently maps to intake
}
```

**Rule:** every switch over a finite domain must `assertNever(x)` in default.

### 🦠 2. JSON.stringify for dirty/equality

```ts
// portal-editor/page.tsx:652
return JSON.stringify(draft) !== JSON.stringify(normalizeDraft(active.slug, active.draft));
```

Why: key order matters, normalize re-runs every comparison, normalize is non-idempotent, asymmetry between load/save.

**Rule:** use structural equality lib (fast-deep-equal) or a single source of truth (server returns canonical, client tracks "saved" flag).

### 🦠 3. Optimistic update with no rollback

```ts
// ArtefactDashboard.tsx:721
setParticipants((current) => [...current, data.participant]);
// fetch fails → array still has the optimistic entry
```

**Rule:** capture pre-state and `setX(prev)` on error. Or be pessimistic.

### 🦠 4. Effects that mutate state used in another effect's deps

```ts
// ArtefactDashboard.tsx:3702 — depends on evidenceRefreshKey
// ArtefactDashboard.tsx:3665 — increments evidenceRefreshKey
// → cycle
```

**Rule:** an effect's deps must never include state the effect itself sets.

### 🦠 5. Read-modify-write across two queries

`decisions/route.ts`, `apply/route.ts:138-189`, `artefact/publish/route.ts:70-111` — none atomic.

Counter-example done right: `engagements/[id]/rooms/[roomKey]/blocks/[blockId]/route.ts:40-92` — dual-check version locking with conflict replay.

**Rule:** any read→decide→write goes inside a Postgres function/RPC OR uses `.eq("version", expected)`.

### 🦠 6. `await request.json()` then destructure

Drives the 30+ `@ts-ignore` in API layer.

**Rule:** every `await request.json()` is followed *immediately* by `Schema.safeParse()`. No exceptions.

---

# Part 3 — Cascading Architecture (CSS / Kubernetes Standards)

## What you actually have today

```
Tenant (multi-tenant root)
├── slug, owner, settings, status
├── tenant_members (owner | admin | editor | viewer)
│
├── portal_templates  ← operator-authored structure
│   ├── (tenant_id, slug) UNIQUE
│   ├── draft JSONB        — work-in-progress
│   ├── published JSONB    — locked snapshot
│   └── portal_template_versions(version, status, template_json)
│
├── fleets  ← audience cohorts
│   ├── (tenant_id, slug) UNIQUE
│   ├── system fleets (corporate/owners/investors/cleaners)
│   └── fleet_overrides(ownership_key → value_json)
│         + fleet_override_history (immutable audit log)
│
└── engagements  → portal_instances
    ├── portal_template_version_id (FK, ON DELETE RESTRICT)
    ├── fleet_config_pin_at TIMESTAMPTZ  — frozen override snapshot
    ├── published_snapshot_json JSONB    — frozen full render
    └── portal_instance_versions(snapshot_json)
```

**Cascade rules (as enforced today):**

| Category | Defined at | Override allowed by |
|---|---|---|
| `brand` | Template (operator) | **Nobody** — locked |
| `audience` | Template default | Fleet, Portal |
| `lifecycle` | Template | Portal only |
| `engagement` | — | Portal only |

**Precedence**: Portal > Fleet > Template, except `locked: true` fields (`scope/resolver.ts:52-71`).
**Snapshot semantics:** copy-on-publish. Published portals frozen; later template/fleet changes don't reach them.

## CSS Cascade — what's right, what's missing

| CSS rule | Yours | Verdict |
|---|---|---|
| **Origin** (user-agent → user → author) | template → fleet → portal | ✅ correct hierarchy |
| **Specificity** (inline > id > class > element) | innermost wins | ✅ same idea |
| **Source order** (later wins within tier) | last-write-wins on `fleet_overrides` upsert | ⚠️ no `!important` to break ties cleanly |
| **`!important`** (escape specificity) | `locked: true` flag on brand only | ❌ asymmetric — only brand can lock; fleet can't lock against portal |
| **`inherit`/`initial`/`revert`/`unset`** keywords | none — implicit fallback to template defaults | ❌ no way to say "explicitly reset to template default" vs "override with empty" |

**The CSS lessons missing:**
1. `!important` should be a first-class flag at every layer, not just brand.
2. `unset`/`revert` keywords missing — `is_deleted` boolean overloaded.
3. Source order is implicit — fine now, problem when policy templates / fleet inheritance arrive.
4. Cascade is *one-shot*, not continuous. CSS recomputes on every layout. Yours snapshots once.

## Kubernetes Patterns — what's right, what's missing

| K8s primitive | Yours | Verdict |
|---|---|---|
| **Namespaces** (hard tenant boundary + RBAC) | tenant + RLS + `requireTenantRequestRole()` | ✅ done well |
| **RBAC roles bound to scope** | tenant_members.role | ⚠️ but **3 parallel role systems** |
| **Owner references** (parent FK) | `ON DELETE CASCADE` from tenant | ✅ correct |
| **Finalizers** (cleanup before delete) | none | ❌ missing |
| **Spec / Status separation** | `published_snapshot_json` conflates both | ❌ critical gap |
| **`managedFields` (per-field provenance)** | resolver returns per-field provenance, but snapshots/status do not persist or expose it | ⚠️ partial (Issue 8) |
| **Reconciler / Controller** (close spec→status loop) | none | ❌ critical gap |
| **CRD versioning + conversion webhooks** | `schemaVersion 2/3` migration on read | ⚠️ ad-hoc |
| **ResourceVersion / optimistic concurrency** | block-level dual-check | ✅ where present |
| **Admission webhooks** (validate at write) | ~15 of 40+ routes use Zod | ❌ inconsistent |
| **Labels / selectors** (cross-cutting grouping) | hardcoded fleet FKs | ⚠️ rigid |
| **Default merging / strategic merge patch** | full snapshot in fleet_overrides | ⚠️ no diff merge |
| **Field-ownership modes** (`required` / `forbidden` / `overridable` / `system_computed`) | only `locked: true` on brand | ❌ single-mode lattice (Issue 7) |
| **ServiceAccount** (identity per workload) | service-role client server-only | ✅ used correctly |

## Cascading sense-check

| Lens | Score | One-line verdict |
|---|---|---|
| CSS-style field precedence | **7/10** | Resolver contract is coherent: fixed scope order, compile-time categories, predictable last-wins semantics, and lock support |
| Kubernetes-style control plane | **4/10** | Object lifecycle is under-modeled: no spec/status split, no reconciler, no finalizers, mixed pin semantics |
| Write-surface alignment | **5/10** | Resolver model is cleaner than the writer surface; `surface_policy` blob still bypasses the per-key story |
| Support/debuggability | **6/10** | Better than it first looks because resolver provenance exists, but it dies before snapshots, APIs, or UI can use it |
| Overall cascading architecture | **5.5/10** | Good precedence model, incomplete propagation model |

**The sense-check in one sentence:** CoArray already has a respectable **field-resolution engine**, but it does **not yet have a real control plane** around that engine.

- **CSS lens:** this is mostly sane. Template → fleet → portal is a legible override stack, categories are explicit, and `locked` behaves like a narrow `!important`.
- **K8s lens:** this is not mature yet. The system snapshots well, but it does not reconcile, surface drift, or separate desired state from observed state.
- **Product lens:** the main leak is mismatch between **what the resolver can express** and **what the write APIs/storage currently encode**.

## The Six Architecture Issues

### 🔴 Issue 1: Three role hierarchies instead of one

- **WorkspaceRole** (`owner|editor|viewer`) — legacy
- **TenantRole** (`owner|admin|editor|viewer`)
- **ParticipantRole** (`lead_consultant|consultant|client_contact|client_observer|observer`)

`requireAuth.ts:213-224` silently flattens `admin → owner` when normalizing tenant role to workspace role.

**Concrete leak:** `hospitality/templates/[slug]/route.ts:39-41` uses `requireWorkspaceRole(["owner", "editor"])` for template mutation. Should be `requireTenantRequestRole(["owner", "admin"])`.

**Fix:** collapse WorkspaceRole into TenantRole; deprecate `requireWorkspaceRole`.

### 🔴 Issue 2: Spec/Status conflation in `published_snapshot_json`

In K8s: Deployment has Spec ("3 replicas") and Status ("currently 2/3"), reconciler closes the loop.

In CoArray:
- `portal_templates.published` is spec-like (operator's intent)
- `fleet_overrides` is also spec-like (tenant's intent)
- `portal_instances.published_snapshot_json` is **both** — output of merging spec at publish time AND the runtime state.

Result: change spec, nothing recomputes status. `load-published-portal-runtime.ts:111-113` reads snapshot as-is.

**Effect:** tenant flips a fleet override toggle, hits save, sees toast "saved". Existing engagements continue rendering against old override values frozen at `fleet_config_pin_at`. There's no UI surface telling them this.

**Underlying issue: three time domains conflated in one blob.**

| Domain | Question it answers | Should live in |
|---|---|---|
| Design-time spec | "What does the operator want this portal to be?" | `portal_instance_spec` (FK refs to template_version + fleet_override_snapshot) |
| Runtime status | "What is the system computing right now? Drifted? Stale? Reconciled when?" | `portal_instance_status` (controller-written, never user-written) |
| Published-time snapshot | "What did the client actually see at this publish, hash-verified, immutable?" | `portal_snapshots` (one row per publish, content-addressable) |

`published_snapshot_json` is doing the job of all three. That's why there's no `status.drift_detected` to flip and no separate snapshots audit trail to compare freshness against.

**Fix:**
1. Split `portal_instances` into `portal_instance_spec` (intent — refs to template_version + fleet_override_snapshot) and `portal_instance_status` (controller-written: `last_reconciled_at`, `drift_detected`, `provenance_json` — see Issue 8).
2. Carve `published_snapshot_json` into a separate `portal_snapshots` table, one row per publish, immutable + content-addressable. Public portal route reads `current_snapshot_id`, not the JSONB blob.
3. Add reconciler watching `portal_template_versions.published_at` and `fleet_overrides.updated_at` bumps, flagging affected portals as `drift_detected` (Issue 3).
4. UI surface: "12 portals are on template v3, current v4. Re-project?"

### 🟠 Issue 3: No reconciler / no controller-style cascade propagation

K8s has controller-runtime: every resource type has a controller that watches changes and reconciles.

**Audit found zero workers reconciling:**
- Template → portal_instance projection: doesn't exist
- Fleet override → engagement re-pin: doesn't exist (engagements pinned at creation, never re-pinned)
- Block schema migration: only runs on read, never persists migrated form

**Fix:** add `portal_reconciler` job. Runs on schedule + on-publish-event. Inputs: `portal_instances.spec_template_version_id`. Outputs: re-snapshots when out of sync, with queue + kill-switch.

### 🟠 Issue 4: Cascade scope too narrow at the fleet layer

Scope-category system says fleets can only override `audience` — but `configure-lifecycle.ts:17-25` lists *five* surface-policy keys fleets can edit:
```
stageLabels, stageGuidance, documentLibrary, gateRequirements, nextSteps
```

Stored under single ownership key `"field.fleet.surface_policy"` — bypassing per-field cascade resolver. **Two fleet-override mechanisms running in parallel.**

**Fix:** collapse surface-policy into per-key ownership entries. Every overridable property gets its own ownership key.

### 🟠 Issue 5: Pin semantics inconsistent (two clocks)

- `portal_template_version_id` — content-addressable hash-like pin
- `fleet_config_pin_at` — timestamp-based, requires O(n) historical reconstruction

**Fix:** snapshot current `fleet_overrides` row-set into a `fleet_override_snapshot` table, give it an ID, point engagement at it. Now content-addressable.

### 🟡 Issue 6: No finalizers / cascade cleanup is naive

`ON DELETE CASCADE` handles DB rows. Does NOT clean up:
- Composio webhook subscriptions
- Stripe customer records
- Live deal-room observations
- Email scopes / sync cursors
- Storage objects

**Fix:** `tenant_lifecycle_jobs` table. Tenant deletion enqueues finalization jobs. Tenant becomes `status = "terminating"` and read-only until all complete.

### 🟠 Issue 7: Field ownership is a boolean, not a lattice

The cascade resolver knows one mode: `locked: true` on brand ([`scope/resolver.ts:52-71`](../src/lib/scope/resolver.ts#L52-L71)). Every other field is implicitly "later layer wins." That collapses several legitimate ownership intents into one:

| Mode | Meaning | Today |
|---|---|---|
| `required` | Layer must set this; downstream layers can't disable | only brand, asymmetric |
| `forbidden` | This layer cannot write this field, even if it tried | not enforced — resolver merges anyway |
| `overridable` | Layer sets a default; downstream can change | implicit default behavior |
| `defaultable` | Layer suggests a value; downstream can ignore | indistinguishable from `overridable` |
| `system_computed` | No layer can write; only controllers | conflated with spec fields in `published_snapshot_json` (Issue 2) |

**Concrete leak:** [`scope/ownership-table.ts`](../src/lib/scope/ownership-table.ts) returns rows that the resolver checks for `locked` only. A fleet override that *should* be `forbidden` (e.g., portal cannot disable a fleet-required widget per Issue 4) is not rejected — the override is silently merged and the lower-precedence layer wins. The configure-fleet UI has no way to communicate "this field is fleet-required, you can't turn it off."

**Fix:** extend `getScopeOwnershipRow()` to return `{ owner, mode, allowedOverrides[] }`. Resolver enforces mode at merge time and throws `OwnershipViolation` instead of silently merging. Surface violations in the configure-fleet UI as warnings, not 500s. CSS analogue: this is `!important` per layer + `revert-layer` keyword, generalized.

### 🟠 Issue 8: Provenance exists in the resolver, but not in the runtime model

Today: the resolver already computes per-field provenance (`scope`, `locked`, `ignoredScopes`) at merge time. That is good. But `published_snapshot_json` is still the only durable portal payload, and that payload does **not** persist or surface the provenance alongside the resolved JSON.

So support cases still hit a wall in practice — "why is the property-score widget visible on Fife's portal?" often still requires re-running the resolver locally with the same inputs and diffing by hand, because the runtime snapshot the product reads does not carry the explanation with it.

K8s solved this with `managedFields` (server-side apply tracks the manager that owns each field). CoArray is halfway there: the **resolver-side** data exists, but the **runtime-side** persistence and explainability do not.

Target shape:

```ts
type ProvenanceMap = Record<string /* field path */, {
  value: unknown;
  source_layer: "tenant" | "template" | "fleet" | "portal";
  source_object_id: string;     // e.g., "fleet_blueprint_version_8"
  source_revision: number;
}>;
```

Stored on `portal_instance_status.provenance_json` (Issue 2 split). Powers:
- **Support UI** — "This widget is on because Fleet Blueprint v8 set `widgets.property_score.visible = true`. Override unavailable: field is fleet-required."
- **Drift detection** — re-resolve and diff provenance maps to identify which layer's change cascaded.
- **Audit** — every published snapshot's provenance is recoverable from the inputs alone (snapshot becomes a function of immutable versions + provenance hash).

**Fix:** keep the existing resolver provenance, but persist it alongside resolved state when the reconciler writes `portal_instance_status` (Issue 2 + Issue 3 fix). Add a debug route `/api/portals/:id/explain?field=widgets.property_score.visible` that returns the provenance row. In other words: the missing step is not "compute provenance," it is "carry provenance through to the runtime surfaces."

## The 17 Phase 1-5 Architectural Changes

### Phase 1: Boundary discipline (1 week)
1. Collapse WorkspaceRole into TenantRole. Delete `requireWorkspaceRole` calls.
2. Route template mutations through `requireTenantRequestRole(["owner", "admin"])` at `hospitality/templates/[slug]/route.ts:39`.
3. Add `service_role_usage_audit`: every `getAdminClient()` call logs reason.

### Phase 2: Cascade cleanup (1-2 weeks)
4. Decompose `surface_policy` blob into per-ownership-key entries.
5. Promote `locked: boolean` to a full ownership-mode lattice (`required | forbidden | overridable | defaultable | system_computed`), per-key per-layer. Resolver enforces modes and throws `OwnershipViolation` instead of silently merging. (Issue 7)
6. Add `unset` vs `revert` semantics to fleet_overrides. Split `is_deleted` into `intent: "unset" | "revert" | "set"`.

### Phase 3: Spec/Status separation (2-3 weeks)
7. Split `portal_instances` into `portal_instance_spec` (intent) and `portal_instance_status` (controller-written). Carve `published_snapshot_json` into a third table `portal_snapshots` (immutable, content-addressable, one row per publish). Three time domains, three storage locations. (Issue 2)
8. Replace `fleet_config_pin_at` with `fleet_override_snapshot_id` (content-addressable, immutable).
9. Add `portal_reconciler` worker. Runs on cron + on-publish event.
10. Add drift UI: dashboard widget shows "X portals on stale template version".
11. Persist the resolver's existing `(resolved, provenance)` output alongside `portal_instance_status`. Add `/api/portals/:id/explain?field=...` debug route. (Issue 8)

### Phase 4: Lifecycle hygiene (1-2 weeks)
12. Add finalizer-style cleanup for tenant deletion. Three-state: `active → terminating → deleted`.
13. CRD-style schema versioning: conversion functions run at *publish* time, not read time.
14. Admission validation: every API route gets `Schema.safeParse()` at line 1.

### Phase 5: Consolidation (ongoing)
15. `src/lib/shared/`: kill the 16 `isNonArrayRecord`, 11 `humanizeToken`, 9 `formatDate` duplicates first.
16. Single `cascade-resolver` module for the merge logic.
17. Document the cascade: `docs/architecture/CASCADE.md` showing scope categories, ownership-mode lattice, provenance map shape, propagation timing.

---

# Part 4 — The Long-Way Atlas (Surgical Changes #17–60)

## Pattern A: Doing the same expensive thing twice (or more) per render/request

### 17. Dirty check normalizes the draft on every keystroke
`isDirty` at `portal-editor:652` calls `normalizeDraft(active.slug, active.draft)` every render. **Short way:** memoize the normalized baseline once when `active` changes; compare via single `===` on a deep-equal helper.

### 18. Refetch after every save
`portal-editor:675, 704, 727` all call `await loadTemplates()` after save/publish/revert. **Short way:** save endpoint should return the full updated row; client just calls `setTemplates(updateOne(prev, response.template))`.

### 19. `buildHospitalityPortalState` runs twice in `rebuildHospitalityPortalState`
`automation-room:3437` — wrapper computes state, then calls `buildHospitalityPortalState` again. **Short way:** one function with `previous?` parameter.

### 20. `getHospitalityTemplate(slug)` called twice in same render
`portal-editor:432 + 460`. **Short way:** one `useMemo` returning `{ template, portfolioPreview, fallbackStages }`.

### 21. Deep clone via `JSON.parse(JSON.stringify(...))`
`ClientPortalWidgets:1930`, `CommunityCreateWizard:1422`. **Short way:** `structuredClone(value)` — native, faster, handles dates/maps/sets correctly.

### 22. `.toLowerCase().includes(query)` evaluated 4× per filtered item
`IngestionQueue:153-156`, `CaseCard:1112-1115`. **Short way:** lowercase query once outside loop.

### 23. Same `.find()` on the same array, 7 times
`ClientPortalWidgets:1270-1276` defines `findWidget()` and calls it 7× — including twice on same line. **Short way:** `const widgetByType = useMemo(() => new Map(widgets.map(w => [w.type, w])), [widgets])`.

### 24. Two `.find()` calls on `state.rooms` per render
`ExpandedRenderer:75-76`. Same Map fix.

### 25. Files route does 4 sequential `.find()` calls with `??`
`engagements/[id]/files/route.ts:60-64`. Four scans of same array. **Short way:** one pass with priority lookup table.

## Pattern B: Sequential awaits where parallelism is free

### 26. `/api/apply` does 5 dependent-looking-but-mostly-independent awaits
`apply/route.ts:138-202`. **Short way:** Postgres function `apply_member_intake` doing all five inserts atomically. Saves ~4× round-trips, fixes the orphan-on-failure bug.

### 27. `/api/artefact/publish` inserts rooms+blocks in nested sequential loops
`artefact/publish/route.ts:154-232`. **Short way:** collect all rows first, two batched `.insert([...])` calls. Or one RPC. Saves 1+N+N round-trips per publish.

### 28. Slack/Discord channel sync loops sequentially
`sync.ts:434, 460`. **Short way:** `Promise.allSettled(channelIds.map(id => fetchSlackMessages(id)))`.

### 29. Integration sync loop is sequential
`sync.ts:1199`. **Short way:** allSettled with concurrency cap (e.g. 4).

### 30. MFA factor delete loop
`admin/support/workspace:627`. **Short way:** `Promise.all(factors.map(f => deleteFactor(f.id)))`. Or check Supabase Auth admin bulk endpoints.

## Pattern C: Manual joins in JS that Postgres should do

### 31. Engagement counts per fleet built in JS
`fleets/route.ts:69`. Fetch all engagements, loop to build Map. **Short way:** SQL `SELECT fleet_id, COUNT(*), COUNT(*) FILTER (WHERE phase IN ('signed','delivery')), MAX(updated_at) FROM engagements GROUP BY fleet_id`.

### 32. Client-name enrichment via JS Map
`tenant/portals/route.ts:121`. **Short way:** `.select("*, client:clients(name)")`.

### 33. Hospitality portals double-enrichment
`hospitality/portals/route.ts:131-159`. **Short way:** select with relations + `DISTINCT ON (engagement_id) ORDER BY completed_at DESC` for latest run.

### 34. Updates route joins blocks→rooms in JS
`updates/route.ts:139`. **Short way:** `.select("*, room:engagement_rooms(key, label, visibility)")`.

### 35. Evidence candidate manual join via composite key
`evidence/route.ts:111`. Builds `source_type || ':' || source_id` keys, two fetches, JS Map join. **Short way:** fix the data model so the FK is direct. The composite key is the smell.

### 36. Email integration two-query fallback
`ingestion/route.ts:133-143`. Try Gmail, then Outlook. **Short way:** `.in("provider", ["gmail", "outlook"]).order("priority")`.

### 37. Composio WhatsApp observer: two queries
`webhooks/composio/route.ts:946-963`. **Short way:** one query with `.or("config_json->>phoneNumberId.eq.X,connection_ref.eq.X")`.

## Pattern D: Branching that should be a data table

### 38. The 30-case `renderBlock` switch
`CorporateBlockTree.tsx:4975+`. 30 cases, each 40-300 lines. **Short way:**

```ts
const renderers: Record<BlockType, FC<BlockProps>> = {
  relationship_masthead: RelationshipMasthead,
  property_snapshot: PropertySnapshot,
  // ...
};
const Renderer = renderers[block.type] ?? UnknownBlock;
return <Renderer {...props} />;
```

Saves ~700 LOC. Each block component independently testable.

### 39. `resolveLifecycleStage` 5-deep nested switches
`lifecycle-projector.ts:576-668`. **Short way:**

```ts
const stageMap: Record<TemplateSlug, Record<RevenueStage, LifecycleStage>> = {
  immigration: { discovery: "under_review", recommendation: "consultation_booked", ... },
  corporate: { discovery: "intro", ... },
};
return stageMap[templateSlug]?.[stage] ?? "intro";
```

Saves ~90 LOC.

### 40. `mapPhaseToRevenueStage` and `roleTone` are switches over data
`automation-room:234-249`. **Short way:** `const PHASE_TO_REVENUE_STAGE = { ... } as const`.

### 41. Provider cursor switch in sync.ts
`sync.ts:717-774`. **Short way:** `const CURSOR_FIELD: Record<Provider, keyof Cursor> = { gmail: "lastEmailId", slack: "lastSlackTs", ... }`.

### 42. 21 switches in `revenue-room/builders.tsx`
~300 LOC of switch noise. Convert to record-based dispatch.

### 43. Persona dataPack code duplicated, not unified
`buildCorporateDataPack` (270 LOC), `buildOwnerStageOverrides` (117), `buildOwnerStageWidgets` (106), `buildCorporateStageOverrides` (119), `buildCorporateStageWidgets` (748). **Short way:**

```ts
const PERSONA_CONFIGS: Record<TemplateSlug, PersonaConfig> = {
  corporate: { fields: [...], widgets: [...], overrides: ... },
  owner: { ... },
  immigration: { ... },
};
function buildDataPack(persona: TemplateSlug, seed: SeedData) { ... }
```

Saves ~400-700 LOC. New persona = config row, not three new builder functions.

### 44. Substring-match state machines
`lifecycle-projector:303, 470`. `.toLowerCase().includes("signed")` — matches "Half-signed and pending" incorrectly. **Short way:** the underlying signal is an enum on the database side. Stop converting to free text.

### 45. 7 type guards that are just discriminated-union tag checks
`structured-blocks.ts:233-259`. `isProjectBlock`, `isSkillBlock`, etc. — each just `block.type === "X"`. **Short way:** the tag itself is the type guard. Delete the seven helpers.

### 46. `VALID_PHASES` defined in 5 different files
`engagements/[id]/phase/route.ts:9`, `tenant/portals/[portalId]/phase/route.ts:11`, `live-deal-room/runtime.ts:131`, `promote-stage-suggestion.ts:13`, `tenant/crud.ts:22`. **Short way:** `src/lib/constants/phases.ts` exporting one `as const` tuple + derived type.

### 47. Stringly-typed status fields throughout
**Zero TypeScript enums** in codebase. **Short way:** const-tuple-as-const at the type definition site.

## Pattern E: Wrapper layers that add nothing

### 48. Three factory functions for one block creation flow
`blocks.ts:2217-2257`. `createHospitalityTemplateBlock` calls `parseHospitalityTemplateBlock`. `parseHospitalityTemplateBlockTree` maps the second across an array. **Short way:** one `parseTemplateBlock` function with overloads.

### 49. `revenue-room/builders.tsx` exports 74 things, 5-7 are imported
**Short way:** split into 4 focused files. Mark internal helpers as non-exported.

### 50. `mergeHospitalityTemplateDraft` doesn't merge
`templates.ts:412-462`. Implementation is `{ ...next }`. **Short way:** rename to `replaceTemplateDraft` to match behavior, or write the actual merge.

## Pattern F: Manual reimplementation of standard primitives

### 51. Hand-rolled `setTimeout`-based debounce in 9 components
`RevenueRoomClientPortal:954`, `ClientPortalWidgets:1693`, `FloatingPortalAssistant:88,272`, `CommunityCreateWizard:802,807`, +4 more. **Short way:** one `useDebouncedCallback(fn, ms)` hook.

### 52. Composio client extracts identity via 6+ fallback paths
`client.ts:246-293` tries 6 places for an email. `client.ts:482-496` tries 4 nested paths for phone. **Short way:** Zod schema with `.transform()` producing normalized `ConnectedAccountIdentity`.

### 53. `cloneBlockPropValue<TValue>(value: TValue): TValue` is identity
`blocks.ts:2034`. Generic clone that doesn't actually clone. **Short way:** `structuredClone(value)`. Or delete it.

### 54. Manual retry/backoff outside of `withRetry`
`src/lib/integrations/retry.ts` exists and is solid. Most of the codebase doesn't use it. **Short way:** every external call in `src/lib/integrations/clients/*` should funnel through `withRetry`.

### 55. Token refresh has no mutex
`token-refresh.ts:25-134`. Two concurrent expired-token requests both refresh. **Short way:** in-process `Map<integrationId, Promise<Credentials>>`. First caller starts; rest await existing promise.

## Pattern G: Code paths that pretend to be smart

### 56. Regex-based DB error recovery
`automation-room:3635-3639` — `/persona/i.test(error.message)`. **Short way:** check `error.code === "42703"` (Postgres `undefined_column`). The error code is stable; the message is not.

### 57. JSON path traversal with isNonArrayRecord chains
`portal/[slug]/page.tsx:473-504` — five sequential `isNonArrayRecord(...) ? ... : null` chains. **Short way:** `PortalStateSchema.parse(engagement.portalState)`.

### 58. Manual fallback cascade for template properties
`automation-room:3393-3422`. `Array.isArray(t.x) ? t.x : fallback.x` repeated four times. **Short way:** `const safeTemplate = TemplateSchema.parse({...fallback, ...input})`.

### 59. Manual `seen` Set for de-duplication
`hospitality/portals/route.ts:144`. **Short way:** SQL `DISTINCT ON (engagement_id) ORDER BY completed_at DESC`.

### 60. Engagement count flags computed by hand
`phase === "signed" || phase === "delivery"` to decide "is active". **Short way:** generated column `is_active` on engagements, or a view. Index it, query directly.

---

# Part 5 — The Meta-Patterns (the rules behind the rules)

If you internalize these six, ~80% of slop tumours never grow:

1. **Compute once per scope, not once per access.** Map > repeated `.find()`. Memoized normalized form > re-normalize per render. Schema parse > per-field guard chains.
2. **Prefer data structures to control flow.** A `Record<Key, Value>` lookup is always more reviewable than a 30-case switch. The compiler can verify exhaustiveness; humans cannot read 30 cases.
3. **Push joins to the database.** SQL was *designed* for relational joins. Building Maps in JS to join two queries is rebuilding a worse query planner with worse caching and no indexes.
4. **One source of truth per concept.** `VALID_PHASES` exists 5 times; `isNonArrayRecord` exists 16 times. Each duplication is a future drift bug.
5. **Validate at the boundary, trust within.** Once a Zod parse passes, downstream code stops asking "is this a string?" Functions accept typed input; type guards exist only at IO edges.
6. **Name = behavior.** `mergeTemplate` that doesn't merge, `cloneValue` that doesn't clone, `findX` that does N lookups — every name lying is a tumour seed.

## Three habits to prevent new tumours

1. **When AI generates an effect**, ask "what happens if this fires twice?" If the answer isn't obvious, it's wrong.
2. **When AI generates an API route**, ask "where's the Zod parse?" If it's not on line 1 of the handler, send it back.
3. **When AI generates business logic with a switch**, ask "what does it do on unexpected input?" If the answer is "returns the default value", it's a tumour.

---

# Part 6 — Combined Surgical Plan, Re-Ranked

## Tier 0 — One day of mechanical wins (no design decisions)
- #14 (consolidate isNonArrayRecord/humanizeToken/formatDate)
- #46 (one VALID_PHASES file)
- #47 (status enums via const-tuple-as-const)
- #21 (structuredClone)
- #51 (one debounce hook)

## Tier 1 — One week (real refactoring, low risk)
- #2 (typed Supabase wrapper, kills 30+ `@ts-ignore`)
- #38, #39, #40, #41 (switches → records)
- #45 (delete redundant type guards)
- #55 (token refresh mutex)
- #50 (rename `mergeTemplate` to match reality)

## Tier 2 — One to two weeks (correctness)
- #26 (Postgres function for /api/apply transaction)
- #27 (batch room/block insert)
- #31, #32, #33, #34, #35 (DB joins, not JS joins)
- #37 (one OR query for WhatsApp lookup)
- #48 (collapse three factories into one)
- #56, #58 (Zod parse instead of fallback chains)

## Tier 3 — Two weeks (real architecture moves)
- Phase 3 spec/status split + reconciler (changes #7, #8, #9, #10)
- Phase 2 cascade cleanup (changes #4, #5, #6)

## Tier 4 — As the codebase calls for it
- #43 (unify persona builders into config table)
- #49 (split builders.tsx into focused modules)
- #38 (split `renderBlock` switch into per-block components — biggest LOC win but invasive)

---

## Realistic Outcomes if Tiers 0–2 ship

- **~1,500-2,000 LOC removed**
- **40+ `@ts-ignore` deleted**
- **3 confirmed race conditions closed**
- **5–10 round-trips per page-load avoided**

That's about three engineer-weeks with no behavior change.

## The Enzyme Strategy

Slop tumours are killed by enzymes, not by surgery.

**Make it a recurring sweep, not a one-time cleanup.** A two-hour Friday session every other week, picking one Tier 0/1 item from this list, will outpace the rate at which AI-assisted PRs grow new ones.

The "right test for 100% clean": when a new operator joins your team, they should be able to draw the cascade diagram correctly from reading the schema, without asking. Right now they couldn't — because the schema says "audience-only fleet" while the configure UI says "fleet edits five categories". Fix that first.
