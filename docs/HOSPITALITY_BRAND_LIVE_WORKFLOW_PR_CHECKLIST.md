# The Hospitality Brand Live Workflow Strict PR Checklist

Status: Active  
Audience: Tech lead, senior reviewer, junior implementer  
Last Updated: 2026-04-28

Related docs:
- [HOSPITALITY_BRAND_LIVE_WORKFLOW_PLAN.md](./HOSPITALITY_BRAND_LIVE_WORKFLOW_PLAN.md) — source-of-truth operating frame
- [HOSPITALITY_PHASE_A_INFRASTRUCTURE_FLOOR_PLAN.md](./HOSPITALITY_PHASE_A_INFRASTRUCTURE_FLOOR_PLAN.md) — mandatory live-floor prerequisites
- [HOSPITALITY_FIFE_DEMO_UI_CHECKLIST.md](./HOSPITALITY_FIFE_DEMO_UI_CHECKLIST.md) — historical Fife path and UI constraints
- [HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md](./HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md) — master strict-PR style reference
- [THB_DISCOVERY_SUMMARY_AND_STRATEGY.md](./THB_DISCOVERY_SUMMARY_AND_STRATEGY.md) — business workflow and sequencing logic

## Purpose

This document turns the THB live-workflow plan into a strict merge sequence.

The unit of execution is not a product version. The unit of execution is a live workflow step for Santiago operating The Hospitality Brand.

Every PR below has:

- one architectural goal
- one workflow stage unblocked
- one allowed file set
- one banned file set
- real acceptance gates
- explicit reject conditions
- test requirements

If a PR needs to touch files outside its allowed set, update this checklist first and get senior sign-off before implementation continues.

## Imported Prerequisites

These are the imported floor requirements for the THB live workflow.

For this checklist, imported prerequisites are split into two groups:

- **Hard floor gates** — required before any THB live-workflow PR touching real traffic may open
- **Conditional sidecar gates** — required only when the PR uses that capability

### Imported Prerequisite Status

As of 2026-04-27, the imported live floor is treated as **satisfied on `main`** based on the first-customer checklist and current infrastructure sequencing docs.

That means `PR L1` through `PR L8.5`, and then `PR L9`, may be opened **only so long as these imported gates remain healthy**.

If any imported gate regresses:

- stop opening new THB live-workflow PRs that depend on it
- restore the imported floor first
- then resume the live-workflow sequence

### Hard Floor Gates

These are hard prerequisites for any PR in this checklist that touches live traffic:

- `PR 12` — CI/CD pipeline
- `PR 13` — observability foundation
- `PR 14` — test suite + typecheck stabilization
- `PR 15` — webhook security + rate limiting
- `PR 25` — job queue foundation
- `PR 44` — audit log immutability
- `PR 48` — WAF / edge posture

### Conditional Sidecar Gates

These are not universal gates for every live-workflow PR, but they become mandatory as soon as a PR uses the relevant capability:

- `PR 41` — AI safety + cost controls
  Required for:
  - any AI-generated owner-facing output
  - any AI-assisted qualification or extraction step
  - any assistant, summarization, or model-mediated workflow action in the THB live path

### Imported Dependency Map

Use this dependency map when sequencing `PR L1` through `PR L8.5`, and then `PR L9`:

| Imported PR | Why it matters for THB live workflow | Required by |
|---|---|---|
| `PR 12` | Real merge gates prevent live-workflow regressions from slipping through | `L1-L8.5`, `L9` |
| `PR 13` | Real route/worker visibility for live owner issues | `L1-L8.5`, `L9` |
| `PR 14` | Enforced tests/typecheck make the live floor trustworthy, not ceremonial | `L1-L8.5`, `L9` |
| `PR 15` | Public intake, upload, signature, webhook, and owner endpoints need verified/authenticated traffic boundaries | `L1`, `L3`, `L6`, `L8`, `L9` |
| `PR 25` | Async uploads, document generation, webhook follow-up, notification fan-out, and proposal-intelligence re-runs need a durable queue | `L3`, `L5`, `L6`, `L8`, `L8.5`, `L9` |
| `PR 41` | Any model-driven live workflow must stay inside one audited AI boundary | conditional: any AI-touched `L*` PR |
| `PR 44` | Stage changes, agreement actions, onboarding progression, AI suggestions, and operator overrides need immutable audit truth | `L4`, `L5`, `L6`, `L7`, `L8`, `L8.5`, `L9` |
| `PR 48` | THB public traffic must go through the hardened edge posture | `L1`, `L3`, `L6`, `L8`, `L9` |

### Imported Exit Criteria

Treat the imported floor as complete only when all of the following remain true:

- CI status checks are real required gates on `main`
- tests, typecheck, lint, and migration dry-run are enforced, not advisory
- unhandled route and worker failures reach observability quickly
- public endpoints used by THB live workflow reject unsigned/replayed or abusive traffic
- async work used by THB live workflow runs through a durable queue with retry visibility
- audit tables remain append-only for the workflow mutations that matter
- public traffic for THB live paths is forced through the edge/WAF posture
- any live AI usage flows through the centralized audited AI client

### Imported Source Of Truth

- [HOSPITALITY_PHASE_A_INFRASTRUCTURE_FLOOR_PLAN.md](./HOSPITALITY_PHASE_A_INFRASTRUCTURE_FLOOR_PLAN.md)
- [HOSPITALITY_SANTIAGO_V1_CHECKLIST.md](./HOSPITALITY_SANTIAGO_V1_CHECKLIST.md)

### Ready-To-Execute Rule

This checklist is ready to execute now because the imported floor is treated as satisfied.

Practical rule:

- you may open `PR L1` immediately
- you may open later `L*` PRs only when their imported dependencies above are already satisfied and still healthy
- you may not bypass an imported gate by substituting a mock path, seeded data, or fake button

## Global Rules

These apply to every PR:

1. The target is THB's live owner workflow, not a feature-complete hospitality product.
2. No live feature may render seeded or inferred fake customer content.
3. No live feature may expose a mock button, no-op CTA, or placeholder mutation.
4. If a live button exists, it must perform a real action, open a real next step, or show a truthful blocked state.
5. Temporary admin tools are allowed only if they are not presented as customer-facing workflow.
6. `CorporateBlockTree` stays the client workspace renderer unless a checklist PR explicitly authorizes widening that boundary.
7. `OperatorWorkspace` must read and mutate real engagement state, not service-role-only harness logic as the long-term operating path.
8. No live workflow may reuse `PrototypeRegistry*` builders, simulation helpers, or demo-only shortcuts.
9. If a PR makes the workflow look more complete than it actually is, it fails review.

## Review Contract

Every PR description must include:

1. `Goal`
2. `Workflow stage unblocked`
3. `Allowed files touched`
4. `Banned files intentionally not touched`
5. `Live source of truth used`
6. `Blocked states surfaced truthfully`
7. `What was explicitly deferred to avoid fake completeness`

If that section is missing, the PR is incomplete.

## Critical Path Graph

```
IMPORTED LIVE FLOOR ──────────────────────────────────────────────────────

   PR 12 -> PR 13 -> PR 14 -> PR 25
               ├────> PR 15
               ├────> PR 44
               └────> PR 48


THB LIVE OWNER WORKFLOW ─────────────────────────────────────────────────

   PR L1 -> PR L2 -> PR L3 -> PR L4 -> PR L5 -> PR L6 -> PR L7 -> PR L8 -> PR L8.5
              │       │       │       │       │       │       │
              │       │       │       │       │       │       ├-> owner continuity
              │       │       │       │       │       │       └-> proposal-intelligence control loop
              │       │       │       │       │       └---------- onboarding handoff
              │       │       │       │       └------------------ agreement send + e-sign
              │       │       │       ├-------------------------- proposal package truth
              │       │       │       └-------------------------- qualification gate truth
              │       │       └---------------------------------- operator qualification path
              │       └------------------------------------------ evidence upload truth
              └-------------------------------------------------- bootstrap operator visibility


LIVE READINESS GATE ─────────────────────────────────────────────────────

   PR L8.5 -> PR L9
```

## Success Bar

This checklist is complete only when all of the following are true:

1. A real THB owner inquiry can become a real engagement through the intake flow.
2. Santiago can review and move that owner through qualification from the operator workspace.
3. The owner can receive a real proposal and a real agreement through the same workflow.
4. Signature and onboarding state are real, visible, and auditable.
5. Owner-facing continuity exists after signature.
6. Proposal-stage intelligence is sourced, persisted, configurable, and overrideable from one real packet/ledger path.
7. No mock data or mock buttons remain in the THB live workflow.

---

## PR L1: THB Owner Intake To Real Engagement

### Goal

Make THB owner intake create a real engagement, real portal, and truthful next-step state.

### Workflow Stage Unblocked

`inquiry -> engagement`

### Allowed Existing Files

- [src/app/intake/owner/page.tsx](../src/app/intake/owner/page.tsx)
- [src/app/[tenantSlug]/owner-intake/page.tsx](../src/app/%5BtenantSlug%5D/owner-intake/page.tsx)
- [src/app/api/intake/owner/route.ts](../src/app/api/intake/owner/route.ts)
- [src/lib/hospitality/create-portal.ts](../src/lib/hospitality/create-portal.ts)
- [src/lib/hospitality/tally.ts](../src/lib/hospitality/tally.ts)

### Allowed New Files

- `src/lib/hospitality/live-workflow/intake/*`
- `tests/api/thb-owner-intake-live.route.test.ts`

### Banned Files

- [src/components/dashboard/hospitality/OperatorWorkspace.tsx](../src/components/dashboard/hospitality/OperatorWorkspace.tsx)
- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)

### Deliverables

- THB owner intake submits to a real engagement-creation path
- tenant resolution is explicit and truthful
- failure modes return clear blocked states
- no seeded success shell after submit

### Acceptance Criteria

- submit creates a real engagement row and a real portal path
- if fleet binding or tenant resolution fails, the UI shows a truthful blocked reason
- no live CTA in the intake flow is a dead end

### Reject If

- the PR leaves a success screen that is not backed by a real engagement
- the PR silently falls back to seeded demo data
- the PR adds placeholder submit actions

### Required Tests

- API test for successful THB owner intake
- API test for blocked intake when tenant/fleet resolution is unavailable
- route test proving intake never renders a fake success state

---

## PR L2: THB Bootstrap Admin Path And Operator Visibility

### Goal

Give Santiago a real bootstrap path for owner-fleet setup, real roster import, and real operator visibility without pretending the system is self-serve where it is not.

### Workflow Stage Unblocked

`engagement -> operator can see it and act on it`

### Allowed Existing Files

- [src/app/dashboard/fleet/page.tsx](../src/app/dashboard/fleet/page.tsx)
- [src/app/dashboard/fleet/[audience]/page.tsx](../src/app/dashboard/fleet/%5Baudience%5D/page.tsx)
- [src/app/api/tenant/fleets/route.ts](../src/app/api/tenant/fleets/route.ts)
- [src/app/api/tenant/fleets/[fleetId]/route.ts](../src/app/api/tenant/fleets/%5BfleetId%5D/route.ts)
- [src/lib/hospitality/fleet-workspace/page-data.ts](../src/lib/hospitality/fleet-workspace/page-data.ts)
- [src/lib/hospitality/fleet-workspace/selectors.ts](../src/lib/hospitality/fleet-workspace/selectors.ts)

### Allowed New Files

- `src/lib/hospitality/live-workflow/bootstrap/*`
- `scripts/thb-import-*`
- `tests/api/thb-bootstrap-live.route.test.ts`

### Banned Files

- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx)
- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)

### Deliverables

- thin admin path for THB fleet bootstrap if required
- truthful manual import path for Santiago's existing roster
- operator roster shows real engagements, not demo fixtures

### Acceptance Criteria

- Santiago can reach a real owner audience roster in the dashboard
- a manually imported or newly created engagement is visible there without engineering-only DB edits
- bootstrap tooling is clearly internal, not presented as customer workflow

### Reject If

- the PR hides manual work behind fake self-serve language
- the PR seeds fake owner records into live roster views
- the PR makes operator visibility depend on local fixtures

### Required Tests

- route test for owner audience roster with real seed shape
- API test for internal fleet bootstrap path
- regression test proving roster rows are built from persisted records

---

## PR L3: Real Evidence Uploads And Retrieval

### Goal

Replace metadata-only owner upload semantics with real stored evidence usable by Santiago.

### Workflow Stage Unblocked

`owner inquiry -> supporting evidence`

### Allowed Existing Files

- [src/app/api/portal/owner/upload/route.ts](../src/app/api/portal/owner/upload/route.ts)
- [src/app/api/portal/[slug]/upload/route.ts](../src/app/api/portal/%5Bslug%5D/upload/route.ts)
- [src/components/dashboard/hospitality/operator-workspace/OperatorWorkspaceView.tsx](../src/components/dashboard/hospitality/operator-workspace/OperatorWorkspaceView.tsx)
- [src/lib/hospitality/operator-workspace/selectors.ts](../src/lib/hospitality/operator-workspace/selectors.ts)

### Allowed New Files

- `src/lib/hospitality/uploads/*`
- `supabase/migrations/*_thb_live_uploads.sql`
- `tests/api/thb-owner-upload-live.route.test.ts`

### Banned Files

- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)
- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)

### Deliverables

- file bytes persisted through a real storage path
- retrieval path for operator review
- owner upload state tied to real evidence records
- no fake upload-complete UI

### Acceptance Criteria

- upload creates a real evidence record and a retrievable asset reference
- operator workspace can see real uploaded evidence
- duplicate or failed uploads surface truthful status

### Reject If

- the PR still treats filename/size metadata as the live evidence path
- upload buttons report success without persisted evidence
- evidence preview is mocked from local UI state

### Required Tests

- API test for upload success with stored asset reference
- API test for rejected invalid upload
- operator selector test proving evidence list comes from persisted records

---

## PR L4: Operator Qualification And Stage Truth

### Goal

Make operator qualification a real workspace path with real stage mutation and audit-backed reasoning.

### Workflow Stage Unblocked

`evidence -> qualification`

### Allowed Existing Files

- [src/app/dashboard/portal-preview/[engagementId]/page.tsx](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx)
- [src/components/dashboard/hospitality/OperatorWorkspace.tsx](../src/components/dashboard/hospitality/OperatorWorkspace.tsx)
- [src/components/dashboard/hospitality/operator-workspace/OperatorWorkspaceView.tsx](../src/components/dashboard/hospitality/operator-workspace/OperatorWorkspaceView.tsx)
- [src/lib/hospitality/operator-workspace/actions.ts](../src/lib/hospitality/operator-workspace/actions.ts)
- [src/lib/hospitality/operator-workspace/selectors.ts](../src/lib/hospitality/operator-workspace/selectors.ts)
- [src/app/api/engagements/[id]/phase/route.ts](../src/app/api/engagements/%5Bid%5D/phase/route.ts)

### Allowed New Files

- `src/lib/hospitality/live-workflow/qualification/*`
- `tests/unit/thb-qualification-live.test.ts`

### Banned Files

- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)
- [src/components/dashboard/panels/SlideOverPanel.tsx](../src/components/dashboard/panels/SlideOverPanel.tsx)

### Deliverables

- operator workspace shows real intake, evidence, and qualification actions
- stage mutation uses real engagement truth
- blocked states are explicit when requirements are missing

### Acceptance Criteria

- operator can qualify or defer through real workspace actions
- owner-facing stage state updates from real engagement truth
- action controls never act like local-only toggles

### Reject If

- the PR leaves service-role harness actions as the long-term operator path
- buttons change labels in the UI without mutating real stage state
- the owner cannot see the resulting stage truth

### Required Tests

- unit tests for operator qualification selectors/actions
- route test for operator mode on portal preview
- API test for stage mutation with audit presence

---

## PR L5: Proposal Package Truth

### Goal

Make proposal generation and delivery real, persisted, and visible to both Santiago and the owner.

### Workflow Stage Unblocked

`qualification -> proposal`

### Allowed Existing Files

- [src/app/api/documents/generate/route.ts](../src/app/api/documents/generate/route.ts)
- [src/app/api/engagements/[id]/document-runs/route.ts](../src/app/api/engagements/%5Bid%5D/document-runs/route.ts)
- [src/app/api/engagements/[id]/document-runs/[runId]/route.ts](../src/app/api/engagements/%5Bid%5D/document-runs/%5BrunId%5D/route.ts)
- [src/lib/documents/generator.ts](../src/lib/documents/generator.ts)
- [src/lib/documents/storage.ts](../src/lib/documents/storage.ts)
- [src/lib/hospitality/documents/public-packages.ts](../src/lib/hospitality/documents/public-packages.ts)

### Allowed New Files

- `src/lib/hospitality/live-workflow/proposals/*`
- `tests/api/thb-proposal-live.route.test.ts`

### Banned Files

- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)
- [src/components/dashboard/panels/SlideOverPanel.tsx](../src/components/dashboard/panels/SlideOverPanel.tsx)

### Deliverables

- real proposal package generation
- persisted package visibility in operator and owner paths
- no mock "generated" states

### Acceptance Criteria

- proposal generation creates a real persisted document/package record
- operator workspace shows the real package state
- owner portal can read the real package state when published for them

### Reject If

- the PR leaves fake generated-package UI in the live path
- proposal actions mutate only client state
- proposal visibility is decoupled from real document truth

### Required Tests

- API test for proposal generation
- unit tests for published package normalization
- operator/owner rendering regression for real package states

---

## PR L6: Agreement Send, Approval, And E-Sign

### Goal

Make the agreement path real from send through signature state, without mock sign buttons or fake status pills.

### Workflow Stage Unblocked

`proposal -> agreement -> signature`

### Allowed Existing Files

- [src/app/api/esign/envelopes/route.ts](../src/app/api/esign/envelopes/route.ts)
- [src/app/api/esign/webhook/route.ts](../src/app/api/esign/webhook/route.ts)
- [src/app/api/portal/[slug]/signature/route.ts](../src/app/api/portal/%5Bslug%5D/signature/route.ts)
- [src/lib/esign/envelopes.ts](../src/lib/esign/envelopes.ts)
- [src/lib/esign/providers/dropbox-sign.ts](../src/lib/esign/providers/dropbox-sign.ts)
- [src/lib/esign/providers/static-esign.ts](../src/lib/esign/providers/static-esign.ts)
- [src/lib/hospitality/services/customer-action-state.ts](../src/lib/hospitality/services/customer-action-state.ts)

### Allowed New Files

- `src/lib/hospitality/live-workflow/agreements/*`
- `tests/api/thb-agreement-live.route.test.ts`

### Banned Files

- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)
- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)

### Deliverables

- real send/approve/sign agreement path
- real signature status states
- truthful owner action surface for signature

### Acceptance Criteria

- agreement send triggers a real envelope path or a truthful blocked state
- signed/viewed/sent statuses come from real agreement state
- owner-facing signature CTA never pretends to sign

### Reject If

- the PR leaves fake signature buttons in the portal
- status pills are derived from local placeholders
- send-to-owner action is not backed by a real agreement workflow

### Required Tests

- API tests for envelope creation and webhook processing
- unit tests for signature status projection
- portal action-state regression test for real signature transitions

---

## PR L7: Onboarding Handoff And Launch Checklist

### Goal

Turn signature completion into a real onboarding workflow instead of a cosmetic stage rename.

### Workflow Stage Unblocked

`signed owner -> launch readiness`

### Allowed Existing Files

- [src/app/api/engagements/[id]/phase/route.ts](../src/app/api/engagements/%5Bid%5D/phase/route.ts)
- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx)
- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/lib/hospitality/services/customer-action-state.ts](../src/lib/hospitality/services/customer-action-state.ts)

### Allowed New Files

- `src/lib/hospitality/live-workflow/onboarding/*`
- `tests/unit/thb-onboarding-live.test.ts`
- `supabase/migrations/*_thb_live_onboarding.sql`

### Banned Files

- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)
- [src/components/dashboard/panels/SlideOverPanel.tsx](../src/components/dashboard/panels/SlideOverPanel.tsx)

### Deliverables

- real onboarding checklist/task state
- owner-visible onboarding progress
- operator-visible onboarding readiness

### Acceptance Criteria

- signature completion can move the engagement into a real onboarding state
- onboarding tasks/files are persisted and visible
- no onboarding CTA is cosmetic-only

### Reject If

- onboarding is just a renamed phase with no task or file truth
- customer-facing onboarding controls do not persist anything
- launch readiness is represented by placeholder copy only

### Required Tests

- unit tests for onboarding state projection
- route rendering test for owner onboarding visibility
- API/selector test proving onboarding state comes from persisted records

---

## PR L8: Owner Continuity, Q&A, And Notifications

### Goal

Keep the owner relationship alive inside the THB workflow after agreement and onboarding.

### Workflow Stage Unblocked

`active owner relationship`

### Allowed Existing Files

- [src/app/api/notifications/route.ts](../src/app/api/notifications/route.ts)
- [src/lib/hospitality/notifications/runtime.ts](../src/lib/hospitality/notifications/runtime.ts)
- [src/lib/hospitality/notifications/config.ts](../src/lib/hospitality/notifications/config.ts)
- [src/components/dashboard/hospitality/OperatorWorkspace.tsx](../src/components/dashboard/hospitality/OperatorWorkspace.tsx)
- [src/components/dashboard/hospitality/operator-workspace/OperatorWorkspaceView.tsx](../src/components/dashboard/hospitality/operator-workspace/OperatorWorkspaceView.tsx)

### Allowed New Files

- `src/lib/hospitality/live-workflow/continuity/*`
- `src/app/api/engagements/[id]/questions/*`
- `src/app/api/portal/[slug]/questions/*`
- `tests/api/thb-owner-continuity-live.route.test.ts`

### Banned Files

- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)
- [src/components/dashboard/panels/SlideOverPanel.tsx](../src/components/dashboard/panels/SlideOverPanel.tsx)

### Deliverables

- real operator-to-owner thread
- real owner-visible updates
- notifications for live workflow state changes

### Acceptance Criteria

- Santiago can post a real question/update to an owner
- owner can see and answer through the live portal
- notification states are backed by real events, not cosmetic banners only

### Reject If

- the PR adds a chat shell with no persisted thread
- notifications are represented only by local toast state
- owner continuity still forces the relationship back into cold email for ordinary updates

### Required Tests

- API tests for operator-to-owner thread creation and response
- notification runtime test for owner-facing event fan-out
- operator/owner rendering test for persisted thread visibility

---

## PR L8.5: Proposal Intelligence Packet, AI Ledger, And Operator Analysis Overrides

### Goal

Make proposal-stage intelligence real, persisted, configurable, and auditable so Santiago can move from raw intake and qualification into a proposal recommendation that is actually grounded in live inputs, external market data, and explicit operator judgment.

This PR is where the relationship between:

- intake data
- qualification configuration
- evidence uploads
- external market/enrichment results
- AI-generated estimates
- operator overrides
- proposal-page rendering

must be settled into one truth model.

### Why This PR Exists

Without this PR, proposal-stage numbers and rationale can still drift toward editable presentation copy instead of durable workflow truth.

This PR exists to prevent the following failure mode:

- intake captures real owner/property facts
- qualification reaches a real decision
- proposal UI shows revenue/fit/setup analysis
- but those numbers are still effectively "good-looking proposal metadata" rather than a governed intelligence packet with provenance, confidence, range, and override history

That is not acceptable in the THB live path.

### Workflow Stage Unblocked

`qualified owner -> proposal intelligence -> operator recommendation -> proposal page truth`

### Hard Dependencies Inside This Checklist

This PR may not open unless all of the following are already merged and healthy:

- `PR L3` — real uploads and retrieval
- `PR L4` — qualification and stage truth
- `PR L5` — proposal package truth
- `PR L8` — continuity/event plumbing for owner-visible follow-up
- `PR 41` — AI safety + cost controls, because this PR introduces live model-mediated proposal intelligence

### Visual Reference

Use this operator-surface reference when shaping the `portal-preview` operator view for proposal-stage intelligence:

- [hospitality-operator-workspace-l85-reference.png](./references/hospitality-operator-workspace-l85-reference.png)

The reference is directional, not literal. The requirement is not pixel cloning. The requirement is that the operator can see, from one coherent workspace:

- property summary
- recommendation summary
- sourced proposal metrics
- AI ledger / change history
- override controls
- impact preview
- re-run AI action
- proposal checklist / internal notes

### Required Truth Model

This PR must establish the following non-negotiable contract:

1. Intake facts are not the same thing as AI-derived estimates.
2. Qualification state is not the same thing as proposal analysis readiness.
3. External market/enrichment outputs are not the same thing as operator-approved recommendation truth.
4. Operator overrides do not delete AI suggestions; they supersede them with explicit reason and history.
5. The proposal page must read persisted packet/ledger truth, not component-local draft state.
6. Proposal packages must snapshot the current approved analysis state, not silently follow later background changes.

### Packet And Ledger Contract

The proposal-intelligence packet introduced or expanded by this PR must be able to represent, at minimum:

- raw owner/intake facts
- normalized intake fields
- qualification status and gate outcome
- supporting evidence and uploaded files
- external enrichment/provider results
- AI-derived proposal metrics
- confidence per metric
- range per metric where applicable
- rationale / explanation per metric
- source/provider metadata per metric
- run timestamp per metric
- stale/pending/blocked status per metric
- operator override value and reason
- temporary vs permanent override behavior
- superseded previous values
- proposal-page-visible approved value

At minimum, the system must be able to represent proposal-stage intelligence for:

- property fit
- estimated annual revenue
- average nightly rate
- occupancy
- setup requirements
- confidence score
- rationale / market proof bullets

### Qualification Configuration Relationship

This PR must explicitly define how qualification configuration affects proposal intelligence.

Required behavior:

- qualification settings can determine whether proposal analysis is allowed to run
- qualification state can determine whether proposal analysis is `ready`, `blocked`, `pending_more_evidence`, or `operator_review_required`
- requested evidence types in qualification cannot be ignored by proposal intelligence
- proposal analysis may consume qualification outputs, but may not silently overwrite them
- a low-confidence or incomplete qualification path must surface as a truthful blocked or degraded analysis state, not a polished recommendation card

Reject the PR if qualification configuration and proposal intelligence remain conceptually separate and only happen to coexist in the UI.

### Fleet Configuration Relationship

Fleet configuration must become the real control plane for this intelligence layer.

At minimum, fleet configuration for this PR must be able to govern:

- whether proposal intelligence is enabled
- which proposal metrics are AI-suggested vs operator-only
- which external/provider sources are allowed
- model/provider instructions
- minimum confidence thresholds for customer-visible use
- stale-data thresholds
- override policy
- temporary vs permanent override behavior
- whether re-runs happen automatically after new intake/evidence changes or only manually
- whether proposal publishing is blocked when analysis is stale or incomplete

### Allowed Existing Files

- [src/app/dashboard/portal-preview/[engagementId]/page.tsx](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx)
- [src/components/dashboard/hospitality/OperatorWorkspace.tsx](../src/components/dashboard/hospitality/OperatorWorkspace.tsx)
- [src/components/dashboard/hospitality/operator-workspace/OperatorWorkspaceView.tsx](../src/components/dashboard/hospitality/operator-workspace/OperatorWorkspaceView.tsx)
- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx](../src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx)
- [src/lib/hospitality/operator-workspace/types.ts](../src/lib/hospitality/operator-workspace/types.ts)
- [src/lib/hospitality/operator-workspace/selectors.ts](../src/lib/hospitality/operator-workspace/selectors.ts)
- [src/lib/hospitality/operator-workspace/qualification-evidence.ts](../src/lib/hospitality/operator-workspace/qualification-evidence.ts)
- [src/lib/control-room/operator-actions.ts](../src/lib/control-room/operator-actions.ts)
- [src/lib/control-room/build-operator-case-file.ts](../src/lib/control-room/build-operator-case-file.ts)
- [src/lib/hospitality/commercial-documents.ts](../src/lib/hospitality/commercial-documents.ts)
- [src/lib/hospitality/intake-context.ts](../src/lib/hospitality/intake-context.ts)
- [src/lib/hospitality/intake-enrichments.ts](../src/lib/hospitality/intake-enrichments.ts)
- [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
- [src/lib/hospitality/fleet-workspace/policy-settings.ts](../src/lib/hospitality/fleet-workspace/policy-settings.ts)
- [src/lib/hospitality/fleet-workspace/configure-lifecycle.ts](../src/lib/hospitality/fleet-workspace/configure-lifecycle.ts)
- [src/app/api/records/[id]/qualification/assist/route.ts](../src/app/api/records/%5Bid%5D/qualification/assist/route.ts)

### Allowed New Files

- `src/lib/hospitality/live-workflow/proposal-intelligence/*`
- `src/app/api/records/[id]/analysis/*`
- `src/app/api/engagements/[id]/analysis/*`
- `tests/api/thb-proposal-intelligence-live.route.test.ts`
- `tests/unit/thb-proposal-intelligence-packet.test.ts`
- `tests/unit/thb-operator-analysis-workspace.test.ts`
- `tests/unit/thb-proposal-page-analysis-rendering.test.ts`

### Banned Files

- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)
- [src/components/dashboard/panels/SlideOverPanel.tsx](../src/components/dashboard/panels/SlideOverPanel.tsx)
- demo-only seed helpers
- local fixture-only market estimate generators presented as live workflow truth

### Deliverables

- real proposal-intelligence packet persisted on the engagement path
- real AI/market analysis run path grounded in intake, qualification, evidence, and configured external data
- real operator-facing proposal analysis surface in `portal-preview`
- real AI ledger / change history for estimate runs and overrides
- real override path with reason capture and supersession history
- real proposal-page consumption of approved intelligence values
- truthful blocked/pending/stale states when the model or external data is not ready

### Detailed Deliverables

#### 1. Intake To Analysis Bridge

- intake fields and enrichment outputs are transformed into proposal-analysis inputs
- external market/context results can land back into the proposal-intelligence packet
- the system distinguishes direct intake facts from inferred/estimated values

#### 2. Qualification To Analysis Bridge

- proposal analysis knows whether qualification is strong enough to proceed
- qualification outcomes can shape or constrain recommendation posture
- qualification evidence can be cited by the analysis packet and downstream proposal package

#### 3. Operator Workspace Surface

The operator workspace should support the following proposal-stage surfaces in one place:

- property summary
- recommendation summary
- key metrics with source and confidence
- change history / AI ledger
- override interaction
- impact preview before applying override
- internal notes and checklist continuity
- explicit re-run action

#### 4. Proposal Page Truth

- the proposal page renders from the same persisted intelligence packet used by the operator workspace
- proposal metrics and rationale blocks are not maintained by separate hand-edited truth
- if a metric is blocked, stale, or pending, the proposal page shows that truthfully

#### 5. Override Semantics

Overrides must support:

- field-level override
- reason capture
- before/after value display
- confidence impact display if applicable
- temporary override
- permanent override
- re-run semantics that respect override mode

#### 6. Proposal Publish Semantics

- published proposals snapshot the approved intelligence state at publish time
- later AI re-runs do not silently rewrite already-published proposal truth
- if re-publish is required, that is explicit and auditable

### Edge Cases That Must Be Handled

- no external market result exists yet
- enrichment exists but is stale
- uploaded evidence arrives after the latest analysis run
- qualification is incomplete but the operator tries to force proposal analysis
- AI returns only partial metrics
- AI confidence is too low for one metric but acceptable for others
- operator overrides a metric and a later AI re-run arrives
- operator chooses temporary override and new data arrives
- operator chooses permanent override and new data arrives
- proposal was already published before an override or re-run
- multiple operators touch the same analysis field close together
- market/provider output conflicts with existing operator-entered value
- negative-fit or weak-fit recommendation needs to be shown honestly rather than coerced into a positive package
- setup requirements and revenue estimate move in opposite directions after new evidence
- negotiation/commercial terms change later and must not be confused with the earlier analysis estimate layer

### Acceptance Criteria

- a real analysis packet can be built from live intake, live evidence, qualification state, and configured external results
- each proposal-analysis metric shown to the operator has persisted provenance, confidence, status, and timestamp
- qualification configuration materially affects proposal-analysis readiness or gating
- fleet configuration materially affects model behavior, provider policy, or override behavior
- the operator workspace shows a real analysis history, not just the current latest values
- operator override writes a real persisted mutation with a required reason
- the proposal page reads the approved packet state and reflects overrides truthfully
- published proposal packages snapshot the approved packet state used at publish time
- re-run behavior is explicit and auditable
- blocked, stale, pending, and degraded states are visible and truthful in both operator and client-adjacent proposal surfaces

### Reject If

- the PR still treats proposal analysis as editable copy living only in UI state
- proposal metrics remain hardcoded or template-seeded in the live path
- AI-derived values appear without provenance, range, confidence, or timestamp
- overrides overwrite the prior suggestion without history
- qualification configuration has no real effect on analysis readiness
- fleet configuration cannot actually control the intelligence behavior it claims to control
- proposal-page metrics are sourced from a different truth path than the operator view
- re-running analysis can silently change a published proposal without explicit re-publish semantics
- stale or unavailable external data is hidden behind polished recommendation copy

### Required Tests

- unit test for proposal-intelligence packet construction from intake, qualification, evidence, and enrichment inputs
- unit test for qualification-to-analysis gating behavior
- unit test for override application and supersession behavior
- unit test for stale/pending/blocked analysis states
- API test for analysis generation or refresh route
- API test for operator override route
- operator workspace rendering test for sourced metrics, ledger events, and override posture
- proposal-page rendering regression proving the page reads persisted intelligence packet truth
- publish-flow regression proving proposal publish snapshots the approved analysis state

### Explicit Non-Goals

- fully autonomous commercial approval
- hidden provider fallback that masks missing external data
- customer-facing editing of operator-only AI controls
- free-form proposal numbers that bypass the proposal-intelligence packet and still present as authoritative

---

## PR L9: Live Workflow Readiness Gate

### Goal

Perform the final live-path purge: no mock data, no mock buttons, and no dead-end actions remain in THB's live owner workflow.

### Workflow Stage Unblocked

`go-live decision`

### Allowed Existing Files

- any file touched by `PR L1` through `PR L8.5`
- [tests/e2e/fife-run.spec.ts](../tests/e2e/fife-run.spec.ts)
- [tests/e2e/helpers/fife-run-notebook.ts](../tests/e2e/helpers/fife-run-notebook.ts)

### Allowed New Files

- `tests/e2e/thb-live-workflow.spec.ts`
- `tests/helpers/live-workflow-audit/*`
- `docs/HOSPITALITY_BRAND_LIVE_WORKFLOW_READINESS_REPORT.md`

### Banned Files

- unrelated product surfaces outside the THB live owner workflow

### Deliverables

- end-to-end live workflow test
- mock-surface audit for THB live paths
- readiness report with blockers and explicit waivers, if any

### Acceptance Criteria

- the live workflow test exercises inquiry, qualification, proposal, agreement, and onboarding transitions
- every visible live-path CTA is classified as `real action`, `real next step`, or `truthful blocked state`
- no live-path surface depends on seeded customer records

### Reject If

- the PR signs off while known mock buttons remain
- the readiness report hand-waves blocked states as "close enough"
- seeded demo data is still required to make the flow look complete

### Required Tests

- one full e2e THB live-workflow run
- one audit test or assertion set proving CTA classification
- one regression proving live-path customer data comes from persisted rows

## Bottom Line

This checklist is the live execution document for The Hospitality Brand.

If a PR helps Santiago run one real owner relationship inside CoArray, it belongs here.
If it exists to make the product feel broader, prettier, or more future-proof while the live workflow is still incomplete, it does not.
