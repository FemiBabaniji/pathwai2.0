# Generalize Beyond BFN GPT Execution Prompts

## Purpose

This document provides phased GPT prompts for turning the BFN founder networking system into a reusable accelerator product.

Use these prompts after reading:

- [GENERALIZE_BEYOND_BFN.md](/Users/femiade/CoArray/docs/GENERALIZE_BEYOND_BFN.md:1)
- [BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md](/Users/femiade/CoArray/docs/BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md:1)
- [TRUST_PERMISSIONS_AND_POLICY.md](/Users/femiade/CoArray/docs/TRUST_PERMISSIONS_AND_POLICY.md:1)
- [ROLLOUT_AND_EXPERIMENTATION.md](/Users/femiade/CoArray/docs/ROLLOUT_AND_EXPERIMENTATION.md:1)

## Shared Execution Contract

Every productization phase should follow this loop:

1. inspect the current BFN-specific implementation seam
2. implement the current phase only
3. audit whether specialization moved into shared configuration instead of hidden branching
4. fix issues found during the audit
5. verify before moving on

Do not skip the audit loop.

## Shared Requirements

Before every phase, confirm:

- BFN behavior is already stable enough to preserve
- shared controller and trust contracts remain canonical
- productization is moving variation into configuration, not into new mutation paths
- request-time and background-job consumers can resolve the same tenant config

## Shared Non-Negotiables

- Do not create a second accelerator truth model for non-BFN tenants.
- Do not fork controller or tenant-controller logic per tenant.
- Do not let widget configuration become arbitrary custom widget code.
- Do not let intake mapping profiles mutate the canonical portfolio model itself.
- Do not let notification presets bypass policy and approval requirements.

## Shared Harness

Required verification:

- `./node_modules/.bin/tsc --noEmit --incremental false`

Preferred targeted tests after each phase:

- tenant preset resolution tests
- widget-set selector tests
- intake mapping profile tests
- notification preset tests
- founder shell/runtime parity tests
- tenant configuration integration tests

If Vitest is blocked locally, keep tests in place and report the exact blocker.

## Prompt 1: Productization Inventory And BFN Decomposition

```md
<objective>
Implement phase 1 of the “generalize beyond BFN” roadmap.

Goal:
Inventory current BFN-specific behavior and classify it into reusable productization categories.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/GENERALIZE_BEYOND_BFN.md`
- `src/components/accelerator/StartupPortfolioCanvas.tsx`
- BFN shell files
- accelerator templates and widget-definition files
- intake mapping and founder notification modules
</context>

<tasks>
1. Audit the current BFN-specific seams.
2. Classify each seam as:
   - tenant preset
   - widget-set choice
   - intake mapping profile
   - notification preset
   - or something that should remain shared core logic
3. Produce or encode a decomposition inventory in code-facing form where useful.
</tasks>

<audit>
Audit for:
- BFN behavior that still hides shared product assumptions
- unclear ownership between template, preset, widget-set, and mapping concerns
- specialization that actually belongs in shared core logic
</audit>

<deliverable>
Report:
1. BFN decomposition inventory created
2. categories clarified
3. remaining preset-system work for phase 2
</deliverable>
```

## Prompt 2: Tenant Preset System

```md
<objective>
Implement phase 2 of the “generalize beyond BFN” roadmap.

Goal:
Create a shared tenant preset system so BFN becomes one explicit accelerator preset instead of a hard-coded architectural branch.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/GENERALIZE_BEYOND_BFN.md`
- accelerator template modules
- tenant lineage modules
- current BFN shell branching
</context>

<tasks>
1. Add preset schema/types and a preset registry.
2. Encode BFN as a named preset.
3. Add a baseline generic accelerator preset.
4. Add preset resolution helpers for tenant/product config.
</tasks>

<audit>
Audit for:
- preset logic that still depends on hidden BFN conditionals
- preset types that overlap confusingly with templates
- runtime paths that cannot yet resolve tenant preset deterministically
</audit>

<deliverable>
Report:
1. preset system added
2. BFN represented as a preset
3. remaining widget-set work for phase 3
</deliverable>
```

## Prompt 3: Configurable Widget Sets

```md
<objective>
Implement phase 3 of the “generalize beyond BFN” roadmap.

Goal:
Make accelerator widget composition preset-driven through shared widget-set configuration.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/GENERALIZE_BEYOND_BFN.md`
- portfolio widget-definition files
- render-model and layout files
- accelerator templates
</context>

<tasks>
1. Add widget-set schema/types and registry support.
2. Link tenant presets to widget-set keys.
3. Add selectors for resolving active widget composition from tenant config.
4. Keep widget logic shared while making composition configurable.
</tasks>

<audit>
Audit for:
- widget-set logic leaking into shell-specific conditionals
- per-tenant widget logic forks instead of composition choices
- layout drift between live shell and packet/runtime
</audit>

<deliverable>
Report:
1. widget-set configuration added
2. preset linkage added
3. remaining intake-profile work for phase 4
</deliverable>
```

## Prompt 4: Configurable Intake Mapping Profiles

```md
<objective>
Implement phase 4 of the “generalize beyond BFN” roadmap.

Goal:
Make intake-to-portal mapping configurable by tenant profile while preserving the shared canonical portfolio model.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/GENERALIZE_BEYOND_BFN.md`
- `src/lib/accelerator/intake/mapping.ts`
- portfolio schema and reducer modules
- any intake bootstrap or portal-ready modules
</context>

<tasks>
1. Add intake-mapping profile schema/types and registry support.
2. Extract profile-resolved mapping behavior from the current hard-coded posture where appropriate.
3. Preserve the shared canonical portfolio model while allowing tenant emphasis differences.
4. Add tests for profile-driven mapping behavior.
</tasks>

<audit>
Audit for:
- mapping profiles that mutate canonical model ownership
- duplicate transform logic
- tenant-specific branching left inside generic mapping code
- hidden dropped-field behavior
</audit>

<deliverable>
Report:
1. intake mapping profiles added
2. profile resolution added
3. remaining notification-preset work for phase 5
</deliverable>
```

## Prompt 5: Configurable Notification Rules

```md
<objective>
Implement phase 5 of the “generalize beyond BFN” roadmap.

Goal:
Make founder notification behavior preset-driven and tenant-configurable within shared trust and automation boundaries.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/GENERALIZE_BEYOND_BFN.md`
- founder campaign and delivery modules
- rollout/automation docs and modules
- trust/policy docs and modules
</context>

<tasks>
1. Add notification-preset schema/types and registry support.
2. Encode campaign-purpose availability, cadence defaults, and copy-family defaults in config.
3. Add tenant override paths within policy-safe limits.
4. Add tests for preset-driven notification behavior.
</tasks>

<audit>
Audit for:
- tenant-specific branching left inside runtime notification logic
- presets that can bypass approval rules
- config that changes too much at runtime without auditability
</audit>

<deliverable>
Report:
1. notification preset layer added
2. tenant-configurable notification behavior supported
3. remaining wiring work for phase 6
</deliverable>
```

## Prompt 6: Surface And Runtime Wiring

```md
<objective>
Implement phase 6 of the “generalize beyond BFN” roadmap.

Goal:
Wire tenant presets, widget sets, intake profiles, and notification presets into founder, operator, and runtime consumers.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/GENERALIZE_BEYOND_BFN.md`
- all prior productization modules
- founder shell/runtime consumers
- intake bootstrap consumers
- notification/campaign runtime consumers
</context>

<tasks>
1. Wire founder shell and startup canvas to preset/config resolution.
2. Wire intake/bootstrap flows to mapping-profile resolution.
3. Wire notification/campaign paths to notification-preset resolution.
4. Add operator visibility into active tenant product configuration where appropriate.
</tasks>

<audit>
Audit for:
- BFN special-casing still controlling behavior
- runtime consumers not using the shared config layer
- config drift between request-time and job-time consumers
</audit>

<deliverable>
Report:
1. runtime surfaces now consuming shared productization layer
2. BFN branching reduced
3. remaining audit work for phase 7
</deliverable>
```

## Prompt 7: End-To-End Productization Audit

```md
<objective>
Run the end-to-end “generalize beyond BFN” audit after phases 1-6 are complete.

Goal:
Verify that the founder networking system is truly reusable for multiple accelerator tenants without reintroducing BFN-style forks.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read:
- `docs/GENERALIZE_BEYOND_BFN.md`
- all productization modules
- relevant founder, operator, intake, and notification/runtime consumers
</context>

<tasks>
1. Audit tenant preset integrity.
2. Audit widget-set configurability.
3. Audit intake mapping profile behavior.
4. Audit notification preset behavior.
5. Audit shared controller/trust/analytics compatibility.
6. Fix structural productization gaps found during the audit.
</tasks>

<deliverable>
Report:
1. final beyond-BFN completion status
2. major productization gaps fixed
3. remaining risks or follow-up work
4. verification summary
</deliverable>
```

## Recommended Order

Run the prompts in this order:

1. productization inventory and BFN decomposition
2. tenant preset system
3. configurable widget sets
4. configurable intake mapping profiles
5. configurable notification rules
6. surface and runtime wiring
7. end-to-end productization audit

Do not start broad abstraction until BFN has been clearly decomposed into real configuration categories.
