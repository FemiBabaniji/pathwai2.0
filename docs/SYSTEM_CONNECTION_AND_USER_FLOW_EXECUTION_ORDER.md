# System Connection And User Flow Execution Order

## Purpose

This document defines the execution order for making sure the founder networking portal system is truly connected and has a real end-to-end user flow.

It is the loopable runbook for proving that all the major subsystems work together as one product for:

- founders
- operators
- jobs and runtime
- trust and analytics
- multi-tenant productization

Use this alongside:

- [SYSTEM_CONNECTION_AND_USER_FLOW.md](/Users/femiade/CoArray/docs/SYSTEM_CONNECTION_AND_USER_FLOW.md:1)
- [SYSTEM_CONNECTION_AND_USER_FLOW_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/SYSTEM_CONNECTION_AND_USER_FLOW_GPT_EXECUTION_PROMPTS.md:1)

## Pre-Start Requirements

Before starting this runbook, the following should already be true:

1. the main subsystem architectures are already defined
2. their execution-order docs already exist
3. the system is far enough along that connection quality is the real question

In practice, these upstream docs should already exist and be treated as prerequisites:

- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)
- [FOUNDER_NETWORKING_PORTAL_EXECUTION_ORDER.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_EXECUTION_ORDER.md:1)
- [OPERATOR_WORKSPACE_EXECUTION_ORDER.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE_EXECUTION_ORDER.md:1)
- [BACKGROUND_JOBS_AND_PERSISTENCE_EXECUTION_ORDER.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE_EXECUTION_ORDER.md:1)
- [TRUST_PERMISSIONS_AND_POLICY_EXECUTION_ORDER.md](/Users/femiade/CoArray/docs/TRUST_PERMISSIONS_AND_POLICY_EXECUTION_ORDER.md:1)
- [SEARCH_AND_MATCH_QUALITY_EXECUTION_ORDER.md](/Users/femiade/CoArray/docs/SEARCH_AND_MATCH_QUALITY_EXECUTION_ORDER.md:1)
- [ANALYTICS_AND_HEALTH_SCORING_EXECUTION_ORDER.md](/Users/femiade/CoArray/docs/ANALYTICS_AND_HEALTH_SCORING_EXECUTION_ORDER.md:1)
- [ROLLOUT_AND_EXPERIMENTATION_EXECUTION_ORDER.md](/Users/femiade/CoArray/docs/ROLLOUT_AND_EXPERIMENTATION_EXECUTION_ORDER.md:1)
- [GENERALIZE_BEYOND_BFN_EXECUTION_ORDER.md](/Users/femiade/CoArray/docs/GENERALIZE_BEYOND_BFN_EXECUTION_ORDER.md:1)

## Core Rule

This runbook does not replace the lower-level subsystem runbooks.

It verifies that they connect.

If a user-flow gap is caused by a lower-layer contract failure, you must loop back to the earliest broken subsystem instead of papering over the gap here.

## Execution Loop

Every stage in this runbook follows the same pattern:

1. inspect current journey coverage
2. implement only the current connection stage
3. audit the actual user flow and downstream effects
4. fix issues found during the audit
5. verify
6. only then move to the next stage

## Stage 0: Baseline Connection Audit

Goal:

- understand which subsystem pieces already exist and where the user flows still break

Audit:

- founder journey seams
- operator journey seams
- async/runtime seams
- trust and analytics seams
- multi-tenant productization seams

Done when:

- the system’s connection gaps are explicit enough to attack in order

Loop-back rules:

- if the founder core path is still unstable -> loop back to founder portal execution order
- if operator decision paths are unstable -> loop back to operator workspace execution order
- if runtime loops are unstable -> loop back to background-jobs execution order

## Stage 1: Journey Inventory And Checkpoint Map

Use prompt 1 from [SYSTEM_CONNECTION_AND_USER_FLOW_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/SYSTEM_CONNECTION_AND_USER_FLOW_GPT_EXECUTION_PROMPTS.md:1).

Goal:

- make the journeys and handoffs explicit

Do not proceed until:

- major journeys are named
- major checkpoints are mapped
- subsystem owners for each handoff are identified

## Stage 2: Founder Journey Connection Audit

Use prompt 2.

Goal:

- ensure the founder-facing flow works end to end

Primary dependency:

- the founder portal architecture must already be stable enough to connect

Loop-back rule:

If stage 2 reveals broken widget, mutation, or tenant-refresh semantics, loop back to the founder portal execution order before continuing.

## Stage 3: Operator Journey Connection Audit

Use prompt 3.

Goal:

- ensure the operator-facing flow works end to end

Primary dependency:

- operator workspace foundations must already exist

Loop-back rule:

If stage 3 reveals broken proposal review, recommendation, or campaign seams, loop back to the operator workspace execution order or the relevant subsystem owner.

## Stage 4: Async And Runtime Connection Audit

Use prompt 4.

Goal:

- ensure background work actually closes user and operator loops

Primary dependency:

- background runtime direction must already be clear

Loop-back rule:

If stage 4 reveals jobs or events are not closing loops correctly, loop back to the background-jobs execution order or tenant-controller runtime work before continuing.

## Stage 5: Trust, Analytics, And Rollout Connection Audit

Use prompt 5.

Goal:

- ensure governance and measurement layers support the journeys instead of fragmenting them

Primary dependency:

- trust, analytics, and rollout layers must already exist directionally

Loop-back rule:

If stage 5 reveals invisible metrics, blocked user flow, or rollout-induced drift, loop back to the relevant execution order instead of compensating here.

## Stage 6: Productization Connection Audit

Use prompt 6.

Goal:

- ensure the connected journeys survive tenant preset variation beyond BFN

Primary dependency:

- productization beyond BFN must already be defined directionally

Loop-back rule:

If stage 6 reveals BFN-only assumptions still control the flow, loop back to the beyond-BFN execution order.

## Stage 7: Final End-To-End User Flow Audit

Use prompt 7.

Goal:

- verify that the entire product behaves like one coherent connected system

Audit dimensions:

- founder happy path
- founder improvement path
- contextualization-to-confirm path
- search/match path
- operator review path
- campaign-response path
- runtime loop closure
- rollout/variant path
- multi-tenant preset path

Done when:

- the system can be understood and used as one product with real user flow

## Loop-Back Rules

When the final audit finds a problem, loop back to the earliest broken layer:

- journey-definition gap -> Stage 1
- founder flow gap -> Stage 2
- operator flow gap -> Stage 3
- runtime loop gap -> Stage 4
- trust/analytics/rollout gap -> Stage 5
- productization gap -> Stage 6

If the real cause sits in a lower-level subsystem runbook, loop back there instead of patching the symptom here.

## Recommended Full Run Order

1. Stage 0 baseline connection audit
2. Stage 1 journey inventory and checkpoint map
3. Stage 2 founder journey connection audit
4. Stage 3 operator journey connection audit
5. Stage 4 async and runtime connection audit
6. Stage 5 trust, analytics, and rollout connection audit
7. Stage 6 productization connection audit
8. Stage 7 final end-to-end user flow audit

## Completion Standard

This runbook is complete when:

- the founder journey is complete end to end
- the operator journey is complete end to end
- async/runtime work closes the right loops
- trust, analytics, and rollout support the same user flows
- tenant presets can still produce coherent connected journeys
- the product can be described as one connected system instead of many isolated modules

## What Comes After This

After this runbook is green, the next maturity step should be ongoing integration health management:

- continuous journey audits
- checkpoint coverage monitoring
- regression alerts on broken handoffs
- release gates tied to user-flow completeness

But do not start those until the first full connected-system audit passes.
