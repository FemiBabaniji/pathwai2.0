# Generalize Beyond BFN

## Purpose

This document defines the productization layer for turning the BFN founder networking system into a reusable accelerator product.

It covers:

- tenant presets
- configurable widget sets
- configurable intake-to-portal mappings
- configurable notification rules

This is the stage after BFN is stable.

The goal is to stop treating BFN as a one-off tenant-specific stack and instead turn the system into a configurable accelerator platform that can support many accelerator tenants with shared architecture and controlled variation.

## Relationship To Existing Docs

This document sits on top of:

- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)
- [BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md](/Users/femiade/CoArray/docs/BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md:1)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](/Users/femiade/CoArray/docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md:1)
- [TRUST_PERMISSIONS_AND_POLICY.md](/Users/femiade/CoArray/docs/TRUST_PERMISSIONS_AND_POLICY.md:1)
- [BACKGROUND_JOBS_AND_PERSISTENCE.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE.md:1)
- [ROLLOUT_AND_EXPERIMENTATION.md](/Users/femiade/CoArray/docs/ROLLOUT_AND_EXPERIMENTATION.md:1)

It should align with the existing accelerator template and tenant seams already in the repo, especially:

- tenant vertical and template lineage in [src/lib/tenant/template-lineage.ts](/Users/femiade/CoArray/src/lib/tenant/template-lineage.ts:1)
- accelerator templates in [src/lib/accelerator/templates.ts](/Users/femiade/CoArray/src/lib/accelerator/templates.ts:1)
- accelerator template repository types in [src/lib/accelerator/repositories/template-repository.types.ts](/Users/femiade/CoArray/src/lib/accelerator/repositories/template-repository.types.ts:1)
- accelerator section templates in [src/lib/accelerator/section-templates.ts](/Users/femiade/CoArray/src/lib/accelerator/section-templates.ts:1)
- portfolio widget definitions in [src/lib/accelerator/portfolio/widget-definitions.ts](/Users/femiade/CoArray/src/lib/accelerator/portfolio/widget-definitions.ts:1)
- intake mapping in [src/lib/accelerator/intake/mapping.ts](/Users/femiade/CoArray/src/lib/accelerator/intake/mapping.ts:1)
- startup shell branching in [src/components/accelerator/StartupPortfolioCanvas.tsx](/Users/femiade/CoArray/src/components/accelerator/StartupPortfolioCanvas.tsx:1)
- founder notification campaigns in [src/lib/accelerator/notifications/founder-campaigns.ts](/Users/femiade/CoArray/src/lib/accelerator/notifications/founder-campaigns.ts:1)

## Product Definition

The “generalize beyond BFN” layer is the system that answers:

- how a new accelerator tenant gets a portfolio experience without forking BFN code
- how a tenant chooses or inherits a networking preset
- which widgets belong in that tenant’s founder portal
- how intake fields map into that tenant’s portfolio
- how notification and nudge behavior varies by tenant
- how BFN becomes one preset among many, not the architecture itself

This is not just theming.

It is:

- tenant product presets
- widget composition configuration
- intake transformation configuration
- communication policy configuration
- reusable accelerator product packaging

## Core Principles

1. BFN should become a preset, not a permanent branch in the architecture.
2. Tenants may vary in layout, widget emphasis, intake fields, and communications, while sharing one core data and controller system.
3. Configuration should live in explicit schemas and template/preset objects, not hidden branching logic.
4. The platform should preserve shared truth, controller, and policy contracts while allowing meaningful tenant variation.
5. Per-tenant customization should be bounded, typed, and auditable.
6. New accelerator tenants should not require duplicating BFN shell logic.
7. Productization should happen after BFN stabilization, not during architectural ambiguity.

## Non-Goals

- This is not permission to reintroduce tenant-specific mutation paths.
- This is not permission to let every tenant invent arbitrary widget logic.
- This is not a generic no-code builder for any possible product.
- This is not a replacement for the portfolio-system, tenant-controller, or trust-policy layers.
- This is not a request to abstract everything before the shared product is proven.

## Existing Foundations In The Repo

The repo already has several foundations that make this possible:

### Tenant vertical and template lineage

[src/lib/tenant/template-lineage.ts](/Users/femiade/CoArray/src/lib/tenant/template-lineage.ts:1) already enforces template lineage, especially for accelerator tenants.

That means the system already understands:

- tenant vertical
- published template version requirements
- tenant-specific template ownership

### Accelerator template layer

[src/lib/accelerator/templates.ts](/Users/femiade/CoArray/src/lib/accelerator/templates.ts:1) already contains:

- accelerator theme tokens
- widget family variants
- labels
- section-based template definitions

This is an important seed for tenant presets, though it is still much smaller than the future productization target.

### Shared widget registry

[src/lib/accelerator/portfolio/widget-definitions.ts](/Users/femiade/CoArray/src/lib/accelerator/portfolio/widget-definitions.ts:1) already defines widget ownership, surfaces, paths, and editability.

This is the right foundation for configurable widget sets.

### Rich intake mapper

[src/lib/accelerator/intake/mapping.ts](/Users/femiade/CoArray/src/lib/accelerator/intake/mapping.ts:1) already captures a broad founder-intake vocabulary, but currently as mostly one shared hard-coded mapping path.

This is the right foundation for configurable intake mapping profiles.

### Notification rule seeds

[src/lib/accelerator/notifications/founder-campaigns.ts](/Users/femiade/CoArray/src/lib/accelerator/notifications/founder-campaigns.ts:1) already defines purposes like:

- `portal_ready`
- `update_request`
- `context_refresh`
- `stale_profile_nudge`

This is the right foundation for configurable notification-rule presets.

### Current BFN branch point

[src/components/accelerator/StartupPortfolioCanvas.tsx](/Users/femiade/CoArray/src/components/accelerator/StartupPortfolioCanvas.tsx:1) still branches between:

- `BfnStartupPortfolioShell`
- `GenericStartupPortfolioShell`

That is useful as the current seam, but it should not remain the long-term productization strategy.

## Problem

Right now the system is in a transitional state:

- the shared portfolio and tenant-controller layers exist
- BFN has become the most advanced accelerator experience
- many important networking capabilities are real

But the product is still not truly reusable across accelerator tenants.

Current risks:

- BFN remains the implicit default product instead of an explicit preset
- widget composition is still partly specialized around BFN
- intake mapping is too centralized and hard-coded for future variation
- notification logic is not yet modeled as tenant-configurable communication policy
- adding a second serious accelerator tenant could trigger new branching instead of shared configuration

## Scope

This document covers four major productization programs:

1. tenant presets
2. configurable widget sets
3. configurable intake-to-portal mappings
4. configurable notification rules

## 1. Tenant Presets

The first productization step is to make BFN a first-class accelerator preset rather than a shell branch.

### A tenant preset should capture

- branding direction
- widget layout family
- widget emphasis
- onboarding posture
- notification defaults
- intake profile
- capability enablement defaults

### Suggested preset shape

```ts
type AcceleratorTenantPresetKey =
  | "bfn_networking"
  | "generic_accelerator"
  | "mentor_heavy_accelerator"
  | "investor_showcase_accelerator";

type AcceleratorTenantPreset = {
  key: AcceleratorTenantPresetKey;
  name: string;
  themePreset: string;
  widgetSetKey: string;
  intakeMappingProfileKey: string;
  notificationPresetKey: string;
  capabilityPresetKey: string;
};
```

### Important rule

A tenant preset is not just a theme bundle.

It should capture product-shape decisions, not only colors and fonts.

## 2. Configurable Widget Sets

The widget system should become configurable by tenant or preset.

That does not mean every tenant can create any arbitrary widget.

It means:

- the platform has a library of shared widgets
- each preset chooses which widgets are included
- each preset controls order, grouping, and emphasis
- some widgets may be optional or hidden by preset

### Suggested widget-set shape

```ts
type AcceleratorWidgetSet = {
  key: string;
  widgets: Array<{
    widgetId: string;
    slot: string;
    order: number;
    isRequired: boolean;
    defaultVisibility: "visible" | "hidden" | "operator_only";
  }>;
};
```

### Important rule

Widget configurability should be composition-level, not logic-level.

The widget definition contract should stay shared.

## 3. Configurable Intake-To-Portal Mappings

Different accelerator tenants may collect:

- different intake fields
- different emphasis
- different required questions
- different networking or program goals

The intake system should support mapping profiles rather than one universal hard-coded mapping posture.

### Suggested mapping-profile shape

```ts
type AcceleratorIntakeMappingProfile = {
  key: string;
  sourceFields: string[];
  canonicalMappings: Array<{
    intakeField: string;
    canonicalPath: string;
    transform?: string | null;
    requiredForStrongProfile?: boolean;
  }>;
  droppedFieldPolicy: "store_hidden" | "ignore" | "operator_only";
};
```

### Important rule

The canonical portfolio model should stay shared.

What varies is:

- which intake fields feed it
- how much signal a tenant collects
- which fields are emphasized for networking quality

This should prevent every tenant from needing a unique data model.

## 4. Configurable Notification Rules

Different accelerator tenants may want different communication behavior:

- more proactive onboarding nudges
- fewer automated notifications
- different portal-ready copy
- different context refresh cadence
- different stale-profile policies

Notification rules should become preset-driven and tenant-configurable within bounded policies.

### Suggested notification-preset shape

```ts
type AcceleratorNotificationPreset = {
  key: string;
  enabledPurposes: string[];
  defaultCadence: Record<string, string>;
  copyFamilies: Record<string, string>;
  requiresOperatorApprovalFor: string[];
};
```

### Important rule

Notification configurability should change:

- purpose availability
- cadence
- copy family
- target logic configuration

It should not bypass:

- trust policy
- operator approval rules
- automation scope constraints

## Product Surface Impact

### Founder portal

Should become:

- one shared product with tenant preset variation
- not a BFN shell plus “everything else”

### Operator workspace

Should become:

- the place to understand which preset a tenant uses
- which widgets/intake/notifications are active
- and how the tenant differs from the baseline product

### Intake

Should become:

- profile-driven
- still canonicalized into the shared portfolio model

### Notification runtime

Should become:

- preset-aware
- rule-aware
- tenant-aware

without branching into separate product logic per tenant.

## Suggested Core Types

```ts
type AcceleratorProductPreset = {
  presetKey: string;
  widgetSetKey: string;
  intakeMappingProfileKey: string;
  notificationPresetKey: string;
  themePresetKey: string;
};

type AcceleratorTenantProductConfig = {
  tenantId: string;
  presetKey: string;
  overrides?: {
    widgetSetKey?: string | null;
    intakeMappingProfileKey?: string | null;
    notificationPresetKey?: string | null;
  };
};
```

## Suggested Module Areas

```text
src/lib/accelerator/productization/
  schema.ts
  tenant-presets.ts
  widget-sets.ts
  intake-mapping-profiles.ts
  notification-presets.ts
  selectors.ts
```

This should become the main shared productization layer for accelerator tenants.

## Suggested Phased Implementation

## Phase 1: Productization Inventory And BFN Decomposition

Create:

- inventory of what is BFN-specific today
- classification of what becomes preset vs template vs widget config vs notification config

Done when:

- BFN specialization is clearly decomposed into reusable configuration categories

## Phase 2: Tenant Preset System

Implement:

- tenant preset schema
- preset registry
- BFN-as-preset
- generic accelerator preset baseline

Done when:

- BFN is represented as a preset instead of just a shell branch

## Phase 3: Configurable Widget Sets

Implement:

- widget-set registry
- preset-to-widget-set linkage
- shared layout/config selectors

Done when:

- widget composition becomes preset-driven

## Phase 4: Configurable Intake Mapping Profiles

Implement:

- intake mapping profiles
- mapping-profile resolution by tenant/preset
- explicit handling for tenant-specific intake emphasis

Done when:

- intake transformation is configurable without forking the canonical model

## Phase 5: Configurable Notification Rules

Implement:

- notification presets
- purpose/cadence/copy family configuration
- tenant override paths within trust boundaries

Done when:

- notification behavior becomes configurable without branching runtime logic manually

## Phase 6: Surface And Runtime Wiring

Implement:

- founder shell preset resolution
- intake mapping resolution
- campaign/notification preset resolution
- operator visibility into active tenant config

Done when:

- the product runs from shared tenant configuration instead of BFN-specific branching

## Phase 7: End-To-End Productization Audit

Audit:

- BFN no longer acts like a special architectural exception
- a second accelerator tenant can be added through configuration rather than forking
- trust and policy rules still hold
- rollout and analytics layers can reason about presets cleanly

Done when:

- the networking system is truly reusable beyond BFN

## Trust And Policy Constraints

All productization work must still respect:

- shared mutation paths
- shared trust and discoverability rules
- shared auditability
- shared rollout controls

A tenant preset may change product shape.

It must not create a backdoor to incompatible truth or permission models.

## Acceptance Criteria

This program is complete when:

- BFN exists as an explicit tenant preset
- widget sets are configurable through shared registries
- intake-to-portal mappings are configurable through mapping profiles
- notification behavior is configurable through bounded rule presets
- adding a new accelerator tenant no longer requires a BFN-style architectural fork
- shared controller, trust, analytics, and rollout layers still apply across tenants

## Next Step

The first implementation step should be the decomposition inventory:

- what BFN currently owns
- what should become a tenant preset
- what should become a widget-set choice
- what should become a mapping profile
- what should become a notification preset

Do not start abstracting everything at once.

Start by turning BFN into the first named preset of a reusable accelerator product.
