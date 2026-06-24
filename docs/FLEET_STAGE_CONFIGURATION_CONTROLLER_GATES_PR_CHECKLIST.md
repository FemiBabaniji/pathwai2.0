# Fleet Stage Configuration Controller Gates PR Checklist

Status: Draft for execution  
Audience: Product lead, tech lead, implementer, reviewer  
Last Updated: 2026-04-29

Related docs:
- [PORTAL_ENGINE_STATE_DRIVEN_STRICT_PR_CHECKLIST.md](./PORTAL_ENGINE_STATE_DRIVEN_STRICT_PR_CHECKLIST.md) — strict PR sequencing reference
- [PORTAL_ENGINE_ADVANCED_SYSTEM_FLOW_REFERENCE.md](./PORTAL_ENGINE_ADVANCED_SYSTEM_FLOW_REFERENCE.md) — state-driven surface framing
- [FLEET_BLUEPRINT_ADDENDUM_E_STATE_MACHINE_PRIMITIVE.md](./FLEET_BLUEPRINT_ADDENDUM_E_STATE_MACHINE_PRIMITIVE.md) — lifecycle and controller framing

Reference image:

![Stage configuration controller-gates reference](./assets/stage-configuration-controller-gates-reference.png)

## Purpose

This document turns the fleet stage configuration redesign into a strict implementation sequence.

The target is not a nicer checklist.

The target is:

- controller-driven progression gates
- live gate evaluation against the engagement packet and lifecycle record
- a configure UI that feels like progression logic, not a form builder
- one shared section system that keeps stage configuration readable and shippable

## Goal

Replace:

- `Required engagement fields`

With:

- `What must be complete to move forward`

Where operators define:

- what proof is required
- what condition must be satisfied
- whether the condition blocks progression

And the system decides:

- passing
- blocking
- ready to advance

## Product Principle

Operators do not configure fields.

Operators configure conditions for progression.

Reject any implementation that turns this into:

- a raw field selector
- a schema editor
- a generic form builder
- manual `mark complete` flags

## Current Baseline

As of 2026-04-29, the codebase already has:

- stage configure orchestration in [src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx](../src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx)
- editor section composition in [src/components/dashboard/fleet-workspace/configure-lifecycle/surfaces/ConfigureStageEditorSurface.tsx](../src/components/dashboard/fleet-workspace/configure-lifecycle/surfaces/ConfigureStageEditorSurface.tsx)
- a legacy controller-guard picker in [src/components/dashboard/fleet-workspace/configure-lifecycle/panes/rules/RequirementsSection.tsx](../src/components/dashboard/fleet-workspace/configure-lifecycle/panes/rules/RequirementsSection.tsx)
- guard option and evaluation logic in [src/lib/hospitality/fleet-workspace/controller-guards.ts](../src/lib/hospitality/fleet-workspace/controller-guards.ts)
- draft normalization and persistence in [src/lib/hospitality/fleet-workspace/configure-lifecycle.ts](../src/lib/hospitality/fleet-workspace/configure-lifecycle.ts)

The baseline is still short of the target:

- stage requirements are still serialized as `fields` instead of first-class gates
- the UI is still framed as a required-fields list
- controller status is not surfaced as a dedicated operator summary block
- configure layout does not yet match the clean left-content / right-gates reference
- readiness logic is only partially reflected in the broader fleet progression model

## Engineering Harness

Before editing code, Codex must answer:

1. Where is the current `Required engagement fields` UI rendered?
   - [src/components/dashboard/fleet-workspace/configure-lifecycle/panes/rules/RequirementsSection.tsx](../src/components/dashboard/fleet-workspace/configure-lifecycle/panes/rules/RequirementsSection.tsx)
   - Also reused in:
     - [src/components/dashboard/fleet-workspace/configure-lifecycle/rails/PreviewInspectorRail.tsx](../src/components/dashboard/fleet-workspace/configure-lifecycle/rails/PreviewInspectorRail.tsx)
     - [src/components/dashboard/fleet-workspace/portal-engine/FleetPortalEngineWorkspace.tsx](../src/components/dashboard/fleet-workspace/portal-engine/FleetPortalEngineWorkspace.tsx)

2. Where is stage configuration state currently read from?
   - [src/lib/hospitality/fleet-workspace/configure-lifecycle.ts](../src/lib/hospitality/fleet-workspace/configure-lifecycle.ts)
   - Runtime editor state is restored and merged in:
     - [src/components/dashboard/fleet-workspace/configure-lifecycle/hooks/useFleetConfigureLifecycleState.ts](../src/components/dashboard/fleet-workspace/configure-lifecycle/hooks/useFleetConfigureLifecycleState.ts)

3. Where does lifecycle advancement currently happen?
   - Fleet roster stage gating and advancement-readiness summaries are derived in:
     - [src/lib/hospitality/fleet-workspace/selectors.ts](../src/lib/hospitality/fleet-workspace/selectors.ts)
   - Configure impact preview also evaluates readiness in:
     - [src/lib/hospitality/fleet-workspace/configure-lifecycle.ts](../src/lib/hospitality/fleet-workspace/configure-lifecycle.ts)

4. What existing selector/action can evaluate engagement state?
   - `evaluateFleetControllerGuard(...)` in [src/lib/hospitality/fleet-workspace/controller-guards.ts](../src/lib/hospitality/fleet-workspace/controller-guards.ts)

5. Which files will be changed?
   - `docs/FLEET_STAGE_CONFIGURATION_CONTROLLER_GATES_PR_CHECKLIST.md`
   - `src/lib/hospitality/fleet-workspace/controller-guards.ts`
   - `src/lib/hospitality/fleet-workspace/configure-lifecycle.ts`
   - `src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx`
   - `src/components/dashboard/fleet-workspace/configure-lifecycle/surfaces/ConfigureStageEditorSurface.tsx`
   - `src/components/dashboard/fleet-workspace/configure-lifecycle/panes/rules/RequirementsSection.tsx`
   - `src/components/dashboard/fleet-workspace/configure-lifecycle/panes/experience/index.tsx`
   - `src/components/dashboard/fleet-workspace/configure-lifecycle/panes/assets/index.tsx`
   - `src/components/dashboard/fleet-workspace/configure-lifecycle/panes/rules/NextStepsSection.tsx`
   - `src/components/dashboard/fleet-workspace/configure-lifecycle/panes/rules/GateImpactNotice.tsx`
   - `src/components/dashboard/fleet-workspace/configure-lifecycle/editors/index.tsx`
   - `src/components/dashboard/fleet-workspace/configure-lifecycle/hooks/useFleetConfigureStageActions.ts`
   - `src/components/dashboard/fleet-workspace/configure-lifecycle/hooks/useFleetConfigureLifecycleState.ts`
   - `src/components/dashboard/fleet-workspace/configure-lifecycle/hooks/useRequiredFieldVerificationMeta.ts`
   - `src/lib/portal-engine/controller/contract.ts`
   - focused tests under `tests/unit/fleet-workspace` and `tests/unit/portal-engine-*`

6. Which files are explicitly out of scope?
   - public portal renderer files under `src/components/dashboard/hospitality/`
   - DB migrations / new tables
   - unrelated fleet workspace roster chrome
   - non-stage policy modules unless required to keep types coherent

Do not start implementation until this map is written.

## Required UI

Section name:

```txt
What must be complete to move forward
```

Subcopy:

```txt
The controller checks these live conditions before this stage can advance.
Only required checks can block progression.
```

Each gate row must show:

```txt
[Gate label]
[Plain-English condition]
[Required toggle]
[Live status: Passing / Blocking / Optional]
```

The configure layout must follow the reference direction:

Left / main column:

1. Stage overview
2. Document library at this stage
3. Assigned operator
4. Controller status
5. Next steps for operators
6. Next steps for clients

Right column:

1. What must be complete to move forward
2. Guard status / stage advancement rule
3. Impact note

## Gate Model

The controller gate model should be represented in TypeScript as:

```ts
type StageGate = {
  id: string
  label: string
  description: string
  type: "field" | "document" | "assignment" | "step" | "custom"
  required: boolean
  condition: {
    operator: "exists" | "min_count" | "equals" | "completed"
    path?: string
    value?: unknown
  }
}
```

Evaluation result:

```ts
type StageGateResult = {
  gateId: string
  status: "passing" | "blocking" | "optional"
  message: string
}
```

Storage rule:

- reuse existing fleet lifecycle config
- no new DB tables unless explicitly approved
- prefer `gateRequirements[stageKey].gates`
- legacy `fields` payloads may be read for migration compatibility only

## Logic Requirements

The controller must evaluate gates from live state:

- engagement portal/data packet
- lifecycle record
- stage package membership
- signature state
- assigned operator state
- recent lifecycle activity

Required gates block advancement when they fail.

Optional gates never block advancement.

No manual completion toggles may be introduced.

## Acceptance Criteria

UI:

- [ ] Old `Required engagement fields` copy removed from configure mode
- [ ] New `What must be complete to move forward` block implemented
- [ ] Each gate row has:
  - [ ] plain-English label
  - [ ] plain-English condition
  - [ ] required toggle
  - [ ] live status
- [ ] Dedicated `Controller status` block implemented
- [ ] Configure layout matches the clean two-column reference direction

Logic:

- [ ] Stage gates are first-class config, not only `requiredFieldKeys`
- [ ] Controller evaluates stage gates from live packet / lifecycle state
- [ ] Stage advancement is blocked when required gates fail
- [ ] Optional gates never block advancement
- [ ] No manual completion flags are introduced

Integration:

- [ ] No new DB tables
- [ ] No duplicate completion state outside the packet/lifecycle record
- [ ] Preview / controller inspector surfaces continue to reflect the same source of truth

Tests:

- [ ] gate passes when required field exists
- [ ] gate blocks when required field missing
- [ ] optional gate never blocks
- [ ] min_count gate works for property details/photos
- [ ] assignment gate passes only when operator exists
- [ ] controller returns advance-ready only when all required gates pass
- [ ] UI renders blocking reason in plain English
- [ ] UI does not show raw packet/schema paths

## Reject If

Reject the PR if it:

- exposes raw schema paths to operators
- adds a form-builder-like interface
- duplicates gate completion state outside the packet/lifecycle record
- allows manual `mark complete`
- makes optional gates block advancement
- requires page refresh for updated gate status
- hardcodes stage names instead of lifecycle config

## Implementation Harness

Build in this order:

1. Locate current stage configuration component.
2. Replace copy and layout only.
3. Add typed gate model.
4. Add pure gate evaluation function.
5. Add unit tests for gate evaluation.
6. Wire live gate results into UI.
7. Wire controller advancement blocking.
8. Add integration test for blocked vs advance-ready stage.
9. Polish UI states.
10. Run typecheck and focused tests.

Do not combine all steps in one unreviewable diff.

## Review Harness

Reviewer must confirm:

- The UI explains progression, not field configuration.
- The operator can understand the blocking reason in under 5 seconds.
- The controller, not the user, decides readiness.
- The data packet and lifecycle state remain the source of truth.
- No new persistence layer was added.
