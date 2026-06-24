# Trust, Permissions, And Policy GPT Execution Prompts

## Purpose

This document provides phased GPT prompts for implementing the trust, permissions, and policy layer for the founder networking portal system.

Use these prompts after reading:

- [TRUST_PERMISSIONS_AND_POLICY.md](/Users/femiade/CoArray/docs/TRUST_PERMISSIONS_AND_POLICY.md:1)
- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](/Users/femiade/CoArray/docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md:1)
- [OPERATOR_WORKSPACE.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE.md:1)
- [BACKGROUND_JOBS_AND_PERSISTENCE.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE.md:1)

## Shared Execution Contract

Every trust/policy phase should follow this loop:

1. inspect the existing implementation seams
2. implement the current phase only
3. audit for policy drift, unsafe exposure, or approval bypass
4. fix issues found during the audit
5. verify before moving on

Do not skip the audit step.

## Shared Requirements

Before every phase, confirm:

- founder portal truth still flows through the shared portfolio system
- tenant-wide discovery still reads a normalized tenant projection, not arbitrary raw `portal_state`
- operator workspace remains a consumer of controller outputs, not a hidden write bypass
- background jobs do not bypass approval policy

## Shared Non-Negotiables

- Do not introduce a second truth model for visibility or permissions.
- Do not hardcode trust rules only inside UI components.
- Do not let AI publish founder-visible truth without the required review class.
- Do not let tenant-wide discovery consume fields that are not explicitly discoverable.
- Do not create hidden direct-write paths that bypass audit and revert semantics.

## Shared Harness

Required verification:

- `./node_modules/.bin/tsc --noEmit --incremental false`

Preferred targeted tests after each phase:

- field-policy unit tests
- actor-permission tests
- tenant-discovery filtering tests
- AI approval-policy tests
- audit/revert event tests
- route/component parity tests where behavior should remain stable

If Vitest is blocked locally, keep tests in place and report the exact blocker.

## Prompt 1: Policy Inventory And Classification

```md
<objective>
Implement phase 1 of the trust, permissions, and policy roadmap.

Goal:
Create the canonical policy inventory for founder-portal fields, actor classes, tenant discovery safety, AI approval requirements, and revert classes.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/TRUST_PERMISSIONS_AND_POLICY.md`
- `src/lib/accelerator/portfolio/schema.ts`
- `src/lib/accelerator/portfolio/widget-definitions.ts`
- `src/lib/accelerator/tenant-controller/schema.ts`
- `src/lib/tenant/auth.ts`
- `src/lib/portal/access.ts`
- `src/lib/accelerator/bfn/access.ts`
- `src/lib/source-policy/runtime.ts`
- `src/types/source-policy.ts`
</context>

<tasks>
1. Create a dedicated trust-policy module area if it does not exist.
2. Add initial schema/types for:
   - actor classes
   - field visibility classes
   - tenant discovery safety classes
   - AI action classes
   - approval requirements
   - revert classes
3. Build a first-pass field-policy inventory for the main founder networking fields.
4. Build a first-pass actor permission matrix for founders, operator roles, automation, and AI/system actors.
</tasks>

<audit>
Audit for:
- duplicate classification logic
- widget-local policy rules that should move into the policy module
- missing classifications for discoverability-sensitive fields
- policy types that do not map cleanly to current repo seams
</audit>

<deliverable>
Report:
1. policy modules added
2. field classes defined
3. actor classes defined
4. remaining enforcement work for phase 2
</deliverable>
```

## Prompt 2: Tenant-Discovery Safety Enforcement

```md
<objective>
Implement phase 2 of the trust, permissions, and policy roadmap.

Goal:
Make tenant-wide discovery and matching consume an explicit safe projection instead of implicitly using every normalized field.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/TRUST_PERMISSIONS_AND_POLICY.md`
- phase-1 trust-policy modules
- `src/lib/accelerator/tenant-controller/schema.ts`
- `src/lib/accelerator/tenant-controller/build-tenant-portfolio-index-record.ts`
- `src/lib/accelerator/tenant-controller/load-tenant-portfolio-index.ts`
- founder matching, search, and network-directory consumers
</context>

<tasks>
1. Add explicit discovery-safety rules for tenant index fields.
2. Introduce selectors or adapters that expose founder-safe discovery projections.
3. Refactor tenant match/search consumers to use the safe projection layer.
4. Preserve useful matching behavior while preventing unsafe field usage.
</tasks>

<audit>
Audit for:
- raw-field access bypassing discovery policy
- accidental exposure of restricted contact or support fields
- components or routes recomputing their own safe/unsafe filtering
</audit>

<deliverable>
Report:
1. discovery-policy modules added or updated
2. what consumers now use safe projections
3. remaining AI review enforcement work for phase 3
</deliverable>
```

## Prompt 3: AI Approval Policy Enforcement

```md
<objective>
Implement phase 3 of the trust, permissions, and policy roadmap.

Goal:
Enforce explicit approval requirements for AI proposals, founder-facing copy changes, discovery changes, and outbound operator actions.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/TRUST_PERMISSIONS_AND_POLICY.md`
- phase-1 and phase-2 trust-policy modules
- founder contextualization / proposal flows
- operator workspace proposal review paths
- tenant-controller recommendation and enrichment paths
- campaign generation/send paths
</context>

<tasks>
1. Add an AI action policy module that maps action classes to approval requirements.
2. Wire approval requirements into proposal creation, confirmation, and operator review flows.
3. Prevent unsafe auto-publish behavior for founder-visible or discoverability-expanding changes.
4. Keep AI recommendation outputs explainable and policy-aware.
</tasks>

<audit>
Audit for:
- founder-visible changes that can still skip required review
- tenant discoverability changes that are not explicitly gated
- bulk communications that can be sent without proper operator authority
- UI-only approval checks without backend enforcement
</audit>

<deliverable>
Report:
1. AI action classes enforced
2. approval gates added
3. remaining audit/revert work for phase 4
</deliverable>
```

## Prompt 4: Audit Log And Revert Contract

```md
<objective>
Implement phase 4 of the trust, permissions, and policy roadmap.

Goal:
Create a coherent audit and revert contract across portfolio updates, proposal lifecycle, tenant-controller actions, and campaign events.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/TRUST_PERMISSIONS_AND_POLICY.md`
- `src/lib/ai/audit.ts`
- `src/lib/audit/chain.ts`
- proposal lifecycle modules
- tenant-controller event modules
- campaign event modules
</context>

<tasks>
1. Define or extend audit record shapes for policy-relevant actions.
2. Ensure important trust actions emit queryable audit entries.
3. Define revert classes and supported revert pathways.
4. Model revert as a controlled event or action, not history rewriting.
</tasks>

<audit>
Audit for:
- important actions that still leave no usable audit trail
- revert paths that silently mutate truth without logging
- event classes that are not actor-attributed
- cross-tenant audit access leaks
</audit>

<deliverable>
Report:
1. audit/revert contract added
2. action types now covered
3. remaining surface-enforcement work for phase 5
</deliverable>
```

## Prompt 5: Founder Portal And Operator Surface Enforcement

```md
<objective>
Implement phase 5 of the trust, permissions, and policy roadmap.

Goal:
Apply the trust-policy model consistently in founder portal surfaces, operator workspace surfaces, and tenant-facing discovery routes.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/TRUST_PERMISSIONS_AND_POLICY.md`
- all trust-policy modules
- founder portal surfaces
- operator workspace surfaces
- tenant search and matching routes/components
</context>

<tasks>
1. Enforce founder-visible vs operator-only views in relevant surfaces.
2. Enforce role-aware operator controls for review, campaign sends, and discoverability changes.
3. Enforce safe match explanations and restricted-field masking in tenant-facing surfaces.
4. Remove local policy booleans once shared policy selectors exist.
</tasks>

<audit>
Audit for:
- founder access to operator-only context
- low-privilege operator access to high-privilege actions
- UI contract drift between policy modules and rendered behavior
- duplicated masking logic
</audit>

<deliverable>
Report:
1. surfaces now enforcing shared policy
2. duplicated logic removed or reduced
3. remaining background-runtime enforcement work for phase 6
</deliverable>
```

## Prompt 6: Background Job And Automation Enforcement

```md
<objective>
Implement phase 6 of the trust, permissions, and policy roadmap.

Goal:
Make background jobs, automation accounts, and durable workflows policy-aware so async execution cannot bypass trust boundaries.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/TRUST_PERMISSIONS_AND_POLICY.md`
- `docs/BACKGROUND_JOBS_AND_PERSISTENCE.md`
- `src/lib/automation-auth.ts`
- background job modules
- campaign scheduling/dispatch code
- proposal persistence code
</context>

<tasks>
1. Apply actor-class and approval policy to automation and job-triggered actions.
2. Ensure async workflows preserve tenant scope, audit context, and approval requirements.
3. Prevent durable jobs from broadening discoverability or publishing founder-facing truth without allowed review state.
4. Add policy-aware audit context to job-driven changes where needed.
</tasks>

<audit>
Audit for:
- jobs that bypass review
- automation accounts with broader power than intended
- proposal persistence that loses approval or provenance state
- campaign jobs that ignore operator policy
</audit>

<deliverable>
Report:
1. job families now enforcing policy
2. automation scope handling updated
3. remaining end-to-end audit work for phase 7
</deliverable>
```

## Prompt 7: End-To-End Trust And Policy Audit

```md
<objective>
Run the end-to-end trust, permissions, and policy audit after phases 1-6 are complete.

Goal:
Verify that the founder networking system enforces visibility, discovery safety, AI approval, auditability, and revertability coherently across all major layers.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read:
- `docs/TRUST_PERMISSIONS_AND_POLICY.md`
- all trust-policy implementation modules
- relevant founder portal, tenant-controller, operator workspace, and background job consumers
</context>

<tasks>
1. Audit founder-visible vs operator-visible separation.
2. Audit tenant-wide discovery safety.
3. Audit AI approval enforcement.
4. Audit audit-log completeness and revert pathways.
5. Fix any structural trust gaps found during the audit.
</tasks>

<deliverable>
Report:
1. final trust-policy completion status
2. major gaps fixed during the audit
3. remaining risks or follow-up work
4. verification summary
</deliverable>
```

## Recommended Order

Run the prompts in this order:

1. policy inventory and classification
2. tenant-discovery safety enforcement
3. AI approval policy enforcement
4. audit log and revert contract
5. founder portal and operator surface enforcement
6. background job and automation enforcement
7. end-to-end trust and policy audit

Do not skip from phase 1 directly to surface changes.

The classification layer needs to exist first or the rest of the system will reintroduce ad hoc policy logic.
