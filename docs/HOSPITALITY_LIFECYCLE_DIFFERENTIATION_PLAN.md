# Hospitality Lifecycle Differentiation Plan (PR 4.8)

Status: Draft — pending product locks below (PR 4.5 and PR 4.75 are merged)
Audience: Product, tech lead, senior reviewer
Last Updated: 2026-04-26

## Architectural note: lifecycle definitions are not on the cascade

Per-audience lifecycle definitions (stage tuples, transitions, gates, qualification domains, stage-bound document types) are **whole-object swaps** keyed by `engagement.fleet_id`, exposed via `getLifecycleDefinition(audience)`. They are not field overrides resolved through `resolveLayered`. They do not appear as rows in the ownership table.

This is a deliberate split with PR 4.5 / PR 4.75:

- **The cascade** (`template -> fleet -> portal`) resolves field-level overrides. `category: 'lifecycle'` rows in the ownership table cover lifecycle *state* (per-engagement, portal-scoped) and any cross-audience lifecycle scaffolding (template-scoped). Fleet is excluded from `placeableAt` for `category: 'lifecycle'`.
- **Lifecycle definitions** are objects, not fields. There is no meaningful "owner workflow with cleaner overrides applied at field granularity" — workflows differ wholesale by audience. So they sit beside the cascade, selected wholesale by `engagement.fleet_id`, not merged into it.

Everywhere this doc says "fleet-owned lifecycle definition," read it as "per-audience lifecycle definition selected by `engagement.fleet_id`." The fleet does not own a layered slot in the cascade for this; it owns the *identity* of the definition module to load.

## Architectural note: lifecycle definitions are operator-owned, not tenant-editable

The product locks below define what the **platform operator** ships as code via PR 4.8. **Tenants (admins of an operator's installation) do not edit lifecycle definitions** — not stages, not transitions, not gates as structure, not document type catalogs.

What tenants *can* configure (via PR 7.1's configure mode) is **which of the existing template-provided slots are required to advance**. Tenants tick boxes; they don't reshape workflows. This is intentionally narrower than self-service stage authoring in CRM tools — the trade-off is template coherence over per-tenant flexibility.

If a tenant requests a new stage, a renamed stage, a new field, a different surface — that is a template change, which means a code change and redeploy by the platform operator. The product locks below are therefore product decisions for *the platform owner*, not exposed knobs for tenants.

When this doc says "audience-shaped stages" or "per-stage gates," read it as "operator-authored, code-defined, shipped via PR 4.8." Tenant-side configuration is exclusively the requirement-toggle UI in PR 7.1.

Related docs:
- [HOSPITALITY_LIFECYCLE_PRODUCT_BRIEF.md](./HOSPITALITY_LIFECYCLE_PRODUCT_BRIEF.md) — sign-off-ready brief that converts the four locks into yes/no decisions
- [HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md](./HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md) — PR 4.8 spec sits in the master sequence
- [HOSPITALITY_SCOPE_OWNERSHIP_TABLE.md](./HOSPITALITY_SCOPE_OWNERSHIP_TABLE.md) — cascade contract this PR consumes
- [HOSPITALITY_FLEET_AUDIENCE_RULES.md](./HOSPITALITY_FLEET_AUDIENCE_RULES.md) — Audience enum and category rules this PR depends on

## Purpose

This document does two things at once:

1. Captures the **product writeup** for how the three real hospitality audiences differ — their journeys, their gates, their proofs, their widget content.
2. Specifies the **engineering plan** that lands those differences in code without breaking the cascade contract from PR 4.5 / PR 4.75.

Read sections 1–4 as product strategy. Read sections 5–7 as the implementation contract. Read section 8 as the gating list product must lock before code can start.

## 1. Why this PR exists

### The current mess

Today there are three seeded lifecycles (`owner`, `corporate`, `investor`) and they all reuse the same four-stage skeleton: `review → proposal → agreement → onboarding`. That shape is a property-acquisition flow. It works for owners, barely for corporate, and not at all for investors. The cleaner fleet has no lifecycle at all.

Two stage enums coexist. The seed JSON uses four stages; the TS domain at `src/lib/hospitality/domain/lifecycle-record.ts` uses seven (`submitted | under_review | action_needed | qualified | proposal_ready | agreement_pending | onboarding_starting`). Tests reference values (`'recommendation'`, `'ready'`) that exist in neither enum. Engagement-to-lifecycle binding is by string slug, not foreign key. Qualification domains are hardcoded in a SQL switch in migration 076.

### The cost of leaving it

- Operator workflows for non-owner audiences are forced into owner-shaped progression, so the operator workspace shows the wrong gates and the wrong proofs.
- Adding a new audience requires editing a SQL switch, the TS domain enum, and the seed function — three places, easy to forget one.
- The cleaners fleet exists in the system but cannot be used because no lifecycle backs it.
- Tests cannot be made green without inventing fake stage values, which is exactly the kind of fakery the global rules ban.

### What unblocks after this PR

- PR 5 stops being ambiguous about "documents" because document types are stage-bound and stages are audience-bound.
- The operator workspace can show audience-correct gates and proofs.
- Per-audience qualification, recommendations, and stage transitions become real, not cosmetic.
- The cleaners fleet either gets a real lifecycle or gets formally cut from the audience enum.

## 2. The three audiences (and the cleaner question)

### Owner — relationship motion, then operations

A property owner who hands their property to the operator to manage. The operator earns by managing the property well over years.

What the owner needs from the portal:
- Confidence the operator can deliver revenue
- Clarity on the management agreement
- Ongoing visibility into property performance, bookings, distributions
- Predictable distribution timing

The journey has two acts:
- **Act 1 (acquisition):** the owner decides whether to sign. Short, decisive.
- **Act 2 (management):** the owner watches the operator perform. Long, durable.

Most of the revenue and most of the trust live in Act 2. Operators routinely under-design this act because they are sales-motion biased.

### Corporate — B2B account motion, then repeat usage

A company that books premium apartments for traveling employees. The operator earns by repeat bookings under a master agreement.

What corporate needs from the portal:
- Predictable invoicing and payment terms
- Easy booking and rebooking flow
- Expense reporting and audit trail
- Account-level metrics (usage, spend, average stay)

The journey:
- **Act 1 (account open):** legal, commercial, master agreement.
- **Act 2 (usage):** repeated bookings, monthly invoicing, account growth.

The win in corporate is *not* a single transaction. It is *retention and expansion of usage*. Stage progression should reward retention signals, not single-event closes.

### Investor — capital cycle

A capital partner funding the operator's expansion. The operator earns by deploying capital, generating returns, and reporting transparently.

What investor needs from the portal:
- Diligence material during evaluation
- Commitment paperwork and capital call mechanics during deployment
- Quarterly performance reporting forever after
- Distribution timing and tax documents

The journey:
- **Act 1 (commitment):** thesis fit, diligence, signed commitment.
- **Act 2 (reporting):** the entire ongoing relationship — quarterly cadence, sometimes for a decade.

Almost the entire relationship lives in Act 2. The portal must look genuinely different in reporting mode than in commitment mode.

### The cleaner question

The cleaners fleet exists in the seeded `fleets` table but has no lifecycle, no real template, and no clear product story. Their needs (assignment, completion, invoicing, supplies) are operational dispatching, not a relationship portal. Two valid options:

1. **Cut cleaners from the audience union.** Migrate `fleets` to remove the system-seeded cleaners row, narrow `Audience` to `'corporate' | 'owners' | 'investors'`. Cleaner workflows live in a dispatching tool, not the portal.
2. **Ship a real cleaner lifecycle.** Audience-correct stages: `onboarded → assigned → in_service → completed → invoiced`. Different surface set (no commercial KPIs, no documents shelf, mostly task lists and timestamps).

**Recommendation:** option 1 unless there is concrete product demand for cleaners-as-portal-audience this quarter. Cleaners-as-audience inflates the surface area without revenue. **Product must pick before PR 4.8 opens.**

## 3. Lifecycle archetypes (stages and gates)

A stage list without gates is decoration. The gate is the *proof that unblocks moving forward*. Below: stages, what each gate requires, and what stage-bound surfaces exist there.

### Owner lifecycle

| Stage | Gate to next stage | Operator surfaces here |
|---|---|---|
| `inquiry` | Confirmed property fit + introductory call complete | Lead context, property snapshot, qualification panel |
| `revenue_fit` | Revenue model agreed, draft management agreement issued | Revenue model, projection, comparable performance |
| `management_agreement` | Signed management agreement on file | Agreement viewer, signature status, e-sign flow |
| `unit_onboarding` | Listing live, first booking accepted | Setup checklist, listing readiness, first-booking signal |
| `active_management` | (terminal in v1; no auto-progression) | Performance dashboard, distribution log, ongoing KPIs |

### Corporate lifecycle

| Stage | Gate to next stage | Operator surfaces here |
|---|---|---|
| `intro` | Travel volume validated, invoicing terms outlined | Account context, travel volume, decision-makers |
| `commercial_fit` | Commercial structure agreed, MSA draft issued | Pricing model, term sheet, expected booking cadence |
| `master_agreement` | Signed MSA, billing entity confirmed | Agreement viewer, billing setup, account ID issued |
| `account_onboarding` | First booking placed and confirmed | Booking flow setup, employee directory, billing test |
| `active_account` | (terminal; account growth, not state change) | Usage dashboard, monthly invoice cycle, account growth metrics |

### Investor lifecycle

| Stage | Gate to next stage | Operator surfaces here |
|---|---|---|
| `intro` | Thesis alignment confirmed, NDA executed | Pitch material, fund context, NDA status |
| `diligence` | Diligence package delivered and reviewed | Diligence room, Q&A log, data room access |
| `commitment` | Capital committed, subscription docs signed | Commitment letter, signature status, capital call schedule |
| `reporting_setup` | First quarterly report delivered | Reporting cadence config, distribution schedule, tax doc setup |
| `ongoing_reporting` | (terminal; cadence-driven) | Quarterly report viewer, capital account, distribution log |

### Stages are a product contract, not an engineering convenience

Each `gate` cell above is a real product decision. If product cannot articulate what proof moves an engagement forward, that stage is not real and should not ship.

## 4. Widget content per audience (same surfaces, different content)

The cascade contract says surface *families* are template-owned and surface *content schemas* are fleet-owned (per-audience). The portal renderer reads `audience → stage → surface → content` and looks up the active fleet's content schema for each surface.

| Surface family | What stays constant | Owner content | Corporate content | Investor content |
|---|---|---|---|---|
| Summary header | Heading + 3–4 metric tiles | Property revenue MTD, last distribution, occupancy | Active bookings, MTD spend, invoice status | NAV, total committed, last distribution |
| Asset shelf | File grid + viewer | Mgmt agreement, property docs, distribution statements | MSA, invoices, booking history | PPM, commitment letter, quarterly reports, tax docs |
| Timeline | Event stream | Bookings, distributions, maintenance | Bookings placed, invoices issued, payments | Capital calls, distributions, reports filed |
| Stakeholder panel | People cards | Account manager, property ops | Account exec, travel ops, billing contact | GP, IR contact, fund admin |
| Action plan | Checklist | Stage-bound owner actions | Stage-bound corporate actions | Stage-bound investor actions |
| Commercial panel | KPI tiles | Revenue split, fees, distributions | Total spend, avg stay, booking volume | Net IRR, DPI, commitment status |
| Confidence panel | Proof cards | Track record, comps, permits | SLA evidence, references, security posture | Audited financials, GP track record, fund admin attestation |
| Stage timeline | Stage rail | Owner stage tuple | Corporate stage tuple | Investor stage tuple |

Three things vary across audiences for every surface: **metrics, documents, copy/tone**. The structural shell does not vary.

### Tone notes

- **Owner:** warm, clarity-forward, revenue-focused. Short sentences.
- **Corporate:** efficient, professional, transactional. Status-first.
- **Investor:** formal, transparent, evidence-heavy. Numbers before narrative.

Tone lives at fleet scope as `category: 'audience'` copy fields. Same surface family, different copy values per fleet.

## 5. What stays the same across audiences

- The cascade contract from PR 4.5 / PR 4.75 (template / fleet / portal, category rules, ownership table)
- The surface family catalog from PR 4
- The projector mechanics (template version → engagement projection → published snapshot)
- The persistence model (`lifecycle_definitions`, `lifecycle_definition_versions`, `lifecycle_records`, `lifecycle_events`, `portal_instances`)
- The `engagements` and `portal_state` shape

If any of these would have to change for an audience, the design is wrong. Reopen this doc.

## 6. What varies per audience

- Stage tuple (`LifecycleStageOf<Audience>`)
- Gate-to-next-stage requirement per stage
- Qualification domains and gate logic
- Stage-bound document types
- Stakeholder roles
- KPI metrics in each surface
- Copy and tone in every text-bearing surface
- Action set per stage

All of these live in the per-audience lifecycle definition's `definition_json` plus per-fleet content schema files.

## 7. Implementation phasing (the engineering plan)

This is the PR 4.8 spec as a phased delivery, not a single drop. The full PR ships in one merge to satisfy the strict-checklist contract, but the work inside it is staged for review readability.

### Phase A — schema and binding (no product locks needed)

1. New migration: `lifecycle_definitions.fleet_id REFERENCES fleets(id)`, nullable initially.
2. Backfill existing `owner`, `corporate`, `investor` definitions with their fleet ids by joining on slug.
3. Set `lifecycle_definitions.fleet_id` to `NOT NULL` in the same migration.
4. Update `instance-sync.ts` lifecycle resolution to use `engagement.fleet_id` rather than slug match. Engagements without `fleet_id` fail with a typed error, not a fallback.
5. Move qualification domains out of migration 076's slug-switch UPDATE into each lifecycle definition's `definition_json`. Mark the old UPDATE block as superseded; add a follow-up no-op migration that asserts the old shape is gone.

### Phase B — per-audience lifecycle modules (needs product lock 1, 2)

Files under `src/lib/hospitality/lifecycles/`:

- `types.ts` — `LifecycleStageOf<Audience>`, `LifecycleDefinition<Audience>`, gate types
- `owner.ts`, `corporate.ts`, `investor.ts` — per-audience lifecycle definitions
- `cleaner.ts` — only if product picks option 2 in section 2
- `index.ts` — `getLifecycleDefinition(audience)` entry point
- Seed migration that re-publishes each definition's JSON from these modules

Stage tuples must come from product (lock 1). Gates must come from product (lock 2). Engineering should not invent these.

### Phase C — TS domain reconciliation (no extra product locks)

- `src/lib/hospitality/domain/lifecycle-record.ts` updated so `current_stage_key` is typed as `LifecycleStageOf<Audience>` rather than a flat closed union.
- The old seven-stage `HOSPITALITY_LIFECYCLE_STAGES` constant is deleted.
- Tests using `'recommendation'` and `'ready'` are updated to audience-correct values. No test asserts a stage value that exists in zero lifecycles.

### Phase D — stage summary modules (no extra product locks beyond copy)

- `src/lib/hospitality/owner-lifecycle-stage-summary.ts` is split into `lifecycles/stage-summary/{owner,corporate,investor}.ts`.
- Each module exports per-stage display copy and ordering.
- Copy lives in code now; lock 4 below moves it to fleet content schema in a future PR.

### Phase E — widget content schemas (needs product lock 3, 4)

This is the bridge to PR 6. The schema lands in this PR; the polished content matrices land in PR 6. Specifically:

- `src/lib/hospitality/lifecycles/{audience}.ts` declares the audience's surface content schema (which metrics each surface shows, which document types it expects, which stakeholder roles).
- The actual copy values for each cell come from product (lock 4) and may iterate after merge.

## 8. Product locks needed before code starts

These are the gates between "this is a good plan" and "engineering can implement." Lock them with a product writeup, not in a meeting.

### Lock 1 — Per-audience stage tuples (final names + count)

Section 3 has a starter set. Product confirms or revises:
- owner: `inquiry → revenue_fit → management_agreement → unit_onboarding → active_management`
- corporate: `intro → commercial_fit → master_agreement → account_onboarding → active_account`
- investor: `intro → diligence → commitment → reporting_setup → ongoing_reporting`

If product wants more or fewer stages per audience, settle here.

### Lock 2 — Stage gates (proof that moves an engagement forward)

For every stage above, product names the proof. Section 3 has a starter set. Engineering will not infer these.

### Lock 3 — Widget content matrix per audience

Section 4 has a starter matrix. Product confirms:
- Which metrics belong on the summary header per audience
- Which document types belong on the asset shelf per audience per stage
- Which events belong on the timeline per audience
- Which stakeholder roles belong on the stakeholder panel per audience
- Which KPIs belong on the commercial panel per audience
- Which proofs belong on the confidence panel per audience

Anything left vague becomes engineer's choice and will be wrong.

### Lock 4 — Cleaner decision

Pick one before PR 4.8 opens:
- **Cut cleaners.** Migration removes the seeded cleaners fleet row; `Audience` narrows to three. PR 4.75's audience enum changes accordingly. Recommended.
- **Ship cleaners as portal audience.** Real lifecycle, real surfaces, real product story. Section 3 gets a fourth row.

## 9. Open questions for product

1. Is `active_management` (owner) actually terminal in v1, or do owners need an explicit off-boarding stage when contracts end?
2. Is `active_account` (corporate) terminal, or is there a renewal/expansion stage?
3. Does investor `ongoing_reporting` ever transition out — wind-down, redemption, exit?
4. Cleaner fleet: cut or ship? See lock 4.
5. Should stage gates be enforced server-side (cannot transition without proof present) or advisory in the operator workspace?
6. Is there a fifth audience on the roadmap (e.g., concierge clients, brand partners) that should change the migration shape now to avoid re-stamping later?

## 10. Senior sign-off for PR 4.8

The reviewer must answer `yes` to all of these before merge. These are in addition to the master checklist's per-PR sign-off list.

1. Are all four product locks above closed?
2. Do per-audience stage tuples differ structurally, not just in names?
3. Does every stage have a documented gate?
4. Does the new `fleet_id` foreign key replace slug-match resolution, with no fallback?
5. Are qualification domains out of the migration 076 SQL switch?
6. Does the TS domain type prevent mixing stage keys across audiences?
7. Are the test fixture drifts (`'recommendation'`, `'ready'`) replaced with audience-correct values?
8. Does the cleaner decision match what shipped?

If any answer is `no`, this PR does not merge.

## Bottom line

The current lifecycle is owner-shaped masquerading as audience-aware. PR 4.8 makes the audiences real. The cascade contract from PR 4.5 / PR 4.75 is what makes that safe to do without breaking the rest of the system. The product writeup above is the gate; without locks 1–4 closed, this PR should not open.
