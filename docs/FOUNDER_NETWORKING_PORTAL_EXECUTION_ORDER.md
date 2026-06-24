# Founder Networking Portal Execution Order

## Purpose

This document defines the master execution order for the founder networking portal system.

It tells a future GPT or Codex run:

- what to do first
- what to do next
- when to stop and audit
- when to loop backward to an earlier phase
- when the system is complete enough to move forward

This is the orchestration layer across:

- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)
- [FOUNDER_NETWORKING_PORTAL_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_GPT_EXECUTION_PROMPTS.md:1)
- [BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md](/Users/femiade/CoArray/docs/BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md:1)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](/Users/femiade/CoArray/docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md:1)

## Core Idea

The system should not be implemented in a straight line with no feedback.

It should run as a controlled loop:

```text
foundation audit
-> local portal truth cleanup
-> tenant intelligence cleanup
-> PRD implementation phase
-> audit
-> loop back to the layer that still has drift
-> continue
```

## Global Invariants

Every phase must preserve these rules:

1. `portfolio/` owns per-portal truth, widget contracts, provenance, and render-model behavior.
2. `tenant-controller/` owns cross-portal intelligence.
3. Route handlers should become thin adapters, not long-term business-logic owners.
4. AI may propose changes, but must not directly mutate founder-visible truth without confirmation semantics.
5. Tenant-wide matching and search must not depend on page-local widget state.
6. There must not be a second widget system or a second cross-portal normalization path.

## Global Execution Loop

Use this exact control loop:

```text
1. verify prerequisites for the current stage
2. inspect current code and docs
3. implement only the current stage
4. audit the result against architecture boundaries
5. fix any issues found during the audit
6. run verification
7. pass the stage gate
8. move to the next stage

If a later stage exposes a broken earlier assumption:
-> stop
-> go back to the earliest broken stage
-> repair that stage
-> re-run the affected later stage
```

## Shared Harness

Use this for every stage:

```text
Required verification:
./node_modules/.bin/tsc --noEmit --incremental false
```

If targeted Vitest runs are possible, add and run them.

If Vitest is blocked by the local Rollup optional dependency or code-signing issue:

- do not stop implementation
- keep the tests in place
- report the blocker exactly
- still complete static verification and architectural audit reasoning

## Stage 0: Preflight And Baseline Audit

### Goal

Understand what is already built and prevent redundant work.

### Inputs

- [BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md](/Users/femiade/CoArray/docs/BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md:1)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](/Users/femiade/CoArray/docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md:1)
- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)
- current `portfolio/`, `tenant-controller/`, shell, and route code

### Tasks

1. Audit the current state of the BFN portfolio widget system.
2. Audit the current state of the tenant-controller system.
3. Identify which RFC steps are already completed, partial, or missing.
4. Record the baseline before making new changes.

### Done When

- the agent can say exactly what is complete
- the agent knows whether to start at Stage 1 or Stage 2

### Loop Rule

If the baseline audit is unclear, do not proceed. Resolve ambiguity first.

## Stage 1: Close The Remaining Portfolio-System Gap

### Goal

Finish the local per-portal architecture so the BFN founder portfolio is coherent end to end.

### Primary Sources

- [BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md](/Users/femiade/CoArray/docs/BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md:1)
- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)

### What This Stage Covers

- shared widget registry completion
- shared render-model completion
- migration of remaining true content widgets
- explicit classification of non-widget shell/adjunct surfaces
- controller-first founder edit and AI enrichment route cleanup
- live shell and packet/runtime parity

### Use This Stage First If

- the live shell and packet/runtime still drift
- `BfnPortfolioDesign.tsx` still hides widget ownership logic
- founder-profile or AI-note routes still act like long-term direct patching paths
- some true content surfaces are still outside the shared widget system without deliberate classification

### Stage Gate

Do not leave Stage 1 until:

- all remaining BFN surfaces are explicitly classified
- all true content surfaces that belong in the widget system are migrated
- live shell and packet/runtime share the same widget/render-model contracts for migrated widgets
- route/controller mutation drift is reduced to controller-first adapters

### If Stage 1 Fails Later

Loop back here if any later phase reveals:

- widget ownership drift
- render-model drift
- route-level mutation duplication
- provenance loss in per-portal truth

## Stage 2: Complete Tenant-Controller Phases 4-7

### Goal

Finish the cross-portal intelligence system after the local portal truth layer is stable enough.

### Primary Sources

- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](/Users/femiade/CoArray/docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md:1)
- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)

### What This Stage Covers

- founder matching off raw `AcceleratorDataPack`
- tenant-native match-edge builders
- cohort insights
- controller recommendations/proposals
- tenant-controller-backed surfaces
- safe event/proposal integration

### Use This Stage After Stage 1

Do not start this stage unless local portfolio truth is stable enough to feed tenant-wide intelligence.

### Stage Gate

Do not leave Stage 2 until:

- founder matching uses tenant-controller inputs
- tenant-native capability modules exist
- relevant surfaces/routes consume tenant-controller outputs
- safe event/proposal pathways exist

### If Stage 2 Fails Later

Loop back here if any later phase reveals:

- matching/search still depends on local widget state
- tenant-wide logic still lives in routes or components
- proposal/recommendation outputs are not grounded in tenant-controller contracts

## Stage 3: Run PRD Prompts 1-6 In Order

### Goal

Implement the product behavior described in the founder networking portal system spec on top of the cleaned architecture from Stages 1 and 2.

### Primary Source

- [FOUNDER_NETWORKING_PORTAL_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_GPT_EXECUTION_PROMPTS.md:1)

### Prompt Order

1. PRD-1 Intake Bootstrap And Portal Ready
2. PRD-2 Widget States And Gap Detection
3. PRD-3 Floating Contextualization Agent
4. PRD-4 Proposal Review And Confirmed Mutation Path
5. PRD-5 Tenant AI Search And Founder Matching
6. PRD-6 Operator Notifications And Bulk Update Campaigns

### Rule

Do not batch all six prompts in one uncontrolled pass.

Run one prompt, then:

1. implement
2. audit
3. fix
4. verify
5. pass the phase gate
6. move to the next prompt

### Prompt-Level Loop Back Rules

- If PRD-2 exposes widget architecture drift, go back to Stage 1.
- If PRD-3 exposes ingestion/proposal semantics that break controller assumptions, go back to Stage 1.
- If PRD-4 exposes mutation-path drift, go back to Stage 1.
- If PRD-5 exposes weak tenant-controller capabilities, go back to Stage 2.
- If PRD-6 exposes missing event/proposal or campaign modeling, go back to Stage 2 or the relevant earlier PRD prompt.

### Stage Gate

Do not leave Stage 3 until all six prompts are complete and individually audited.

## Stage 4: Run PRD Prompt 7 End-To-End Audit

### Goal

Perform a full-system audit after all PRD implementation phases are complete.

### Primary Source

- PRD Prompt 7 in [FOUNDER_NETWORKING_PORTAL_GPT_EXECUTION_PROMPTS.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_GPT_EXECUTION_PROMPTS.md:1)

### Audit Scope

- PRD compliance
- screen/state compliance
- event/schema consistency
- per-portal portfolio integrity
- tenant-controller integrity
- notification and automation auditability
- route/controller drift
- widget/live/runtime drift

### Loop Back Rule

After the end-to-end audit:

- if the issue is local portal truth or widget architecture, go back to Stage 1
- if the issue is tenant intelligence or cross-portal reasoning, go back to Stage 2
- if the issue is product workflow implementation, go back to the relevant prompt inside Stage 3

### Stage Gate

Do not leave Stage 4 until:

- high-confidence structural issues are fixed
- only deliberate follow-up items remain

## Stage 5: Loop To Stability

### Goal

Repeat the cycle until the system is structurally stable.

### Loop Definition

```text
run Stage 4 audit
-> route findings backward to Stage 1, 2, or 3
-> fix the earliest broken layer
-> rerun the affected later stage
-> rerun Stage 4 audit
-> repeat until green
```

### When To Stop Looping

Stop only when:

- Stage 1 is clean
- Stage 2 is clean
- Stage 3 prompts are fully implemented
- Stage 4 audit passes with only intentional follow-up items

## Suggested Exact Execution Order

Use this exact order unless the baseline audit proves a stage is already complete.

1. Stage 0 baseline audit
2. Stage 1 local portfolio-system cleanup
3. Stage 2 tenant-controller completion
4. Stage 3 PRD prompt 1
5. Stage 3 PRD prompt 2
6. Stage 3 PRD prompt 3
7. Stage 3 PRD prompt 4
8. Stage 3 PRD prompt 5
9. Stage 3 PRD prompt 6
10. Stage 4 PRD prompt 7 end-to-end audit
11. Stage 5 loop-back repair cycle until stable

## Execution Matrix

| If you discover this problem | Go back to this stage |
| --- | --- |
| Widget ownership is unclear | Stage 1 |
| Live shell and packet/runtime drift | Stage 1 |
| Route/controller mutation drift | Stage 1 |
| Matching/search uses wrong inputs | Stage 2 |
| Tenant-wide logic lives in UI code | Stage 2 |
| Founder-facing flow is missing product behavior | Stage 3 |
| Notification/campaign behavior is weak but architecture is sound | Stage 3 prompt 6 |
| End-to-end audit finds cross-layer drift | earliest broken stage |

## Completion Condition

The execution order has run successfully only when all of the following are true:

1. The per-portal BFN portfolio system is coherent.
2. The tenant-controller system is coherent.
3. The PRD behavior is implemented on top of those two clean foundations.
4. The final audit finds no major architectural drift.
5. Remaining work is product expansion or optimization, not core system repair.

## What Comes After This Loop

Once this loop is complete, the next layer is productization and operations:

- persistent background refresh
- operator review surfaces
- mentor matching
- richer cohort analytics
- release hardening and rollout controls
