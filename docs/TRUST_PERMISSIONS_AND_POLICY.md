# Trust, Permissions, And Policy

## Purpose

This document defines the trust, permissions, and policy layer for the founder networking portal system.

It locks down:

- what founders can see
- what operators can see
- what is safe for tenant-wide discovery
- what AI can propose vs what requires human review
- audit logs and revertability

This is the governance layer for the full accelerator networking system.

It should sit above the portfolio system, tenant controller, operator workspace, and background runtime without inventing a second truth model beside them.

## Relationship To Existing Docs

This document sits on top of:

- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)
- [BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md](/Users/femiade/CoArray/docs/BFN_PORTFOLIO_WIDGET_SYSTEM_RFC.md:1)
- [TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md](/Users/femiade/CoArray/docs/TENANT_CONTROLLER_PORTFOLIO_INTELLIGENCE_RFC.md:1)
- [OPERATOR_WORKSPACE.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE.md:1)
- [BACKGROUND_JOBS_AND_PERSISTENCE.md](/Users/femiade/CoArray/docs/BACKGROUND_JOBS_AND_PERSISTENCE.md:1)
- [SOURCE_POLICY_MODEL.md](/Users/femiade/CoArray/docs/SOURCE_POLICY_MODEL.md:1)
- [TRUTH_AUTHORITY_MODEL.md](/Users/femiade/CoArray/docs/TRUTH_AUTHORITY_MODEL.md:1)

It should align with existing repo enforcement seams, especially:

- portal access resolution in [src/lib/portal/access.ts](/Users/femiade/CoArray/src/lib/portal/access.ts:1)
- BFN directory access in [src/lib/accelerator/bfn/access.ts](/Users/femiade/CoArray/src/lib/accelerator/bfn/access.ts:1)
- tenant membership and roles in [src/lib/tenant/auth.ts](/Users/femiade/CoArray/src/lib/tenant/auth.ts:1)
- automation API scopes in [src/lib/automation-auth.ts](/Users/femiade/CoArray/src/lib/automation-auth.ts:1)
- source-policy evaluation in [src/lib/source-policy/runtime.ts](/Users/femiade/CoArray/src/lib/source-policy/runtime.ts:1)
- AI audit access in [src/lib/ai/audit.ts](/Users/femiade/CoArray/src/lib/ai/audit.ts:1)
- append-only audit chain behavior in [src/lib/audit/chain.ts](/Users/femiade/CoArray/src/lib/audit/chain.ts:1)

## Product Definition

The trust, permissions, and policy layer is the part of the system that answers:

- who may view a founder’s portal truth
- who may view tenant-level discovery surfaces
- which fields are safe for tenant-wide search and matching
- which AI actions are only suggestions
- which actions require founder review
- which actions require operator review
- how the system explains what changed
- how changes can be audited and, where appropriate, reverted

This is not just auth.

It is:

- access control
- field visibility
- cross-portal discovery safety
- AI action policy
- auditability
- recoverability

## Core Principles

1. Canonical truth and visibility are separate concerns.
2. A field may exist in the portfolio without being founder-visible, operator-visible, or tenant-discoverable.
3. AI may propose more than it may publish.
4. Tenant-wide discovery must consume an explicit safe projection, not raw portal state.
5. High-trust changes need reviewable provenance.
6. Important actions must be auditable across founder, operator, AI, and automation actors.
7. Revertability should be deliberate and evented, not silent mutation rollback.

## Non-Goals

- This is not a general IAM replacement.
- This is not a generic data-classification program for the whole company.
- This is not permission to let AI auto-publish arbitrary founder-facing truth.
- This is not a second portal-state system.
- This is not a substitute for source-policy review on external ingestion.

## Existing Foundations In The Repo

The repo already has several useful foundations that this program should extend rather than bypass:

### Tenant role enforcement

Current tenant roles:

- `owner`
- `admin`
- `editor`
- `viewer`

These come from [src/lib/tenant/auth.ts](/Users/femiade/CoArray/src/lib/tenant/auth.ts:1).

### Portal access modes

Current portal access modes include:

- authenticated participant access
- token-based share access
- invitation-based access

These come from [src/lib/portal/access.ts](/Users/femiade/CoArray/src/lib/portal/access.ts:1).

### Founder portal holder access

BFN directory access already distinguishes:

- tenant member access
- portal-holder access

in [src/lib/accelerator/bfn/access.ts](/Users/femiade/CoArray/src/lib/accelerator/bfn/access.ts:1).

### Source review and publication policy

The repo already models:

- source role
- trust level
- review policy
- publication scope

through [src/types/source-policy.ts](/Users/femiade/CoArray/src/types/source-policy.ts:1) and [src/lib/source-policy/runtime.ts](/Users/femiade/CoArray/src/lib/source-policy/runtime.ts:1).

### AI interaction audit access

Cross-tenant AI audit access is already blocked in [src/lib/ai/audit.ts](/Users/femiade/CoArray/src/lib/ai/audit.ts:1).

### Append-only audit chains

The repo already has an audit-chain verification model in [src/lib/audit/chain.ts](/Users/femiade/CoArray/src/lib/audit/chain.ts:1).

That means this trust program should unify and extend these primitives, not replace them.

## Governance Scope

This document covers five policy layers:

1. identity and role policy
2. surface visibility policy
3. tenant-discovery safety policy
4. AI proposal and review policy
5. audit and revert policy

## 1. Identity And Role Policy

The system should treat actor identity as more than “logged in or not.”

Suggested actor classes:

- `founder`
- `operator_owner`
- `operator_admin`
- `operator_editor`
- `operator_viewer`
- `portal_participant`
- `portal_observer`
- `automation_account`
- `ai_system`
- `platform_admin`

Important rule:

Tenant-wide accelerator operations should continue to key off the tenant membership model in [src/lib/tenant/auth.ts](/Users/femiade/CoArray/src/lib/tenant/auth.ts:1), not a parallel role table invented just for the networking product.

## 2. Surface Visibility Policy

The system needs a formal distinction between:

- canonical portfolio truth
- founder-visible truth
- operator-visible truth
- tenant-discoverable truth

Suggested visibility classes:

```ts
type WorkspaceViewerClass =
  | "founder"
  | "operator"
  | "tenant_member"
  | "automation"
  | "ai_system";

type PortfolioVisibilityClass =
  | "founder_private"
  | "founder_visible"
  | "operator_only"
  | "tenant_discoverable"
  | "tenant_discoverable_masked"
  | "audit_only";
```

### Founder-visible

A founder should see:

- the networking-facing representation of their own profile
- the widgets they can improve
- their proposal history where appropriate
- the notifications, nudges, and requested updates addressed to them

A founder should not automatically see:

- internal operator reasoning
- private audit chain internals
- raw match scoring internals beyond safe explanations
- other founders’ restricted metadata

### Operator-visible

Operators should see:

- founder profile completeness and freshness
- proposal queues
- provenance summaries
- tenant-controller recommendations
- campaign history
- explainable reasons why a founder needs attention

Operators should not automatically see:

- secrets or tokens
- unrestricted audit rows from other tenants
- data classes marked as founder-private unless their role explicitly allows it

### Tenant-discoverable

Tenant-wide discovery should only read an explicit safe projection, typically the tenant portfolio index or a derivative of it.

It should not read arbitrary raw `portal_state`, request-only UI state, or unpublished internal notes.

## 3. Tenant-Discovery Safety Policy

Tenant-wide discovery is one of the highest-risk parts of the product because it crosses founder boundaries inside one tenant.

The key question is not “can this field be stored?”

The key question is:

`is this field safe and appropriate for cross-founder search, matching, ranking, and recommendations?`

Suggested field-safety classes:

```ts
type TenantDiscoverySafety =
  | "never_discoverable"
  | "operator_only_discoverable"
  | "discoverable_after_founder_confirmation"
  | "discoverable_after_operator_approval"
  | "always_discoverable_if_present";
```

### Safe default classes

Likely good candidates for discoverability after founder confirmation:

- founder name
- startup name
- headline
- industries
- open-to intentions
- support areas
- mentor expertise
- goals
- high-level strengths

Likely operator-only or never-discoverable by default:

- direct contact details
- legal or wellbeing support fields
- accessibility accommodations
- internal operator notes
- confidence scores and review internals
- raw uploaded source content unless explicitly shared

### Important rule

Tenant-wide matching and search should use safe projection fields only.

This means the tenant portfolio index should carry explicit field-source and field-safety semantics, not just convenient normalized strings.

## 4. AI Proposal And Review Policy

AI should be a proposal engine, not an autonomous publisher of founder truth.

Suggested AI action classes:

```ts
type AiActionClass =
  | "summarize"
  | "extract"
  | "propose_widget_update"
  | "propose_match"
  | "propose_campaign_segment"
  | "propose_operator_insight"
  | "publish_founder_visible_copy"
  | "change_discoverability"
  | "send_founder_notification";

type ApprovalRequirement =
  | "no_human_review"
  | "founder_review_required"
  | "operator_review_required"
  | "founder_or_operator_review_required"
  | "dual_review_required"
  | "forbidden";
```

### AI may do without human review

Safe first-pass candidates:

- summarize non-sensitive internal projections for operator-only views
- propose match edges
- propose cohort insights
- propose campaign segments
- extract non-publishing signals into proposal state

### AI should require founder review

Examples:

- changes to founder-facing widget copy
- changes to founder-visible networking claims
- changes that materially alter how the founder presents themselves

### AI should require operator review

Examples:

- bulk campaigns
- discoverability changes affecting many founders
- tenant-wide recommendation publication
- operator-visible risk or escalation annotations

### AI should require dual review or be forbidden

Examples:

- changing privacy or discoverability from restricted to open
- publishing sensitive fields into tenant-wide discovery
- sending high-impact outbound communications without configured operator policy
- silently mutating canonical truth from low-trust source ingestion

## 5. Audit And Revert Policy

The system must make important state changes explainable later.

There are two different needs here:

### Auditability

We must be able to answer:

- who triggered a change
- what changed
- why it changed
- what source or proposal supported it
- whether it was reviewed
- which tenant and portal were affected

### Revertability

We must be able to answer:

- can this change be undone safely
- what is the scope of the revert
- is the revert itself logged
- does revert restore canonical truth, projection state, or only a surface-specific output

Suggested policy:

- all meaningful founder-truth mutations should emit auditable events
- all proposal approvals and rejections should be auditable
- all tenant-controller write-capable actions should be proposal- or event-based
- revert should be modeled as a new controlled event, not hidden history rewriting

## Suggested Core Types

```ts
type TrustPolicyFieldRule = {
  fieldKey: string;
  visibility: PortfolioVisibilityClass;
  tenantDiscoverySafety: TenantDiscoverySafety;
  aiApprovalRequirement: ApprovalRequirement;
  containsSensitiveData: boolean;
  revertClass: "replayable" | "approval_required" | "non_revertable";
};

type TrustPolicyActorPermission = {
  actorClass: WorkspaceViewerClass;
  canViewVisibility: PortfolioVisibilityClass[];
  canApproveAiActions: AiActionClass[];
  canSendCampaigns: boolean;
  canChangeDiscoverability: boolean;
  canRevertFounderTruth: boolean;
  canViewAuditTrail: boolean;
};

type AuditTrailRecord = {
  id: string;
  tenantId: string;
  portalId?: string | null;
  actorType: "founder" | "operator" | "automation" | "ai" | "system";
  actorId?: string | null;
  action: string;
  summary: string;
  targetType: "widget" | "proposal" | "campaign" | "tenant_index" | "match_edge" | "policy";
  targetId?: string | null;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  occurredAt: string;
  revertible: boolean;
  revertPolicy: "self_service" | "operator_only" | "not_allowed";
};
```

These should not replace existing audit rows immediately.

They define the shape of the policy layer that should bridge:

- portfolio event history
- AI interaction audit
- tenant-controller events
- campaign events
- durable proposal lifecycle

## Product Surfaces That Must Enforce Policy

### Founder portal

Must enforce:

- founder-visible only fields
- founder review on AI widget-copy proposals
- safe match explanations
- limited visibility into other founders

### Tenant search and match

Must enforce:

- discoverable-only fields
- masked fields where required
- no use of restricted internal notes in founder-facing discovery

### Operator workspace

Must enforce:

- role-sensitive access
- proposal approval rights
- campaign send permissions
- audit viewing rights
- discoverability-change approval rights

### Background jobs and persistence

Must enforce:

- tenant-scoped writes
- auditable job-triggered changes
- replay-safe proposal persistence
- no secret bypass of approval requirements

## Suggested Phased Implementation

## Phase 1: Policy Inventory And Classification

Create the canonical matrix for:

- actor classes
- surface visibility
- tenant-discovery safety
- AI approval requirements
- revert classes

Done when:

- every important founder portfolio field has a policy classification
- every actor class has explicit visibility and approval boundaries

## Phase 2: Safe Projection Enforcement

Add explicit safe-field filtering for:

- tenant portfolio index
- founder-facing match/search
- operator-facing views with role-aware expansion

Done when:

- tenant discovery reads a safe projection contract instead of implicit assumptions

## Phase 3: AI Approval Policy Enforcement

Wire action classes and approval requirements through:

- contextualization proposal flows
- operator recommendation flows
- campaign generation flows

Done when:

- AI cannot silently publish or broaden discoverability outside policy

## Phase 4: Audit And Revert Model

Unify policy-relevant event logging across:

- portfolio updates
- proposal lifecycle
- tenant-controller actions
- campaign sends
- discoverability changes

Done when:

- important actions are queryable and revert policy is explicit

## Phase 5: Surface Enforcement

Apply policy consistently in:

- founder portal
- operator workspace
- tenant-controller outputs
- background jobs

Done when:

- the product enforces policy at read, propose, approve, and mutate stages

## Engineering Boundaries

Preferred ownership:

- `portfolio/` owns field-level provenance and per-portal truth
- `tenant-controller/` owns cross-portal projections and proposal outputs
- operator workspace owns internal review UX
- background jobs own durable recomputation and replay safety
- trust/policy layer owns classification and enforcement contracts across them

This should likely introduce explicit policy modules rather than scattering booleans through components.

Suggested module area:

```text
src/lib/accelerator/trust-policy/
  schema.ts
  field-policy.ts
  actor-policy.ts
  discovery-policy.ts
  ai-approval-policy.ts
  audit-policy.ts
  selectors.ts
```

## Acceptance Criteria

This program is complete when:

- founder-visible, operator-visible, and tenant-discoverable data are explicitly separated
- the tenant portfolio index uses a safe discovery policy, not implicit raw-field access
- AI action classes have explicit approval requirements
- sensitive or broadened discoverability changes require appropriate review
- auditability is consistent across founder, operator, AI, automation, and system actions
- revertability is explicit and evented where supported
- the same policy model can be enforced by founder portal, operator workspace, tenant-controller, and jobs

## Open Questions

- Which founder fields need explicit opt-in before tenant discoverability?
- Should direct contact methods ever be founder-discoverable, or only intro-mediated?
- Which operator roles can approve discoverability changes?
- Which revert actions should be self-service vs operator-only?
- Should proposal visibility differ between founder-authored and AI-authored changes?

## Next Step

The next implementation step should be a dedicated policy inventory and enforcement pass, not ad hoc conditionals inside UI components.

That means producing:

- a field classification matrix
- an actor permission matrix
- an AI approval matrix
- an audit/revert contract
- and then wiring those rules into portfolio, tenant-controller, operator workspace, and background jobs in that order
