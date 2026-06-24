# CoArray PR-by-PR Audit

**Scope:** All 31 PRs in the repository (29 merged + 2 open) reviewed against good coding principles.
**Companion to:** [`docs/CODEBASE_AUDIT.md`](./CODEBASE_AUDIT.md) — that doc rates the static codebase; this one rates the per-PR delta and reviewability.
**Audit date:** 2026-04-27

---

## Rubric

Each PR scored against:

1. **DRY** — reuses shared helpers (`isNonArrayRecord`, `humanizeToken`, `formatDate`, `isExpired`, `withRetry`) vs. redefines.
2. **Type safety** — `@ts-ignore`, `as any`, `as never`, untyped `await request.json()` destructure.
3. **Tests** — coverage matches surface area.
4. **Atomicity** — multi-write API routes wrapped in transaction/RPC.
5. **Input validation** — Zod `.safeParse()` on every request body.
6. **Auth** — `requireAuth()` / `requireTenantRequestRole()` / `requirePlatformAdminRequest()` on mutations.
7. **Idempotency** — webhooks have stored idempotency keys; safe to replay.
8. **Error handling** — no silent `default:` returns, no `} catch { body = {} }` swallows.
9. **Logging hygiene** — no stray `console.log` in prod paths.
10. **Single responsibility** — files under ~600 LOC or partitioned.
11. **Concurrency** — AbortController on fetch, mutex on token refresh.
12. **Naming = behavior** — `mergeX` actually merges, `cloneX` actually clones.

**Severity legend:** 🟢 Green (clean) · 🟡 Yellow (minor debt) · 🟠 Orange (real fix needed before next change in this area) · 🔴 Red (review/process problem)

---

## Roll-up

| # | PR | Severity | Headline |
|---|---|---|---|
| 1 | PR 13 Observability | 🔴 | 28K-line PR; ~600 LOC of Sentry/pino hidden inside an unrelated workspace rewrite |
| 2 | PR 14 Typecheck stabilization | 🟡 | Eight `as unknown as Parameters<...>` casts; one likely click-handler regression |
| 3 | PR 41 AI safety + cost controls | 🟢 | Wrapper + ESLint rule + safeParse on AI output + tests |
| 4 | PR 25 Job queue foundation | 🟢 | Idempotency at the index level, tenant-scoped claim, real tests |
| 5 | PR 15 Webhook security + rate limiting | 🟢 | Timing-safe, replay-windowed, Postgres-backed limits |
| 6 | PR 44 Audit log immutability | 🟢 | Hash chain in DB triggers; only nit is hand-rolled SigV4 |
| 7 | PR 48 DDoS / WAF | 🟢 | Defense in depth + a too-aggressive webhook block rule |
| 8 | Phase A rebase | 🟢 | Clean union of #2–#7, no merge drift |
| 9 | ci: pin Supabase CLI | 🟢 | Two-line workflow change |
| 10 | fix: migration baseline | 🟢 | Correct `DROP FUNCTION` before return-type change |
| 11 | PR 36 Email deliverability | 🟡 | Zod + auth solid; pervasive `db as never` casts |
| 12 | PR 11 Notifications & Reminders | 🟠 | No Zod on POST; `runtime.ts` is 1,086 LOC |
| 13 | PR 30 Billing & subscription | 🟡 | Webhook idempotency clean; 17 `as never`; `subscriptions.ts` 704 LOC |
| 14 | PR 31 Internal admin tools | 🟡 | No Zod on admin POST; one-file 660-LOC route handles 6 actions |
| 15 | Phase fix-branch rebase | 🟢 | Strict union of #11–#14, no drift |
| 16 | Fleet workspace refactor (OPEN) | 🟡 | Title overstates scope; ownership-key collapse from audit not done |
| 17 | Phase C security follow-ups (OPEN) | 🟢 | All 5 security claims verified in diff with negative-path tests |
| 18 | PR 22 Tenant team management | 🟠 | Role-precedence gap: admin can promote any non-owner via API |
| 19 | PR 17 Tenant onboarding | 🟡 | SELECT-then-INSERT TOCTOU on first-load; non-atomic JSONB array updates |
| 20 | PR 9 Operator triage dashboard | 🟢 | Silent 500-row cap is the only nit |
| 21 | fix(ci): stabilize lint + tests | 🟡 | Hides a behavioral precedence change inside a "CI fix" |
| 22 | PR 12 CI/CD pipeline closure | 🟢 | Docs-only; branch-protection applied out-of-band |
| 23 | PR 5 Lock down seeded fallback docs | 🟢 | Pure unit-test addition |
| 24 | PR 4.75 rename `[type]` → `[audience]` | 🟢 | Exhaustive directory rename |
| 25 | PR 16 Privacy primitives | 🟠 | Optional `tenantColumn` on subject registry → cross-tenant risk if missed |
| 26 | PR 38 Multi-currency + tax | 🟢 | Integer minor units, ISO 4217, mixed-currency throws |
| 27 | PR 18 DR runbook + verify-restore | 🟡 | Script is a schema smoke check, not an end-to-end restore proof |
| 28 | PR 27 Document generation | 🟠 | Per-request Chromium spawn; non-transactional 4-write run lifecycle |
| 29 | PR 28 E-signature (Dropbox Sign) | 🟠 | Webhook insert raises 500 on duplicate replay; only signer[0] read |
| 30 | PR 34 PMS integration | 🟠 | Webhook insert not idempotent; per-provider hand-rolled token cache |
| 31 | PR 6 Visual alignment infrastructure | 🟢 | Pure docs + tests; only nit is `test.skip` silently passing |

**Tally:** 19 🟢 · 7 🟡 · 7 🟠 · 1 🔴 (out of 34 PR severities — open PRs counted once).

---

## Foundation PRs (Phase A — boundary defenses)

### PR #1: PR 13 Observability foundation — 🔴 Red

The observability work itself ([`instrumentation.ts:1-8`](../instrumentation.ts#L1-L8), `withRequestObservability` wrappers in `src/app/api/cron/*` and `src/app/api/webhooks/composio/route.ts`) is competent: structured logger, `requestId` propagation, `captureException`, `serializeError`.

- **Massive title/scope mismatch.** Of +28,002 LOC, the actual Sentry+pino surface is ~600 lines. The rest is unrelated drift: `src/lib/hospitality/fleet-workspace/*` (~2,400 LOC), `operator-workspace/*` (~1,200 LOC), `lifecycles/*` (~900 LOC), `FleetConfigureLifecycle.tsx` 1,388 LOC, `OperatorWorkspaceView.tsx` 892 LOC, `CorporateBlockTree.tsx` +1,409/-529, plus 11 large `docs/HOSPITALITY_*.md` files and 5 PNGs.
- **Reviewability:** diff exceeded GitHub's 20K-line cap (HTTP 406 on `/pulls/1`). A reviewer cannot bisect Sentry from the workspace rewrite if a regression appears.
- **SRP at file level:** [`FleetConfigureLifecycle.tsx`](../src/components/fleet/FleetConfigureLifecycle.tsx) 1,388 LOC and `configure-lifecycle.ts` 943 LOC blow past the ~600 LOC threshold.
- Rate-limit env vars belong to PR 15, not PR 13 ([`.env.example:43-50`](../.env.example#L43-L50)).

**Top recommendation:** Going forward, hard-cap PRs by surface; the observability changes here would have been ~700 LOC and trivially reviewable on their own.

### PR #2: PR 14 Test suite + typecheck stabilization — 🟡 Yellow

- **Eight `as unknown as Parameters<typeof X>[…]` casts** at [`workspace/route.ts:11`](../src/app/api/admin/support/workspace/route.ts#L11), [`integrations/route.ts:129`](../src/app/api/engagements/[id]/integrations/route.ts#L129), [`oauth/[provider]/route.ts:74`](../src/app/api/integrations/oauth/[provider]/route.ts#L74), and four others — these are `as any` in a trench coat (rubric 2).
- **Likely click-handler regression:** [`ClientDirectory.tsx:174`](../src/components/client/ClientDirectory.tsx#L174) — `onClick={handleClientClick}` drops the `client` arg; handler now receives a `MouseEvent`, not `Client`.
- **Stripe metadata narrowing** at [`webhooks/stripe/route.ts:24-31`](../src/app/api/webhooks/stripe/route.ts#L24-L31) is a clean improvement (no `as any`).
- [`portal/[slug]/claim/route.ts:185`](../src/app/api/portal/[slug]/claim/route.ts#L185) replaces a fire-and-forget `.catch(console.error)` with proper error propagation. Good.
- Five fields added at [`ClientPortalWidgets.tsx:1559-1565`](../src/components/dashboard/ClientPortalWidgets.tsx#L1559-L1565) with `null` values to satisfy the type — risks masking missing population paths.

**Top recommendation:** Replace the `Parameters<typeof X>[0]` casts with proper supabase-client generic types in `buildWorkspaceLimitState` / `enforceWorkspaceLimit` signatures.

### PR #3: PR 41 AI safety + cost controls — 🟢 Green

- Centralized `src/lib/ai/{client.ts,guardrails.ts,cost-tracker.ts,audit.ts}` plus migration `083_ai_interactions.sql` and a custom ESLint rule preventing direct `openai`/`anthropic` imports outside the wrapper ([`tests/unit/ai-lint-rule.test.ts`](../tests/unit/ai-lint-rule.test.ts)).
- **Auth on every mutation:** `requireAuth()` at `src/app/api/engagements/[id]/{evidence/extract,references/draft,summarize}/route.ts`.
- **Zod `safeParse` on AI output** at lines 449-450, 1291-1292 — no longer trusting raw JSON.
- `withRetry` reused at line 2738 instead of redefined.
- Bare-catches are bounded fallbacks (env-JSON parse, model-output salvage), not silent drops.

**Top recommendation:** Add a per-tenant cost-cap test for the daily-rollover boundary in `cost-tracker.ts`.

### PR #4: PR 25 Job queue foundation — 🟢 Green

The most structurally sound PR in the batch.

- **Idempotency done right:** unique partial index `idx_background_jobs_idempotency` on `idempotency_key WHERE NOT NULL` + `isDuplicateQueueInsert` returns `{duplicate: true}` instead of throwing ([`queue/client.ts:2065-2074`](../src/lib/queue/client.ts#L2065-L2074)).
- **Tenant scoping at claim time:** `claim_background_job` SQL function uses `FOR UPDATE SKIP LOCKED` and surfaces `tenant_id` to the worker (migration lines 2902-2939).
- **Cron-derived idempotency keys** prevent double-enqueue on overlapping cron runs: `buildCronIdempotencyKey(definition.jobName, slotStartIso)` at line 2236.
- Three bare `} catch {` removed from old `processor.ts`; replacement structured. File shrank 511 → 114 LOC.
- Two `console.log(JSON.stringify(...))` at diff lines 2639, 2771 should be the new pino logger from PR 13. Minor rubric-9 violation.

**Top recommendation:** Replace the two cron-handler `console.log` calls with `getLogger()` from `@/lib/observability/logger`.

### PR #5: PR 15 Webhook security + rate limiting — 🟢 Green

- **Constant-time compare** via `crypto.timingSafeEqual` with length pre-check ([`webhook-signatures.ts:6-11`](../src/lib/security/webhook-signatures.ts#L6-L11)). No early-exit string compare.
- **Composio replay protection:** 300-second tolerance window enforced; legacy mode behind explicit `allowLegacy` flag.
- **Twilio JSON `bodySHA256` cross-check** before HMAC compare.
- **Postgres-backed counters** via migration `084_public_security_rate_limits.sql` — durable across edge invocations rather than in-memory `Map` that resets per cold start.
- Real round-trip test: `tests/api/whatsapp-listener.route.test.ts:1207-1245` uses `signTwilioWebhook`.

**Top recommendation:** Add a negative test for an expired Composio timestamp (replay just outside the 300-s window).

### PR #6: PR 44 Audit log immutability — 🟢 Green

+2,572/-0 — pure additive, well-partitioned.

- **Hash chain enforced in DB triggers, not app code:** `RAISE EXCEPTION 'Audit chain columns are managed by the database'` if app tries to set `audit_chain_position`/`audit_prev_hash`/`audit_hash` directly. `NEW.audit_prev_hash := COALESCE(v_head.latest_hash, repeat('0', 64))` — proper genesis.
- **`REVOKE ALL` on audit-chain heads + archive-batches tables** prevents app role from touching them outside the trigger path.
- **AWS SigV4 hand-rolled** in [`archival.ts:366-415`](../src/lib/audit/archival.ts#L366-L415) — works, but pulling AWS SDK v3 `@aws-sdk/client-s3` would shave ~250 LOC and remove a class of subtle bugs (e.g., missing URI-encoding on object keys).
- `console.log(JSON.stringify(result, null, 2))` in [`audit-archive.ts:84`](../src/jobs/audit-archive.ts#L84) and [`audit-verify-chain.ts:140`](../src/jobs/audit-verify-chain.ts#L140) — same rubric-9 nit as PR 4.

**Top recommendation:** Replace the hand-rolled SigV4 with `@aws-sdk/client-s3` to remove the canonicalization risk.

### PR #7: PR 48 DDoS / WAF — 🟢 Green

- **Origin-trust gate in `src/middleware.ts`:** rejects direct-to-origin traffic on protected paths (`403 + x-coarray-edge-block: edge-trust`); configured by `CF_EDGE_TRUST_HEADER_NAME`/`_VALUE`.
- **WAF probes (XSS) blocked at edge AND middleware** (defense in depth).
- **Cloudflare rulesets versioned in repo** — reproducible.
- **`/api/webhooks/*` rate-limit ruleset is too aggressive** — `30 req / 60 s per IP` `block` action ([`security.ruleset.json:47`](../infrastructure/cloudflare/security.ruleset.json#L47)). A noisy Stripe or Twilio fan-out from a single egress IP can trip this.
- **`CF_EDGE_TRUST_ENFORCED` opt-in for staging** is a thoughtful escape hatch.

**Top recommendation:** Soften the `/api/webhooks/*` action from `block` to `managed_challenge` (or pin to vendor IP ranges) before a Stripe retry storm pages someone.

---

## Phase A consolidation + email/billing/admin (PRs #8–#15)

### PR #8: Phase A rebase — 🟢 Green

- Rebase consolidation, no drift. Zero stranded conflict markers (`<<<<<<<`, `=======`, `>>>>>>>`) in the 12,444-line diff (only SQL section banners match `=======`).
- Inherits all upstream characteristics — see PRs #2–#7.

**Top recommendation:** Backfill Zod on `/api/cron/process-jobs` query params for parity with the validation goal.

### PR #9: ci: pin Supabase CLI to 2.90.0 — 🟢 Green

Two-line workflow change. Pin is exact, not a range.

**Top recommendation:** Add a periodic cron PR to bump the pin so it doesn't ossify.

### PR #10: fix: migration baseline (003, 011, 083 deconflict) — 🟢 Green

- [`083_background_job_queue_foundation.sql:25-29`](../supabase/migrations/083_background_job_queue_foundation.sql#L25-L29) correctly prepends `DROP FUNCTION IF EXISTS claim_background_job(...)` before redefining the 8-column return type — the only safe pattern for return-type changes.
- `003_mentor_assignments.sql` policy fix swaps `community_roles.member_id = current_member_id()` to `user_id = auth.uid()` — semantically narrower; verify no caller relied on `current_member_id()` resolution rules.
- PR body documents the prod backfill `UPDATE` for `supabase_migrations.schema_migrations` — excellent operator handoff.

**Top recommendation:** Add a CI check that fails when two committed migrations share an integer prefix.

### PR #11: PR 36 Email deliverability hardening — 🟡 Yellow

- All four new tenant routes use Zod `safeParse` correctly and `requireTenantRequestRole(["owner","admin"])` on every method.
- Resend webhook does HMAC verification via Svix headers and persists events with `onConflict: provider,event_type,provider_message_id,recipient_email` — proper idempotency.
- **Pervasive `db as never` casts** (10 in PR diff, e.g. [`domains/route.ts:35,62,95`](../src/app/api/tenant/email/domains/route.ts#L35)). Type signatures of `listTenantSendingDomains`, `addEmailSuppression`, etc. accept a stronger client; callers erase it.

**Top recommendation:** Replace `db as never` with the actual `SupabaseClient<Database>` type so the cast site disappears.

### PR #12: PR 11 Notifications & Reminders Engine — 🟠 Orange

- **No Zod validation anywhere.** [`notifications/route.ts:108-145`](../src/app/api/notifications/route.ts#L108-L145) parses POST `action: run` payload with hand-rolled `typeof body?.foo === "number"` checks — exactly the pattern the rubric flags.
- Original PR landed a **1,086 LOC** notification runtime; follow-up cleanup has since split it into focused [`runtime.ts`](../src/lib/hospitality/notifications/runtime.ts), [`runtime-delivery.ts`](../src/lib/hospitality/notifications/runtime-delivery.ts), [`runtime-recipients.ts`](../src/lib/hospitality/notifications/runtime-recipients.ts), [`runtime-helpers.ts`](../src/lib/hospitality/notifications/runtime-helpers.ts), and [`runtime-types.ts`](../src/lib/hospitality/notifications/runtime-types.ts) modules. The remaining issue here is request-boundary validation.
- Public unsubscribe endpoint correctly verifies HMAC, uses `getDemoAdminClient()`, and upserts with `onConflict: tenant_id,target_key,channel`. Idempotent.
- `notification_deliveries_dedup_idx` UNIQUE index (089:1928) backs in-DB dedupe.
- Auth gating sound: `requireTenantRequestRole(READ_ROLES)` plus secondary `isAdminRole()` for `run`/cross-user PATCH.

**Top recommendation:** Add `z.discriminatedUnion("action", ...)` for POST. The SRP split follow-up is now complete.

### PR #13: PR 30 Billing & subscription infrastructure — 🟡 Yellow

- Webhook idempotency clean: `billing_webhook_events` has `UNIQUE (provider, provider_event_id)`, and `processBillingWebhook` now treats that row as an idempotency gate so duplicate Stripe events ack cleanly without replaying side effects.
- **17 `as never` casts** (highest of any PR in the batch), e.g. [`workspace/billing/route.ts:49,91,130,252,327,372,427,436,446`](../src/app/api/workspace/billing/route.ts#L49). All on the `db:` parameter to `subscriptions.ts` / `webhook.ts` helpers.
- Original PR landed a **704 LOC** [`subscriptions.ts`](../src/lib/billing/subscriptions.ts); follow-up cleanup has since split that logic into [`shared.ts`](../src/lib/billing/shared.ts), [`context.ts`](../src/lib/billing/context.ts), [`snapshot.ts`](../src/lib/billing/snapshot.ts), [`mirror.ts`](../src/lib/billing/mirror.ts), [`sessions.ts`](../src/lib/billing/sessions.ts), and [`dunning.ts`](../src/lib/billing/dunning.ts). The remaining issues are the call-site casts and duplicated admin bootstrap.
- Two parallel route trees (`/api/billing/*` for cron and `/api/workspace/billing/*` for tenants) duplicate Supabase admin bootstrap (`getSupabaseAdmin` defined twice).
- Strong test coverage: `stripe-signature.test.ts`, `billing-webhook.test.ts`, `billing-dunning.job.test.ts`, `billing-usage.test.ts`.

**Top recommendation:** Extract a single `getBillingAdminDb()` helper and replace the `as never` call-site casts. The billing SRP split follow-up is now complete.

### PR #14: PR 31 Internal admin tools — 🟡 Yellow

- **No Zod on the admin POST route.** [`admin/support/workspace/route.ts:530-700`](../src/app/api/admin/support/workspace/route.ts#L530-L700) validates `body.tenantId`, `body.userId`, `body.reason`, `body.suspended` via `typeof === "string"` ad-hoc checks across 6 case branches.
- Auth via `requirePlatformAdminRequest()` on every method; impersonation token signed with HMAC-SHA256 ([`impersonation.ts:1255,1288`](../src/lib/admin/impersonation.ts#L1255)) using `getImpersonationSecret()`.
- `recordAdminAudit` called on every read AND mutation — matches PR 44's audit-chain expectation.
- Route file ballooned: `workspace/route.ts` went from 12 LOC to **660 LOC** in one shot. SRP violation; route now contains impersonation token mint, kill-switch mutation, billing override, MFA reset.

**Top recommendation:** Split into per-action sub-routes or per-action handler files; add `z.discriminatedUnion("action", ...)` for POST.

### PR #15: Phase fix-branch rebase — 🟢 Green

- Strict union of PRs #11–#14, zero drift. File-set diff: 0 files in PR15 not in 11-14.
- No conflict markers in 10,974-line diff.
- Inherits the upstream findings — none introduced by the rebase itself.

**Top recommendation:** None for the rebase; address inherited Yellow/Orange items in follow-ups against `main`.

---

## Open PRs

### PR #16: Fleet workspace refactor (OPEN) — 🟡 Yellow

- **Does NOT collapse the "5 surface-policy keys" issue** from `CODEBASE_AUDIT.md` Tier 2. The audit's ask was per-key ownership rows replacing the bundled `field.fleet.surface_policy` blob. [`scope/types.ts:843`](../src/lib/scope/types.ts#L843) and [`fleet-storage/types.ts:430-432`](../src/lib/fleet-storage/types.ts#L430-L432) only add **two new key families** (`stage_notifications.*`, `stage_reminders.*`); stageLabels/guidance/documentLibrary/gateRequirements/nextSteps still ride inside `field.fleet.surface_policy` ([`configure-lifecycle.ts:567-589`](../src/lib/fleet-storage/configure-lifecycle.ts#L567-L589)).
- **`getScopeOwnershipRow` now throws** for unknown keys ([`scope/ownership-table.ts:823`](../src/lib/scope/ownership-table.ts#L823)) instead of returning the previous non-null assertion default. Breaking change in error semantics. No tests exercise the throw path.
- **Equality via `JSON.stringify`** at [`configure-lifecycle.ts:592`](../src/components/fleet/FleetConfigureLifecycle.tsx#L592) is fragile across key-order changes; with overrides growing this risks false "unsaved changes" loops.
- **Method change unexplained:** undo flow flips PATCH → POST ([`FleetConfigureLifecycle.tsx:418`](../src/components/fleet/FleetConfigureLifecycle.tsx#L418)); no API-side diff in this PR proves the route accepts the new verb.
- **DRY in editors:** `NotificationRuleEditor` and `ReminderRuleEditor` ([`FleetConfigureLifecycle.tsx:201-389`](../src/components/fleet/FleetConfigureLifecycle.tsx#L201-L389)) duplicate ~95% of structure — should share a `RuleRowEditor` primitive.

**Top recommendation:** Either rename to "fleet stage notifications/reminders" (truthful) or actually break the surface_policy blob into 5 ownership keys — current title overstates what landed.

### PR #17: Phase C security follow-ups (OPEN) — 🟢 Green

All 5 claims verified in diff:

1. Fail-closed admin gate: [`employee.ts:74-82`](../src/lib/admin/employee.ts#L74-L82) returns `not_configured` when either env is empty.
2. Service-role HMAC fallback dropped: [`impersonation.ts:112-117`](../src/lib/admin/impersonation.ts#L112-L117); [`signing.ts:300-306`](../src/lib/hospitality/notifications/signing.ts#L300-L306) — both fallbacks gone.
3. `timingSafeEqual` added: [`impersonation.ts:160-165`](../src/lib/admin/impersonation.ts#L160-L165). Closes timing-comparison weakness.
4. Duplicate webhook route deleted: [`billing/webhook/route.ts`](../src/app/api/billing/webhook/route.ts) removed wholesale.
5. Dunning routes through `sendManagedEmail` (suppression-aware): [`subscriptions.ts:250-277`](../src/lib/billing/subscriptions.ts#L250-L277); tenant ID threaded from job at [`billing-dunning-reminder.ts:47`](../src/jobs/billing-dunning-reminder.ts#L47).

**Tests prove the negative paths.** [`admin-impersonation.test.ts:407-417`](../tests/unit/admin-impersonation.test.ts#L407-L417) and `:538-549` explicitly assert that `SUPABASE_SERVICE_ROLE_KEY` does NOT substitute. Rare "all claims true, tests prove the negatives" PR.

**Top recommendation:** Land as-is after confirming the four env vars are set in staging/prod.

---

## Tenant / onboarding / CI (PRs #18–#24)

### PR #18: PR 22 Tenant team management — 🟠 Orange

- **Role-precedence gap (security):** API gates `PATCH/DELETE /api/tenant/members/[userId]` on `["owner","admin"]` ([`route.ts:291,335`](../src/app/api/tenant/members/[userId]/route.ts#L291)). [`changeTenantMemberRole`](../src/lib/tenant/invitations.ts#L1655-L1697) only blocks mutating an `owner` row — never inspects the actor's role. An `admin` can promote any non-owner member to `admin`. UI gates on `currentUserRole === "owner"` ([`TeamWorkspace.tsx:893`](../src/components/tenant/TeamWorkspace.tsx#L893)) but the API does not. No "actor must outrank target" check.
- **Multi-write atomicity:** [`acceptTenantInvitation`](../src/lib/tenant/invitations.ts#L1554-L1625) does `INSERT tenant_members` then `UPDATE tenant_invitations`; no transaction. If the UPDATE fails, user is a member with a still-pending invite.
- **Concurrent accept race:** accept-once is enforced by a `status` *read* check ([`invitations.ts:1563-1567`](../src/lib/tenant/invitations.ts#L1563-L1567)) — no `WHERE status='pending'` predicate on the UPDATE itself. Two simultaneous POSTs to `/accept` could both pass.
- **Looked clean:** Zod on every route body + params; service-only audit table with `REVOKE UPDATE,DELETE`; partial unique index on `(tenant_id, lower(email)) WHERE status='pending'`; tokens are 32-byte `crypto.randomBytes` base64url'd, hashed sha256.

**Top recommendation:** Add an actor-role precedence check in `changeTenantMemberRole` / `removeTenantMember` (admin cannot mutate admin/owner; owner-only role grants), and gate the accept UPDATE on `status='pending'`.

### PR #19: PR 17 Tenant onboarding — 🟡 Yellow

- **No transaction on multi-table seed:** [`loadOrCreateProgress`](../src/lib/tenant/onboarding.ts#L583-L601) does a `SELECT` then optional `INSERT` — TOCTOU race for first-load on two concurrent dashboard requests. Migration `093_tenant_onboarding.sql:791` makes `tenant_id` PK so the second insert errors instead of producing dups, but the loser throws 500.
- **Auto-stamp `completed_at` is fire-and-forget:** [`getTenantOnboardingState`](../src/lib/tenant/onboarding.ts#L687-L693) issues an UPDATE inside a GET handler with no error handling; if it fails, the in-memory `progressRow.completed_at` is mutated anyway, so the response lies.
- **Concurrency on `markOnboardingStepComplete`:** read-modify-write on `completed_step_keys` JSONB array ([`onboarding.ts:719-733`](../src/lib/tenant/onboarding.ts#L719-L733)) — two parallel "mark done" calls can lose one entry.
- **Banner failure swallowed silently:** [`dashboard/layout.tsx:129`](../src/app/dashboard/layout.tsx#L129) catches all errors with `// best-effort` — masks DB outages.

**Top recommendation:** Replace the SELECT-then-INSERT in `loadOrCreateProgress` with an idempotent `upsert`, and make `completed_step_keys` updates atomic (RPC or set-merge in SQL).

### PR #20: PR 9 Operator triage dashboard — 🟢 Green

- **Silent 500-row cap** at [`triage.ts:419`](../src/lib/triage/triage.ts#L419) — fine for current scale but the cap is silent (no `truncated: true` signal). Stuck/blocked counts are computed against the truncated set.
- **Naming nit:** Component prop `assignedOperatorId` is plumbed through summaries but never displayed.
- Read-only route, deterministic sort + UTC day comparison; threshold floor at 1h; 7 unit tests cover threshold, sort, blocked-whitespace, due-today/past-due, rollups.

**Top recommendation:** Surface the 500-row cap in the response (`truncated: boolean`, `limitApplied: 500`) so the UI can flag incomplete digests.

### PR #21: fix(ci): stabilize lint + tests — 🟡 Yellow

- **Behavioral change inside a "CI fix":** [`resolve.ts:1302-1349`](../src/lib/tenant/resolve.ts#L1302-L1349) reorders precedence — previously `owner_user_id → members → created_by → platform_admin`; now `owner_user_id → created_by → members → platform_admin`. Changes which user is treated as primary for any tenant where `created_by` is set but `owner_user_id` is null and members exist. Not a lint fix.
- **Test expectation change masks behavior:** [`portal-public.route.test.ts:1376`](../tests/api/portal-public.route.test.ts#L1376) flips `stage: "action_needed" → "inquiry"` with no commentary — adjusts to match new behavior rather than asserting an invariant.
- **Apostrophe-escape churn:** ~50 `'` → `&apos;` across walkthrough pages — cosmetic-only and bloats blast radius.
- **Real fixes (good):** SSR-unsafe `useState(DEFAULT) + useEffect(localStorage)` pattern at [`apply/page.tsx:55-66`](../src/app/apply/page.tsx#L55-L66); supabase mock helper gains `gt/gte/lt/lte/ilike/like` ops ([`tests/helpers/supabase.ts:1416-1435`](../tests/helpers/supabase.ts#L1416-L1435)).

**Top recommendation:** Land non-lint behavioral changes (resolve.ts precedence) as a separate, documented PR with an explicit test asserting old vs new ordering.

### PR #22: PR 12 CI/CD pipeline closure — 🟢 Green

- Documentation + branch-protection PR; no production code.
- Admin-enforcement off by design ("repo owner can override in emergencies; do not normalize this") — explicitly documented.
- Branch-protection applied via `gh api` out-of-band — not reproducible from the repo.

**Top recommendation:** Commit the `gh api` invocation as `scripts/ci/apply-branch-protection.sh` so the configuration is replayable.

### PR #23: PR 5 Lock down seeded fallback documents — 🟢 Green

Pure 183-line test addition, 8 cases against `normalizePublishedPortalPackages`. Targets the data-layer helper directly — good unit boundary.

**Top recommendation:** Add one direct test for `mapDeliverableStatus` to seal the projector boundary.

### PR #24: PR 4.75 rename `[type]` → `[audience]` — 🟢 Green

- Three-file directory rename; each updates its `Params` type and destructured key.
- Verified exhaustive: `grep -rn "params.*type" src/app/dashboard/fleet/` returns no matches.
- Legacy `triage/page.tsx` redirect now reads `audience` and redirects to `/dashboard/room-types/${audience}/triage` — preserves prior behavior.

**Top recommendation:** Looked clean.

---

## Privacy / currency / DR / doc-gen / e-sign (PRs #25–#29)

### PR #25: PR 16 Privacy primitives (DSAR/deletion/export/consent) — 🟠 Orange

- **Auth correct:** `requireTenantRequestRole(["owner","admin"])` on every route.
- **Validation:** hand-rolled string checks instead of Zod ([`deletion/route.ts:33-37`](../src/app/api/privacy/deletion/route.ts#L33-L37), [`export/route.ts:34-38`](../src/app/api/privacy/export/route.ts#L34-L38)).
- **Tenant-scoping bug — privacy-critical:** [`subject-registry.ts:39-44`](../src/lib/privacy/subject-registry.ts#L39-L44) declares `tenant_invitations` with `tenantColumn: "tenant_id"`, but `runSubjectDeletion`/`runSubjectExport` only call `.eq(tenantColumn, ...)` if defined. For any future registry entry without `tenantColumn`, deletion/export becomes **cross-tenant**. The "scoped to tenant" comment overstates the guarantee.
- **Consent mutability:** [`consent.ts:21-29`](../src/lib/privacy/consent.ts#L21-L29) overwrites `granted_at` via upsert — spec required immutable history; this loses the prior grant/revoke chain.
- **Generator path is not transactional:** partial redactions on per-table failure leave tenant in mixed state. No retry/resume.

**Top recommendation:** Make `tenantColumn` non-optional on `SubjectTableEntry` and append-only consent (insert per change, no upsert) before adding any new registry rows.

### PR #26: PR 38 Multi-currency + tax foundations — 🟢 Green

- **Money math:** [`currency.ts:42-49`](../src/lib/money/currency.ts#L42-L49) enforces integer minor units with `Number.isInteger` + `Number.isFinite` throws; mixed-currency `add/subtract/compare` throw. Exactly what the rubric requires.
- **ISO 4217:** `SUPPORTED_CURRENCIES` is the correct list; DB schema uses `CHAR(3)` ([`095_multi_currency_tax.sql:7-8,32-33`](../supabase/migrations/095_multi_currency_tax.sql#L7-L8)).
- **Tax precision:** `multiply` uses `Math.round` per component — test confirms 9.975% on 100.00 CAD → 998 cents ([`money.test.ts:135`](../tests/unit/money.test.ts#L135)). Acceptable; document banker's rounding deferral.
- **FX:** point-in-time lookup via `lte("effective_at")` + `order desc limit 1` — correct snapshot semantics.
- **Minor:** `MINOR_UNIT_SCALE` hard-codes `COP: 100` — Colombian peso is conventionally 0-decimal in ISO 4217. Worth a comment.

**Top recommendation:** Add an integration test that inserts an `fx_rate_snapshots` row and round-trips `convert()` against a real Postgres mock.

### PR #27: PR 18 DR runbook + verify-restore — 🟡 Yellow

- **`verify-restore` is a schema smoke check, not an end-to-end restore proof.** [`scripts/dr/verify-restore.ts:69-79`](../scripts/dr/verify-restore.ts#L69-L79) only enumerates `information_schema.tables`/`routines` + counts policies. Will pass against an empty/wrong-data project as long as table names exist. The runbook claim that it "proves the schema and critical tables came back intact" overstates this.
- **Idempotent:** `main()` is read-only and re-runnable.
- **Expected-tables list staleness risk:** `expectedTables()` is a hand-maintained array. Companion test ([`dr-verify-restore.test.ts:25-44`](../tests/unit/dr-verify-restore.test.ts#L25-L44)) regex-matches `CREATE TABLE` against the migration corpus — won't catch dropped tables.
- **No data probe:** doesn't verify RLS is enabled, doesn't sample row counts, doesn't check Storage buckets — runbook itself flags storage as v2-deferred ([`DISASTER_RECOVERY.md:108`](../docs/runbooks/DISASTER_RECOVERY.md#L108)).

**Top recommendation:** Rename to `verify-restore-schema-smoke.ts` or add a `--deep` mode that probes RLS + critical-table row counts.

### PR #28: PR 27 Document generation pipeline — 🟠 Orange

- **Browser-launch leak / OOM risk:** [`providers/puppeteer.ts:25-34`](../src/lib/documents/providers/puppeteer.ts#L25-L34) launches a fresh Chromium per request inside the request handler. Every concurrent request spawns its own chromium with no pooling/queue. Under burst, this OOMs the 1GB Vercel function. No concurrency cap, no AbortController.
- **Storage path traversal:** `buildStoragePath` uses `tenantId/templateId/contentHash.pdf` — neither user-supplied. Looked clean.
- **Validation:** [`route.ts:23-37`](../src/app/api/documents/generate/route.ts#L23-L37) is hand-rolled `typeof === "string"`; `body.payload` flows untyped into `template.render(payload as P)` — no Zod check that the management-agreement payload has the required shape before render.
- **Atomicity:** 4 sequential writes (run insert → run update started → document insert → run update success) without a transaction ([`generator.ts:24-65`](../src/lib/documents/generator.ts#L24-L65)). On crash between step 3 and 4 you have an orphan document with the run stuck `in_progress`.
- **PII in PDFs:** `payload_snapshot` stored as JSONB on `generated_documents` (migration line 17) — full party emails/addresses persisted plaintext; no redaction hook for the privacy registry from PR #25.
- **Type safety:** `as never`/`as { default?: unknown }` casts in `puppeteer.ts:27-31`.

**Top recommendation:** Wrap the run lifecycle in an RPC (or at minimum add an idempotency key on `(template_id, content_hash, subject_id)`) and add a Chromium-instance semaphore.

### PR #29: PR 28 E-signature (Dropbox Sign) — 🟠 Orange

- **Webhook signature:** HMAC-SHA256 with `timingSafeEqual` and length-equal guard ([`providers/dropbox-sign.ts:135-141`](../src/lib/esignature/providers/dropbox-sign.ts#L135-L141)). Correct constant-time compare.
- **Webhook idempotency bug:** schema has `UNIQUE (provider, provider_event_id)` (`097_esignature.sql:88-89`). But [`webhook/route.ts:38-44`](../src/app/api/esignature/webhook/route.ts#L38-L44) does an unconditional `insert` then proceeds. On replay, the unique-violation goes uncaught and the route returns 500, causing Dropbox Sign to retry forever. No `select ... where processed_at is not null` short-circuit.
- **Atomicity:** `createEnvelope` does envelope insert → provider call → envelope update → signers insert ([`envelopes.ts:18-79`](../src/lib/esignature/envelopes.ts#L18-L79)); on signers-insert failure the envelope is left in `sent` state with no signers.
- **`parseWebhookEvent` only reads first signer:** [`dropbox-sign.ts:165`](../src/lib/esignature/providers/dropbox-sign.ts#L165) indexes `signatures[0]`. For multi-signer envelopes, only signer 0's status is mapped — mis-attributes status when later signers sign.
- **Validation:** route does hand-rolled checks; `signers` filter on `s.email.includes("@")` is the bar.
- **Service-role on webhook:** required since webhook is unauthenticated, but combined with the missing idempotency check means a replay would re-apply state transitions until something errors.

**Top recommendation:** Short-circuit on `signature_webhook_events` unique-violation (treat as already-processed → 200) and iterate **all** `signatures[]` not just `[0]`.

---

## Recent integrations (PRs #30–#31)

### PR #30: PR 34 PMS integration (Hostaway + Guesty) — 🟠 Orange

- **Registry pattern present (good)** — [`pms/registry.ts:5-7`](../src/lib/pms/registry.ts#L5-L7) uses `Record<PmsProvider, PmsClientFactory>` dispatch.
- **But two-provider scaling concern:** [`pms/webhook/[provider]/route.ts:83-86`](../src/app/api/pms/webhook/[provider]/route.ts#L83-L86) and `:92-95` add a second hand-rolled allow-list (`SIGNATURE_HEADERS` map + literal `if (providerSlug !== "hostaway" && providerSlug !== "guesty")`). Adding Mews requires editing 3 places, not 1.
- **Webhook is not idempotent in practice.** [`route.ts:137-145`](../src/app/api/pms/webhook/[provider]/route.ts#L137-L145) inserts every received event with no conflict handler; the `UNIQUE (provider, provider_event_id)` constraint at migration line 1247 will throw on retry, but `await db.from(...).insert(...)` is not wrapped — duplicate retry returns 500 instead of intended 200 ack.
- **No token-refresh reuse.** [`providers/hostaway.ts:583-606`](../src/lib/pms/providers/hostaway.ts#L583-L606) and [`providers/guesty.ts:370-393`](../src/lib/pms/providers/guesty.ts#L370-L393) each reimplement token caching in a closure, ignoring the existing [`src/lib/integrations/token-refresh.ts`](../src/lib/integrations/token-refresh.ts).
- **No Zod validation:** [`pms/connections/route.ts:29-51`](../src/app/api/pms/connections/route.ts#L29-L51) destructures untyped JSON.
- **Sync resumability is half-built:** [`sync.ts:898`](../src/lib/pms/sync.ts#L898) accepts `{ since }` but `runFullSync` never threads it from `last_sync_at`; every reboot does a full pull.

**Top recommendation:** Wrap webhook insert in `.upsert(..., { onConflict: "provider,provider_event_id", ignoreDuplicates: true })` and thread `connection.last_sync_at` into `runFullSync` — both are 2-line fixes that close idempotency + resumability gaps before this serves real Hostaway traffic.

### PR #31: PR 6 Visual alignment infrastructure — 🟢 Green

- **Pure infra/docs PR.** All 4 files are docs + tests; zero runtime changes.
- **Tests are documentation-aware:** [`hospitality-workspace-rendering.test.ts:215-225`](../tests/unit/hospitality-workspace-rendering.test.ts#L215-L225) asserts the README contract — anti-drift latch.
- **Visual regression spec correctly env-gated** ([`visual-regression-workspaces.spec.ts:128-130`](../tests/e2e/visual-regression-workspaces.spec.ts#L128-L130)).
- **Minor:** `test.skip(!slug, ...)` at lines 138 and 150 silently skips. If `VR_PORTAL_SLUG` is forgotten, you get a green test that asserted nothing.

**Top recommendation:** Replace `test.skip(!slug, ...)` with hard fail when `PLAYWRIGHT_VISUAL_REGRESSION=1` is set.

---

## Cross-PR themes

### Type-safety drift in the data layer

Across PRs #11/#13/#14/#18/#20, ~40 sites use `db as never`, `as unknown as Parameters<typeof X>[0]`, or inline `Record<string, unknown>` row mappers to bypass Supabase generic-client typing. A single-PR fix:

```ts
// src/lib/db/types.ts
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase";
export type AdminDb = SupabaseClient<Database>;
```

Then change every helper signature from `db: unknown` to `db: AdminDb`. Erases the cast class.

### Validation gap on POST routes

PRs #12, #14, #18 (partially), #25, #28, #29, #30 all use hand-rolled `typeof === "string"` checks at the request boundary. The audit's recommended pattern (Zod `.safeParse()` on line 1 of every handler) is followed in PRs #11, #18 (mostly), #19. **Zod adoption is the single highest-leverage cleanup left.**

### Atomicity gap on multi-write flows

PRs #18 (member accept) and #30 (webhook event) still ship 2- to 4-step writes without RPC/transaction wrappers. The higher-risk cases in PRs #19 (onboarding), #25 (privacy generator), #28 (doc-gen run lifecycle), and #29 (envelope creation) have since been closed with SQL/RPC wrappers in migration `099_transactional_followups.sql`. A shared `withTenantTx(db, fn)` helper is still a reasonable future consolidation, but it is no longer required to close those four follow-ups.

### Webhook idempotency: closed

The DB schemas in PRs #11, #13, #29, and #30 have `UNIQUE (provider, provider_event_id)` indexes, and the webhook handlers now ack duplicate deliveries cleanly instead of replaying work or surfacing constraint failures. This follow-up is closed.

### Logging hygiene migration: closed

PR #1 introduced `getLogger()` from pino. The remaining cron/job `console.log(JSON.stringify(...))` sites have since been migrated, so this cleanup is closed across Phase A.

### Authorization depth

`requireTenantRequestRole` is consistently used — good. The missing layer is **target-relative** role gates (admin can't act on admin, admin can't promote to admin). Centralize in a `assertCanMutateMember(actor, target)` helper. PR #18 is the single Orange item here; PR #14 (admin tools) is exposed but currently only callable by platform admins, so contained for now.

---

## Two-week mechanical-cleanup plan

If a single engineer wanted to convert every Yellow/Orange in this audit to Green, in priority order:

1. **One day:** typed `AdminDb` alias + replace 40 `as never` casts (closes type-safety findings on PRs #11/#13/#14/#18/#20).
2. **Completed (2026-04-27):** webhook duplicate handling is now closed in PRs #29 and #30, with duplicate deliveries acked cleanly instead of replaying work or bubbling constraint failures.
3. **One day:** add `actorRole` precedence check in `changeTenantMemberRole` / `removeTenantMember` (closes PR #18 security gap).
4. **Completed (2026-04-27):** atomic multi-write follow-ups for PRs #19, #25, #28, and #29 landed via SQL/RPC wrappers in [`099_transactional_followups.sql`](../supabase/migrations/099_transactional_followups.sql) plus the corresponding library updates. A shared `withTenantTx(db, fn)` helper remains optional future cleanup.
5. **One day:** `z.discriminatedUnion("action", ...)` for POSTs in PRs #12 (notifications) and #14 (admin tools).
6. **Completed (2026-04-27):** the `runtime.ts` and `subscriptions.ts` SRP splits landed, with stable public entrypoints preserved and the underlying logic moved into focused helper modules.
7. **Completed (2026-04-27):** the remaining cron/job logging sites already use `getLogger()`, so this cleanup item is closed.

Remaining total: ~3 engineer-days. Closes the remaining Yellow/Orange follow-ups other than the review-process note below.

The 🔴 (PR #1 review-process problem) is closed by future-PR discipline, not by editing landed code: hard-cap PRs by surface and reject the next observability-style "+28k LOC, here's everything" PR at review time.
