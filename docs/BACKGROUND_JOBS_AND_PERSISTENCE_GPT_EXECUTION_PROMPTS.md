# Background Jobs And Persistence GPT Execution Prompts

## Purpose

This document turns the background jobs and persistence program into phased GPT execution prompts.

It is designed to ensure:

- phased implementation
- explicit prerequisites
- audit and fix loops
- verification at every phase
- reuse of the repo's existing queue foundation

Use this together with:

- [BACKGROUND_JOBS_AND_PERSISTENCE.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE.md:1)
- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](/Users/femiade/CoArray/docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md:1)

## Recommended Usage

- preferred model: `gpt-5.4` with `xhigh` reasoning
- use one prompt at a time
- do not move to the next prompt until the current one passes its phase gate
- if a prompt finds weak prerequisites, stop and repair them first

## Global Execution Contract

Paste this at the top of every background-jobs implementation run.

```md
Before doing any new work, read:
- `docs/BACKGROUND_JOBS_AND_PERSISTENCE.md`
- `docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md`
- `docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md`
- `docs/OPERATOR_WORKSPACE.md`

Execution loop:
1. inspect current code and verify prerequisites
2. implement only the current background-jobs phase
3. audit the implementation against architecture boundaries
4. fix issues found during the audit
5. run verification harnesses
6. only then mark the phase complete

Non-negotiables:
- do not create a second queue or scheduler architecture
- do not bypass tenant scope and idempotency expectations
- do not leave durable accelerator work trapped in request handlers
- do not move business truth out of portfolio or tenant-controller into job code
- do not skip the audit loop

If prerequisites for the current phase are not met, stop and fix them first.
```

## Shared Harness

Use these expectations in every prompt.

```md
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

If Vitest is available, add and run targeted tests for the phase.
If Vitest is blocked by the local Rollup optional dependency or code-signing issue:
- do not stop implementation
- keep tests in place
- report the exact blocker
- still complete static verification and architectural audit reasoning
```

## Phase Gate Checklist

```md
Phase gate checklist:
- the phase objective is fully implemented
- no duplicate async/runtime architecture was introduced
- audit findings from the phase were fixed
- TypeScript passes
- targeted tests were added or updated
- residual risks are documented
- it is safe to continue
```

## Prompt 1: Accelerator Queue Contract Extension

```md
<objective>
Implement Background Jobs Phase 1.

Goal:
Extend the existing queue/job contracts to support accelerator-specific durable work without creating a parallel queue model.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/BACKGROUND_JOBS_AND_PERSISTENCE.md`
- `src/jobs/index.ts`
- `src/lib/queue/types.ts`
- `src/lib/queue/wrappers.ts`
- `src/lib/jobs/processor.ts`

Architecture intent:
- accelerator durable work should extend the existing queue foundation
- queue payloads, wrappers, and job naming should stay typed and explicit
</context>

<requirements>
- add accelerator job names and payload contracts cleanly
- preserve tenant scoping
- preserve idempotency patterns
</requirements>

<tasks>
1. Audit the current queue foundation.
2. Add accelerator-specific queue job names and payload types.
3. Add queue wrappers for the new accelerator job families.
4. Keep naming aligned with the existing queue system.
</tasks>

<audit_loop>
1. inspect queue foundation
2. extend types and wrappers
3. audit for parallel async abstractions or weak typing
4. fix immediately
5. verify
</audit_loop>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Add/update targeted tests for:
- queue job typing
- wrapper behavior
- idempotency expectations where feasible
</harness>

<report_back>
At the end, report:
1. what accelerator queue contracts now exist
2. what wrappers now exist
3. what audit issues were fixed
4. verification results
</report_back>
```

## Prompt 2: Tenant Index Refresh Jobs

```md
<objective>
Implement Background Jobs Phase 2.

Goal:
Move tenant index refresh behavior onto durable jobs, including both event-driven refresh and periodic safety rebuild.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/BACKGROUND_JOBS_AND_PERSISTENCE.md`
- `src/lib/accelerator/tenant-controller/*`
- queue contracts from Phase 1

Architecture intent:
- request handlers and controller events should be able to enqueue refresh work
- the actual refresh should run durably and safely
</context>

<requirements>
- support event-driven tenant refresh
- support periodic safety rebuild
- preserve tenant scope and idempotency
</requirements>

<tasks>
1. Implement tenant index refresh job(s).
2. Add a safety-rebuild cron path if appropriate.
3. Connect enqueue points from existing tenant-controller or mutation seams.
4. Keep refresh logic grounded in canonical tenant index builders.
</tasks>

<audit_loop>
1. implement refresh jobs
2. audit for request-time-only refresh assumptions
3. audit for duplicate index-build logic in jobs
4. fix immediately
5. verify
</audit_loop>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Add/update targeted tests for:
- refresh job behavior
- safety rebuild scheduling
- enqueue integration points
</harness>

<report_back>
At the end, report:
1. what tenant refresh jobs now exist
2. what enqueue triggers now exist
3. what audit issues were fixed
4. verification results
</report_back>
```

## Prompt 3: Match Recompute Jobs

```md
<objective>
Implement Background Jobs Phase 3.

Goal:
Move tenant match recomputation onto durable jobs so founder matching and related capability outputs do not rely only on request-time work.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/BACKGROUND_JOBS_AND_PERSISTENCE.md`
- `src/lib/accelerator/tenant-controller/*`
- match and recommendation capability builders

Architecture intent:
- tenant match recomputation should be async-capable and durable
- jobs should use tenant-controller contracts, not raw UI data
</context>

<requirements>
- recompute from tenant-controller inputs only
- support retryable async recompute
- prepare outputs for operator and founder-facing consumers
</requirements>

<tasks>
1. Implement tenant match recompute job(s).
2. Connect match recompute to refresh or explicit recompute triggers.
3. If needed, define a durable projection or result handoff strategy.
4. Keep the job logic deterministic and testable.
</tasks>

<audit_loop>
1. implement recompute jobs
2. audit for recomputation in request paths that should now enqueue
3. audit for drift between job logic and tenant-controller capabilities
4. fix immediately
5. verify
</audit_loop>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Add/update targeted tests for:
- recompute job behavior
- enqueue triggers
- projection or handoff outputs
</harness>

<report_back>
At the end, report:
1. what match recompute jobs now exist
2. what triggers now enqueue them
3. what audit issues were fixed
4. verification results
</report_back>
```

## Prompt 4: Campaign Scheduling And Dispatch

```md
<objective>
Implement Background Jobs Phase 4.

Goal:
Move scheduled founder campaigns from logical status fields to durable scheduled execution.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/BACKGROUND_JOBS_AND_PERSISTENCE.md`
- `src/lib/accelerator/notifications/founder-campaigns.ts`
- `src/app/api/accelerator/founder-campaigns/route.ts`
- current operator workspace/campaign console seams

Architecture intent:
- scheduled campaigns should survive process restarts
- dispatch should be idempotent and auditable
</context>

<requirements>
- do not create a second targeting path
- schedule/send should remain event-backed
- support durable scheduled execution
</requirements>

<tasks>
1. Define the durable scheduling/dispatch strategy for founder campaigns.
2. Implement queue job(s) for campaign dispatch.
3. Connect schedule actions to durable enqueue behavior.
4. Preserve current create/schedule/send semantics where possible.
</tasks>

<audit_loop>
1. implement scheduling/dispatch jobs
2. audit for scheduled campaigns that still only exist as request-time status changes
3. audit for duplicate targeting or delivery paths
4. fix immediately
5. verify
</audit_loop>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Add/update targeted tests for:
- scheduled campaign enqueue behavior
- dispatch job behavior
- idempotent send path
- no duplicate targeting logic
</harness>

<report_back>
At the end, report:
1. what durable campaign scheduling path now exists
2. what dispatch jobs now exist
3. what audit issues were fixed
4. verification results
</report_back>
```

## Prompt 5: Proposal Persistence Strategy

```md
<objective>
Implement Background Jobs Phase 5.

Goal:
Make proposal state durable enough for founder and operator review workflows beyond transient request-time state handling.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/BACKGROUND_JOBS_AND_PERSISTENCE.md`
- `src/lib/accelerator/portfolio/contextualization.ts`
- `src/lib/accelerator/portfolio/provenance.ts`
- `src/lib/accelerator/portfolio/dispatch-founder-context-submission.ts`
- `src/lib/accelerator/portfolio/dispatch-founder-proposal-review.ts`

Architecture intent:
- proposals should remain canonical in behavior
- persistence should make lifecycle queryable and durable
</context>

<requirements>
- do not break existing proposal semantics
- introduce durable persistence or projection intentionally
- keep founder and operator review paths consistent
</requirements>

<tasks>
1. Audit current proposal storage and lifecycle handling.
2. Define the durable proposal persistence strategy.
3. Implement the first persistence path or mirrored durable projection.
4. Ensure review surfaces can rely on it.
</tasks>

<audit_loop>
1. inspect proposal state handling
2. implement persistence strategy
3. audit for lifecycle drift or inconsistent proposal reads
4. fix immediately
5. verify
</audit_loop>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Add/update targeted tests for:
- proposal persistence path
- proposal lifecycle continuity
- founder/operator proposal-read compatibility
</harness>

<report_back>
At the end, report:
1. what durable proposal strategy now exists
2. how it relates to existing stored state
3. what audit issues were fixed
4. verification results
</report_back>
```

## Prompt 6: Stale-Profile Detection Jobs

```md
<objective>
Implement Background Jobs Phase 6.

Goal:
Make stale-profile detection a real recurring background capability instead of only a conceptual or request-time signal.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/BACKGROUND_JOBS_AND_PERSISTENCE.md`
- tenant-controller recommendation and insight builders
- operator workspace spec

Architecture intent:
- stale-profile detection should become a durable signal source
- operator workspace and campaigns should be able to consume it
</context>

<requirements>
- detection should be explicit and repeatable
- outputs should be reusable by operator workspace and campaigns
- do not recompute staleness only inside UI paths
</requirements>

<tasks>
1. Implement stale-profile detection job(s).
2. Define how outputs persist or project into attention/recommendation signals.
3. Connect recurring scheduling.
4. Make the outputs consumable by workspace and campaign layers.
</tasks>

<audit_loop>
1. implement stale-profile jobs
2. audit for duplicated staleness logic in request/UI paths
3. audit for weak output usability
4. fix immediately
5. verify
</audit_loop>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Add/update targeted tests for:
- stale-profile detection behavior
- recurring scheduling
- output consumption compatibility
</harness>

<report_back>
At the end, report:
1. what stale-profile jobs now exist
2. what outputs they create
3. what audit issues were fixed
4. verification results
</report_back>
```

## Prompt 7: End-To-End Background Runtime Audit

```md
<objective>
Audit the accelerator background-jobs and persistence implementation against the full runtime spec and close structural gaps.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/BACKGROUND_JOBS_AND_PERSISTENCE.md`
- all new accelerator job files
- queue foundation files
</context>

<audit_dimensions>
Audit for:
1. reuse of the existing queue foundation
2. tenant scoping and idempotency integrity
3. request-path vs durable-job boundary quality
4. campaign scheduling durability
5. proposal persistence durability
6. stale-profile detection completeness
7. observability and retry posture
</audit_dimensions>

<tasks>
1. Build a gap list against the runtime spec.
2. Fix high-confidence structural issues immediately.
3. Add missing tests where obvious coverage gaps exist.
4. Leave only deliberate follow-up items.
</tasks>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Run or update targeted tests across:
- queue contracts
- refresh jobs
- recompute jobs
- campaign scheduling
- proposal persistence
- stale-profile detection
</harness>

<report_back>
At the end, report:
1. what parts of the runtime spec are fully implemented
2. what gaps were found
3. what was fixed during the audit
4. remaining follow-up work
5. verification results
6. whether the accelerator background runtime now matches the intended architecture
</report_back>
```

## Optional Master Orchestrator Prompt

```md
Execute prompts 1 through 7 from `docs/BACKGROUND_JOBS_AND_PERSISTENCE_GPT_EXECUTION_PROMPTS.md` in order.

Rules:
- do not skip phase gates
- do not begin the next prompt until the previous one has been implemented, audited, fixed, and verified
- after each prompt, summarize whether it is safe to continue
- after prompt 7, provide a full end-to-end runtime audit summary
```
