# Founder Networking Portal GPT Execution Prompts

## Purpose

This document turns the founder networking portal spec into copy-paste prompts for GPT-driven implementation work.

It is designed to ensure:

- phased execution
- explicit prerequisites
- audit and fix loops after each phase
- test and verification harnesses
- reduced architectural drift

Use this together with [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1).

## Recommended Usage

- preferred model: `gpt-5.4` with `xhigh` reasoning
- use one prompt at a time
- do not start a later prompt until the current one has passed its phase gate
- if a prompt discovers missing prerequisites, it should stop and fix those first

## Global Execution Contract

Paste this block at the top of every implementation run.

```md
Before doing any new work, read:
- `docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md`
- `docs/BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md`
- `docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md`

Use this execution loop:
1. inspect current code and verify prerequisites
2. implement only the current phase
3. audit the implementation against the spec and architecture boundaries
4. fix issues found during the audit
5. run verification harnesses
6. only then mark the phase complete

Non-negotiables:
- do not create a second normalization path
- do not create a second widget system
- do not bypass controller semantics for long-term mutations
- do not move tenant-wide reasoning into widget or route code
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

Use this before moving from one prompt to the next.

```md
Phase gate checklist:
- the current phase objective is fully implemented
- code paths are not hybrid in a way that violates the spec
- audit findings from this phase were fixed
- TypeScript passes
- targeted tests were added or updated
- residual risks are documented
- it is safe to continue to the next phase
```

## Prompt 1: PRD-1 Intake Bootstrap And Portal Ready

Use this to implement the part of the PRD where intake creates the first portal and the founder receives a clear portal-ready experience.

```md
<objective>
Implement PRD-1 of the founder networking portal spec.

Goal:
Make intake bootstrap an initial founder networking portal automatically and support a founder-facing portal-ready notification flow.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md`
- `src/lib/accelerator/intake/mapping.ts`
- `src/lib/accelerator/projector/build-portal-state.ts`
- `src/lib/accelerator/update-packet/service.ts`
- `src/lib/accelerator/packet/*`
- `src/app/api/intake/founder/route.ts`
- `src/app/api/intake/founder/airtable/route.ts`
- `src/app/api/intake/accelerator/route.ts`
- `src/lib/tenant/crud.ts`
- current founder portal loading/bootstrap paths

Architecture intent:
- intake produces normalized accelerator inputs
- the system builds first per-portal truth
- the founder sees an initial networking portal without manual setup
- `createTenantPortal(...)` remains the canonical portal-creation primitive
</context>

<requirements>
- do not invent a second bootstrap path
- do not bypass canonical accelerator packet/portal-state building
- keep portal bootstrap controller-friendly and auditable
- formalize portal-ready semantics with shared helpers or contracts instead of route-local copy
</requirements>

<tasks>
1. Audit the current intake-to-portal bootstrap path.
2. Identify what already creates the initial founder-visible portal state.
3. Reuse the shared portal creator and fill only the missing seams needed for automatic portal generation.
4. Add or formalize:
   - a portal bootstrapped event
   - a portal-ready notification requested event
   - a founder-facing portal-ready payload or response contract
5. Ensure the initial portal is clearly framed as a founder networking interface.
6. Audit other bootstrap creators so they do not drift from the same bootstrap semantics.
</tasks>

<audit_loop>
1. inspect bootstrap path
2. implement missing pieces
3. audit for duplicate bootstrap logic, hidden route-only logic, or route-specific portal-ready copy contracts
4. fix immediately
5. verify
</audit_loop>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Add/update targeted tests for:
- intake -> initial portal bootstrap
- portal-ready event or notification trigger
- shared portal-ready helper or adapter coverage
- no duplicate bootstrap path
</harness>

<report_back>
At the end, report:
1. what the current bootstrap path was
2. what changed
3. what portal-ready path now exists
4. audit findings and fixes
5. verification results
</report_back>
```

## Prompt 2: PRD-2 Widget States And Gap Detection

Use this to implement the part of the PRD where the founder sees clear `default / dropdown / drilldown` states and the system detects insufficient information.

```md
<objective>
Implement PRD-2 of the founder networking portal spec.

Goal:
Finish the widget-state and gap-detection layer so founders see a clean networking interface plus clear prompts when specific widgets need better signal.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md`
- `docs/BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md`
- `src/lib/accelerator/portfolio/schema.ts`
- `src/lib/accelerator/portfolio/widget-definitions.ts`
- `src/lib/accelerator/portfolio/render-model.ts`
- `src/lib/accelerator/portfolio/provenance.ts`
- `src/lib/accelerator/portfolio/intake-coverage.ts`
- `src/components/accelerator/portfolio/*`
- `src/components/accelerator/shell/BfnPortfolioDesign.tsx`

Architecture intent:
- true portfolio content should live in the shared widget system
- widgets expose default/dropdown/drilldown clearly
- gap detection should be widget-scoped and explainable
</context>

<requirements>
- do not create a second widget registry
- do not hide widget ownership logic in shell files
- gap detection should guide the founder, not expose raw internal scoring noise
</requirements>

<tasks>
1. Audit which remaining founder-facing surfaces belong in the widget system.
2. Extend widget definitions and render-model coverage where needed.
3. Add or refine widget completeness / confidence / freshness signals.
4. Surface widget gap prompts in the appropriate state without collapsing everything into drilldown.
5. Keep shell code focused on composition, not hidden data logic.
</tasks>

<audit_loop>
1. classify surfaces
2. migrate one widget or widget group
3. audit live shell vs packet/runtime parity
4. audit widget-state clarity and gap signaling
5. fix immediately
6. verify
</audit_loop>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Add/update targeted tests for:
- widget registry coverage
- render-model coverage
- live shell vs packet/runtime parity
- widget gap detection behavior
</harness>

<report_back>
At the end, report:
1. which widgets/surfaces were covered
2. what gap-detection model now exists
3. what audit issues were fixed
4. verification results
</report_back>
```

## Prompt 3: PRD-3 Floating Contextualization Agent

Use this to implement the ingestion system behind the floating button: text, document, context, and update.

```md
<objective>
Implement PRD-3 of the founder networking portal spec.

Goal:
Build the contextualization ingestion path so founders can submit text, documents, context, and updates through one floating agent, and the system can turn those inputs into structured widget-scoped proposals.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md`
- current founder AI note/context ingestion code
- `src/lib/accelerator/portfolio/*`
- `src/lib/controller/*`
- any existing upload/document parsing helpers
- any existing update/activity logic

Architecture intent:
- the contextualization agent is an ingestion entrypoint
- AI may propose changes but may not commit visible truth directly
</context>

<requirements>
- model input types explicitly: `text`, `document`, `context`, `update`
- do not let ingestion bypass proposal review
- preserve source references for document- or context-derived information
</requirements>

<tasks>
1. Define or refine submission contracts for the four input kinds.
2. Map each input kind to expected processing behavior.
3. Create proposal-generation seams that can target associated widgets.
4. Ensure updates can feed both activity/history and widget improvement paths.
5. Keep context-only inputs available for reasoning without auto-publishing them.
</tasks>

<audit_loop>
1. inspect current AI note / ingestion logic
2. implement one unified contextualization contract
3. audit for hidden direct writes or input-type ambiguity
4. fix immediately
5. verify
</audit_loop>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Add/update targeted tests for:
- text submission path
- document submission path
- context-only submission path
- update submission path
- widget association logic
</harness>

<report_back>
At the end, report:
1. what ingestion contract now exists
2. how each input type behaves
3. what proposal-generation path now exists
4. audit findings and fixes
5. verification results
</report_back>
```

## Prompt 4: PRD-4 Proposal Review And Confirmed Mutation Path

Use this to implement the proposal review card and the controller-confirmed mutation path.

```md
<objective>
Implement PRD-4 of the founder networking portal spec.

Goal:
Ensure AI-generated changes go through a reviewable proposal workflow with undo/edit/confirm, and only confirmed changes mutate founder-visible truth through controller-backed semantics.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md`
- `src/lib/accelerator/portfolio/reducer.ts`
- `src/lib/accelerator/portfolio/event-types.ts`
- `src/lib/accelerator/portfolio/provenance.ts`
- `src/app/api/portal/[slug]/founder-profile/route.ts`
- `src/app/api/portal/[slug]/founder-profile/ai-note/route.ts`
- `src/lib/controller/dispatch-event.ts`
- `src/app/api/controller/dispatch/route.ts`

Architecture intent:
- proposal review is the mutation boundary
- confirm must update canonical truth through controller/portfolio logic
- route handlers should become thin adapters
</context>

<requirements>
- AI proposals may not directly update founder-visible truth
- confirm should preserve provenance and latest activity
- routes should not duplicate reducer or patch logic
</requirements>

<tasks>
1. Formalize proposal statuses and review actions.
2. Make founder-profile and AI-note flows align to proposal -> confirm semantics.
3. Move route handlers closer to controller-first adapters.
4. Preserve provenance, latest activity, and widget association on confirmed updates.
5. Support undo/edit/reject/revert states where appropriate.
</tasks>

<audit_loop>
1. inspect current route mutation logic
2. implement proposal-confirm boundary
3. audit for direct route patching or duplicated reducer logic
4. fix immediately
5. verify
</audit_loop>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Add/update targeted tests for:
- proposal creation
- confirm mutation path
- provenance continuity
- latest activity continuity
- route adapter behavior
</harness>

<report_back>
At the end, report:
1. what proposal lifecycle now exists
2. what route/controller changes were made
3. how confirm updates truth
4. audit findings and fixes
5. verification results
</report_back>
```

## Prompt 5: PRD-5 Tenant AI Search And Founder Matching

Use this to implement the founder-facing AI search and matching layer on top of tenant-controller outputs.

```md
<objective>
Implement PRD-5 of the founder networking portal spec.

Goal:
Provide founder-facing AI search and matching using tenant-controller data, not raw widget state or page-local logic.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md`
- `docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md`
- `src/lib/accelerator/tenant-controller/*`
- `src/lib/accelerator/founder-network.ts`
- `src/components/accelerator/shell/AiConnectionSuggestions.tsx`
- `src/app/api/portal/[slug]/founder-network/route.ts`

Architecture intent:
- search and matching must consume tenant-controller outputs
- tenant-wide reasoning must not live in the widget layer
</context>

<requirements>
- do not use raw page-local state as matching input
- use `TenantPortfolioIndexRecord` / tenant-controller capability outputs
- keep results explainable with human-readable reasons
</requirements>

<tasks>
1. Verify tenant-controller matching/search prerequisites are complete.
2. Wire founder-facing AI search and match results to tenant-controller outputs.
3. Preserve useful current behaviors through thin adapters if needed.
4. Ensure the founder experience exposes understandable match reasons.
5. Keep tenant reasoning outside components and route handlers.
</tasks>

<audit_loop>
1. inspect current founder-network and AI suggestion paths
2. move them onto tenant-controller outputs
3. audit for leftover local recomputation
4. fix immediately
5. verify
</audit_loop>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Add/update targeted tests for:
- founder match retrieval
- AI search behavior
- route/component adapter parity
- no local recomputation path
</harness>

<report_back>
At the end, report:
1. what search/match path now exists
2. which surfaces/routes consume tenant-controller outputs
3. what audit issues were fixed
4. verification results
</report_back>
```

## Prompt 6: PRD-6 Operator Notifications And Bulk Update Campaigns

Use this to implement the operator automation layer around portal-ready notices, stale-profile nudges, and bulk founder update requests.

```md
<objective>
Implement PRD-6 of the founder networking portal spec.

Goal:
Add operator-configurable notifications and bulk update campaigns so portfolio freshness and founder context updates can be managed as first-class system behavior.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md`
- current notification, email, automation, or campaign code paths relevant to accelerator flows
- `src/lib/controller/*`
- `src/lib/accelerator/portfolio/*`
- `src/lib/accelerator/tenant-controller/*`

Architecture intent:
- operator nudges and campaigns are first-class system actions
- they should be evented, auditable, and tied to purpose/audience
</context>

<requirements>
- explicitly model notification purpose and target audience
- keep campaign actions auditable
- support both single founder nudges and bulk founder-context update requests
</requirements>

<tasks>
1. Audit current operator notification capabilities relevant to accelerator/founder flows.
2. Define or refine notification/campaign contracts.
3. Support at least:
   - portal-ready notification
   - sparse-profile nudge
   - founder-context refresh request
   - bulk founder update campaign
4. Make these actions evented and traceable.
5. Keep future automation configuration feasible.
</tasks>

<audit_loop>
1. inspect current notification paths
2. implement campaign/notification contract
3. audit for non-audited ad hoc messaging paths
4. fix immediately
5. verify
</audit_loop>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Add/update targeted tests for:
- campaign creation
- campaign scheduling or triggering
- portal-ready notification path
- bulk founder update request behavior
- event logging or audit behavior
</harness>

<report_back>
At the end, report:
1. what operator notification model now exists
2. what campaign types are supported
3. what audit issues were fixed
4. verification results
</report_back>
```

## Prompt 7: End-To-End Spec Audit

Use this after all prior prompts are complete.

```md
<objective>
Audit the founder networking portal implementation against the full system spec and close any remaining structural gaps.

This is not a feature-implementation prompt first.
This is an architecture and product-compliance audit prompt with fixups.
</objective>

<context>
Repo root: `/Users/femiade/CoArray`

Read first:
- `docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md`
- `docs/BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md`
- `docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md`

Inspect all relevant implementation areas:
- intake/bootstrap
- portfolio widget system
- contextualization ingestion
- proposal/confirm mutation path
- tenant-controller matching/search
- operator notification/campaign logic
</context>

<audit_dimensions>
Audit for:
1. PRD compliance
2. screen/state compliance
3. event/schema consistency
4. engineering boundary integrity
5. route/controller drift
6. widget/live/runtime drift
7. tenant-controller contract drift
8. notification/automation auditability
</audit_dimensions>

<tasks>
1. Build a gap list against the full spec.
2. Fix high-confidence structural issues immediately.
3. Add missing tests where obvious coverage gaps exist.
4. Leave only deliberate, documented follow-up items.
</tasks>

<harness>
Required verification:
- `./node_modules/.bin/tsc --noEmit --incremental false`

Run or update targeted tests across:
- bootstrap
- widget states
- contextualization ingestion
- proposal confirmation
- tenant matching/search
- notification campaigns
</harness>

<report_back>
At the end, report:
1. what parts of the spec are fully implemented
2. what gaps were found
3. what was fixed during the audit
4. remaining follow-up work
5. verification results
6. whether the system now matches the intended architecture
</report_back>
```

## Optional Master Orchestrator Prompt

Use this only if you want one GPT run to execute the prompts sequentially.

```md
Execute prompts 1 through 7 from `docs/FOUNDER_NETWORKING_PORTAL_GPT_EXECUTION_PROMPTS.md` in order.

Rules:
- do not skip phase gates
- do not begin the next prompt until the previous one has been implemented, audited, fixed, and verified
- after each prompt, summarize whether it is safe to continue
- after prompt 7, provide a full end-to-end audit summary
```

## Completion Standard

This prompt set has been used correctly only if:

- each PRD workstream was implemented in sequence
- each phase had an audit and fix loop
- verification was run after each phase
- architecture boundaries remained intact
- the final system matches the founder networking portal spec closely enough to support the next phase of productization
