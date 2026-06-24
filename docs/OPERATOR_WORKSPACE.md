# Operator Workspace

## Purpose

This document defines the accelerator-side operator workspace for the founder networking portal system.

It is the internal surface where operators:

- review founder update proposals
- approve or trigger nudges
- send founder campaigns
- detect sparse or stale profiles
- understand why a founder needs attention
- act on tenant-controller recommendations without bypassing system truth

This should become the main internal workspace for managing founder network quality, not a loose collection of routes and consoles.

## Relationship To Existing Docs

This doc sits on top of:

- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)
- [BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md](/Users/femiade/CoArray/docs/BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md:1)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](/Users/femiade/CoArray/docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md:1)

This workspace should read from the same portfolio truth and tenant-controller outputs those docs define.

## Product Definition

The operator workspace is the internal control surface for the founder networking system.

It is where the team answers:

- Which founders need profile work right now?
- Why are they weak, stale, or blocked?
- Which AI proposals need review?
- Which founders should receive nudges or update requests?
- Which founder-to-founder matches are high-value?
- Which campaigns should be sent now?
- What changed recently across the cohort?

## Core Jobs To Be Done

### Job 1: Review and approve profile improvements

Operators need to review AI or founder-submitted changes before higher-trust actions are taken.

### Job 2: See who needs attention

Operators need a clear queue of sparse, stale, incomplete, or strategically important founder profiles.

### Job 3: Send the right outreach

Operators need to send targeted nudges, refresh campaigns, and portal-ready notices without leaving the system or inventing ad hoc targeting rules.

### Job 4: Understand why action is needed

Operators need grounded explanations:

- widget gaps
- stale signals
- missing networking intent
- weak matchability
- important new context waiting for review

### Job 5: Coordinate tenant-wide intelligence

Operators need cohort-level visibility into matching opportunities, sparse profiles, and support clusters.

## Non-Goals

- This is not a generic CRM replacement.
- This is not a free-form admin dashboard with no truth model.
- This is not a place for direct arbitrary mutation of founder truth.
- This is not a place where tenant intelligence gets recomputed in the UI.

## Workspace Principles

1. The workspace reads the same canonical truth as the founder portal.
2. The workspace consumes tenant-controller outputs instead of inventing new cross-portal logic.
3. Operator actions are explicit, auditable, and evented.
4. Review flows should explain why an action is needed.
5. The UI should prioritize queue clarity and actionability over visual flourish.

## Primary Surfaces

## Surface 1: Cohort Attention Queue

Purpose:

- show which founder records need operator action first

Each row should answer:

- who is the founder
- what startup is this
- what is the main attention reason
- how severe is it
- what action is recommended
- when was the profile last updated

Suggested row states:

- `healthy`
- `sparse_profile`
- `stale_profile`
- `proposal_review_needed`
- `campaign_target`
- `match_opportunity`
- `blocked`

Sort priority should be driven by:

- severity
- freshness
- recommendation priority
- cohort strategic importance

## Surface 2: Founder Record Workspace

Purpose:

- show one founder in detail for operator review

This is the operator-side detail view for one founder record.

It should include:

- core founder identity and startup summary
- current widget completeness / freshness summary
- latest activity and provenance highlights
- recommended actions
- active or pending proposals
- current tenant-controller insights
- recent campaigns or nudges sent

This is where the operator understands:

- what the founder profile currently says
- what is weak
- what changed recently
- what the system recommends next

## Surface 3: Proposal Review Panel

Purpose:

- review AI contextualization outputs or important founder updates

The panel should show:

- proposal summary
- affected widget(s)
- proposed changes
- before / after comparison when useful
- source submission or source document context
- provenance implications

Operator actions:

- approve
- reject
- edit then approve
- defer

Important:

Operator approval should not bypass canonical mutation semantics. It should flow through controller-backed proposal and confirm events.

## Surface 4: Campaign Studio

Purpose:

- send or schedule founder outreach from one audited surface

This likely grows from the current campaign console.

Existing seed paths:

- [src/app/dashboard/accelerator/campaigns/page.tsx](/Users/femiade/CoArray/src/app/dashboard/accelerator/campaigns/page.tsx:1)
- [src/components/dashboard/accelerator/campaigns/AcceleratorCampaignConsole.tsx](/Users/femiade/CoArray/src/components/dashboard/accelerator/campaigns/AcceleratorCampaignConsole.tsx:1)
- [src/lib/accelerator/notifications/build-founder-campaign-console-data.ts](/Users/femiade/CoArray/src/lib/accelerator/notifications/build-founder-campaign-console-data.ts:1)

The final workspace should support:

- portal-ready notifications
- sparse-profile nudges
- context refresh requests
- bulk update requests

Campaign controls:

- purpose
- audience
- target segment preview
- copy preview
- send now / schedule
- audit trail

## Surface 5: Recommendation and Match Panel

Purpose:

- show cross-portal opportunities generated by tenant-controller capabilities

Examples:

- strong founder-to-founder introductions
- support cluster opportunities
- founders with low discoverability due to missing fields
- high-value profiles that need review before matching

The panel should answer:

- what the system recommends
- why
- which founders are involved
- what the operator can do next

## Surface 6: Activity and Audit Feed

Purpose:

- keep operator trust high by showing recent system and human actions

Feed entries should include:

- proposal created
- proposal approved
- campaign sent
- founder updated widget
- AI enrichment confirmed
- sparse-profile nudge sent
- tenant match refresh completed

## Screen and State Model

## State A: Queue View

Operator sees:

- cohort attention queue
- filters
- segment tabs
- action summaries

Primary actions:

- open founder record
- select campaign segment
- review pending proposals

## State B: Founder Detail View

Operator sees:

- founder record summary
- widget health
- latest activity
- current proposals
- recommended next actions

Primary actions:

- open proposal review
- send founder-specific nudge
- queue context refresh request
- inspect matching rationale

## State C: Proposal Review State

Operator sees:

- proposal diff
- source context
- widget target
- approve / reject / edit

Primary actions:

- approve via controller event
- reject with reason
- defer

## State D: Campaign Composition State

Operator sees:

- campaign purpose
- audience
- target preview
- copy editor
- send/schedule controls

Primary actions:

- create campaign
- schedule campaign
- send campaign

## State E: Insight and Segment State

Operator sees:

- sparse-profile segment
- stale-profile segment
- high-match-opportunity segment
- support-cluster segment

Primary actions:

- open founder list
- trigger campaign
- inspect recommendation logic

## Key Questions The Workspace Must Always Answer

For every founder:

- Why does this founder need attention?
- What action does the system recommend?
- What evidence supports that recommendation?
- What changed recently?
- What can the operator do right now?

For the tenant:

- Which profiles are too weak to match well?
- Which founders need networking-intent refresh?
- Which proposals are blocking quality?
- Which campaigns should go out next?

## Canonical Data Inputs

The operator workspace should read from:

### Per-portal truth

- portfolio widget state
- portfolio provenance
- latest activity
- confirmed founder-facing truth

### Tenant-wide truth

- tenant portfolio index
- tenant match edges
- cohort insights
- controller recommendations

### Notification / campaign state

- campaign drafts
- sent campaigns
- target resolution outputs

## Canonical Data Outputs

The operator workspace should emit:

- proposal approval events
- proposal rejection events
- campaign create / schedule / send events
- founder-specific nudge requests
- tenant index refresh requests
- recommendation acknowledgement or dismissal events

## Suggested Domain Shapes

```ts
type OperatorAttentionReasonKind =
  | "sparse_profile"
  | "stale_profile"
  | "proposal_review_needed"
  | "missing_networking_intent"
  | "high_value_match_opportunity"
  | "founder_requested_help"
  | "campaign_followup_needed";

type OperatorAttentionReason = {
  kind: OperatorAttentionReasonKind;
  severity: "low" | "medium" | "high";
  summary: string;
  relatedWidgetId?: string | null;
  relatedPortalIds?: string[];
  detectedAt: string | null;
};

type OperatorWorkspaceRecord = {
  portalId: string;
  portalSlug: string;
  founderName: string | null;
  startupName: string;
  founderEmail: string | null;
  status: "healthy" | "needs_attention" | "in_review" | "blocked";
  lastActivityAt: string | null;
  readinessScore: number | null;
  attentionReasons: readonly OperatorAttentionReason[];
};

type OperatorReviewTask = {
  id: string;
  portalId: string;
  type: "proposal_review" | "nudge_review" | "campaign_review" | "match_review";
  title: string;
  summary: string;
  priority: "low" | "medium" | "high";
  createdAt: string | null;
};

type OperatorWorkspaceSnapshot = {
  tenantId: string;
  tenantName: string;
  records: readonly OperatorWorkspaceRecord[];
  reviewTasks: readonly OperatorReviewTask[];
  recommendations: readonly TenantControllerRecommendation[];
  insights: readonly TenantControllerInsight[];
};
```

## Required Events

- `OPERATOR_WORKSPACE_VIEWED`
- `OPERATOR_FOUNDER_RECORD_OPENED`
- `OPERATOR_PROPOSAL_APPROVED`
- `OPERATOR_PROPOSAL_REJECTED`
- `OPERATOR_PROPOSAL_EDITED`
- `OPERATOR_NUDGE_REQUESTED`
- `OPERATOR_CAMPAIGN_CREATED`
- `OPERATOR_CAMPAIGN_SCHEDULED`
- `OPERATOR_CAMPAIGN_SENT`
- `OPERATOR_RECOMMENDATION_ACKNOWLEDGED`
- `OPERATOR_RECOMMENDATION_DISMISSED`

These should map onto controller and notification events rather than inventing isolated side effects.

## Engineering Architecture

## Layering

### Workspace inputs

- `portfolio/` for per-portal truth
- `tenant-controller/` for cross-portal intelligence
- notification/campaign modules for operator actions

### Workspace itself

The workspace should be a composition and decision surface.

It should not:

- normalize cross-portal founder data itself
- recompute tenant matches in the UI
- directly mutate portal truth in component code

### Workspace actions

Actions should flow through:

- controller events
- notification/campaign APIs
- tenant-controller proposal/event pathways

## UI Composition Recommendation

Suggested high-level layout:

```text
left rail   = cohort queue and filters
main panel  = founder detail workspace
right rail  = proposals / recommendations / activity
top bar     = search, segment, campaign shortcuts
bottom tray = campaign composer or action drawer when needed
```

## Suggested Repo Targets

Potential implementation home:

- `src/app/dashboard/accelerator/operator-workspace/page.tsx`
- `src/components/dashboard/accelerator/operator-workspace/*`
- `src/lib/accelerator/operator-workspace/*`

The current campaign console should likely become one section of the larger workspace, not the final product by itself.

## MVP Scope

### MVP 1

- cohort attention queue
- founder detail view
- sparse/stale attention reasons
- proposal review panel
- campaign studio integration

### MVP 2

- recommendation panel
- match rationale review
- richer segmenting
- campaign history and audit feed

### MVP 3

- operator-configurable automation rules
- saved views
- team assignment / review workflow

## Acceptance Criteria

- operators can see which founders need attention and why
- operators can review proposals from one dedicated surface
- operators can send founder campaigns from the same workspace
- sparse and stale profiles are visible as explicit states
- recommendations are grounded in tenant-controller outputs
- workspace actions are auditable and event-backed
- no direct truth mutation bypass exists in UI code

## Next Implementation Step

The next engineering step after this doc should be:

1. build `OperatorWorkspaceSnapshot` and selectors
2. create the workspace shell and queue/detail composition
3. fold the current founder campaign console into the workspace
4. wire proposal review and recommendation actions through controller-backed events
