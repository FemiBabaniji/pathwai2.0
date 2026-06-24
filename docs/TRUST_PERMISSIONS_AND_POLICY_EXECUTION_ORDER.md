# Trust, Permissions, And Policy Execution Order

## Purpose

This document defines the execution order for building the trust, permissions, and policy layer for the founder networking portal system.

It is the loopable runbook for turning the trust/policy spec into real implementation without letting access control, discoverability, AI approval, or audit behavior drift across layers.

Use this alongside:

- [TRUST_PERMISSIONS_AND_POLICY.md](/Users/femiade/CoArray/docs/TRUST_PERMISSIONS_AND_POLICY.md:1)
- [TRUST_PERMISSIONS_AND_POLICY_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/TRUST_PERMISSIONS_AND_POLICY_GPT_EXECUTION_PROMPTS.md:1)

## Pre-Start Requirements

Before starting this runbook, the following foundations should already exist:

1. the shared founder portfolio system is the canonical per-portal truth layer
2. the tenant-controller system is the canonical cross-portal intelligence layer
3. the operator workspace direction is defined
4. the background jobs and persistence direction is defined

In practice, this means the following docs should already exist and be treated as upstream:

- [BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md](/Users/femiade/CoArray/docs/BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md:1)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](/Users/femiade/CoArray/docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md:1)
- [OPERATOR_WORKSPACE.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE.md:1)
- [BACKGROUND_JOBS_AND_PERSISTENCE.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE.md:1)

## Core Rule

Trust and policy should be implemented as a cross-cutting enforcement layer on top of the existing architecture.

It should not be used as an excuse to invent:

- a second truth model
- a second discovery model
- a second approval system
- or UI-only permission logic

## Execution Loop

Every stage in this runbook follows the same pattern:

1. inspect the current implementation and upstream dependencies
2. implement the current stage only
3. audit for trust gaps, approval bypasses, or visibility drift
4. fix issues found during the audit
5. verify
6. only then move to the next stage

## Stage 0: Baseline Trust Audit

Goal:

- map the current trust seams before changing them

Audit:

- current founder-visible surfaces
- current operator-visible surfaces
- current tenant-discoverable fields
- current AI proposal confirmation paths
- current audit and revert seams

Done when:

- the starting trust model is explicit enough to classify the next steps

If this stage finds major unresolved architecture drift:

- founder truth drift -> loop back to portfolio-system cleanup
- tenant discovery drift -> loop back to tenant-controller cleanup
- operator action drift -> loop back to operator workspace foundations

## Stage 1: Policy Inventory And Classification

Use prompt 1 from [TRUST_PERMISSIONS_AND_POLICY_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/TRUST_PERMISSIONS_AND_POLICY_GPT_EXECUTION_PROMPTS.md:1).

Goal:

- establish the canonical field, actor, approval, and revert classifications

Inputs:

- portfolio schema and widget definitions
- tenant-controller schema
- existing tenant auth and portal access rules
- source-policy and publication-scope model

Output:

- a shared trust-policy classification layer

Do not proceed until:

- actor classes are explicit
- field classes are explicit
- discoverability-sensitive fields are classified

## Stage 2: Tenant-Discovery Safety Enforcement

Use prompt 2.

Goal:

- ensure all tenant-wide discovery, matching, and search consume safe discoverability rules

Primary dependency:

- tenant-controller must already be the owner of cross-portal reasoning

Loop-back rule:

If stage 2 reveals the tenant-controller still depends on unsafe raw fields or ad hoc projections, loop back to the tenant-controller execution order and repair that first.

## Stage 3: AI Approval Policy Enforcement

Use prompt 3.

Goal:

- enforce what AI may propose and what must be founder- or operator-reviewed

Primary dependency:

- portfolio proposal flows and operator review paths must already exist conceptually

Loop-back rule:

If stage 3 finds unclear proposal lifecycle or review ownership, loop back to:

- founder portal proposal flows
- operator workspace proposal review phase

## Stage 4: Audit Log And Revert Contract

Use prompt 4.

Goal:

- unify policy-relevant audit and revert semantics

Primary dependency:

- event-bearing mutation paths should already exist or be directionally clear

Loop-back rule:

If stage 4 shows important changes still happen through silent direct mutation, loop back to the relevant mutation owner:

- founder route/controller cleanup
- tenant-controller event path cleanup
- campaign event cleanup

## Stage 5: Surface Enforcement

Use prompt 5.

Goal:

- apply policy consistently in founder portal, operator workspace, and discovery surfaces

Primary dependency:

- stages 1-4 must already be in place

Loop-back rule:

If stage 5 finds UI surfaces still own their own local permission model, loop back to stage 1 or 3 depending on whether the issue is classification drift or approval drift.

## Stage 6: Background Job And Automation Enforcement

Use prompt 6.

Goal:

- ensure async execution does not bypass trust and approval policy

Primary dependency:

- background jobs and persistence direction must already be defined

Loop-back rule:

If stage 6 finds request-time flows and durable jobs diverging in policy behavior, loop back to:

- stage 3 for approval policy
- stage 4 for audit event consistency
- background job runtime implementation for async-path parity

## Stage 7: End-To-End Trust Audit

Use prompt 7.

Goal:

- confirm the system is coherent across read, propose, approve, mutate, discover, and audit paths

Audit dimensions:

- founder-visible boundaries
- operator-visible boundaries
- tenant-discoverable boundaries
- AI approval boundaries
- audit and revert completeness
- async/runtime policy parity

Done when:

- the trust model is coherent enough that new features can reuse it instead of inventing new exceptions

## Loop-Back Rules

When the final audit finds a problem, loop back to the earliest broken layer:

- classification gap -> Stage 1
- discoverability leak -> Stage 2
- review-policy gap -> Stage 3
- audit or revert gap -> Stage 4
- UI/surface enforcement gap -> Stage 5
- job or automation bypass gap -> Stage 6

Do not patch a late-stage symptom if the earlier contract is wrong.

## Recommended Full Run Order

1. Stage 0 baseline trust audit
2. Stage 1 policy inventory and classification
3. Stage 2 tenant-discovery safety enforcement
4. Stage 3 AI approval policy enforcement
5. Stage 4 audit log and revert contract
6. Stage 5 surface enforcement
7. Stage 6 background job and automation enforcement
8. Stage 7 end-to-end trust audit

## Completion Standard

This runbook is complete when:

- founders, operators, tenant members, automation accounts, and AI/system actors have explicit boundaries
- tenant-wide discovery uses safe discoverability rules
- AI proposal rights and review requirements are explicit
- audit and revert semantics are clear
- synchronous and asynchronous flows enforce the same trust rules
- future features can plug into the same policy layer without inventing new one-off exceptions

## What Comes After This

After this runbook is green, the next maturity step should be operational hardening:

- metrics for policy decisions and review load
- monitoring for discoverability leaks or unsafe proposals
- policy-configurable rollout controls
- tenant-level governance settings where appropriate

But do not start that work until the core trust model is actually enforced end to end.
