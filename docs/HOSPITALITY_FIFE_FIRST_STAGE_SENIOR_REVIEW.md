# Fife First-Stage Checklist — Senior Engineering Review

Status: Review of [HOSPITALITY_FIFE_DEMO_UI_CHECKLIST.md](./HOSPITALITY_FIFE_DEMO_UI_CHECKLIST.md)
Reviewer: tech-lead pass, 2026-04-27
Verdict: **Reject — back for revision before implementation begins**

---

## Reframe — this is not a demo

The original spec calls itself the "Fife Demo UI Checklist" and its acceptance bar is "the demo runs end-to-end." That framing produced a tight 7-PR list that ships a coherent walkthrough, but it would not survive Santiago's first real engagement.

Santiago is going to **operate his business on this**. The first owner who fills the intake form is a real owner with a real management agreement, real money moving through Stripe, real legal exposure, and real expectations about availability and recovery. The success bar is not "make the slides flow" — it's "if Santiago closes Fife, can he survive month two?"

Almost every shortcut in the checklist is a shortcut that holds for a 30-minute demo and breaks in the first month of real operation. Below is what I would send back to the author.

---

## High-level reject reasons

1. **The bar is wrong.** "Demo-blocking" is the wrong filter. The filter is "Santiago's first paying engagement." Re-rank the gaps against that.
2. **The checklist treats UI as the unit of work** when half the missing pieces are *engines* (checkpoint evaluator, payment reconciliation, notification fan-out, photo storage) that no UI can compensate for.
3. **Cross-cutting concerns are absent** — RLS, audit, notifications, observability, rate limiting, idempotency, i18n, mobile, recovery. Each is a "must have" for a real first stage.
4. **Several "single" PRs are actually multi-PR projects in disguise** (F0, F4, F7 most obviously). Pretending otherwise produces 600-line PRs that nobody reviews honestly.
5. **The spec assumes infrastructure that's only half-merged on `main`.** PR 7.1 (configure mode) is unmerged; without it, fleet config is read-only from this checklist's perspective. The dependency is hidden.

The checklist needs another pass before implementation begins. Specific holes follow.

---

## PR-by-PR review

### PR F0 — Owner Intake → Fleet Binding

What's right: the boundary is correctly identified, schema is in place ([082_engagement_fleet_config_pin.sql](../supabase/migrations/082_engagement_fleet_config_pin.sql)), and forcing `fleet_id` at intake time is the correct fix.

**What's missing or wrong:**

- **Resolver is under-specified.** "Single-fleet auto-bind, multi-fleet referral required" is a punt. Real questions:
  - How does an HB referral link get *generated* with the right fleet? Who generates it (operator UI? automation?)? Where does the slug live (URL path? query? signed token)?
  - What if the slug is enumerable? `?fleet=premium-owners` exposes Santiago's fleet structure to anyone who looks at a referral link. Need either signed tokens or rate-limited resolution.
  - Existing intake already accepts `?ref=<referralCode>`. How do `?ref` and `?fleet` interact when both present? When `ref` implies a fleet but `fleet` overrides? Spec is silent.
  - The intake form's tenant slug is hardcoded to `thehospitalitybrand` ([src/app/intake/owner/page.tsx:177](../src/app/intake/owner/page.tsx)). For a fleet-aware resolver this is fine *because Santiago is HB*, but the assumption needs to be explicit, and the spec should call out that this resolver is single-tenant for now.
- **Audience mismatch unhandled.** The intake form is owner-shaped. If an investor-fleet referral lands here, what happens? Reject? Redirect to investor intake (which doesn't exist)? Spec does not say.
- **Migration plan is hand-waved.** "Make `fleet_id` NOT NULL with a backfill plan" is one line. The actual considerations:
  - How many existing engagements? What fleet do they get backfilled to?
  - Is there a "default/fallback" fleet per tenant, and if so, who creates it?
  - When does the constraint flip from nullable to NOT NULL — same migration as backfill? Two-step (backfill + cutover)?
  - Rollback plan if the cutover migration breaks live engagements.
- **Fleet lifecycle.** What if a fleet is deleted while engagements are bound to it? Cascade? Soft-delete with `deleted_at`? RLS fallout? Not addressed.
- **Operator UX for "no fleet provisioned."** Spec says return 409 with a setup link. But the setup UI is PR 7 (fleet workspace, unmerged). So the link points at vapor. Either F0 ships a thin "create your first fleet" admin page, or the spec must declare PR 7 a hard prerequisite — currently it pretends F0 is independent.
- **Telemetry.** First-engagement intake events should fire to Sentry/pino/audit. Not specified.
- **Rate limit + bot protection** on `/api/intake/owner` — spec doesn't reference PR 15. Existing rate limit is generic; should it be fleet-aware (one fleet seeing 1000 intakes/day is suspicious)?

**Recommended split:**
- F0a — schema cutover + resolver service (no UI)
- F0b — intake form fleet awareness (`?fleet`/`?ref` parsing, fleet name on contact step, error states)
- F0c — operator setup escape hatch (minimal "create owner fleet" admin row writer for tenants without one — or hard-pin PR 7 as prerequisite)

---

### PR F1 — Photo Upload Picker On Owner Portal

What's right: locating the picker outside `CorporateBlockTree`, gating visibility on phase, requiring it to write through the existing API.

**What's missing or wrong:**

- **The "10 photos" cap is hardcoded.** Same boundary violation the checklist's own Rule 7 forbids. Min/max should come from fleet config.
- **Phase gating is hardcoded** (`intake/qualification only`). Same problem — fleet config should declare which phases require photos.
- **The upload route does not store bytes.** [/api/portal/owner/upload](../src/app/api/portal/owner/upload/route.ts) only persists filename/size/mime to `engagement_observations`. The control room (PR F4) cannot show "the photos" because they were never stored. **This is a quiet but fatal hole** — F1 needs a Supabase Storage bucket + signed-URL retrieval, and F4 needs to read from it. The spec doesn't acknowledge this.
- **Image processing absent.** EXIF orientation, GPS-strip for privacy, auto-rotate, thumbnail generation, HEIC→JPEG (iPhone default). Without processing, photos arrive sideways and leak GPS coordinates of properties.
- **File validation is one bullet.** Production needs: explicit MIME allowlist, magic-byte sniff (don't trust `Content-Type`), size cap that matches Cloudflare proxy limits, virus scan (or a queued scan via PR 25), retention policy.
- **Concurrency UX missing.** Owner pastes 12 photos from phone — what happens? Sequential? Parallel-with-cap? Backpressure? Resumable on flaky 4G?
- **Delete + reorder unspecified.** Owners will misclick. There's no spec for delete, no spec for reordering (which the operator may care about).
- **Dedup rule is naive.** "filename + size" — iPhone produces `IMG_0001.HEIC` for every photo. Need content-hash dedup at minimum.
- **Operator-side notification.** Photo upload at intake should fire a notification to the operator (PR 11 hookup). Not specified.
- **Idempotency.** Retry uploads from spotty connections — current API has no idempotency key. Duplicate observations on retry. Not addressed.
- **Mobile-first.** Spec mentions "mobile fits 390px" once. Real mobile work: file picker tap targets, camera-direct vs. library, drag-and-drop on tablet, paste-from-clipboard on desktop, keyboard-accessible upload trigger.
- **Accessibility.** Picker needs `aria-describedby` for error states, focus management on retry, `role="status"` for upload progress, and reduced-motion variants of progress animations.

**Recommended split:**
- F1a — storage bucket + signed-URL retrieval contract (no UI; just `/api/portal/owner/upload` v2 with bytes + thumbnail generation queued through PR 25)
- F1b — picker UI (visibility from fleet config, mobile + a11y baseline, drag/paste/camera)
- F1c — delete + reorder + EXIF strip

---

### PR F2 — Stage-State Banner

What's right: keeping banner logic outside `CorporateBlockTree`, server-includable last-transition timestamp.

**What's missing or wrong:**

- **Copy is hardcoded per phase.** Should be fleet config (or at minimum template config). Santiago will want different copy per fleet. Spanish-speaking owners need translation. Currently none of this is plumbed.
- **`sessionStorage` previous-phase memory is wrong.** Fife reads on phone, then on laptop — sees the toast twice. Multi-device requires server-side `last_seen_phase_at` per portal access, not session storage. (This also matters for PR 11 notifications.)
- **8-second toast** ignores `prefers-reduced-motion` and screen-reader announcements. Should use `aria-live="polite"` and respect motion preferences.
- **i18n entirely absent.** Santiago's owners include Spanish speakers (Colombia operations). The spec ships English-only.
- **Notification engine integration left out.** Banner is one channel; the workflow says "Fife gets a notification" — that's email/push/SMS via PR 11. The banner is not a substitute. Spec needs the email/push deliverable as part of F2 or a sibling PR.
- **Race between banner and CorporateBlockTree.** They both read `engagement.phase`. If they read at slightly different times (e.g., during a transition), they can disagree. Need a single source of truth at the route level.
- **Phase-not-recognized fallback.** Template-defined phases beyond `intake/qualification/proposal/negotiation/signed/delivery` exist (e.g., `completed`, `archived`, custom). Banner's hardcoded copy table doesn't cover them.

**Recommended split:**
- F2a — server-side last-seen tracking + `engagement_phase_transitions` queryable per portal access
- F2b — banner UI + toast (driven by fleet/template config copy, i18n-ready, a11y compliant)
- F2c — notification fan-out on phase change (PR 11 hookup, email + in-portal)

---

### PR F3 — Mid-Lifecycle Data Collection

What's right: pulling slot catalog from fleet lifecycle definition, share-token gate on writes, rejection criteria for hardcoded catalogs.

**What's missing or wrong:**

- **Depends on PR 7.1 (configure mode) being merged** so fleet config is *editable*. Otherwise the catalog is whatever the seed says forever. Spec doesn't acknowledge this dependency.
- **Slot schema is unspecified.** "Text, number, single-select, multi-select, file" — what's the schema in the lifecycle definition that declares a slot's type, validation, options, help text, dependencies? This is itself a several-PR effort if the schema doesn't exist yet.
- **What is "filled"?** Empty string vs null vs explicit "decline to answer" vs "skipped because not applicable." Each has different downstream meaning. Without that distinction, the resolver lies about what's pending.
- **Mid-lifecycle config changes** — Santiago tweaks the proposal-stage required slots while Fife is mid-engagement. Does Fife suddenly see new pending cards? Or is the engagement pinned to the config snapshot at phase entry? 082_engagement_fleet_config_pin suggests pinning is the intent, but the spec doesn't say which.
- **Save-draft vs. submit.** Owner fills 3 of 5 fields, closes laptop, comes back tomorrow. Current spec implies all-or-nothing. Drafts need a model.
- **Required-slot blocks phase advance** (the natural connection to F4) — but the spec doesn't make that link explicit, so a junior could ship F3 without F4 reading from it.
- **File-type slot vs. PR F1 photo upload** — overlap. Are they the same widget? Different? If a slot is "upload your insurance certificate," that's not a property photo. Probably needs a separate `document_uploads` observation kind.
- **Notification on slot fill.** Fife completes pending slots — operator should get a "Fife responded" notification.
- **Validation.** Per-slot validation rules (positive integer 0-52, regex for ABN/EIN, etc.). Where do they live in the fleet config schema? Server enforces or client only?

**Recommended split:**
- F3a — slot schema in lifecycle definition (what a slot looks like, validation, types)
- F3b — resolver + write API (pendingSlots in payload, `/api/portal/[slug]/slots` with validation)
- F3c — UI + draft + submit + completion notifications

---

### PR F4 — Control Room + Dual Transition Modes

What's right: separating "Run checkpoint" from "Force advance," recording `reason_kind`, reading rules from fleet.

**What's missing or wrong:**

- **The checkpoint engine is its own multi-PR project**, not a section of F4.
  - *Who runs it*: server worker via PR 25 queue? On every write? On a cron? Reactive triggers?
  - *Rule schema*: what predicates exist? `slot_required`, `observation_count`, `time_elapsed`, `payment_settled`, `signature_status` — each is its own evaluator with its own semantics.
  - *Idempotency*: rule fires twice → must not double-advance.
  - *Backfill*: existing engagements without checkpoint history — what happens?
  - *Telemetry*: time-to-pass-checkpoint is a critical operator metric and should land in Sentry breadcrumbs + an analytics event.
  - This needs at least F4a (rule schema), F4b (engine + worker), F4c (UI).
- **`system_correction` reason kind is undefined.** I added it as a third mode but never specified when it fires (data backfills? schema migrations? automation rollback?). Either define it or drop it.
- **Phase regression unspecified.** Sometimes operators need to roll back (Fife withdrew, accidental advance). Allowed? Forbidden? Audit shape?
- **Concurrent edits.** Two operators in the control room race the phase. Optimistic locking on `engagements.updated_at`? Last-write-wins? This will happen the first time Santiago has a partner.
- **"Run checkpoint" is a polling problem.** A rule like "Stripe payment settled" depends on webhook arrival. The button's disabled state needs to be reactive (subscribe), not request/response.
- **Audit row is under-specified.** I noted "log failing rules at override time." Real audit needs: actor user_id, IP/user-agent, source (UI/API/webhook), original phase, target phase, rule snapshot at time of override, reason text, latency from rule check to advance.
- **Fleet checkpoint rules UI doesn't exist** — that's PR 7.1 territory. So F4 reads rules that nobody can configure. This is the same hidden-dependency problem as F3.
- **Performance bar is wrong.** "Loads in 2s" — on what data shape? P50/P95/P99? Santiago at 32 properties might be fine; one fleet with 200 engagements + 6 months of observations is the real test.
- **"Open in portal preview" link** — fine, but what's the operator's mental model when they look at the portal preview? Do they see what Fife sees, or with operator overlays? Currently the preview route is a known mode-drift surface (PR 1 of master plan addresses this).

**Recommended split:**
- F4a — rule schema, evaluator library, unit-tested per rule type
- F4b — checkpoint engine worker on PR 25 queue, with reactive evaluation on writes + scheduled re-evaluation
- F4c — control-room route UI (data packet view + checkpoint panel)
- F4d — dual transition mode UI (Run checkpoint / Force advance) wired to F4b
- F4e — phase regression policy + UI (allowed transitions matrix per fleet)

That's a five-PR sub-project. Scoping it as one PR is dishonest about the size.

---

### PR F5 — Operator → Owner Q&A

What's right: dedicated table not piggybacked on `engagement_observations`, share-token gate on owner-side writes, two-way notification.

**What's missing or wrong:**

- **Whether Q&A is enabled is fleet config**, but I never made that a deliverable in F5 (only mentioned in the bottom-line table). Add to deliverables.
- **Threading.** Single question → single answer, or multi-message thread per question? Real customer service is multi-message. Spec implies the simple model and doesn't justify it.
- **Quick replies / templates.** Operators ask the same five questions every engagement. Templates save time and reduce typo-driven legal exposure.
- **Required vs. optional answer.** If operator marks a question "required to advance," it must integrate with F4's checkpoint engine.
- **SLA.** When must operator answer Fife's reply? Should there be a "you have unanswered questions for >48h" surface for the operator? PR 11 reminder hookup.
- **Attachments on questions and answers.** "Send me a photo of the lock box" — that's a question with an expected file answer. F1 photo upload + F5 Q&A overlap.
- **PII / moderation.** Operator could post a discriminatory question. Audit log + ability for tenant admin to see all questions across fleets. Compliance may mandate a review step.
- **Edit window.** I forbade edits *post-answer*. But pre-answer? Within 5 minutes? Spec needs to be explicit.
- **Multi-operator visibility.** When Santiago has a partner, both operators see the thread. Read receipts? Assignee?
- **Localization.** Spanish-speaking owner — translation layer? Or do operators translate manually?

**Recommended split:**
- F5a — schema + API (with attachment support, threading, RLS)
- F5b — operator composer + thread UI (templates + assignee + read receipts)
- F5c — owner-side surface (in-portal thread + notifications, attachments)

---

### PR F6 — Operator Document Generator

What's right: API exists, "Send to Fife" advances phase, supersede rule.

**What's missing or wrong:**

- **Negotiated terms model is thin.** Commission %, term, exclusivity, special clauses — that's a starter set. Real management agreements include: deposit, payout schedule + frequency, scope of services (cleaning included? restocking?), force majeure, jurisdiction, governing law, termination notice period, late-fee policy, tax treatment. Spec needs the full term schema or an explicit "v1 supports these N fields" boundary.
- **Multi-currency missing.** Santiago operates Canada + Colombia + others. Fife's contract may be CAD or COP. PR 38 multi-currency is merged — this PR must consume it. Not mentioned.
- **Multi-language contracts.** Spanish for Colombia. Template needs a `locale` axis.
- **Variable mapping from ledger.** Generator fills `{{owner.name}}` from `engagement_ledger_entries`. The mapping schema is implicit. What if the variable is missing — fail fast or render `[OWNER NAME]` placeholder?
- **PDF engine + storage.** Which engine? Where do the bytes live? Versioning when regenerated? Retrieval URL signing?
- **Legal review step.** Santiago should not be able to send a contract that hasn't passed his lawyer's eyes. "Send to Fife" needs an upstream "approve" state. Currently spec goes straight from generate → send.
- **Recall / amend.** Fife sees the contract, finds an issue, asks for a change. How does the operator amend? New version? Mark old as superseded? Notify Fife of new version?
- **Audit shape.** Who generated, when, with which inputs, which template version, which artifact ID. Hash the artifact bytes for tamper detection.
- **Tax integration.** PR 38 includes tax foundations. Contract may need to reference applicable tax jurisdiction. Where does that come from?

**Recommended split:**
- F6a — extend `document_runs` schema with full term model + multi-currency + locale + version + supersede semantics
- F6b — generator UI (template picker, term form, render preview)
- F6c — approval + send workflow (legal review state, recall, amend)

---

### PR F7 — Stripe Owner Payment Widget

What's right: separating owner-tier from workspace subscription, idempotent webhook, owner_payments mirror table.

**What's missing or wrong:**

- **Stripe Connect path missing.** Operator must have a connected Stripe account *before* this widget can charge. Onboarding flow (Standard vs. Express vs. Custom Connect)? KYC? Spec doesn't mention.
- **F6 doesn't pass an amount to F7.** I wrote "amount comes from F6 negotiated terms" but F6's term model doesn't include a payment amount or schedule. The two PRs don't connect. Add a `payment_amount` + `payment_schedule` to F6.
- **One-time vs. recurring.** Setup fee, deposit, monthly management fee — different billing patterns. Spec implies single payment intent only.
- **Tax via Stripe Tax** — PR 38 should integrate. Currently spec says "amount + currency" only.
- **Payment methods.** Card, ACH, wire, SEPA, regional methods (Colombia: PSE, Mexico: OXXO). Stripe supports them but spec is card-only by omission.
- **3DS / SCA compliance** — required for European cards (Fife in Scotland is post-Brexit, but card networks still apply SCA).
- **Refund + dispute flows.** Chargebacks happen. Operator UI to issue refund? Dispute response collection?
- **Failed payment handling.** Phase rolls back? Stays at signed pending retry? Notification to both sides? Retry UI?
- **Save card on file** — for recurring management fees. Stripe Customer + PaymentMethod. Not addressed.
- **Compliance / records.** Payment records may need to be retained for 7 years per tax law. Privacy primitives (PR 16) need to know about this table.
- **Tenant disconnects Stripe.** What happens to live engagements with pending payments? Spec silent.

**Recommended split:**
- F7a — Stripe Connect onboarding for operator + connected account model
- F7b — payment intent + widget for one-time payments (setup fee / deposit)
- F7c — recurring billing for management fees (Subscriptions API, save card)
- F7d — refund + dispute + failed-payment UI

---

## Cross-cutting concerns I missed

The spec treats the seven PRs as if they exist in isolation. They don't. For each item below, the spec needs either a per-PR deliverable or a shared "infrastructure" PR.

### Tenant isolation / RLS
Every new table (engagement_questions, owner_payments, lifecycle definitions touched by F0/F3/F4, document_runs touched by F6) needs RLS policies tested against tenant boundaries. Spec mentions RLS once (F5). Should be a global rule and a required test on every PR that adds a table.

### Audit trail
PR 44 (audit log immutability) is merged. Every write in F0–F7 should hit it: intake submission, photo upload, slot fill, phase change, question post, answer, doc generation, doc send, payment intent, payment confirm. Not specified per PR.

### Notifications (PR 11)
Workflow says Fife "gets a notification." Banner is not enough. Email + in-portal inbox + (eventually) push are the three channels. Per stage transition, per question post, per answer, per doc send, per payment confirm. Notification fan-out belongs in PR 25 queue. Not addressed in any of F0–F7.

### Privacy (PR 16)
NA-lite privacy is merged. New tables need DSAR coverage (Fife requests his data export) and deletion coverage (Fife requests delete). Spec doesn't mention. Add as required test.

### Webhook security (PR 15)
F7's Stripe webhook must use the verified path with replay protection. PR 15 already provides this. Spec mentions only "idempotent" and doesn't reference the verifier.

### Background jobs (PR 25)
Checkpoint engine (F4), notification fan-out (banner toast / email), Stripe webhook reconciliation (F7), photo thumbnail generation (F1), virus scan (F1) — all need the queue. Not mentioned in any PR.

### Observability (PR 13)
Sentry + pino + correlation IDs. Every new endpoint must carry tenant + engagement IDs in logs. Every new client-side surface must report errors to Sentry. Not specified.

### Rate limiting
Public endpoints: intake POST, portal slot writes, photo upload, payment intent, signature transitions, booking transitions. Each is a target for abuse and spam. PR 15 provides primitives; spec doesn't apply them.

### Idempotency
F1 upload retry, F7 payment, F2 transition — all need idempotency keys. Mentioned only in F7 webhook context.

### i18n
Santiago's owners include Spanish speakers (Colombia). Every UI string in F1–F7 should be keyed for translation. Currently English-only by omission.

### Mobile + offline
Santiago's owners are on phones with flaky connectivity. Photo upload retry, slot-fill draft auto-save, banner state survival. Spec mentions "390px viewport fits" once.

### Accessibility
Beyond `htmlFor` and `aria-progressbar` — keyboard nav, focus management on dialogs/toasts, ARIA-live regions, reduced-motion variants, sufficient contrast. Spec essentially silent.

### Recovery / DR
PR 18 disaster recovery runbook is merged. Each new table needs a row in the verify-restore script. Not specified.

### Migration sequencing
F0, F5, F7 all add migrations. They need explicit numbering, dependency ordering, dry-run testing. Spec implies they're independent; in practice F7 depends on F6 schema additions, F5 might depend on F0's fleet binding for RLS predicates.

---

## Sequencing reality check

The "Critical-Path Graph" implies F0–F7 can ship in roughly two weeks of parallel work. With the holes above honestly accounted for:

| Spec PR | Honest size |
|---------|------------|
| F0 | 3 sub-PRs (schema + resolver + intake-form) |
| F1 | 3 sub-PRs (storage + picker + delete/EXIF) |
| F2 | 3 sub-PRs (server tracking + UI + notification fan-out) |
| F3 | 3 sub-PRs (slot schema + API + UI w/ drafts) |
| F4 | 5 sub-PRs (rule schema + engine + UI + dual-mode + regression policy) |
| F5 | 3 sub-PRs (schema + operator UI + owner UI) |
| F6 | 3 sub-PRs (term model + UI + approval/send workflow) |
| F7 | 4 sub-PRs (Connect onboarding + one-time + recurring + refund/dispute) |

**That's 27 sub-PRs**, plus the cross-cutting work (notifications, RLS templates, audit hooks, observability, i18n scaffolding, mobile baseline, recovery wiring). Realistic engineering at one or two engineers is 6–8 weeks of focused work, not the two implied by the original "demo" framing.

Some of this can compress. Some cannot. F0 cannot compress — it's the foundation. F4 cannot compress — the checkpoint engine is the heart of the lifecycle. F7 cannot compress — payment flows have legal teeth.

The original "Santiago v1 = ~27 PRs in 90 days" math from [HOSPITALITY_SANTIAGO_V1_CHECKLIST.md](./HOSPITALITY_SANTIAGO_V1_CHECKLIST.md) starts to look optimistic when this much hidden work surfaces.

---

## What to do before writing any code

1. **Rename the doc.** Drop "Demo" from the filename. Replace with "Fife First-Stage UI Checklist" or fold into the master checklist as a numbered tier.
2. **Re-rank by "Santiago's first paying engagement" filter**, not "demo flow." This may surface gaps the demo wouldn't (e.g., refund flow, recurring billing) and may de-prioritize gaps the demo would (e.g., visual polish on the banner).
3. **Split the checklist into two passes**: foundations (F0, F1a/F4a/F7a — the engines and schemas) and surfaces (the UIs that consume them). The foundations should land first and be testable independently.
4. **Add a cross-cutting concerns section** with required hooks for every PR: RLS test, audit row, observability tags, rate limit, idempotency key, i18n key.
5. **Acknowledge unmerged dependencies.** PR 7.1 (configure mode), PR 4.8 (per-audience lifecycles), PR 28 (e-signature), PR 34 (PMS) are still gaps. The new checklist needs to either declare them prerequisites or sketch a temp-admin path.
6. **Spike the checkpoint engine first.** It's the riskiest unknown. A 2-day spike clarifies whether F4 can ship in 5 sub-PRs or whether it's its own quarter-long project.
7. **Get product alignment on the term model in F6.** Without that, F7's payment amount is undefined and the contract is incomplete.

---

## Bottom line

The original checklist optimized for a clean walkthrough story. It produced a tight 7-PR list that's seductive on paper. It's wrong as a build plan for Santiago's first stage because it skips the engines, ignores cross-cutting concerns, hides dependencies, and treats UI gaps as the only kind of gap.

This needs another pass. The work to do that pass is substantial (the review above is the start of it). The cost of skipping it is shipping a Santiago demo that wins the room and then loses the customer in week three.

Send back to author with this review. Ask for a v2 that:

- Drops the demo framing
- Splits the larger PRs honestly
- Adds the cross-cutting concerns table
- Names the prerequisites
- Sequences the engines before the surfaces

Until that v2 lands, do not start implementation.
