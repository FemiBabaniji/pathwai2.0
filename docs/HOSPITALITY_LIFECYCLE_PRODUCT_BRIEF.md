# Hospitality Lifecycle Product Brief — Sign-Off Required

Status: Awaiting product sign-off
Audience: Product owner, hospitality lead (the **platform operator**, not tenants)
Last Updated: 2026-04-26
Estimated read time: 15 minutes
Estimated decision time: 30 minutes

> **Scope note:** The decisions in this brief are for the platform operator. They define what ships as code via PR 4.8. Tenants (admins of an operator's installation) **do not** edit stages or gate structure — they only tick which template-provided slots are required to advance, via PR 7.1's configure mode. The locks below are operator product decisions, not tenant-exposed configuration.

Related docs:
- [HOSPITALITY_LIFECYCLE_DIFFERENTIATION_PLAN.md](./HOSPITALITY_LIFECYCLE_DIFFERENTIATION_PLAN.md) — full engineering plan + product writeup
- [HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md](./HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md) — master sequence

## Architectural guardrail

Per-audience lifecycle definitions are **not** a layered cascade slot.

- The cascade (`template -> fleet -> portal`) resolves field-level overrides.
- Lifecycle definitions are whole-object swaps selected by `engagement.fleet_id`.
- `category: 'lifecycle'` in the ownership table covers lifecycle state at portal scope and shared scaffolding at template scope.
- It does **not** mean fleet owns a field-level lifecycle override surface.

This brief locks the **definition objects** engineering will load via `getLifecycleDefinition(audience)`. If product signs off on these locks, engineering implements them beside the cascade, not inside it.

## Why this brief exists

Engineering is ready to ship PR 4.8 (per-audience lifecycles) the moment product closes four decisions. This brief is each decision written as a proposal + explicit ask. Approve, red-pen specific cells, or reject the whole proposal. No open-ended design discussion required.

If product approves all four locks as-is, PR 4.8 opens immediately. If product wants edits, the brief shows exactly which cells need new values — engineering rewrites only those cells.

## How to read this brief

Each section has:
- **Proposal** — engineering's recommended answer, drawn from the differentiation plan
- **Why this shape** — the reasoning, in one paragraph
- **Ask** — the specific yes/no or red-pen decision product owns

Mark each Ask with one of:
- **✅ Approve as-is** — engineering ships the proposal
- **✏️ Approve with edits** — list the specific cells to change
- **❌ Reject** — engineering reopens the design

## Decision register

This is the shortest version of the brief. If product wants the fast path, decide this table and the rest of the doc becomes supporting rationale.

| Lock | Proposal | Product decision |
|---|---|---|
| Lock 1 — Stage tuples | 5-stage tuples per audience; `owner`, `corporate`, `investor`, cleaner only if shipped | ☐ Approve ☐ Edit ☐ Reject |
| Lock 2 — Gate proofs | Named proof required for every forward transition; advisory server model in v1 | ☐ Approve ☐ Edit ☐ Reject |
| Lock 3 — Content matrix | Shared surface families, audience-specific metrics/docs/copy | ☐ Approve ☐ Edit ☐ Reject |
| Lock 4 — Cleaner decision | Option A: cut cleaners from audience union | ☐ Approve ☐ Edit ☐ Reject |

If any cell is marked `Edit`, product must annotate the exact rows below. Engineering should not infer edits from discussion notes.

---

## Lock 1 — Per-audience stage tuples

### Proposal

Five stages per audience, structurally distinct (no audience reuses another's tuple).

| Audience | Stage 1 | Stage 2 | Stage 3 | Stage 4 | Stage 5 |
|---|---|---|---|---|---|
| Owner | `inquiry` | `revenue_fit` | `management_agreement` | `unit_onboarding` | `active_management` |
| Corporate | `intro` | `commercial_fit` | `master_agreement` | `account_onboarding` | `active_account` |
| Investor | `intro` | `diligence` | `commitment` | `reporting_setup` | `ongoing_reporting` |
| Cleaner (only if Lock 4 = ship) | `onboarded` | `assigned` | `in_service` | `completed` | `invoiced` |

### Why this shape

Every audience splits into two acts: pre-sign (Acts 1–3) and post-sign (Acts 4–5). The post-sign stages reflect how each audience's *durable* relationship actually behaves:

- Owner — operations and management
- Corporate — repeat usage and account growth
- Investor — quarterly reporting cadence (years long)
- Cleaner — task completion and invoicing

Five stages is the minimum to express both acts. Fewer flattens the post-sign relationship into a single "active" bucket and erases per-audience differences.

### Ask

> Approve, edit specific stage names, or add/remove stages?

Common red-pen edits to consider:
- Should owner have an explicit `off_boarding` 6th stage when contracts end? (Currently treated as terminal in v1.)
- Should corporate have a renewal/expansion 6th stage? (Currently treated as terminal.)
- Should investor `ongoing_reporting` have a wind-down terminal stage?
- Are any stage names operator-jargon that should change for customer/operator clarity?

### Product output

If edited, return the final tuples in exactly this form:

| Audience | Final stages |
|---|---|
| Owner | `________ -> ________ -> ________ -> ________ -> ________` |
| Corporate | `________ -> ________ -> ________ -> ________ -> ________` |
| Investor | `________ -> ________ -> ________ -> ________ -> ________` |
| Cleaner (only if shipped) | `________ -> ________ -> ________ -> ________ -> ________` |

---

## Lock 2 — Gate proofs per stage transition

### Proposal

Each stage transition requires a named proof. Without proof, the operator cannot advance the engagement.

#### Owner

| From → To | Proof required |
|---|---|
| `inquiry` → `revenue_fit` | Property fit confirmed; introductory call complete |
| `revenue_fit` → `management_agreement` | Revenue model agreed; draft management agreement issued |
| `management_agreement` → `unit_onboarding` | Signed management agreement on file |
| `unit_onboarding` → `active_management` | Listing live; first booking accepted |

#### Corporate

| From → To | Proof required |
|---|---|
| `intro` → `commercial_fit` | Travel volume validated; invoicing terms outlined |
| `commercial_fit` → `master_agreement` | Commercial structure agreed; MSA draft issued |
| `master_agreement` → `account_onboarding` | Signed MSA; billing entity confirmed |
| `account_onboarding` → `active_account` | First booking placed and confirmed |

#### Investor

| From → To | Proof required |
|---|---|
| `intro` → `diligence` | Thesis alignment confirmed; NDA executed |
| `diligence` → `commitment` | Diligence package delivered and reviewed |
| `commitment` → `reporting_setup` | Capital committed; subscription docs signed |
| `reporting_setup` → `ongoing_reporting` | First quarterly report delivered |

### Why this shape

A stage without a gate is decoration. The proof is what makes the lifecycle a *contract* with the operator instead of a vibe. Operators advance engagements based on real evidence, customers see honest progress, and the operator workspace can show "what's missing to advance" instead of "click to advance and hope."

### Ask

> Approve all proofs, edit specific cells, or change the gate model entirely?

Two upstream design questions are bundled into this lock:

- Should gates be **server-enforced** (cannot transition without proof) or **advisory** (operator can override with rationale)? Engineering default: advisory in v1, with the proof shown in the operator workspace as a "missing requirements" panel.
- Should gates show as customer-visible progress on the client portal? Engineering default: yes, abstracted (e.g., "agreement signed ✓" not "internal proof X delivered").

### Product output

If edited, return the final gate sheet in exactly this form:

| Audience | From stage | To stage | Required proof |
|---|---|---|---|
| Owner | `________` | `________` | `____________________________________________` |
| Owner | `________` | `________` | `____________________________________________` |
| Corporate | `________` | `________` | `____________________________________________` |
| Corporate | `________` | `________` | `____________________________________________` |
| Investor | `________` | `________` | `____________________________________________` |
| Investor | `________` | `________` | `____________________________________________` |

Decision toggles:
- Server-enforced gates in v1: Yes / No
- Customer-visible gate progress in v1: Yes / No

---

## Lock 3 — Widget content matrix per audience

### Proposal

Surface families stay constant across audiences. Three things vary per audience: metrics, document types, copy/tone.

| Surface family | What stays constant | Owner content | Corporate content | Investor content |
|---|---|---|---|---|
| Summary header | Heading + 3–4 metric tiles | Property revenue MTD, last distribution, occupancy | Active bookings, MTD spend, invoice status | NAV, total committed, last distribution |
| Asset shelf | File grid + viewer | Mgmt agreement, property docs, distribution statements | MSA, invoices, booking history | PPM, commitment letter, quarterly reports, tax docs |
| Timeline | Event stream | Bookings, distributions, maintenance | Bookings placed, invoices issued, payments | Capital calls, distributions, reports filed |
| Stakeholder panel | People cards | Account manager, property ops | Account exec, travel ops, billing contact | GP, IR contact, fund admin |
| Action plan | Checklist | Stage-bound owner actions | Stage-bound corporate actions | Stage-bound investor actions |
| Commercial panel | KPI tiles | Revenue split, fees, distributions | Total spend, avg stay, booking volume | Net IRR, DPI, commitment status |
| Confidence panel | Proof cards | Track record, comps, permits | SLA evidence, references, security posture | Audited financials, GP track record, fund admin attestation |
| Stage timeline | Stage rail | Owner stage tuple from Lock 1 | Corporate stage tuple from Lock 1 | Investor stage tuple from Lock 1 |

### Tone defaults

- Owner — warm, clarity-forward, revenue-focused
- Corporate — efficient, professional, transactional
- Investor — formal, transparent, evidence-heavy

### Why this shape

The cascade contract from PR 4.5/4.75 says structure is template-owned and audience differences live at fleet scope. So every surface stays the same shell across audiences; the *contents* differ. This keeps the renderer simple (one set of components) while the experience feels audience-correct.

### Ask

> Approve the matrix, red-pen specific cells, or reject the surface set?

Specific decisions inside this lock:

- For each row, are the metric/document/event lists complete, or should additions land?
- Do any audiences need a surface family the matrix doesn't include? (e.g., a `legal_panel` for investors during diligence?)
- Are any surfaces *not* needed for an audience? (e.g., does cleaner — if shipped — really need a confidence panel?)

If product can't lock the matrix in one sitting, engineering can split: ship Lock 3 in two waves (waves at PR 4.8 and PR 6 polish), but the per-audience metric set on the Summary header must land at PR 4.8 because it drives the lifecycle definition.

### Product output

If edited, return changes as discrete rows:

| Surface family | Audience | Add / Remove / Replace | Final content |
|---|---|---|---|
| `________` | `owner / corporate / investor / cleaner` | `add / remove / replace` | `____________________________________________` |
| `________` | `owner / corporate / investor / cleaner` | `add / remove / replace` | `____________________________________________` |

If no rows are returned, engineering treats the proposal matrix as approved.

---

## Lock 4 — The cleaner decision

### Recommendation: **Cut cleaners from the audience union**

### Why

The cleaners fleet exists in `fleets` (migration 053) but has:
- no lifecycle definition
- no real portal template (the existing one is `is_planned: true` placeholder)
- no clear product story for "cleaner as portal audience"

Cleaner workflows (assignment, completion, supplies, payment) are operational dispatching, not relationship management. The portal abstraction adds nothing here.

Cutting cleaners narrows `Audience` from four slugs to three (`corporate | owners | investors`), removes a row from `fleets` for system-seeded tenants, and shrinks the design surface PR 4.8 has to defend.

### Cost of shipping cleaners instead

Shipping requires:
- a real cleaner-shaped lifecycle (not a renamed owner clone)
- a real surface set tuned for cleaner workflows (task lists, schedule, supplies — not commercial KPIs or document shelves)
- a real product story for who logs in and what they accomplish

Estimate: ~1.5x the implementation work of the other three audiences, with no revenue case unless cleaners-as-portal is on the v1 roadmap.

### Ask

> **Option A — Cut.** Migrate `fleets` to remove the system-seeded cleaners row. Narrow `Audience` to `'corporate' | 'owners' | 'investors'`. Remove the placeholder portal template.
>
> **Option B — Ship.** Commit to the cleaner lifecycle, surface set, and product story this quarter. Section 3 of the differentiation plan grows a fourth row.

Engineering recommendation: Option A unless there is a concrete revenue case from a cleaning-ops customer this quarter.

### Product output

Choose one:

- `Option A — Cut cleaners from the audience union`
- `Option B — Ship cleaners as a real portal audience`

If `Option B`, product must also supply:
- cleaner user persona in one sentence
- top 3 cleaner outcomes in the portal
- surfaces cleaners do **not** need

---

## What happens after product signs off

When all four locks are closed (each with ✅, ✏️ + listed edits, or ❌):

1. Engineering opens **PR 4.8** with the locked stage tuples, gates, surface matrix entries, and audience set.
2. The PR ships in one merge per the master checklist's strict-PR contract, but reviews phase by phase (A schema → B per-audience modules → C TS reconciliation → D stage summaries → E content schemas).
3. **PR 5** (real document truth, no seeded fallbacks) opens immediately after PR 4.8 merges. Lock 3's document type rows are the input to PR 5's empty-state design.
4. **PR 6** (visual alignment) is the final shape. By then, every audience has correct stages, gates, and content; PR 6 polishes the look without changing data flow.

Before PR 4.8 opens, engineering will also update the master checklist wording to match the signed brief exactly. This brief is the product source of truth for stage names and gate names until that sync happens.

If product red-pens specific cells, engineering rewrites only those cells. The rest of the brief stays approved.

If product rejects a whole lock, engineering pauses PR 4.8 and reopens that section's design with product. The other locks remain in their decided state.

## One-page sign-off sheet

Print and tick:

- [ ] **Lock 1 — Stage tuples:** ✅ approve / ✏️ edit / ❌ reject
- [ ] **Lock 2 — Gate proofs:** ✅ approve / ✏️ edit / ❌ reject
  - Server-enforced gates? Y / N
  - Customer-visible gate progress? Y / N
- [ ] **Lock 3 — Content matrix:** ✅ approve / ✏️ edit / ❌ reject
  - Need additional surface families? List: ____________________
  - Surfaces to remove for any audience? List: ____________________
- [ ] **Lock 4 — Cleaner decision:** Option A (cut) / Option B (ship)

Sign: ____________________ Date: ____________________

When this sheet returns signed, PR 4.8 opens.
