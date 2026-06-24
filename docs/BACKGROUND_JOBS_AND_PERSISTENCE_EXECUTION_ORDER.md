# Background Jobs And Persistence Execution Order

## Purpose

This document defines the master execution order for the accelerator background-jobs and persistence program.

It should be used after the founder networking portal and tenant-controller layers are stable enough to support durable async execution.

It tells a future GPT or Codex run:

- what to build first
- what to verify before continuing
- when to loop back into lower layers
- how to know the runtime is structurally sound

## Governing Docs

This runbook depends on:

- [BACKGROUND_JOBS_AND_PERSISTENCE.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE.md:1)
- [BACKGROUND_JOBS_AND_PERSISTENCE_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE_GPT_EXECUTION_PROMPTS.md:1)
- [FOUNDER_NETWORKING_PORTAL_EXECUTION_ORDER.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_EXECUTION_ORDER.md:1)
- [OPERATOR_WORKSPACE_EXECUTION_ORDER.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE_EXECUTION_ORDER.md:1)

## Start Condition

Do not begin this program until these are true:

1. The portfolio layer can produce stable per-portal truth.
2. The tenant-controller layer can produce stable tenant index and capability outputs.
3. Founder campaign and proposal flows are coherent enough to be made durable.
4. The repo's queue foundation is accepted as the canonical async runtime.

If those conditions are not true, return to the appropriate lower-layer runbook first.

## Core Principle

This program should make accelerator networking operations durable by extending the existing queue foundation.

It should not create:

- a second scheduler
- a second worker model
- request-time-only long-running recomputation paths

## Global Invariants

Every stage must preserve:

1. queue/job work extends the existing queue foundation
2. `portfolio/` remains the source of per-portal truth behavior
3. `tenant-controller/` remains the source of tenant-wide intelligence behavior
4. background jobs orchestrate durable execution; they do not redefine business truth
5. tenant scope, retries, idempotency, and observability remain explicit

## Global Execution Loop

```text
1. verify stage prerequisites
2. inspect current code and docs
3. implement only the current background-runtime stage
4. audit the result against the runtime spec and lower-layer architecture boundaries
5. fix issues found during the audit
6. run verification
7. pass the stage gate
8. move to the next stage

If a later runtime stage reveals a lower-layer problem:
-> stop
-> go back to the earliest broken lower layer
-> repair it
-> re-run the affected runtime stage
```

## Shared Harness

Use this in every stage:

```text
Required verification:
./node_modules/.bin/tsc --noEmit --incremental false
```

If targeted Vitest runs are possible, add and run them.

If Vitest is blocked by the local Rollup optional dependency or code-signing issue:

- do not stop implementation
- keep the tests in place
- report the blocker exactly
- still complete static verification and architectural audit reasoning

## Stage 0: Runtime Preflight Audit

### Goal

Confirm the accelerator networking system is ready to move durable work out of request-time paths.

### Tasks

1. Audit the queue foundation and current worker model.
2. Audit the current tenant refresh, campaign, proposal, and stale-profile seams.
3. Identify which of those are still request-time-only or only logically modeled.
4. Record the baseline.

### Done When

- the agent knows whether it is safe to begin Stage 1

### Loop Rule

If the audit reveals unstable lower-layer portfolio or tenant-controller behavior, stop and return to the lower-layer runbook first.

## Stage 1: Queue Contract Extension

### Goal

Extend queue job names, payload contracts, and wrappers for accelerator durable work.

### Prompt

Use Prompt 1 in [BACKGROUND_JOBS_AND_PERSISTENCE_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE_GPT_EXECUTION_PROMPTS.md:1).

### Stage Gate

Do not leave Stage 1 until:

- accelerator queue contracts exist
- wrappers exist
- no parallel async abstraction was introduced

### Loop Back Rule

If this stage exposes weakness in the shared queue foundation, repair that foundation first before proceeding.

## Stage 2: Tenant Index Refresh Jobs

### Goal

Move tenant index refresh behavior onto durable job execution.

### Prompt

Use Prompt 2 in [BACKGROUND_JOBS_AND_PERSISTENCE_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE_GPT_EXECUTION_PROMPTS.md:1).

### Stage Gate

Do not leave Stage 2 until:

- event-driven tenant refresh jobs exist
- safety rebuild logic is in place if needed
- request handlers are no longer the only refresh path

### Loop Back Rule

If this stage exposes weak tenant-index contracts, return to the tenant-controller layer first.

## Stage 3: Match Recompute Jobs

### Goal

Move match recomputation onto durable job execution.

### Prompt

Use Prompt 3 in [BACKGROUND_JOBS_AND_PERSISTENCE_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE_GPT_EXECUTION_PROMPTS.md:1).

### Stage Gate

Do not leave Stage 3 until:

- durable match recompute jobs exist
- triggers are explicit
- match recomputation is not request-path-only

### Loop Back Rule

If this stage exposes weak recommendation or capability outputs, return to the tenant-controller layer first.

## Stage 4: Campaign Scheduling And Dispatch

### Goal

Make founder campaigns durably schedulable and dispatchable.

### Prompt

Use Prompt 4 in [BACKGROUND_JOBS_AND_PERSISTENCE_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE_GPT_EXECUTION_PROMPTS.md:1).

### Stage Gate

Do not leave Stage 4 until:

- campaign scheduling is durable
- dispatch jobs exist
- no second targeting path exists

### Loop Back Rule

If campaign behavior exposes weak targeting or recommendation dependencies, repair those lower layers first.

## Stage 5: Proposal Persistence

### Goal

Make proposal state durable enough for founder and operator review workflows.

### Prompt

Use Prompt 5 in [BACKGROUND_JOBS_AND_PERSISTENCE_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE_GPT_EXECUTION_PROMPTS.md:1).

### Stage Gate

Do not leave Stage 5 until:

- a durable proposal persistence strategy exists
- proposal lifecycle reads remain coherent
- review flows can rely on persisted state or projection

### Loop Back Rule

If this stage exposes broken proposal semantics, return to the founder portal mutation/proposal layer first.

## Stage 6: Stale-Profile Detection

### Goal

Turn stale-profile detection into a real recurring background capability.

### Prompt

Use Prompt 6 in [BACKGROUND_JOBS_AND_PERSISTENCE_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE_GPT_EXECUTION_PROMPTS.md:1).

### Stage Gate

Do not leave Stage 6 until:

- stale-profile jobs exist
- recurring scheduling is explicit
- operator workspace and campaign layers can consume the outputs

### Loop Back Rule

If this stage exposes weak attention-signal outputs, return to tenant-controller or operator-workspace layers as needed.

## Stage 7: End-To-End Runtime Audit

### Goal

Run the full background runtime audit and close structural gaps.

### Prompt

Use Prompt 7 in [BACKGROUND_JOBS_AND_PERSISTENCE_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE_GPT_EXECUTION_PROMPTS.md:1).

### Audit Scope

- queue foundation reuse
- tenant scoping
- idempotency
- request-vs-job boundary quality
- durable campaign behavior
- durable proposal behavior
- stale-profile capability completeness

### Loop Back Rule

After this audit:

- if the issue is queue contract design, go back to Stage 1
- if the issue is refresh or recompute logic, go back to Stages 2-3
- if the issue is campaign durability, go back to Stage 4
- if the issue is proposal durability, go back to Stage 5
- if the issue is stale-profile capability, go back to Stage 6
- if the issue is lower-layer truth or intelligence contracts, go back to the founder networking portal execution order

### Stage Gate

Do not leave Stage 7 until:

- high-confidence structural issues are fixed
- only deliberate follow-up items remain

## Suggested Exact Execution Order

1. Stage 0 runtime preflight audit
2. Stage 1 queue contract extension
3. Stage 2 tenant index refresh jobs
4. Stage 3 match recompute jobs
5. Stage 4 campaign scheduling and dispatch
6. Stage 5 proposal persistence
7. Stage 6 stale-profile detection
8. Stage 7 end-to-end runtime audit
9. loop back as needed until stable

## Execution Matrix

| If you discover this problem | Go back to |
| --- | --- |
| Accelerator async work bypasses the queue foundation | Stage 1 |
| Refresh logic still depends only on request-time paths | Stage 2 |
| Match recomputation is still request-path-only | Stage 3 |
| Scheduled campaigns are not durable | Stage 4 |
| Proposal lifecycle cannot be trusted across surfaces | Stage 5 |
| Stale-profile signals are not recurring or reusable | Stage 6 |
| Final audit finds lower-layer truth drift | lower-layer runbook |

## Completion Condition

The background-jobs and persistence loop is complete only when:

1. tenant index refresh is durable
2. match recompute is durable
3. founder campaign scheduling is durable
4. proposal state is durable enough for review workflows
5. stale-profile detection is a recurring system capability
6. all new accelerator runtime work extends the existing queue architecture cleanly

## What Comes After This

Once this loop is complete, the next layer is runtime hardening and operations:

- job health dashboards
- dead-letter review tooling
- replay tooling
- cost controls
- background throughput tuning
- release and rollback playbooks
