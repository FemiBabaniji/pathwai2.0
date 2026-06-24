# Operator Workspace GPT Execution Prompts

## Purpose

This document turns the operator workspace spec into phased GPT execution prompts.

It is designed to ensure:

- phased implementation
- explicit prerequisites
- audit and fix loops
- verification at every phase
- clean separation between portfolio truth, tenant-controller intelligence, and operator UI

Use this together with:

- [OPERATOR_WORKSPACE.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE.md:1)
- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](/Users/femiade/CoArray/docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md:1)

## Recommended Usage

- preferred model: `gpt-5.4` with `xhigh` reasoning
- use one prompt at a time
- do not move to the next prompt until the current one passes its phase gate
- if a prompt finds weak prerequisites, stop and repair them first

## Global Execution Contract

Paste this at the top of every operator-workspace implementation run.

```md
Before doing any new work, read:
- `docs/OPERATOR_WORKSPACE.md`
- `docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md`
- `docs/BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md`
- `docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md`

Execution loop:
1. inspect current code and verify prerequisites
2. implement only the current operator-workspace phase
3. audit the implementation against architecture boundaries
4. fix issues found during the audit
5. run verification harnesses
6. only then mark the phase complete

Non-negotiables:
- do not recompute tenant-wide logic in operator UI components
- do not bypass controller or notification event semantics
- do not create a second workspace truth model
- do not turn the current campaign console into the final architecture by simple accretion
- do not skip the audit loop

If prerequisites for the current phase are not met, stop and fix them first.
```

## Shared Harness

Use these expectations in every prompt.

```md
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

If Vitest is available, add and run targeted tests for the phase.
If Vitest is blocked by the local Rollup optional dependency or code-signing issue:
- do not stop implementation
- keep tests in place
- report the exact blocker
- still complete static verification and architectural audit reasoning
```

## Phase Gate Checklist

Use this before moving to the next prompt.

```md
Phase gate checklist:
- the phase objective is fully implemented
- no architecture drift was introduced
- audit findings from the phase were fixed
- TypeScript passes
- targeted tests were added or updated
- residual risks are documented
- it is safe to continue
```

## Prompt 1: Workspace Snapshot And Selectors

Use this to build the first shared data contract for the operator workspace.

```md
<objective>
Implement Operator Workspace Phase 1.

Goal:
Build the shared operator-workspace snapshot and selector layer so the internal workspace reads canonical portfolio truth and tenant-controller outputs from one explicit contract.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/OPERATOR_WORKSPACE.md`
- `src/lib/accelerator/portfolio/*`
- `src/lib/accelerator/tenant-controller/*`
- `src/lib/accelerator/notifications/*`
- current campaign console files

Architecture intent:
- operator workspace should read from one explicit snapshot/selectors layer
- it should not normalize cross-portal data in React components
</context>

<requirements>
- define or refine `OperatorWorkspaceSnapshot` and related selector contracts
- consume canonical per-portal truth and tenant-controller outputs
- do not invent a second normalization path
</requirements>

<tasks>
1. Audit current accelerator operator-side data sources.
2. Create `src/lib/accelerator/operator-workspace/*` as needed.
3. Build snapshot and selector contracts for:
   - cohort attention queue
   - founder detail view
   - proposal review tasks
   - recommendation inputs
   - campaign-ready segments
4. Keep the output deterministic and reusable.
</tasks>

<audit_loop>
1. inspect current data seams
2. implement workspace snapshot/selectors
3. audit for duplicated tenant normalization or component-local intelligence
4. fix immediately
5. verify
</audit_loop>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Add/update targeted tests for:
- operator workspace snapshot building
- attention-reason selector behavior
- sparse/stale founder detection inputs
- recommendation inclusion
</harness>

<report_back>
At the end, report:
1. what snapshot/selectors now exist
2. what canonical inputs they use
3. what audit issues were fixed
4. verification results
</report_back>
```

## Prompt 2: Workspace Shell And Queue/Detail Composition

Use this to create the main operator workspace surface.

```md
<objective>
Implement Operator Workspace Phase 2.

Goal:
Create the operator workspace shell with queue/detail composition, so operators can move from cohort attention overview into one founder-focused review surface.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/OPERATOR_WORKSPACE.md`
- the Phase 1 operator-workspace snapshot/selectors
- current accelerator dashboard/campaign UI

Architecture intent:
- the workspace is a dedicated internal surface
- it is not just the campaign console with more panels attached
</context>

<requirements>
- support queue view and founder detail view
- keep layout and composition separate from workspace data logic
- preserve room for right-rail proposals/recommendations/activity
</requirements>

<tasks>
1. Create the workspace shell and route.
2. Implement the cohort attention queue.
3. Implement founder detail composition.
4. Add top-level filters/segments.
5. Keep UI components reading from selectors, not raw controller internals.
</tasks>

<audit_loop>
1. implement shell/queue/detail
2. audit whether data logic leaked into UI
3. audit whether the campaign console is still pretending to be the full workspace
4. fix immediately
5. verify
</audit_loop>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Add/update targeted tests for:
- queue rendering
- detail rendering
- attention-state display
- workspace shell composition
</harness>

<report_back>
At the end, report:
1. what workspace shell now exists
2. what queue/detail surfaces are live
3. what audit issues were fixed
4. verification results
</report_back>
```

## Prompt 3: Proposal Review Workspace

Use this to build the operator-side proposal review flow.

```md
<objective>
Implement Operator Workspace Phase 3.

Goal:
Add a dedicated operator proposal review surface so operators can inspect, approve, reject, edit, or defer founder-related proposals from one clear internal workflow.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/OPERATOR_WORKSPACE.md`
- `docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md`
- current proposal review / portfolio proposal tests and routes
- operator-workspace snapshot/selectors

Architecture intent:
- operator review should be explicit and auditable
- approval should flow through controller-backed proposal semantics
</context>

<requirements>
- do not bypass controller mutation semantics
- surface proposal reason, source, target widget, and diff clearly
- keep proposal review separated from raw record inspection
</requirements>

<tasks>
1. Build the proposal review panel/state.
2. Support approve, reject, edit, and defer actions.
3. Wire those actions through event-backed pathways.
4. Reflect proposal-review-needed tasks back into the attention queue.
</tasks>

<audit_loop>
1. implement proposal review
2. audit for direct mutation paths
3. audit for unclear provenance/diff presentation
4. fix immediately
5. verify
</audit_loop>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Add/update targeted tests for:
- proposal review rendering
- approve/reject/defer action wiring
- queue integration for proposal-review-needed founders
</harness>

<report_back>
At the end, report:
1. what proposal review path now exists
2. how actions flow through controller-backed semantics
3. what audit issues were fixed
4. verification results
</report_back>
```

## Prompt 4: Campaign Studio Integration

Use this to fold the current founder campaign console into the broader operator workspace.

```md
<objective>
Implement Operator Workspace Phase 4.

Goal:
Turn the current founder campaign console into a proper workspace section so campaign actions live inside the operator workspace instead of beside it.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/OPERATOR_WORKSPACE.md`
- current campaign console UI
- current founder campaign route/tests
- operator-workspace shell

Architecture intent:
- campaign studio is one operator-workspace surface
- target resolution should remain grounded in tenant-controller outputs
</context>

<requirements>
- do not create a second targeting path
- preserve audited event semantics for create/schedule/send
- support segment preview inside the workspace
</requirements>

<tasks>
1. Integrate campaign studio into the operator workspace shell.
2. Preserve existing campaign purposes and targeting behavior.
3. Show campaign target previews alongside workspace context.
4. Keep the workspace and campaign layers cleanly separated in code.
</tasks>

<audit_loop>
1. integrate campaign studio
2. audit for duplicate segment logic
3. audit for non-evented send/schedule paths
4. fix immediately
5. verify
</audit_loop>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Add/update targeted tests for:
- workspace campaign section rendering
- campaign preview integration
- create/schedule/send behavior
- no duplicate targeting path
</harness>

<report_back>
At the end, report:
1. how campaign studio now fits into the workspace
2. what old standalone behavior was preserved or changed
3. what audit issues were fixed
4. verification results
</report_back>
```

## Prompt 5: Recommendation, Match, And Attention Reasons

Use this to expose tenant-controller outputs directly in the operator workspace.

```md
<objective>
Implement Operator Workspace Phase 5.

Goal:
Show recommendation, match, and attention reasoning directly in the workspace so operators understand not just what to do, but why.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/OPERATOR_WORKSPACE.md`
- tenant-controller capability modules
- operator-workspace snapshot/selectors

Architecture intent:
- recommendations and match reasoning should come from tenant-controller outputs
- UI should explain, not recalculate
</context>

<requirements>
- no tenant-wide recomputation in UI
- reasons must be understandable and traceable
- attention reasons should connect queue, founder detail, and actions coherently
</requirements>

<tasks>
1. Add recommendation and match panels to the workspace.
2. Expose attention reasons in founder detail and queue rows.
3. Connect recommendation actions back to campaigns, proposal review, or founder follow-up.
4. Ensure sparse/stale/match-opportunity states are consistent across the workspace.
</tasks>

<audit_loop>
1. expose recommendation and reasoning surfaces
2. audit for recomputation in UI
3. audit for inconsistent attention labeling
4. fix immediately
5. verify
</audit_loop>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Add/update targeted tests for:
- recommendation panel rendering
- attention-reason consistency
- match rationale display
- workspace action linkage
</harness>

<report_back>
At the end, report:
1. what recommendation/match surfaces now exist
2. how attention reasons flow through the workspace
3. what audit issues were fixed
4. verification results
</report_back>
```

## Prompt 6: Activity Feed And Audit Trail

Use this to add trust and operational memory to the workspace.

```md
<objective>
Implement Operator Workspace Phase 6.

Goal:
Add a workspace activity and audit feed so operators can understand what changed recently and trust the system’s actions.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/OPERATOR_WORKSPACE.md`
- portfolio latest-activity/provenance code
- campaign event paths
- tenant-controller event/proposal code

Architecture intent:
- the activity feed should unify human and system actions
- it should read from real event-backed sources
</context>

<requirements>
- do not fake activity with component-local state
- keep event categories understandable
- include proposals, campaigns, founder edits, and refreshes where available
</requirements>

<tasks>
1. Build the activity/audit feed surface.
2. Connect it to real event-backed data sources or a coherent projection.
3. Make the feed useful in founder detail and workspace context.
4. Ensure operators can tell what changed, when, and why.
</tasks>

<audit_loop>
1. implement feed
2. audit for fake or non-audited data sources
3. audit for missing action provenance
4. fix immediately
5. verify
</audit_loop>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Add/update targeted tests for:
- feed projection/selectors
- founder detail activity rendering
- proposal/campaign/founder-update inclusion
</harness>

<report_back>
At the end, report:
1. what activity/audit feed now exists
2. what event-backed sources it uses
3. what audit issues were fixed
4. verification results
</report_back>
```

## Prompt 7: End-To-End Operator Workspace Audit

Use this after all operator-workspace implementation prompts are complete.

```md
<objective>
Audit the operator workspace implementation against the full workspace spec and close any remaining structural gaps.

This is an architecture and product-compliance audit prompt with fixups.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/OPERATOR_WORKSPACE.md`
- `docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md`
- all operator-workspace implementation files
</context>

<audit_dimensions>
Audit for:
1. workspace product compliance
2. queue/detail/review/campaign/recommendation/feed completeness
3. event-backed action integrity
4. portfolio/tenant-controller boundary integrity
5. no duplicate targeting or normalization path
6. no direct truth mutation bypass in UI code
</audit_dimensions>

<tasks>
1. Build a gap list against the workspace spec.
2. Fix high-confidence structural issues immediately.
3. Add missing tests where obvious coverage gaps exist.
4. Leave only deliberate follow-up items.
</tasks>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Run or update targeted tests across:
- snapshot/selectors
- queue/detail rendering
- proposal review
- campaign studio integration
- recommendation/match panels
- activity/audit feed
</harness>

<report_back>
At the end, report:
1. what parts of the workspace are fully implemented
2. what gaps were found
3. what was fixed during the audit
4. remaining follow-up work
5. verification results
6. whether the operator workspace now matches the intended architecture
</report_back>
```

## Optional Master Orchestrator Prompt

```md
Execute prompts 1 through 7 from `docs/OPERATOR_WORKSPACE_GPT_EXECUTION_PROMPTS.md` in order.

Rules:
- do not skip phase gates
- do not begin the next prompt until the previous one has been implemented, audited, fixed, and verified
- after each prompt, summarize whether it is safe to continue
- after prompt 7, provide a full end-to-end audit summary
```
