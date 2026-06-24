# Rollout And Experimentation

## Purpose

This document defines the rollout and experimentation layer for the founder networking portal system.

It covers:

- feature flags
- tenant-by-tenant rollout
- operator-configurable automation rules
- A/B tests for nudges, prompts, and onboarding

This is the controlled-change layer for the system after the architecture, trust model, background runtime, and analytics foundation are stable enough to support safe launches.

## Relationship To Existing Docs

This document sits on top of:

- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)
- [OPERATOR_WORKSPACE.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE.md:1)
- [BACKGROUND_JOBS_AND_PERSISTENCE.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE.md:1)
- [TRUST_PERMISSIONS_AND_POLICY.md](/Users/femiade/CoArray/docs/TRUST_PERMISSIONS_AND_POLICY.md:1)
- [SEARCH_AND_MATCH_QUALITY.md](/Users/femiade/CoArray/docs/SEARCH_AND_MATCH_QUALITY.md:1)
- [ANALYTICS_AND_HEALTH_SCORING.md](/Users/femiade/CoArray/docs/ANALYTICS_AND_HEALTH_SCORING.md:1)

It should align with existing control and automation seams already in the repo, especially:

- block rollout gating in [src/lib/hospitality/block-rollout.ts](/Users/femiade/CoArray/src/lib/hospitality/block-rollout.ts:1)
- automation auth scopes in [src/lib/automation-auth.ts](/Users/femiade/CoArray/src/lib/automation-auth.ts:1)
- automation event contracts in [src/lib/automation-events/contract.ts](/Users/femiade/CoArray/src/lib/automation-events/contract.ts:1)
- controller gate configuration patterns in [src/lib/hospitality/fleet-workspace/controller-gate-config.ts](/Users/femiade/CoArray/src/lib/hospitality/fleet-workspace/controller-gate-config.ts:1)
- onboarding state and progression in [src/lib/tenant/onboarding.ts](/Users/femiade/CoArray/src/lib/tenant/onboarding.ts:1)
- founder campaign delivery runtime in [src/lib/accelerator/notifications/founder-campaign-deliveries.ts](/Users/femiade/CoArray/src/lib/accelerator/notifications/founder-campaign-deliveries.ts:1)

## Product Definition

The rollout and experimentation layer is the system that answers:

- which tenants should get which capabilities
- how new features are enabled gradually
- how operators control automation behavior without touching code
- how prompts, nudges, and onboarding experiences are tested safely
- how the team rolls back a feature or experiment quickly if it performs poorly

This is not just a feature-flag service.

It is:

- release control
- tenant targeting
- automation policy configuration
- experiment assignment
- kill switches
- measurement-aware launch management

## Core Principles

1. Launch control should be explicit, typed, and auditable.
2. Tenant rollout should be additive and reversible.
3. Experiments should only run on measurable surfaces.
4. Operator-configurable rules should be constrained by trust and policy boundaries.
5. Async/runtime behavior must respect the same rollout rules as request-time surfaces.
6. Feature flags should gate behavior intentionally, not become permanent business logic storage.
7. Experiments should improve decision quality, not create hidden product forks.

## Non-Goals

- This is not a generic experimentation platform for every product area.
- This is not a permanent excuse to leave old and new flows half-migrated forever.
- This is not permission for operators to override trust, permission, or review policy.
- This is not a replacement for analytics or product strategy.
- This is not a free-form rules engine with arbitrary execution power.

## Existing Foundations In The Repo

The repo already has some useful foundations that this program should extend rather than bypass:

### Gate pattern precedent

[src/lib/hospitality/block-rollout.ts](/Users/femiade/CoArray/src/lib/hospitality/block-rollout.ts:1) already shows a simple rollout-gate pattern:

- a capability exists
- a template/schema condition exists
- a preference or global flag determines enablement

This is not enough by itself, but it is a useful precedent.

### Automation account scopes

[src/lib/automation-auth.ts](/Users/femiade/CoArray/src/lib/automation-auth.ts:1) already defines scoped automation permissions such as:

- `rooms:write`
- `rooms:read`
- `observations:write`
- `signals:read`
- `documents:write`
- `webhooks:write`

That means automation rules should be modeled as policy-configured behaviors within a scoped system, not as unconstrained code execution.

### Automation event model

[src/lib/automation-events/contract.ts](/Users/femiade/CoArray/src/lib/automation-events/contract.ts:1) already defines typed event classes and subscription status.

This is a good base for rollout-triggered or experiment-triggered automation reactions.

### Operator gate/config patterns

[src/lib/hospitality/fleet-workspace/controller-gate-config.ts](/Users/femiade/CoArray/src/lib/hospitality/fleet-workspace/controller-gate-config.ts:1) already demonstrates how stored configuration can normalize gated behavior safely.

That is useful precedent for operator-configurable automation rules and rollout policies.

### Onboarding progression

[src/lib/tenant/onboarding.ts](/Users/femiade/CoArray/src/lib/tenant/onboarding.ts:1) already provides a tenant-scoped onboarding model with explicit state and step completion.

This is the natural foundation for onboarding experiments.

## Problem

The networking system is growing into a product with:

- AI proposal flows
- tenant-controller intelligence
- campaigns and nudges
- operator actions
- onboarding surfaces
- search and matching quality upgrades

Without a rollout-and-experimentation layer, this creates predictable problems:

- launches happen all at once with too much risk
- tenants cannot be opted in gradually
- operators cannot safely tailor automation behavior
- experiments become one-off conditionals scattered across surfaces
- async jobs and request-time code drift in behavior
- the team cannot quickly answer “who is on what version of the experience”

## Scope

This document covers four major control programs:

1. feature flagging
2. tenant-by-tenant rollout
3. operator-configurable automation rules
4. experimentation for nudges, prompts, and onboarding

## 1. Feature Flagging

Feature flags should control major networking capabilities such as:

- contextualization agent rollout
- AI proposal review variants
- tenant AI search
- intro recommendation surfaces
- mentor matching
- operator workspace panels
- analytics dashboards

### Suggested flag classes

```ts
type NetworkingFeatureFlag =
  | "founder_context_agent"
  | "founder_ai_search"
  | "founder_intro_recommendations"
  | "mentor_matching"
  | "operator_recommendation_panel"
  | "proposal_review_v2"
  | "network_health_dashboard";

type FeatureFlagScope =
  | "global"
  | "tenant"
  | "user"
  | "portal"
  | "experiment_variant";
```

### Important rule

Flags should gate well-defined capabilities, not random view details.

If a flag lasts forever, it should usually become:

- normal product configuration
- tenant capability configuration
- or a fully migrated default path

## 2. Tenant-By-Tenant Rollout

The networking system will need controlled tenant rollout for:

- new product modules
- AI behaviors
- automation changes
- search/match upgrades
- operator workspace changes

### Suggested rollout states

```ts
type TenantRolloutState =
  | "disabled"
  | "internal_only"
  | "pilot"
  | "enabled"
  | "paused";
```

### Suggested rollout controls

- allowlist specific tenants
- enable by tenant slug or id
- version networking modules by rollout phase
- pause a tenant quickly if a feature misbehaves
- support kill switches for high-risk capabilities

### Important rule

Tenant rollout should apply consistently across:

- API routes
- UI surfaces
- background jobs
- tenant-controller capability builders
- campaign/runtime automation

Not just request-time React components.

## 3. Operator-Configurable Automation Rules

Operators should be able to configure bounded automation behavior, especially for:

- stale-profile nudges
- proposal reminders
- context refresh campaigns
- onboarding prompts
- follow-up reminders after inactivity

These should be configurable without turning the product into an arbitrary workflow builder.

### Suggested rule shape

```ts
type AutomationRuleTrigger =
  | "profile_became_stale"
  | "proposal_pending_too_long"
  | "portal_ready"
  | "onboarding_step_incomplete"
  | "no_match_signals_detected";

type AutomationRuleAction =
  | "send_notification"
  | "enqueue_campaign"
  | "create_operator_task"
  | "request_context_update";

type OperatorAutomationRule = {
  id: string;
  tenantId: string;
  trigger: AutomationRuleTrigger;
  action: AutomationRuleAction;
  isEnabled: boolean;
  cooldownHours: number;
  audience: "founder" | "operator";
  targetWidgetId?: string | null;
  experimentKey?: string | null;
};
```

### Important boundaries

Operators may configure:

- when a nudge becomes eligible
- which audience gets a message
- which copy family is used
- timing windows
- basic segmentation

Operators should not be able to configure:

- bypass of trust/policy review requirements
- cross-tenant discovery broadening
- arbitrary raw message injection without guardrails if policy forbids it
- unrestricted workflow execution beyond supported action classes

## 4. Experiments For Nudges, Prompts, And Onboarding

The most useful early experiment areas are:

- nudge timing
- nudge framing
- contextualization prompt framing
- founder proposal confirmation copy
- onboarding step order or wording
- portal-ready notification wording

### Suggested experiment classes

```ts
type NetworkingExperimentKey =
  | "stale_profile_nudge_copy"
  | "context_refresh_prompt"
  | "proposal_confirm_cta"
  | "onboarding_step_copy"
  | "portal_ready_email";

type ExperimentAssignmentUnit =
  | "tenant"
  | "founder"
  | "portal";
```

### Important rule

Do not start experiments before:

- analytics can measure outcomes
- trust/policy can enforce safe boundaries
- and rollout controls can disable a bad variant quickly

## Measurement Requirements

Rollout and experimentation should be tightly coupled to analytics.

Every meaningful flag or experiment should define:

- success metric
- guardrail metric
- assignment unit
- eligibility criteria
- stop condition
- rollback condition

Examples:

- stale-profile nudge experiment
  - success: update-after-campaign rate
  - guardrail: unsubscribe/suppression or negative response proxy if available
- onboarding experiment
  - success: time to portal-ready
  - guardrail: drop in completion or increased abandonment
- contextualization prompt experiment
  - success: proposal confirm rate
  - guardrail: proposal reject rate or revert rate

## Suggested Core Types

```ts
type NetworkingRolloutFlag = {
  key: NetworkingFeatureFlag;
  scope: FeatureFlagScope;
  tenantId?: string | null;
  userId?: string | null;
  portalId?: string | null;
  enabled: boolean;
  variant?: string | null;
  rolloutState?: TenantRolloutState | null;
};

type NetworkingExperimentDefinition = {
  key: NetworkingExperimentKey;
  status: "draft" | "running" | "paused" | "completed";
  assignmentUnit: ExperimentAssignmentUnit;
  variants: readonly string[];
  primaryMetric: string;
  guardrailMetrics: readonly string[];
  eligibilityRule: string;
};

type NetworkingExperimentAssignment = {
  experimentKey: NetworkingExperimentKey;
  variant: string;
  tenantId?: string | null;
  founderId?: string | null;
  portalId?: string | null;
  assignedAt: string;
};
```

## Suggested Module Areas

```text
src/lib/accelerator/rollout-experiments/
  schema.ts
  feature-flags.ts
  tenant-rollout.ts
  automation-rules.ts
  experiments.ts
  assignments.ts
  selectors.ts
  kill-switches.ts
```

This should become the shared rollout layer rather than leaving launch logic scattered across routes, jobs, and components.

## Product Surfaces

### Founder portal

Should consume:

- safe feature availability
- prompt or nudge variants
- onboarding variants

It should not decide rollout policy locally.

### Operator workspace

Should provide:

- rollout status visibility
- automation rule management
- experiment summaries where appropriate
- manual pause/enable controls for tenant-scoped capabilities

### Background jobs

Should respect:

- feature flags
- experiment assignment
- cooldown and automation-rule policy
- rollout pauses and kill switches

### Product/internal dashboards

Should show:

- which tenants are on which rollout state
- active experiments
- rollout health and guardrails
- kill-switch history or pauses if tracked

## Trust And Policy Constraints

All rollout and experimentation work must still respect:

- founder-visible vs operator-visible boundaries
- AI review requirements
- tenant discovery safety
- auditability of automation-triggered actions

Experiments may change presentation, timing, and controlled behavior.

They must not silently weaken trust policy.

## Suggested Phased Implementation

## Phase 1: Rollout Inventory And Taxonomy

Create:

- feature-flag taxonomy
- tenant rollout states
- experiment key inventory
- automation-rule categories

Done when:

- the system has a shared vocabulary for controlled launch behavior

## Phase 2: Feature Flags And Tenant Rollout Controls

Implement:

- shared flag evaluation
- tenant rollout evaluation
- kill-switch paths
- request-time and job-time parity

Done when:

- the team can enable or disable networking capabilities safely by tenant

## Phase 3: Operator-Configurable Automation Rules

Implement:

- bounded rule definitions
- tenant-scoped operator configuration
- rule evaluation for nudges and campaigns
- audit-aware execution

Done when:

- operators can tune supported automation behavior without bypassing policy

## Phase 4: Experiment Definition And Assignment

Implement:

- experiment registry
- assignment rules
- deterministic assignment
- rollout and analytics linkage

Done when:

- nudges, prompts, and onboarding can run controlled experiments safely

## Phase 5: Surface And Runtime Wiring

Implement:

- founder portal variant consumption
- operator workspace controls
- background-job compliance
- automation/campaign compliance

Done when:

- rollout and experiment rules apply consistently across sync and async paths

## Phase 6: Analytics And Guardrails

Implement:

- metric linkage for flags and experiments
- guardrail thresholds
- experiment result summaries
- rollout health reporting

Done when:

- the team can tell whether a rollout or experiment is helping or harming product outcomes

## Phase 7: End-To-End Rollout Audit

Audit:

- flag correctness
- tenant targeting correctness
- job/runtime parity
- operator-rule safety
- experiment integrity
- rollback behavior

Done when:

- the networking system can launch and iterate safely at tenant scale

## Acceptance Criteria

This program is complete when:

- feature flags and tenant rollout states are explicit
- async and sync paths honor the same rollout decisions
- operators can configure bounded automation rules safely
- A/B tests for nudges, prompts, and onboarding are supported through a shared experiment model
- analytics and guardrails are attached to rollout and experiment decisions
- kill switches and pause controls exist for high-risk capabilities
- trust and policy constraints still hold

## Next Step

The first implementation step should be rollout taxonomy and flag inventory.

Do not start experiments before:

- flags exist
- analytics can measure outcomes
- and trust/policy can enforce safe boundaries
