# Rollout And Experimentation Execution Order

## Purpose

This document defines the execution order for the rollout and experimentation program for the founder networking portal system.

It is the loopable runbook for launching networking capabilities safely, tenant by tenant, while supporting bounded operator automation and measurable experiments.

Use this alongside:

- [ROLLOUT_AND_EXPERIMENTATION.md](/Users/femiade/CoArray/docs/ROLLOUT_AND_EXPERIMENTATION.md:1)
- [ROLLOUT_AND_EXPERIMENTATION_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/ROLLOUT_AND_EXPERIMENTATION_GPT_EXECUTION_PROMPTS.md:1)

## Pre-Start Requirements

Before starting this runbook, the following should already be true:

1. trust and policy boundaries are already defined
2. analytics and health-scoring foundations exist
3. background jobs and persistence direction is clear
4. founder portal and operator workspace surfaces are stable enough to consume controlled variants

In practice, these upstream docs should already be treated as prerequisites:

- [TRUST_PERMISSIONS_AND_POLICY.md](/Users/femiade/CoArray/docs/TRUST_PERMISSIONS_AND_POLICY.md:1)
- [ANALYTICS_AND_HEALTH_SCORING.md](/Users/femiade/CoArray/docs/ANALYTICS_AND_HEALTH_SCORING.md:1)
- [BACKGROUND_JOBS_AND_PERSISTENCE.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE.md:1)
- [OPERATOR_WORKSPACE.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE.md:1)
- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)

## Core Rule

Rollout and experimentation should control the existing product, not create a second product beside it.

Do not use this program as a reason to invent:

- one-off launch conditionals scattered across components
- experiment assignment logic duplicated in routes and jobs
- automation rules that bypass policy
- dashboards that pretend to measure experiments without stable assignments

## Execution Loop

Every stage in this runbook follows the same pattern:

1. inspect the existing control seams
2. implement the current stage only
3. audit for safety, coherence, and measurement readiness
4. fix issues found during the audit
5. verify
6. only then move to the next stage

## Stage 0: Baseline Rollout Audit

Goal:

- understand the current gating and launch-control posture before extending it

Audit:

- existing feature-like gates
- tenant-scoped controls
- current automation rule behavior
- onboarding branching or prompt branching
- campaign/nudge runtime branching
- current analytics support for rollout outcomes

Done when:

- the current launch-control baseline is explicit enough to evolve safely

Loop-back rules:

- if trust boundaries are unclear -> loop back to trust/policy work
- if analytics cannot measure rollout impact -> loop back to analytics/health work
- if runtime control seams are unstable -> loop back to background-jobs/runtime work

## Stage 1: Rollout Taxonomy And Flag Inventory

Use prompt 1 from [ROLLOUT_AND_EXPERIMENTATION_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/ROLLOUT_AND_EXPERIMENTATION_GPT_EXECUTION_PROMPTS.md:1).

Goal:

- define the shared vocabulary for flags, rollout states, automation rule families, and experiment keys

Do not proceed until:

- flag classes are explicit
- rollout states are explicit
- experiment key inventory exists
- target capabilities are identified

## Stage 2: Feature Flags And Tenant Rollout Controls

Use prompt 2.

Goal:

- enable safe tenant-by-tenant feature rollout with pause and kill-switch support

Primary dependency:

- stage 1 taxonomy must already exist

Loop-back rule:

If stage 2 reveals mismatched request/job behavior or unclear capability boundaries, loop back to stage 1 before adding more rollout complexity.

## Stage 3: Operator-Configurable Automation Rules

Use prompt 3.

Goal:

- allow bounded operator tuning of networking automations

Primary dependency:

- trust/policy and automation scope boundaries must already be clear

Loop-back rule:

If stage 3 reveals operators need powers that conflict with trust policy, loop back to trust/policy instead of widening the rollout layer unsafely.

## Stage 4: Experiment Definition And Assignment

Use prompt 4.

Goal:

- support measurable controlled experiments for nudges, prompts, and onboarding

Primary dependency:

- analytics must already define the relevant outcome metrics

Loop-back rule:

If stage 4 reveals experiments without clear success or guardrail metrics, loop back to analytics before proceeding.

## Stage 5: Surface And Runtime Wiring

Use prompt 5.

Goal:

- ensure all relevant surfaces and jobs consume the shared rollout layer

Primary dependency:

- stages 1-4 must already be stable

Loop-back rule:

If stage 5 reveals local rollout logic still owns critical behavior, loop back to the earlier shared module stage rather than patching one consumer at a time forever.

## Stage 6: Analytics And Guardrails

Use prompt 6.

Goal:

- make launches and experiments measurable and reversible

Primary dependency:

- rollout and experiment models must already exist

Loop-back rule:

If stage 6 reveals missing outcome signals or weak guardrails, loop back to analytics and instrumentation before declaring rollout ready.

## Stage 7: End-To-End Rollout Audit

Use prompt 7.

Goal:

- confirm the networking system can launch and iterate safely at tenant scale

Audit dimensions:

- flag correctness
- tenant targeting correctness
- automation-rule safety
- experiment assignment integrity
- async/runtime parity
- analytics and guardrail coverage
- rollback and pause readiness

Done when:

- the system can be rolled out, tested, paused, and improved without uncontrolled risk

## Loop-Back Rules

When the final audit finds a problem, loop back to the earliest broken layer:

- taxonomy/ownership gap -> Stage 1
- rollout-state or flag gap -> Stage 2
- automation-rule safety gap -> Stage 3
- experiment-assignment gap -> Stage 4
- surface/runtime wiring gap -> Stage 5
- analytics/guardrail gap -> Stage 6

Do not patch a late-stage symptom if the shared rollout contract is wrong upstream.

## Recommended Full Run Order

1. Stage 0 baseline rollout audit
2. Stage 1 rollout taxonomy and flag inventory
3. Stage 2 feature flags and tenant rollout controls
4. Stage 3 operator-configurable automation rules
5. Stage 4 experiment definition and assignment
6. Stage 5 surface and runtime wiring
7. Stage 6 analytics and guardrails
8. Stage 7 end-to-end rollout audit

## Completion Standard

This runbook is complete when:

- feature flags and tenant rollout states are explicit
- rollout behavior is shared across request and job runtimes
- operator-configurable automation rules are bounded and policy-safe
- experiments for nudges, prompts, and onboarding are measurable and controllable
- rollout health and guardrails are visible
- pause and rollback controls exist for high-risk networking capabilities

## What Comes After This

After this runbook is green, the next maturity step should be portfolio-scale operations:

- rollout calendars
- automated anomaly alerts on experiments
- cross-tenant rollout cohorts
- controlled graduation of experiment winners into defaults

But do not start broad experimentation until the rollout and guardrail layer is genuinely stable.
