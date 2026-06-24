# CoArray Cascading Architecture — Source of Truth

This is the load-bearing document for tenant → template → fleet → portal data
cascade. If you are about to write or modify a feature that touches scope
boundaries, **read this first** so future-you doesn't grow a slop tumour.

> If anything in this document drifts from the actual behavior of the resolver
> in [src/lib/hospitality/scope/resolver.ts](../../src/lib/hospitality/scope/resolver.ts),
> the **resolver wins**. Update this document.

---

## 1. The four-tier model

```
Tenant
└── Template (operator-authored structure)
    └── Fleet (audience cohort: corporate / owner / investor / cleaner)
        └── Portal (a single live engagement surface)
```

| Tier | Owner | Role | Storage |
|---|---|---|---|
| **Tenant** | The customer org | Multi-tenant root | `tenants`, `tenant_members` |
| **Template** | Operator (you) | Defines workflow shape | `portal_templates(draft, published)` + `portal_template_versions` |
| **Fleet** | Tenant owner / admin | Audience cohort + override container | `fleets` + `fleet_overrides` (+ `fleet_override_history`) |
| **Portal** | Engagement participants | One live customer surface | `engagements` → `portal_instances(published_snapshot_json)` |

Property data is **not** part of the cascade. It hangs off the engagement and
is read-only context (see `HOSPITALITY_FIELD_CATEGORY_DESCRIPTIONS.property`).

---

## 2. Scope categories — what gets to override what

Defined in [src/lib/hospitality/scope/categories.ts](../../src/lib/hospitality/scope/categories.ts)
with **compile-time enforcement**.

| Category | Owner scope | Placeable at | Notes |
|---|---|---|---|
| `brand` | template | template **only** | Tenant brand blueprint. **Not overridable.** |
| `audience` | template (or fleet) | template + fleet + portal | The cascade-friendly category. |
| `lifecycle` | template (definition) → portal (state) | template + portal (no fleet) | Per-engagement runtime state. Fleet does not participate. |
| `engagement` | portal | portal **only** | One live engagement's artifacts and operator work. |
| `property` | — | not in cascade | Read-only property context. Skip the resolver entirely. |

**The rule of thumb:** "Could two different fleets in the same tenant want this
to be different?" → audience. "Is this branding for the whole tenant?" →
brand. "Is this a fact about one customer?" → engagement. "Is this lifecycle
machinery?" → lifecycle.

---

## 3. Resolution order (the actual cascade)

Defined in [`HOSPITALITY_SCOPE_ORDER`](../../src/lib/hospitality/scope/types.ts)
and consumed by [`resolveLayered`](../../src/lib/hospitality/scope/resolver.ts):

```
template → fleet → portal
```

**Algorithm** (one cycle per field key):

1. Start with no `chosen` value.
2. Walk scopes in order: `template`, `fleet`, `portal`.
3. For each scope that has a candidate at this key:
   - If we have no `chosen` yet → take this candidate.
   - If `chosen.locked === true` → ignore the new candidate, log it under `ignoredScopes` provenance.
   - Otherwise → replace `chosen` with the new (more specific) candidate.

Result: **Portal wins, unless an upstream scope locked the value.** This is
the CSS specificity model with `locked` playing the role of `!important`.

> **CSS analogy.** Origin = template, fleet, portal. Specificity = innermost
> wins. `locked: true` = `!important` — escapes normal precedence.

---

## 4. What's frozen vs live

CoArray is **copy-on-publish**, not live-inherit.

| When this changes… | …does this happen? |
|---|---|
| Operator publishes a new template version | Existing portals **do not** re-render. They stay pinned to their `portal_template_version_id`. New engagements get the new version. |
| Tenant changes a fleet override | Existing engagements pinned at `fleet_config_pin_at` see the **historical** override set. New engagements after the change see the new value. |
| Engagement updates property data | Already-published portal snapshot is **not** rebuilt. Portal fields keyed off property data only refresh on republish. |

This is intentional — it prevents a template edit from breaking 32 live
customer portals. The trade-off is **drift**: an engagement on template v3
won't pick up template v4's fixes until someone republishes.

There is **no reconciler today** that watches for upstream changes and
re-projects portals. (See "Architecture follow-ups" below.)

---

## 5. Permission boundaries

| Layer | Read | Write |
|---|---|---|
| Tenant settings | tenant_members (any role) | `owner` / `admin` |
| Template (`portal_templates.draft`) | tenant_members | currently `requireWorkspaceRole(["owner","editor"])` — should be `requireTenantRequestRole(["owner","admin"])` per audit |
| Template publish (`portal_templates.published`) | tenant_members | `owner` / `editor` (workspace) |
| Fleet config (`fleet_overrides`) | tenant_members | `owner` / `admin` only — enforced at API + RLS ([fleet-config:17-56](../../src/app/api/fleet-config/route.ts#L17)) |
| Engagement / portal instance | participants + tenant_members | engagement participants per-role |
| Public portal (slug + share token) | anonymous (token-gated, timing-safe compare) | n/a |

**Operator vs tenant boundary.** Platform admins (`platform_admins` table,
SSO-required) can act on any tenant. Tenants cannot access another tenant's
data. RLS enforces tenant isolation at the database layer; API routes also
filter by `tenant_id` defensively.

---

## 6. Helper layer (canonical imports)

After PR #14 / #46 / #47, these are the **single source of truth**:

| Need a… | Import from |
|---|---|
| `isNonArrayRecord` | `@/lib/shared/type-guards` |
| `humanizeToken` | `@/lib/shared/text-utils` |
| `EngagementPhase` / `VALID_PHASES` / `isEngagementPhase` | `@/types/engagement` |
| `CheckpointStatus` / `CHECKPOINT_STATUSES` / `isCheckpointStatus` | `@/types/checkpoint` |
| `ParticipantRole` / `PARTICIPANT_ROLES` / `isParticipantRole` | `@/types/participant` |
| Typed Supabase reads (untyped tables) | `@/lib/supabase/typed-query` (`db()`, `artefactRow()`, etc.) |
| Debounced UI callback | `@/hooks/useDebouncedCallback` |

Do not redefine these locally. If you find a redefinition, replace it with the
import — that is a slop tumour, full stop.

---

## 7. Architecture follow-ups (not yet shipped)

Items called out in [CODEBASE_AUDIT.md](../CODEBASE_AUDIT.md) that change the
shape of the cascade and have not been implemented:

1. **Decompose `field.fleet.surface_policy`** — currently this single
   ownership key carries 5 sub-fields (stageLabels, stageGuidance,
   documentLibrary, gateRequirements, nextSteps). The resolver supports
   per-key overrides; the writer only allows the blob. Decomposing makes
   the cascade resolver match the writer surface.
2. **Spec / status separation on `portal_instances`.** Today
   `published_snapshot_json` is both intent (computed from upstream at
   publish time) and observed state (what gets rendered). K8s pattern is to
   split them. Then a reconciler can detect drift.
3. **Reconciler / drift detector.** A worker that watches
   `portal_template_versions.published_at` and `fleet_overrides.updated_at`
   for changes and flags affected portals as out-of-sync.
4. **Finalizers on tenant deletion.** `ON DELETE CASCADE` handles DB rows
   but does not clean up: Composio webhook subscriptions, Stripe customer
   records, storage objects, sync cursors, deal-room observations. Add a
   finalizer queue.
5. **Admission validation** (Zod parse on every `request.json()` boundary).
   ~15 of 40+ routes do this today. Make it 40 of 40.
6. **Single role hierarchy.** Today: `WorkspaceRole`, `TenantRole`,
   `ParticipantRole`. Collapse the first two — `WorkspaceRole` is the legacy
   pre-multi-tenant model and is normalized away in `requireAuth.ts:213-224`.

---

## 8. Anti-patterns to refuse in code review

If you see any of these in a PR, send it back:

- Defining `isNonArrayRecord`, `humanizeToken`, or `formatDate` in a route
  or component (see §6).
- Hard-coding a list of phases/roles/statuses inline rather than importing
  from the const-tuple-as-const constants (see §6).
- A new query that fetches A, then fetches B by `A.foreign_key`, then joins
  in JS via a `Map`. Use Supabase relation syntax: `.select("*, b:bs(name)")`.
  See PR #32, #34, #33 for examples.
- A switch statement over a finite domain that ends in `default: return X`
  for unknown input. Use `assertNever(value)` so a typo at the call site is
  a compile error, not a silent fallback.
- `JSON.stringify(a) !== JSON.stringify(b)` as a dirty/equality check.
  Either use `fast-deep-equal`, or track a "saved" boolean by the server
  response. The stringify approach is order-sensitive and re-runs
  non-idempotent normalizers.
- Optimistic state mutation without a rollback path. If the PATCH fails,
  the UI must `setX(previousValue)`. Otherwise the user sees the new value
  forever and assumes it saved.
- An `await request.json()` followed by direct destructure or property
  access. Always `Schema.safeParse(body)` immediately after.
- Boilerplate that asserts a Supabase row shape with `as MyRow`. Add an
  entry to [`src/lib/supabase/typed-query.ts`](../../src/lib/supabase/typed-query.ts)
  instead, so the cast lives in one named place.
- Hand-rolled `setTimeout`-based debouncing. Use `useDebouncedCallback`.

---

## 9. When in doubt

- Resolver behavior: read [src/lib/hospitality/scope/resolver.ts](../../src/lib/hospitality/scope/resolver.ts) directly.
- Categories: [src/lib/hospitality/scope/categories.ts](../../src/lib/hospitality/scope/categories.ts) — the type-level rules are
  enforced at compile time. If TypeScript accepts your `defineScopeOwnershipRow`
  call, the row is structurally valid for its category.
- Tests: the existing `tests/unit/fleet-storage/*.test.ts` and
  `tests/unit/hospitality-scope-resolver.test.ts` are the executable
  documentation of cascade behavior. New cascade work should add tests next
  to them.
- Audit context: [CODEBASE_AUDIT.md](../CODEBASE_AUDIT.md) has the full
  diagnostic that produced this document.
