# System Connection And User Flow

## Purpose

This document defines the end-to-end connection layer for the founder networking portal system.

Its job is to make sure:

- each subsystem actually connects to the next one
- founder and operator journeys are complete, not fragmented
- async jobs and controller events close the loop
- there is a real usable user flow, not just many good modules

This is not a new architecture layer that replaces portfolio, tenant-controller, jobs, trust, analytics, rollout, or productization.

It is the integration contract above them.

## Relationship To Existing Docs

This document sits on top of:

- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)
- [FOUNDER_NETWORKING_PORTAL_EXECUTION_ORDER.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_EXECUTION_ORDER.md:1)
- [BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md](/Users/femiade/CoArray/docs/BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md:1)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](/Users/femiade/CoArray/docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md:1)
- [OPERATOR_WORKSPACE.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE.md:1)
- [BACKGROUND_JOBS_AND_PERSISTENCE.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE.md:1)
- [TRUST_PERMISSIONS_AND_POLICY.md](/Users/femiade/CoArray/docs/TRUST_PERMISSIONS_AND_POLICY.md:1)
- [SEARCH_AND_MATCH_QUALITY.md](/Users/femiade/CoArray/docs/SEARCH_AND_MATCH_QUALITY.md:1)
- [ANALYTICS_AND_HEALTH_SCORING.md](/Users/femiade/CoArray/docs/ANALYTICS_AND_HEALTH_SCORING.md:1)
- [ROLLOUT_AND_EXPERIMENTATION.md](/Users/femiade/CoArray/docs/ROLLOUT_AND_EXPERIMENTATION.md:1)
- [GENERALIZE_BEYOND_BFN.md](/Users/femiade/CoArray/docs/GENERALIZE_BEYOND_BFN.md:1)

This doc should be used when the question is no longer:

`does this subsystem make sense on its own?`

but:

`do all of these subsystems form one coherent product flow?`

## Product Definition

The system-connection and user-flow layer is the part of the product definition that answers:

- can a founder move from intake to strong networking profile without hitting dead ends
- can an operator see what needs action and trigger the right next step
- does founder confirmation actually update matching, search, campaigns, and health scores
- do jobs, events, dashboards, and trust rules all support the same journey
- can the product be understood as one connected system instead of many adjacent tools

This is the “stitching” layer for the whole accelerator networking product.

## Core Principles

1. Every important user-visible state should have a clear upstream source.
2. Every important mutation should have a clear downstream consequence.
3. Every async recompute should close back into a user-visible or operator-visible effect where appropriate.
4. No user journey should depend on undocumented hidden steps.
5. Founder, operator, and system journeys must be connected through explicit handoffs.
6. Trust, analytics, and rollout must support the same journeys, not sit beside them.
7. “Connected” means usable end to end, not merely type-safe in code.

## Non-Goals

- This is not a replacement for lower-level subsystem RFCs.
- This is not a generic service orchestration spec for the whole company.
- This is not permission to add a new orchestration layer that duplicates controller or job logic.
- This is not a UI polish document.
- This is not a substitute for productization, rollout, or trust policy.

## The System We Need To Connect

The networking product already has or is gaining these major pieces:

1. intake and portal bootstrap
2. portfolio widget system
3. contextual AI proposal flow
4. controller-backed mutation flow
5. tenant-controller search and matching
6. operator workspace
7. background jobs and persistence
8. trust, permissions, and policy
9. analytics and health scoring
10. rollout and experimentation
11. accelerator productization beyond BFN

This document exists because all eleven can be individually good while still failing to produce one coherent user flow.

## Integration Invariants

These rules should hold across the entire system:

1. Intake creates or enriches canonical portfolio truth through the shared accelerator path.
2. Founder-visible widgets render from shared portfolio state, not local one-off contracts.
3. AI contextualization creates proposals, not silent truth mutation.
4. Founder confirmation updates canonical truth and emits auditable events.
5. Tenant-controller refresh or recompute happens after meaningful truth changes.
6. Search, matching, intro suggestions, and operator recommendations consume tenant-controller outputs.
7. Operator nudges and campaigns are backed by auditable rules and delivery/runtime state.
8. Trust and policy gates apply at read, propose, approve, mutate, discover, and notify stages.
9. Analytics can measure the major flows end to end.
10. Rollout and experimentation can enable, pause, or vary connected journeys without breaking them.

## Core End-To-End Journeys

This section defines the user flows that the whole system must support.

## Journey 1: Intake To Portal Ready

```text
founder submits intake
-> normalized intake mapping
-> portal bootstrap
-> initial portfolio truth
-> initial founder portal render
-> portal-ready notification
-> founder opens portal
```

Must be true:

- the founder gets a real founder networking interface, not an admin stub
- the initial portal reflects intake signal meaningfully
- the founder understands what the portal is for

Failure symptoms:

- intake data exists but no meaningful portal is generated
- portal-ready notification is disconnected from actual portal state
- the founder lands in an incomplete shell with no clear next step

## Journey 2: Weak Widget To Better Profile

```text
founder opens portal
-> system detects completeness/confidence/freshness gap
-> widget shows prompt in default/dropdown/drilldown posture
-> founder knows what needs improvement
```

Must be true:

- the gap is explainable
- the prompt points to the right widget
- the founder knows how to act

Failure symptoms:

- weak profiles are invisible to the founder
- internal scoring exists but is not translated into actionable prompts
- the founder sees the gap but no way to resolve it

## Journey 3: Contextualization To Confirmed Update

```text
founder adds text/document/context/update
-> contextualization agent classifies input
-> AI creates widget-scoped proposal
-> founder reviews / edits / confirms
-> controller-backed mutation applies
-> portfolio truth updates
-> latest activity and provenance update
```

Must be true:

- the founder can understand what changed
- confirmation semantics are clear
- visible truth only changes after the right review step

Failure symptoms:

- inputs disappear into the system with no review surface
- proposal review exists but confirm does not update canonical truth correctly
- truth updates but provenance/activity do not

## Journey 4: Confirmed Update To Better Discovery

```text
founder confirms proposal
-> portfolio event emitted
-> tenant index refresh requested
-> match/search recompute
-> improved search/match outputs become available
```

Must be true:

- founder effort improves downstream matching and search
- recompute is timely enough to matter
- stale tenant-controller results do not linger silently

Failure symptoms:

- founder updates profile but match/search stays stale
- tenant-controller recompute exists but is not tied to profile mutation
- the system improves truth locally but not cross-portal intelligence

## Journey 5: Search And Matching To Useful Next Step

```text
founder searches or views suggested matches
-> tenant-controller retrieves/ranks safe candidates
-> founder sees useful reasons
-> founder takes a next action or understands why no good match exists yet
```

Must be true:

- search and match use policy-safe data
- reasons are useful
- weak or zero-match states still guide the founder toward improvement

Failure symptoms:

- founder sees generic matches with no clear value
- query results ignore tenant-controller quality signals
- no-match states feel broken instead of informative

## Journey 6: Operator Sees Attention Need And Acts

```text
portfolio health / tenant-controller signals / proposal queue
-> operator workspace queue
-> operator opens founder detail
-> operator sees why attention is needed
-> operator approves proposal, sends nudge, or schedules campaign
```

Must be true:

- operator sees a coherent reason for action
- operator action flows through auditable system pathways
- queue, recommendation, and campaign surfaces connect to the same truth

Failure symptoms:

- operator sees disconnected panels with no common reasoning
- campaign targeting does not align with tenant-controller or profile health
- operator actions bypass canonical mutation or audit semantics

## Journey 7: Campaign To Meaningful Founder Response

```text
operator or rule selects campaign
-> campaign scheduled/sent
-> founder receives prompt
-> founder visits portal or updates context
-> proposal or profile update occurs
-> health and freshness improve
```

Must be true:

- campaigns are not just sent, but tied to useful founder action
- operator can see whether the campaign produced improvement
- analytics can connect the send to the response window

Failure symptoms:

- campaign delivery exists but no measurable founder response path exists
- founder responds, but that response is not tied back to campaign effect
- stale profiles remain stale after nudges with no closed-loop reporting

## Journey 8: Onboarding And Rollout Variants Stay Connected

```text
tenant or founder is assigned preset/flag/experiment variant
-> founder experiences approved variant
-> jobs/runtime use same variant logic
-> analytics measures variant outcome
-> rollout can pause or graduate variant safely
```

Must be true:

- variants do not diverge between request-time and job-time behavior
- experiments are measurable
- trust and approval rules remain the same unless intentionally changed within safe bounds

Failure symptoms:

- UI shows one experience while jobs execute another
- experiment variants cannot be analyzed cleanly
- rollout controls exist but do not actually affect runtime behavior

## Journey 9: Productization Beyond BFN

```text
tenant assigned preset
-> widget set resolved
-> intake mapping profile resolved
-> notification preset resolved
-> founder and operator experiences behave consistently
```

Must be true:

- a second accelerator tenant can run the product through shared configuration
- BFN-specific logic does not leak as hidden assumptions

Failure symptoms:

- adding a new tenant requires new branching in shell/runtime code
- tenant preset exists but major behaviors still remain BFN-only

## Connection Points That Must Exist

To support these journeys, the following handoffs must be explicit:

### A. Intake -> Portfolio truth

Owner:

- portfolio/intake/bootstrap layer

### B. Portfolio truth -> Widget render

Owner:

- shared portfolio widget/render-model layer

### C. Context submission -> Proposal object

Owner:

- contextualization/proposal layer

### D. Proposal confirm -> Canonical mutation

Owner:

- controller-backed mutation path

### E. Canonical mutation -> Tenant refresh

Owner:

- tenant-controller event and job layer

### F. Tenant refresh -> Search/match/recommendations

Owner:

- tenant-controller capability layer

### G. Health + recommendations -> Operator queue

Owner:

- operator workspace snapshot/selectors

### H. Operator campaign decision -> Delivery runtime

Owner:

- campaign/runtime and background-jobs layer

### I. User/system events -> Analytics snapshots

Owner:

- analytics and health-scoring layer

### J. Rollout config -> Surface/runtime behavior

Owner:

- rollout and experimentation layer

If any of these handoffs is implicit, undocumented, or duplicated, the system is not truly connected.

## Suggested Integration Contract Objects

```ts
type SystemJourneyCheckpoint =
  | "intake_submitted"
  | "portal_bootstrapped"
  | "portal_ready_notified"
  | "founder_opened_portal"
  | "widget_gap_detected"
  | "context_submitted"
  | "proposal_created"
  | "proposal_confirmed"
  | "tenant_index_refreshed"
  | "matches_recomputed"
  | "campaign_sent"
  | "founder_responded"
  | "profile_became_strong";

type JourneyAuditResult = {
  journeyKey: string;
  checkpointCoverage: Record<SystemJourneyCheckpoint, boolean>;
  blockers: string[];
  downstreamBreaks: string[];
};
```

These do not have to become runtime objects immediately, but they define the shape of what the integration layer needs to verify.

## Suggested Module Areas

```text
src/lib/accelerator/system-connection/
  journey-schema.ts
  journey-audits.ts
  connection-checkpoints.ts
  user-flow-selectors.ts
  integration-health.ts
```

This should stay lightweight.

Its job is to verify and expose connection quality, not to become a second business-logic engine.

## Suggested Phased Implementation

## Phase 1: Journey Inventory And Checkpoint Map

Create:

- journey list
- checkpoint definitions
- owner map for each handoff

Done when:

- the full system can be described as explicit journeys instead of only subsystems

## Phase 2: Founder Journey Connection Audit

Audit and fix:

- intake -> portal
- portal -> gap prompts
- context -> proposal
- proposal -> truth update
- truth update -> improved founder search/match

Done when:

- the founder journey is complete end to end

## Phase 3: Operator Journey Connection Audit

Audit and fix:

- health/recommendation -> operator queue
- proposal review -> mutation path
- campaign decision -> runtime delivery
- operator action -> measurable outcome

Done when:

- operator can act inside one coherent flow

## Phase 4: Async And Runtime Connection Audit

Audit and fix:

- controller events
- job triggers
- recompute flows
- snapshot refreshes
- rollout/runtime parity

Done when:

- async work actually closes the loop instead of drifting behind the product

## Phase 5: Trust, Analytics, And Rollout Connection Audit

Audit and fix:

- trust gates along the journeys
- analytics for every major checkpoint
- rollout and experiment consistency across connected flows

Done when:

- the system is not only connected, but governable and measurable

## Phase 6: Productization Connection Audit

Audit and fix:

- preset resolution across founder/operator/runtime
- widget-set, intake-profile, and notification-preset cohesion
- second-tenant feasibility

Done when:

- the connected user flow survives tenant variation

## Phase 7: End-To-End User Flow Audit

Audit:

- founder happy path
- founder weak-signal path
- founder contextualization path
- founder search/match path
- operator review path
- operator campaign path
- rollout/experiment path
- new-tenant preset path

Done when:

- the whole system behaves like one product with real user flow

## Acceptance Criteria

This program is complete when:

- every major founder and operator journey has explicit checkpoints
- all critical handoffs between subsystems are documented and connected
- founder confirmation flows improve downstream tenant intelligence
- operator actions connect to runtime execution and measurable outcomes
- trust, analytics, and rollout all support the same journeys
- the system can be described as connected user flows, not just connected code modules

## Next Step

The first implementation step should be the journey inventory and checkpoint map.

Do not start by building a dashboard or another orchestration engine.

Start by proving:

- what the journeys are
- where each handoff occurs
- and which handoffs are still broken
