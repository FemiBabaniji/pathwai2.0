# Operator Workspace Execution Order

## Purpose

This document defines the master execution order for building the accelerator operator workspace.

It should be used after the founder networking portal and tenant-controller foundations are stable enough to support a real internal operator surface.

It tells a future GPT or Codex run:

- what to build first
- what to verify before continuing
- when to loop back into lower layers
- how to know the workspace is structurally sound

## Governing Docs

This runbook depends on:

- [OPERATOR_WORKSPACE.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE.md:1)
- [OPERATOR_WORKSPACE_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE_GPT_EXECUTION_PROMPTS.md:1)
- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)
- [FOUNDER_NETWORKING_PORTAL_EXECUTION_ORDER.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_EXECUTION_ORDER.md:1)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](/Users/femiade/CoArray/docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md:1)

## Start Condition

Do not begin the operator workspace program until these are true:

1. The local per-portal portfolio system is coherent enough to provide stable truth.
2. The tenant-controller system is coherent enough to provide recommendations, matching, and attention signals.
3. Founder campaign actions already exist as auditable event-backed behavior or are close enough to be folded into the workspace.

If those conditions are not true, return to:

- [FOUNDER_NETWORKING_PORTAL_EXECUTION_ORDER.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_EXECUTION_ORDER.md:1)

and fix the earliest broken foundation first.

## Core Principle

The operator workspace is not a new source of truth.

It is a decision surface built on top of:

- portfolio truth
- tenant-controller intelligence
- campaign and event infrastructure

## Global Invariants

Every stage must preserve:

1. `portfolio/` owns per-portal truth.
2. `tenant-controller/` owns cross-portal intelligence.
3. `operator-workspace/` owns internal composition, queueing, review, and action surfaces.
4. UI components must not normalize tenant-wide data themselves.
5. Operator actions must stay auditable and event-backed.
6. The current campaign console should evolve into a workspace section, not become the long-term architecture by accident.

## Global Execution Loop

```text
1. verify stage prerequisites
2. inspect current code and docs
3. implement only the current workspace stage
4. audit the result against the workspace spec and lower-layer architecture boundaries
5. fix issues found during the audit
6. run verification
7. pass the stage gate
8. move to the next stage

If a later workspace stage reveals a lower-layer problem:
-> stop
-> go back to the earliest broken lower layer
-> repair it
-> re-run the affected workspace stage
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

## Stage 0: Workspace Preflight Audit

### Goal

Confirm the lower layers are ready enough for a real operator workspace.

### Tasks

1. Audit whether the current portfolio layer can supply founder truth, provenance, and activity cleanly.
2. Audit whether the tenant-controller layer can supply recommendations, matches, and segments cleanly.
3. Audit whether the campaign console and founder campaign route already provide usable operator-action seams.
4. Record the baseline.

### Done When

- the agent knows whether it is safe to begin Stage 1

### Loop Rule

If the audit reveals portfolio or tenant-controller instability, stop and return to the founder networking portal execution order.

## Stage 1: Snapshot And Selector Layer

### Goal

Create the shared operator workspace data contract.

### Prompt

Use Prompt 1 in [OPERATOR_WORKSPACE_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE_GPT_EXECUTION_PROMPTS.md:1).

### Covers

- `OperatorWorkspaceSnapshot`
- attention reasons
- queue inputs
- founder detail inputs
- proposal review task inputs
- campaign-ready segment inputs

### Stage Gate

Do not leave Stage 1 until:

- snapshot/selectors exist
- components do not need to assemble tenant-wide logic themselves
- sparse/stale and recommendation inputs are coherent

### Loop Back Rule

If this stage exposes:

- weak portfolio truth inputs
- weak tenant-controller recommendation contracts

go back to the lower-layer system and fix it first.

## Stage 2: Workspace Shell And Queue/Detail Composition

### Goal

Build the first real operator workspace surface.

### Prompt

Use Prompt 2 in [OPERATOR_WORKSPACE_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE_GPT_EXECUTION_PROMPTS.md:1).

### Covers

- queue view
- founder detail view
- shell layout
- filters and segments

### Stage Gate

Do not leave Stage 2 until:

- the queue/detail workspace exists
- data logic is not leaking into UI composition
- the workspace is clearly more than the old campaign console

### Loop Back Rule

If queue/detail composition exposes weak selector design, return to Stage 1.

## Stage 3: Proposal Review Surface

### Goal

Build the operator-side proposal review workflow.

### Prompt

Use Prompt 3 in [OPERATOR_WORKSPACE_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE_GPT_EXECUTION_PROMPTS.md:1).

### Covers

- proposal review panel
- approve/reject/edit/defer actions
- queue linkage for review-needed founders

### Stage Gate

Do not leave Stage 3 until:

- proposal review is explicit
- controller-backed semantics are preserved
- no direct truth mutation bypass exists in UI code

### Loop Back Rule

If proposal review exposes broken proposal-confirm semantics, return to the founder portal mutation layer first.

## Stage 4: Campaign Studio Integration

### Goal

Fold the founder campaign console into the larger operator workspace.

### Prompt

Use Prompt 4 in [OPERATOR_WORKSPACE_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE_GPT_EXECUTION_PROMPTS.md:1).

### Covers

- campaign studio inside the workspace
- target preview integration
- create/schedule/send actions

### Stage Gate

Do not leave Stage 4 until:

- campaign studio is a workspace surface
- no second targeting path exists
- campaign actions remain auditable

### Loop Back Rule

If this stage exposes weak campaign contracts or targeting drift, fix the campaign or tenant-controller seam first.

## Stage 5: Recommendation, Match, And Attention Reasons

### Goal

Make the workspace explainable and intelligence-rich.

### Prompt

Use Prompt 5 in [OPERATOR_WORKSPACE_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE_GPT_EXECUTION_PROMPTS.md:1).

### Covers

- recommendation panel
- match rationale panel
- attention-reason coherence
- action linkage

### Stage Gate

Do not leave Stage 5 until:

- recommendations and match reasons are visible
- the workspace explains why founders need attention
- no tenant-wide reasoning is recomputed in UI components

### Loop Back Rule

If this stage exposes weak tenant-controller outputs, return to the tenant-controller layer first.

## Stage 6: Activity Feed And Audit Trail

### Goal

Add operational trust and memory.

### Prompt

Use Prompt 6 in [OPERATOR_WORKSPACE_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE_GPT_EXECUTION_PROMPTS.md:1).

### Covers

- activity feed
- audit feed
- proposal/campaign/founder update visibility

### Stage Gate

Do not leave Stage 6 until:

- operators can see what changed recently
- activity sources are event-backed or coherently projected
- the workspace supports auditability

### Loop Back Rule

If this stage exposes weak event projections, fix the underlying event or projection layer first.

## Stage 7: End-To-End Operator Workspace Audit

### Goal

Run the full operator-workspace audit and close structural gaps.

### Prompt

Use Prompt 7 in [OPERATOR_WORKSPACE_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE_GPT_EXECUTION_PROMPTS.md:1).

### Audit Scope

- workspace product compliance
- queue/detail/review/campaign/recommendation/feed completeness
- action auditability
- lower-layer boundary integrity
- no duplicate targeting or normalization path

### Loop Back Rule

After this audit:

- if the issue is workspace data shaping, go back to Stage 1
- if the issue is workspace UI composition, go back to Stages 2-6
- if the issue is portfolio or tenant-controller foundation, go back to the founder networking portal execution order

### Stage Gate

Do not leave Stage 7 until:

- high-confidence structural issues are fixed
- only deliberate follow-up items remain

## Suggested Exact Execution Order

1. Stage 0 workspace preflight audit
2. Stage 1 snapshot/selectors
3. Stage 2 shell and queue/detail
4. Stage 3 proposal review
5. Stage 4 campaign studio integration
6. Stage 5 recommendation/match/attention reasoning
7. Stage 6 activity and audit feed
8. Stage 7 end-to-end operator workspace audit
9. loop back as needed until stable

## Execution Matrix

| If you discover this problem | Go back to |
| --- | --- |
| Workspace components are normalizing data themselves | Stage 1 |
| Queue/detail layout is clear but data is incoherent | Stage 1 |
| Proposal review bypasses controller semantics | founder portal mutation layer |
| Campaign targeting drift appears | Stage 4 inputs or tenant-controller seam |
| Recommendation reasons are weak or missing | Stage 5 inputs or tenant-controller seam |
| Activity feed is not event-backed | Stage 6 inputs or lower event layer |
| Final audit finds cross-layer drift | earliest broken layer |

## Completion Condition

The operator workspace loop is complete only when:

1. Operators can see who needs attention and why.
2. Operators can review proposals from one coherent workspace.
3. Operators can send campaigns from the same workspace.
4. Recommendations and match reasons are grounded in tenant-controller outputs.
5. Activity and audit history are visible enough to support trust.
6. The workspace does not introduce architecture drift into lower layers.

## What Comes After This

Once this loop is complete, the next layer is operational productization:

- assignment and team workflows
- saved views and triage queues
- richer automation rules
- persisted background jobs and schedule orchestration
- rollout and permission hardening
