# Hospitality Phase A — Infrastructure Floor

Status: Shipped on `main` as of 2026-04-27 — retained as the execution-order and exit-criteria record

Sources:
- [Master PR checklist](./HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md)
- [Santiago v1 checklist](./HOSPITALITY_SANTIAGO_V1_CHECKLIST.md)

## Decision

Yes: this should be treated as the first infrastructure floor for Santiago v1.

But one correction is required to stay consistent with the source checklists:

- **PR 14 must stay inside Phase A.**

Reason:
- the master checklist makes PR 12 meaningful only if `pnpm test`, `pnpm exec tsc --noEmit`, `pnpm exec eslint`, and migration dry-run are real merge gates
- the Santiago checklist also puts PR 14 in Tier 0 / Week 1
- without PR 14, PR 12 becomes a ceremonial workflow, not a protection boundary

## Phase A Order

This is the recommended merge order derived from the two checklists.

1. **PR 12 — CI/CD pipeline**
2. **PR 13 — Observability foundation**
3. **PR 14 — Test suite + typecheck stabilization**
4. **PR 25 — Job queue foundation**
5. **PR 15 — Webhook security + rate limiting**
6. **PR 41 — AI safety + cost controls**
7. **PR 44 — Audit log immutability**
8. **PR 48 — DDoS / WAF**

## Why This Order

### Strict dependency chain

This is the load-bearing chain:

`PR 12 -> PR 13 -> PR 14 -> PR 25`

Why:
- PR 12 creates the merge gate
- PR 13 makes failures visible once that gate exists
- PR 14 makes the gate enforceable in practice
- PR 25 unlocks three Tier 1 demo-critical PRs: PR 27, PR 28, PR 34

### Security and safety sidecars

These should start as soon as PR 13 lands:

- `PR 15`
- `PR 41`

Why:
- PR 15 is a hard prerequisite for PR 34 PMS integration
- PR 41 is already a critical launch blocker in both checklists and current LLM dependencies exist now

### Posture upgrades that can run in parallel

These do not need to wait on the queue:

- `PR 44`
- `PR 48`

Why:
- PR 44 is a contained migration with outsized trust/compliance payoff
- PR 48 is mostly infrastructure and middleware hardening; it should not sit behind product-facing work

## Two-Week Execution Shape

### Week 1

- **PR 12**
  - add CI workflows
  - wire test, typecheck, lint, migration dry-run
  - do not turn `tsc` into a soft warning
- **PR 13**
  - Sentry in Next.js routes + workers
  - pino logger
  - request / tenant correlation IDs
- **PR 14**
  - restore green baseline for the gates introduced by PR 12
  - update the checklist assumption: this repo is no longer in a "14 tsc errors" state, so PR 14 must be scoped as full baseline stabilization, not a tiny fixture cleanup

### Week 2

- **PR 25**
  - durable enqueue API
  - retries, backoff, DLQ, cron support
  - migrate ad-hoc workers
- **PR 15**
  - signature verification
  - replay protection
  - persistent rate limits on public endpoints
- **PR 41**
  - centralized AI client
  - prompt isolation
  - per-tenant budget ceilings
  - audit rows for every LLM call
- **PR 44**
  - append-only audit tables
  - privilege revocation
  - archive + verification path
- **PR 48**
  - Cloudflare in front of public traffic
  - WAF blocking mode
  - direct-to-origin bypass closed

## Parallelism Rules

Parallel work is allowed, but only after the floor is sequenced correctly.

Safe parallel grouping:

- Track A: `PR 12 -> PR 13 -> PR 14 -> PR 25`
- Track B: `PR 15` after `PR 13`
- Track C: `PR 41` after `PR 13`
- Track D: `PR 44` anytime in Phase A
- Track E: `PR 48` anytime in Phase A

Not safe:

- opening PR 27 / 28 / 34 before PR 25
- opening PR 34 before PR 15
- pretending PR 12 is complete while `tsc` is still red

## Exit Criteria For Phase A

Phase A is done only when all of the following are true:

- every PR is blocked by real CI status checks
- unhandled route and worker failures reach Sentry quickly
- logs carry request and tenant context
- typecheck, tests, lint, and migration dry-run are enforced
- async work runs through a durable queue with DLQ and retry telemetry
- public webhooks reject unsigned and replayed traffic
- AI calls flow through one audited client with tenant ceilings and opt-out
- audit tables are append-only at the DB layer
- public traffic is forced through Cloudflare / WAF with direct-origin bypass closed

## What Phase A Unblocks

This floor directly unlocks the next demo-critical sequence:

- `PR 25 -> PR 27 -> PR 28`
- `PR 15 + PR 25 -> PR 34`

That means Phase A is not "nice cleanup." It is the shortest path to the Fife demo, agreement reveal, and PMS-backed booking proof.

## Recommendation

Ship this as **Phase A: Infrastructure Floor**, not as a loose bucket of hardening PRs.

If sequencing must be compressed further, compress by parallelizing `PR 15`, `PR 41`, `PR 44`, and `PR 48` around the main chain.

Do **not** compress by skipping `PR 14`.
