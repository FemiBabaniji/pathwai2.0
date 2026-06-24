# Generalize Beyond BFN Execution Order

## Purpose

This document defines the execution order for turning the BFN founder networking system into a reusable accelerator product.

It is the loopable runbook for moving from:

- one advanced BFN tenant implementation

to:

- a shared accelerator product with tenant presets, configurable widget sets, configurable intake mappings, and configurable notification behavior

Use this alongside:

- [GENERALIZE_BEYOND_BFN.md](/Users/femiade/CoArray/docs/GENERALIZE_BEYOND_BFN.md:1)
- [GENERALIZE_BEYOND_BFN_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/GENERALIZE_BEYOND_BFN_GPT_EXECUTION_PROMPTS.md:1)

## Pre-Start Requirements

Before starting this runbook, the following should already be true:

1. BFN is stable enough to preserve as a product-quality preset
2. the shared portfolio system is already canonical
3. the tenant-controller system is already canonical
4. trust, analytics, and rollout layers are stable enough to support configurable product behavior

In practice, these upstream docs should already be treated as prerequisites:

- [BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md](/Users/femiade/CoArray/docs/BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md:1)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](/Users/femiade/CoArray/docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md:1)
- [TRUST_PERMISSIONS_AND_POLICY.md](/Users/femiade/CoArray/docs/TRUST_PERMISSIONS_AND_POLICY.md:1)
- [ANALYTICS_AND_HEALTH_SCORING.md](/Users/femiade/CoArray/docs/ANALYTICS_AND_HEALTH_SCORING.md:1)
- [ROLLOUT_AND_EXPERIMENTATION.md](/Users/femiade/CoArray/docs/ROLLOUT_AND_EXPERIMENTATION.md:1)

## Core Rule

Generalizing beyond BFN should move variation into configuration while preserving shared architecture.

Do not use this program as a reason to invent:

- per-tenant mutation forks
- per-tenant controller forks
- arbitrary widget code per tenant
- incompatible intake models per tenant
- unrestricted communication logic per tenant

## Execution Loop

Every stage in this runbook follows the same pattern:

1. inspect the current BFN-specialized seam
2. implement the current stage only
3. audit whether specialization moved into shared configuration cleanly
4. fix issues found during the audit
5. verify
6. only then move to the next stage

## Stage 0: Baseline Productization Audit

Goal:

- understand exactly what is still BFN-specific before abstracting it

Audit:

- BFN shell branching
- BFN widget emphasis and composition
- BFN intake signal assumptions
- BFN notification/campaign assumptions
- BFN branding/preset assumptions

Done when:

- the current BFN specialization is explicit enough to decompose safely

Loop-back rules:

- if BFN behavior is still unstable -> loop back to portfolio-system cleanup
- if cross-portal logic is still BFN-specific -> loop back to tenant-controller cleanup
- if trust or rollout layers are not stable enough -> loop back to those layers first

## Stage 1: Productization Inventory And BFN Decomposition

Use prompt 1 from [GENERALIZE_BEYOND_BFN_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/GENERALIZE_BEYOND_BFN_GPT_EXECUTION_PROMPTS.md:1).

Goal:

- classify BFN specialization into reusable product categories

Do not proceed until:

- BFN-only behavior is clearly categorized
- shared core logic is separated from configurable product shape

## Stage 2: Tenant Preset System

Use prompt 2.

Goal:

- make BFN a first-class preset inside a shared accelerator product

Primary dependency:

- stage 1 decomposition must already be clear

Loop-back rule:

If stage 2 reveals that “preset” is being used to hide shared architectural gaps, loop back to stage 1 or to the shared architecture layer rather than encoding bad specialization into config.

## Stage 3: Configurable Widget Sets

Use prompt 3.

Goal:

- make widget composition configurable without forking widget logic

Primary dependency:

- the shared widget system must already be canonical

Loop-back rule:

If stage 3 reveals widget ownership is still too shell-specific, loop back to the portfolio-system layer before productizing composition.

## Stage 4: Configurable Intake Mapping Profiles

Use prompt 4.

Goal:

- make intake transformation configurable without changing the canonical portfolio model

Primary dependency:

- canonical portfolio paths must already be stable

Loop-back rule:

If stage 4 reveals the canonical model is still unstable or too BFN-shaped, loop back to the portfolio-system cleanup before adding tenant mapping profiles.

## Stage 5: Configurable Notification Rules

Use prompt 5.

Goal:

- make communications tenant-configurable within shared trust and automation boundaries

Primary dependency:

- rollout, trust, and automation foundations must already exist

Loop-back rule:

If stage 5 reveals notification variation that conflicts with trust or rollout control, loop back to those upstream layers instead of widening notification config unsafely.

## Stage 6: Surface And Runtime Wiring

Use prompt 6.

Goal:

- make the shared config layer actually drive runtime behavior

Primary dependency:

- stages 1-5 must already exist

Loop-back rule:

If stage 6 reveals request-time and runtime consumers are resolving different tenant behavior, loop back to the shared config layer instead of patching consumers one by one.

## Stage 7: End-To-End Productization Audit

Use prompt 7.

Goal:

- confirm the system is reusable beyond BFN without hidden forks

Audit dimensions:

- preset integrity
- widget-set integrity
- intake mapping profile integrity
- notification preset integrity
- controller/trust/analytics compatibility
- ease of adding a second accelerator tenant

Done when:

- a new accelerator tenant can be added mostly by configuration, not code branching

## Loop-Back Rules

When the final audit finds a problem, loop back to the earliest broken layer:

- decomposition/category gap -> Stage 1
- preset-system gap -> Stage 2
- widget-set gap -> Stage 3
- intake-profile gap -> Stage 4
- notification-preset gap -> Stage 5
- runtime wiring gap -> Stage 6

Do not patch late-stage tenant behavior if the shared productization contract is wrong upstream.

## Recommended Full Run Order

1. Stage 0 baseline productization audit
2. Stage 1 productization inventory and BFN decomposition
3. Stage 2 tenant preset system
4. Stage 3 configurable widget sets
5. Stage 4 configurable intake mapping profiles
6. Stage 5 configurable notification rules
7. Stage 6 surface and runtime wiring
8. Stage 7 end-to-end productization audit

## Completion Standard

This runbook is complete when:

- BFN is a named tenant preset rather than an architectural exception
- widget composition is configurable through shared registries
- intake-to-portal behavior is configurable through mapping profiles
- notification behavior is configurable through bounded presets
- adding a new accelerator tenant no longer requires a BFN-style code fork
- shared controller, trust, analytics, and rollout layers continue to apply across tenants

## What Comes After This

After this runbook is green, the next maturity step should be accelerator product operations:

- a catalog of supported tenant presets
- preset-diff tooling
- migration tools between preset versions
- operator documentation for supported configuration surfaces

But do not market the product as reusable beyond BFN until configuration really replaces the old specialization seams.
