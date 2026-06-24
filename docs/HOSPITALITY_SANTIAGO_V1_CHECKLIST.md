# Santiago v1 — First Customer Checklist

Status: Superseded for execution planning by [HOSPITALITY_BRAND_LIVE_WORKFLOW_PLAN.md](./HOSPITALITY_BRAND_LIVE_WORKFLOW_PLAN.md) — retained as historical first-customer scope
Customer profile: ~32 premium STR properties, multi-country (Canada + Colombia + others), heading toward boutique hotel + investor tokenization long-term
Audience priority: owners first; cleaner *operations* (not portal) v1; investor portal v2; corporate only if booking model demands
Demo target: Fife apartment rental for World Cup (single-property end-to-end proof point)
Last Updated: 2026-04-26 (post customer-development brief)

Related docs:
- [HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md](./HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md) — full 48-PR master sequence
- [HOSPITALITY_FLEET_WORKSPACE_PLAN.md](./HOSPITALITY_FLEET_WORKSPACE_PLAN.md) — PR 7 / PR 7.1 design
- [HOSPITALITY_LIFECYCLE_DIFFERENTIATION_PLAN.md](./HOSPITALITY_LIFECYCLE_DIFFERENTIATION_PLAN.md) — PR 4.8 product writeup

## Why this checklist exists

The master checklist is 48 PRs. Santiago at 32 properties does not need 48 PRs in his first 90 days. This document is the **filtered subset** — the work that moves the needle for him specifically. PRs not on this list are deferred until customer #5 or later.

The forcing function is "does Santiago use this in his first 90 days?" If no, defer. If yes, ship.

Customer #2 should look like Santiago. Don't generalize beyond what he validates until he is a paying advocate.

## Santiago's actual business (from customer-development brief, 2026-04-26)

**Operations today:**
- ~32 properties managed via manual networking + referrals; no inbound funnel
- 1:1 consultations covering financial, legal, and design advisory as conversion mechanism
- Manual property filtering: legal compliance, design potential, financial advantage
- Post-deal: listing, photography, videography, platform connections handled in-house
- Day-to-day delegated to cleaners-turned-property-managers

**Top pain points (these shape v1 priority):**
1. **Property preparation logistics** — design / purchasing / receiving / decorating / installation. Tedious; high-investment for non-ready properties. *Not addressed in current 48-PR plan.*
2. **Cleaner recruitment + retention** — needs service-oriented mindset, hospitality experience, customer service. Cleaners churn to competitors or start their own ops.
3. **Day-to-day management complexity** at scale.
4. **Multi-country operational complexity** — separate LLCs/corps in Canada, Colombia, and others. Different legal, tax, accountability requirements.

**Long-term direction (informs v2+ but NOT v1):**
- Luxury listings + property ownership (his own portfolio, not just managed)
- Boutique hotel development and construction
- Blockchain tokenization for multi-investor properties
- Separate portals for owners, cleaners, and investors (cleaner-as-portal is a long-term goal, not v1)
- AI-assisted document generation + client analysis
- 10x property management capacity through systematization

**Concrete next steps:**
- Follow-up demo call next week
- **Test use case: Fife apartment rental for the World Cup** — single property, single booking, single owner. This is the magic-moment demo target.
- Pricing packages discussion

## The Fife / World Cup demo target

The week-1 → demo-call window is "land Fife." Concretely:

- Onboard Fife as a single property under one of Santiago's owner relationships
- Configure the owner lifecycle for that engagement
- Generate the listing-ready document set (management agreement, owner intake, listing assets)
- Connect a real booking event (the World Cup booking) and watch the lifecycle progress
- Show Santiago the operator view + the owner view side-by-side

If this works for Fife, Santiago believes the system. **Optimize the Santiago v1 build sequence to land Fife in the demo window**, even if other capabilities lag.

## The 90-day scope

### Already merged

PR 1, 2, 3, 4, 4.5, 4.75 — architectural foundation. Confirmed via tsc + tests.

### Tier 0 — Infrastructure (ship first, run in parallel)

All shipped on `main` as of 2026-04-27. CI pipeline runs four required status checks (Lint, Typecheck, Unit And API Tests, Supabase Migration Dry Run); `main` is protected behind passing CI. See [`.github/workflows/README.md`](../.github/workflows/README.md).

- **PR 12** — CI/CD pipeline ✅
- **PR 13** — Observability foundation ✅
- **PR 14** — Test suite stabilization ✅
- **PR 15** — Webhook security + rate limiting ✅
- **PR 25** — Job queue foundation ✅
- **PR 41** — AI safety + cost controls ✅
- **PR 44** — Audit log immutability ✅
- **PR 48** — DDoS / WAF layer ✅

### Tier 1 — Demo aha (Fife + World Cup booking)

- **PR 4.8** — Per-audience lifecycles (owner only for v1)
- **PR 8** — Fleet override storage
- **PR 5** — Real document truth
- **PR 6** — Visual alignment pass
- **PR 7** — Fleet workspace
- **PR 7.1** — Configure mode
- **PR 27** — Document generation pipeline
- **PR 28** — E-signature integration
- **PR 34** — PMS integration (Hostaway or Guesty depending on Fife)

### Tier 2 — Stay-through-pilot

- **PR 9** — Operator triage dashboard
- **PR 11** — Notifications & reminders
- **PR 17** — Tenant onboarding
- **PR 22** — Tenant team management
- **PR 30** — Billing / subscription infrastructure
- **PR 31** — Internal admin tools
- **PR 36** — Email deliverability hardening

### Tier 3 — Multi-country + compliance (confirmed needed by customer brief)

- **PR 16** — Privacy primitives (NA-lite scope)
- **PR 18** — DR runbook + tested restore
- **PR 38** — Multi-currency / VAT / Tax (Canada + Colombia + others)

### Tier 4 — Conditional (confirm in demo call)

- **PR 39** — Payouts infrastructure (likely yes)
- **PR 40** — Tax form generation (likely yes if pilot crosses fiscal year)

### Hard count

- Tiers 0–3: **27 PRs**
- Tier 4 conditional: 0–2 PRs
- **Realistic v1 scope: 27–29 PRs**

### Pending master-checklist additions (not yet in 48-PR list)

The 2026-04-26 customer-development brief surfaced three workflows the master checklist does not yet contain. They need to be added to the master with the strict-PR template before they can be tracked cleanly:

- **Property Preparation Workflow** — design / purchasing / receiving / decorating / installation pipeline. Top stated pain point.
- **Cleaner Operations Layer** — hiring + retention + task assignment + performance tracking (operational, not portal audience).
- **Lead Conversion Flow (Pre-Engagement)** — upstream of "qualified prospect"; may integrate with existing HB lead nurture flow (n8n + Resend + Slack).

Once added to the master as PR 49 / 50 / 51, they fold into Santiago v1 as **Tier 5 — post-pilot, referral driver**. Until added, they sit outside this list to avoid PR-numbering confusion.

### Critical-path graph (Santiago v1)

The demo-aha critical path drives everything. Three chains converge on the Fife demo:

```
DEMO AHA CHAIN ─────────────────────────────────────────────────────────

                       ┌─→ PR 5 ─────────────────────────┐
   PR 4.8 ────────────→│                                  ├─→ PR 6
                       └─→ PR 7 ─→ PR 7.1 ────────────────┘
                                  ↑
   PR 8  ──────────────────────────┘


DOCUMENTS + SIGNATURE CHAIN (Fife management agreement signed live) ────

   PR 25 ─→ PR 27 ─→ PR 28 ─────→ (joins demo at agreement reveal)


PMS CHAIN (World Cup booking flows in real-time) ───────────────────────

   PR 15 ─→ PR 34 ─────────────→ (joins demo when booking event hits)
   PR 25 ┘


INFRASTRUCTURE PREREQUISITES (gate for everything above) ────────────────

   PR 12 ─→ PR 13 ─→ PR 25     (CI → observability → queue)
        ↓        ↓
        └─→ PR 14 PR 41
                (standalone parallel: PR 44, PR 48)


TIER 2 PILOT OPERATIONS (after demo, parallel branches) ────────────────

   PR 7.1 ─→ PR 11 ─→ PR 36
   PR 22  ─→ PR 17, PR 31
   PR 25  ─→ PR 30 ─→ PR 38 ─→ PR 39* ─→ PR 40*
   PR 7 + PR 4.8 ─→ PR 9
   PR 8   ─→ PR 16, PR 18

   * conditional pending demo-call confirmation
```

**The demo critical path is six PRs deep:** PR 12 → PR 13 → PR 25 → PR 27 → PR 28 → demo. In parallel, PR 4.75 (merged) → PR 4.8 → PR 7 → PR 7.1 → PR 6 is five deep. Both chains join at the demo. Whichever ships slower paces the demo date.

**The fastest path to "Santiago sees Fife in the operator workspace" is shorter:** PR 4.75 (merged) → PR 4.8 → PR 7. Three PRs after current state. That's the minimum to land week-1 contact.

### Deferred for Santiago v1 (not in scope)

- PR 10 — Stage-driven workspace refactor
- PR 19 — Feature flag infrastructure
- PR 20 — Accessibility audit + fixes
- PR 21 — Performance monitoring + budgets
- PR 23 — Enterprise auth (SSO + MFA)
- PR 24 — Tenant audit log UI
- PR 26 — Search index foundation
- PR 29 — Customer portal i18n
- PR 32 — Customer support surface
- PR 33 — Tenant data export at termination
- PR 35 — Outbound webhook API
- PR 37 — Investor KYC + sanctions screening
- PR 42 — GDPR Article 22 compliance
- PR 43 — Content moderation
- PR 45 — Status page
- PR 46 — Sandbox / demo tenant
- PR 47 — Customer migration tooling
- PR 7.2 — Fleet analytics

18 PRs deferred. Each can be added back if customer #2 demands it.

## Suggested 90-day calendar

```
Week 1 ─── PR 12 CI/CD
           PR 13 Observability foundation
           PR 14 Test suite stabilization
           Demo prep: hand-seed Fife into existing system
           Demo call

Week 2-3 ─ PR 15 Webhook security (parallel)
           PR 25 Job queue (parallel)
           PR 41 AI safety (parallel)
           PR 44 Audit immutability (parallel)
           PR 48 DDoS / WAF (parallel)
           PR 4.8 Per-audience lifecycles (owner only)
           PR 8 Fleet override storage (parallel)

Week 4-5 ─ PR 7 Fleet workspace
           PR 5 Real document truth (parallel)
           PR 27 Document generation pipeline (parallel)
           PR 28 E-signature integration (parallel)
           PR 34 PMS integration (parallel)

Week 6-7 ─ PR 7.1 Configure mode (after PR 7 + PR 8)
           PR 6 Visual alignment pass (parallel)
           PR 11 Notifications & reminders (parallel)
           PR 22 Tenant team management (parallel)

Week 8-9 ─ PR 30 Billing / subscription
           PR 31 Internal admin tools (parallel)
           PR 17 Tenant onboarding (parallel)
           PR 36 Email deliverability (parallel)
           PR 9 Operator triage dashboard (parallel)

Week 10 ── PR 38 Multi-currency / VAT / Tax
           PR 16 Privacy primitives — NA-lite (parallel)
           PR 18 DR runbook + tested restore (parallel)

Week 11 ── PR 39 Payouts infrastructure (if confirmed)
           PR 40 Tax form generation (if confirmed)

Week 12 ── Buffer / fixes / Santiago feedback loop
           Pending PR 49 / 50 / 51 spec drafting if approved for next sprint
```

11 weeks of build + 1 week buffer = 12 weeks. Tight but plausible at one engineer with focused parallelization, or more comfortable at two engineers.

## What gets shipped to Santiago in week 1

Even before the 90-day build completes, Santiago should be **using something**. Don't make him wait until week 12 for first contact.

**Week 1 deliverable:** Santiago gets:
- A real tenant account
- Configure mode preview against the existing owner template (works today after PR 4.75)
- A roster of his 32 properties (manually imported by engineering)
- Direct Slack channel with the team

He uses the system as-is; you ship features into it across the 90 days. **He's never not using the product.**

This is the "magic moment" question rephrased: what does week 1 feel like? If it feels like a half-built thing he has to imagine into the future, this strategy fails. If it feels like a working tool that gets sharper every week, it succeeds.

## Success criteria for v1

The 90-day window concludes successfully when **all** of these are true:

1. Santiago has used the operator workspace for at least 60 days
2. Santiago's owners are receiving real (not seeded) document deliveries through the customer portal
3. At least one stage transition has happened end-to-end with a real owner
4. Santiago has signed at least one management agreement via PR 28's e-signature flow
5. Santiago has explicitly approved billing on day 91
6. Santiago can name three things the product does *better* than his prior stack (not "as well as" — *better*)
7. Santiago has referred at least one other premium operator to the product

If 1–6 are true and 7 isn't, you have a customer; you don't have a moat.

## What confirms readiness for customer #2

Don't onboard customer #2 until **all** of these are true:

1. Santiago is paying full price (no extension of free window)
2. The deferred PRs that customer #2 *will* need have been re-prioritized into the next sprint (e.g., search if customer #2 has 100+ properties; SSO if they have 5+ team members)
3. Tenant onboarding (PR 17) has been validated end-to-end without engineering intervention
4. Customer migration tooling (PR 47) exists *or* is explicitly accepted as engineering-rescue for customer #2
5. The first incident postmortem has been written (you'll have one)
6. Santiago has explicitly endorsed customer #2 (warm intro, not cold pitch)

**Anti-patterns to avoid:**

- Onboarding customer #2 before Santiago is paying — you don't have proof of value
- Building deferred PRs preemptively for customer #2 — wait for them to demand it
- Generalizing the lifecycle catalog beyond what Santiago + customer #2 use — premature
- Treating customer #2 as an opportunity to reshape v1 — say no until customer #5

## Open questions for the demo call (revised post-brief)

Many earlier questions are answered. These remain:

1. **Payouts: through CoArray or direct from PMS?** Confirms PR 39 priority. Brief implies through CoArray; verify.
2. **Fiscal-year overlap with pilot?** Confirms PR 40 tax form generation timing.
3. **Which PMS does Fife sit on today?** Hostaway / Guesty / Mews / something else? Drives PR 34's first provider.
4. **Investor count today (vs. blockchain-token long-term ambition)?** If he has 1–3 named investors today expecting some kind of portal, investor lifecycle moves up. If investors are aspirational, defer.
5. **Cleaner operations: is the v1 win "make hiring + retention easier" or "make daily task assignment easier" or both?** Shapes PR 50's scope.
6. **Property prep workflow: which properties go through it, and how often?** New property onboarding cadence — daily / weekly / monthly? Drives whether PR 49 needs to be slick or just functional in v1.
7. **Lead conversion: where do you want automation?** Inbound capture, qualification, advisory consultation booking? Drives PR 51's scope (or whether the existing HB lead nurture flow handles it).
8. **For Fife specifically: what is the test that would make the demo a "yes"?** Concrete success criterion. The demo should be designed against this answer.
9. **Pricing comfort range?** Brief mentions "pricing packages discussion" — anchor expectations now to avoid surprise later. Recommend $2k–$5k/month tier for ~32 properties.

## Demo-call deliverable

Walk into the demo with:
- A working tenant with Fife seeded
- The owner relationship for Fife visible in operator workspace
- A draft management agreement queued for e-signature
- Configure mode showing the owner-stage gates Santiago can tune
- Three clearly-labeled "we'll build this next" placeholders for: property prep workflow, cleaner ops, lead conversion

The demo is about *trust*, not feature completeness. Santiago needs to see that CoArray will do the work. He doesn't need every feature live.

## Anti-checklist (what NOT to build for Santiago v1)

If you find yourself building any of these for the v1 window, stop and reread this doc:

- A second audience that Santiago doesn't have
- A feature for "scale" Santiago doesn't have (search at 32 records, virtualization, multi-region)
- A localization Santiago doesn't speak
- A compliance feature for a regulator Santiago isn't subject to
- A polish item that isn't in his daily workflow
- An admin tool you've never used during real support
- A dashboard tile that needs more than 32 data points to be useful

## Bottom line

The 48-PR master plan is right for the *product*. This 26–29-PR scope is right for the *first customer*. Both are correct because they answer different questions:

- Master plan answers: "What does the product need to scale to many customers?"
- This checklist answers: "What does Santiago need to start using and paying?"

Build to this checklist for 90 days. Then come back to the master plan with Santiago's signal in hand and re-prioritize.
