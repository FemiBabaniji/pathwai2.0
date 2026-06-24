# Rollout And Experimentation GPT Execution Prompts

## Purpose

This document provides phased GPT prompts for implementing the rollout and experimentation layer for the founder networking portal system.

Use these prompts after reading:

- [ROLLOUT_AND_EXPERIMENTATION.md](/Users/femiade/CoArray/docs/ROLLOUT_AND_EXPERIMENTATION.md:1)
- [TRUST_PERMISSIONS_AND_POLICY.md](/Users/femiade/CoArray/docs/TRUST_PERMISSIONS_AND_POLICY.md:1)
- [ANALYTICS_AND_HEALTH_SCORING.md](/Users/femiade/CoArray/docs/ANALYTICS_AND_HEALTH_SCORING.md:1)

## Shared Execution Contract

Every rollout phase should follow this loop:

1. inspect the current control seams
2. implement the current phase only
3. audit whether rollout behavior is coherent, measurable, and safe
4. fix issues found during the audit
5. verify before moving on

Do not skip the audit loop.

## Shared Requirements

Before every phase, confirm:

- analytics can measure the success and guardrail metrics for the capability being rolled out or tested
- trust and policy boundaries are already understood
- background jobs and request-time surfaces can evaluate the same rollout state
- operator-configurable behavior remains bounded

## Shared Non-Negotiables

- Do not invent flag logic separately in each UI surface.
- Do not let request-time and job-time behavior drift under the same rollout key.
- Do not let experiments bypass trust, review, or discovery policy.
- Do not let operator automation rules become arbitrary code execution.
- Do not run experiments without clear metrics and rollback conditions.

## Shared Harness

Required verification:

- `./node_modules/.bin/tsc --noEmit --incremental false`

Preferred targeted tests after each phase:

- flag evaluation tests
- tenant rollout selector tests
- automation-rule evaluation tests
- experiment assignment tests
- job/runtime parity tests
- guardrail/metric linkage tests

If Vitest is blocked locally, keep tests in place and report the exact blocker.

## Prompt 1: Rollout Taxonomy And Flag Inventory

```md
<objective>
Implement phase 1 of the rollout and experimentation roadmap.

Goal:
Create the shared taxonomy for networking feature flags, tenant rollout states, automation-rule categories, and experiment keys.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/ROLLOUT_AND_EXPERIMENTATION.md`
- current gating/control files
- automation auth/events files
- onboarding and campaign modules
</context>

<tasks>
1. Create a dedicated rollout-experiments module area if needed.
2. Add schema/types for:
   - feature flags
   - rollout states
   - experiment definitions
   - automation rule categories
3. Build the first-pass inventory of networking capabilities that need rollout control.
</tasks>

<audit>
Audit for:
- overlapping or redundant flag concepts
- unclear capability ownership
- rollout vocabulary that does not map to real code seams
- hidden existing gates not captured in the inventory
</audit>

<deliverable>
Report:
1. rollout taxonomy added
2. feature inventory added
3. remaining tenant-rollout work for phase 2
</deliverable>
```

## Prompt 2: Feature Flags And Tenant Rollout Controls

```md
<objective>
Implement phase 2 of the rollout and experimentation roadmap.

Goal:
Add shared feature-flag and tenant-rollout evaluation so networking capabilities can be enabled safely and reversibly.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/ROLLOUT_AND_EXPERIMENTATION.md`
- phase-1 rollout modules
- current rollout/gate precedents
- relevant founder, operator, tenant-controller, and job consumers
</context>

<tasks>
1. Add shared flag evaluation and tenant-rollout selectors.
2. Add kill-switch or pause support for high-risk capabilities.
3. Ensure request-time and background-job consumers can evaluate the same rollout state.
4. Add tests for tenant-targeted enablement and disablement.
</tasks>

<audit>
Audit for:
- different behavior between UI and jobs under the same rollout state
- scattered flag checks outside the shared rollout layer
- no emergency pause path for risky capabilities
- flags that are too granular or not capability-based
</audit>

<deliverable>
Report:
1. feature/tenant rollout controls added
2. kill-switch paths added
3. remaining automation-rule work for phase 3
</deliverable>
```

## Prompt 3: Operator-Configurable Automation Rules

```md
<objective>
Implement phase 3 of the rollout and experimentation roadmap.

Goal:
Allow operators to configure bounded automation behavior for nudges, context refreshes, onboarding reminders, and similar networking workflows.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/ROLLOUT_AND_EXPERIMENTATION.md`
- `docs/TRUST_PERMISSIONS_AND_POLICY.md`
- automation auth/events modules
- campaign and nudge runtime modules
- operator workspace docs
</context>

<tasks>
1. Add bounded automation-rule definitions and evaluation helpers.
2. Support tenant-scoped operator configuration for allowed trigger/action families.
3. Ensure automation rules respect trust/policy constraints and cooldown semantics.
4. Add tests for rule evaluation and unsafe-config rejection where applicable.
</tasks>

<audit>
Audit for:
- rules broad enough to bypass policy
- hidden coupling between rules and UI-specific behavior
- automation actions without clear auditability
- missing cooldown or dedupe protections
</audit>

<deliverable>
Report:
1. automation-rule layer added
2. operator-configurable behavior supported
3. remaining experiment-assignment work for phase 4
</deliverable>
```

## Prompt 4: Experiment Definition And Assignment

```md
<objective>
Implement phase 4 of the rollout and experimentation roadmap.

Goal:
Add a shared model for defining and assigning experiments for nudges, prompts, and onboarding.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/ROLLOUT_AND_EXPERIMENTATION.md`
- `docs/ANALYTICS_AND_HEALTH_SCORING.md`
- phase-1 and phase-2 rollout modules
- onboarding and campaign prompt surfaces
</context>

<tasks>
1. Add experiment definitions and assignment models.
2. Support deterministic assignment by tenant, founder, or portal where appropriate.
3. Link experiments to metrics and guardrails.
4. Add tests for assignment stability and variant integrity.
</tasks>

<audit>
Audit for:
- experiments without success metrics
- unstable assignment behavior
- experiments overlapping dangerously on the same surface
- variants that cannot be disabled cleanly
</audit>

<deliverable>
Report:
1. experiment registry added
2. assignment logic added
3. remaining surface/runtime wiring for phase 5
</deliverable>
```

## Prompt 5: Surface And Runtime Wiring

```md
<objective>
Implement phase 5 of the rollout and experimentation roadmap.

Goal:
Wire rollout, automation rules, and experiment variants into founder portal, operator workspace, and background runtime consumers.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/ROLLOUT_AND_EXPERIMENTATION.md`
- all prior rollout modules
- relevant founder portal, operator workspace, tenant-controller, onboarding, and campaign/runtime consumers
</context>

<tasks>
1. Wire founder-facing variant consumption for nudges, prompts, and onboarding.
2. Wire operator controls and visibility for rollout state and automation rules.
3. Wire background jobs and automation runtime to the shared rollout layer.
4. Remove duplicated local rollout logic where shared selectors now exist.
</tasks>

<audit>
Audit for:
- UI and job drift under the same flag
- duplicated local rollout conditionals
- founder-facing variants without analytics linkage
- operator controls that are not actually enforced at runtime
</audit>

<deliverable>
Report:
1. surfaces/runtime now consuming rollout layer
2. duplicated local gating reduced
3. remaining analytics/guardrail work for phase 6
</deliverable>
```

## Prompt 6: Analytics And Guardrails

```md
<objective>
Implement phase 6 of the rollout and experimentation roadmap.

Goal:
Attach success metrics, guardrail metrics, and rollout health reporting to feature flags, experiments, and operator-configured automation rules.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/ROLLOUT_AND_EXPERIMENTATION.md`
- `docs/ANALYTICS_AND_HEALTH_SCORING.md`
- all prior rollout modules
- relevant analytics-health modules
</context>

<tasks>
1. Add metric linkage for feature flags and experiments.
2. Add guardrail or rollback thresholds where appropriate.
3. Add rollout/experiment health summaries for operators or internal users.
4. Keep metrics and summaries trust-safe.
</tasks>

<audit>
Audit for:
- experiments with no measurable outcome
- guardrails that are not actionable
- rollout reporting that depends on ad hoc UI state
- unsafe exposure of experiment metadata to the wrong audience
</audit>

<deliverable>
Report:
1. analytics linkage added
2. guardrail model added
3. remaining end-to-end audit work for phase 7
</deliverable>
```

## Prompt 7: End-To-End Rollout Audit

```md
<objective>
Run the end-to-end rollout and experimentation audit after phases 1-6 are complete.

Goal:
Verify that the networking system can launch, test, pause, and rollback safely across tenants and runtime paths.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read:
- `docs/ROLLOUT_AND_EXPERIMENTATION.md`
- all rollout-experiment modules
- relevant founder, operator, automation, and job/runtime consumers
</context>

<tasks>
1. Audit feature-flag correctness.
2. Audit tenant rollout targeting.
3. Audit automation-rule safety.
4. Audit experiment integrity and assignment stability.
5. Audit analytics and guardrail linkage.
6. Fix structural rollout gaps found during the audit.
</tasks>

<deliverable>
Report:
1. final rollout/experimentation completion status
2. major safety gaps fixed
3. remaining risks or follow-up work
4. verification summary
</deliverable>
```

## Recommended Order

Run the prompts in this order:

1. rollout taxonomy and flag inventory
2. feature flags and tenant rollout controls
3. operator-configurable automation rules
4. experiment definition and assignment
5. surface and runtime wiring
6. analytics and guardrails
7. end-to-end rollout audit

Do not start experiments before rollout controls and analytics linkage exist.
