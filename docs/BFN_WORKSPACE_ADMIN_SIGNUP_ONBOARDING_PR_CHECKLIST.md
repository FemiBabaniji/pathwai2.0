# BFN Workspace Admin Signup + Onboarding Strict PR Checklist

Status: Draft for execution / Refero-grounded  
Audience: Product engineer, design engineer, reviewer, AI coding agent  
Last Updated: 2026-05-03

Related docs:
- [BFN_UOFT_STARTUP_PORTFOLIO_PR_CHECKLIST.md](./BFN_UOFT_STARTUP_PORTFOLIO_PR_CHECKLIST.md) - broader accelerator runtime boundary for BFN
- [BFN_WIDGET_LIBRARY_MOBILE_FIRST_PR_CHECKLIST.md](./BFN_WIDGET_LIBRARY_MOBILE_FIRST_PR_CHECKLIST.md) - mobile-first quality bar for BFN surfaces
- [HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md](./HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md) - strict checklist format and operator-workspace precedent

Reference inputs studied on 2026-05-03:
- [Zendesk Refero Flow 1361 - Trial signup and onboarding](https://refero.design/flows/1361)
- [Zendesk Refero Flow 1396 - Talk onboarding and number verification](https://refero.design/flows/1396)

## Purpose

This document turns the BFN invited-admin entry flow into a strict merge sequence.

The target is not:

- clone Zendesk's full trial funnel
- ask the admin to provision or buy the workspace
- add billing, plan selection, or marketplace/training detours
- make mentor assignment a buried desktop-only settings task
- force the admin to visit multiple unrelated pages before they can understand cohort readiness

The target is:

- let an invited BFN admin claim a pre-created workspace quickly
- collect only the operator inputs that matter for cohort management
- land the admin in a guided checklist that reflects real incubator setup work
- make mentor invitation and mentor-to-founder assignment first-run tasks
- keep the flow usable on mobile, tablet, and desktop without forking business logic

## Use Case Context

This admin is not a Zendesk-style self-serve trial buyer. The main BFN workspace and main admin portal already exist.

Their first-run job is:

1. confirm identity and access
2. confirm Airtable accepted-applicant intake is connected and healthy
3. confirm cohort/program defaults
4. review the current accepted-founder roster or import status
5. invite mentors
6. assign mentors to founders
7. land in the BFN workspace with clear next actions

That means the signup and onboarding flow should be noticeably shorter than Zendesk's full trial flow. We should borrow Zendesk's structure and clarity, not its scope.

## Zendesk Translation

Zendesk patterns worth keeping:

1. linear progress with low-friction steps
2. inline validation and explicit recovery states
3. a verification/claim gate before full workspace access
4. a short preference/setup questionnaire
5. an in-product checklist hub after entry
6. a task-specific assignment step, adapted from Zendesk Talk's "choose agents"

Zendesk patterns to deliberately drop:

1. free-trial marketing preamble
2. billing and plan recommendation
3. phone-number provisioning tutorial
4. marketplace and training detours before core setup
5. "create the workspace from scratch" assumptions

## Product Target

The BFN admin journey should behave like this:

1. A BFN admin receives an invitation to a pre-created incubator workspace.
2. The invite screen makes it clear that the workspace already exists and that the user is claiming access, not starting a generic trial.
3. The admin signs in or creates an account, accepts the invitation, and is routed directly into BFN onboarding.
4. The onboarding flow asks only for the minimum operator setup inputs:
   - identity confirmation
   - cohort/program defaults
   - accepted-applicant intake and directory visibility policy
   - founder-review and mentor-assignment preferences
5. The admin lands on a setup hub that shows real readiness tasks:
   - Airtable intake
   - cohort settings
   - directory publish policy
   - mentor registry
   - founder roster
   - mentor assignment
   - launch review
6. The admin can verify that accepted Airtable applicants will push into the directory without manual re-acceptance in CoArray.
7. The admin can invite mentors and make at least one mentor-to-founder assignment without leaving onboarding.
8. On completion, the admin lands inside the BFN workspace with onboarding state preserved and revisitable.

## Responsive Surface Map

Core screens for this checklist:

1. Invitation claim
2. Admin profile confirmation
3. Cohort setup
4. Setup hub / readiness checklist
5. Mentor registry + founder roster review
6. Mentor assignment
7. Completion / continue to workspace

Breakpoint expectations:

- Mobile: single-column progression, compact progress header, bottom-sheet or stacked selection patterns, no horizontal scrolling.
- Tablet: single flow model with more breathing room, optional split summary/detail layouts, assignment can use two-pane composition.
- Desktop: wider summary rails, persistent checklist navigation, and richer side-by-side assignment review.

## Current Baseline

Real groundwork already exists:

- invitation landing and accept flow already exist in:
  - [src/app/invite/[token]/page.tsx](../src/app/invite/%5Btoken%5D/page.tsx)
  - [src/app/invite/[token]/InviteAcceptClient.tsx](../src/app/invite/%5Btoken%5D/InviteAcceptClient.tsx)
- invitation accept API and membership logic already exist in:
  - [src/app/api/tenant/invitations/accept/route.ts](../src/app/api/tenant/invitations/accept/route.ts)
  - [src/lib/tenant/invitations.ts](../src/lib/tenant/invitations.ts)
- a generic tenant onboarding route and API already exist in:
  - [src/app/dashboard/onboarding/page.tsx](../src/app/dashboard/onboarding/page.tsx)
  - [src/app/api/tenant/onboarding/route.ts](../src/app/api/tenant/onboarding/route.ts)
  - [src/lib/tenant/onboarding.ts](../src/lib/tenant/onboarding.ts)
  - [src/components/dashboard/onboarding/OnboardingWizard.tsx](../src/components/dashboard/onboarding/OnboardingWizard.tsx)
- accelerator admin settings and mentor/founder data already exist in:
  - [src/components/dashboard/accelerator/settings/AcceleratorAdminSettingsPage.tsx](../src/components/dashboard/accelerator/settings/AcceleratorAdminSettingsPage.tsx)
  - [src/lib/accelerator/admin-settings.ts](../src/lib/accelerator/admin-settings.ts)
  - [src/app/api/accelerator/settings/route.ts](../src/app/api/accelerator/settings/route.ts)
- mentor registry and assignment APIs already exist in:
  - [src/app/api/accelerator/mentors/route.ts](../src/app/api/accelerator/mentors/route.ts)
  - [src/app/api/accelerator/mentors/assignments/route.ts](../src/app/api/accelerator/mentors/assignments/route.ts)
- BFN workspace shells already route to accelerator-specific pages in:
  - [src/lib/accelerator/bfn/pages.tsx](../src/lib/accelerator/bfn/pages.tsx)
  - [src/lib/accelerator/workspace-routes.ts](../src/lib/accelerator/workspace-routes.ts)

But the current baseline is still materially short of the target:

- the invite accept flow is generic and does not frame the experience as "claim your pre-created BFN workspace"
- the onboarding model still uses generic steps like `workspace_named` and `first_engagement`
- the onboarding UI is a generic four-step list, not an accelerator operator setup hub
- Airtable founder intake visibility currently lives more naturally in rollout/operator surfaces than in the main admin settings surface
- the settings experience does not yet treat "accepted in Airtable -> appears in directory" as the main value path for this client
- mentor registry and mentor assignment live in settings, not in first-run onboarding
- there is no breakpoint-specific interaction plan for mobile, tablet, and desktop admin onboarding

## Backend And Database Floor

This flow only sticks if the critical setup state is persisted server-side. Frontend-only completion, client-local draft state, or "we can infer it later" logic is not acceptable for BFN admin onboarding.

### Existing Persistence To Reuse

The repo already has the main database floor we should build on:

- tenant membership and access control in [supabase/migrations/043_multi_tenant_portal_foundation.sql](../supabase/migrations/043_multi_tenant_portal_foundation.sql)
  - `tenants`
  - `tenant_members`
  - tenant-scoped RLS helper functions
- invitation claim and audit in [supabase/migrations/092_tenant_invitations.sql](../supabase/migrations/092_tenant_invitations.sql)
  - `tenant_invitations`
  - `tenant_membership_audit_events`
- onboarding persistence in:
  - [supabase/migrations/093_tenant_onboarding.sql](../supabase/migrations/093_tenant_onboarding.sql)
  - [supabase/migrations/099_transactional_followups.sql](../supabase/migrations/099_transactional_followups.sql)
  - `tenant_onboarding_progress`
  - `tenant_onboarding_ensure_progress`
  - `tenant_onboarding_mark_step_complete`
  - `tenant_onboarding_set_completed_at_if_missing`
  - `tenant_onboarding_set_banner_dismissal`
- legacy workspace setup persistence in [supabase/migrations/034_workspace_onboarding_progress.sql](../supabase/migrations/034_workspace_onboarding_progress.sql)
  - `workspace_settings.onboarding_*` fields
- mentor registry and founder assignment persistence in [supabase/migrations/119_accelerator_tenant_mentors.sql](../supabase/migrations/119_accelerator_tenant_mentors.sql)
  - `accelerator_tenant_mentors`
  - `accelerator_tenant_mentor_assignments`
- founder roster truth already anchored to tenant-scoped portals in `engagements`, not to a separate onboarding-only roster store

### What Must Persist For This Flow

For the BFN invited-admin flow to be reliable across refreshes, devices, and re-entry, the backend/database must persist:

1. invitation lifecycle state
   - pending vs accepted vs expired vs revoked
   - invited role
   - accepted-by and accepted-at audit
2. accelerator onboarding progress
   - current step or last meaningful checkpoint
   - completed step keys
   - dismissed-banner state
   - completion timestamp
   - accelerator-specific onboarding metadata
3. cohort and operator defaults
   - program name
   - cohort label
   - review-before-publish preference
   - mentor-assignment and notification preferences
4. mentor registry truth
   - mentor profiles
   - mentor availability
   - optional capacity and notes
5. mentor-to-founder assignment truth
   - which mentor is linked to which founder portal
   - who assigned it
   - when it was updated
6. founder roster truth
   - sourced from real tenant-scoped accelerator portal rows and projections, not from onboarding-local arrays

### Database Decisions This Checklist Needs

These decisions should be explicit in implementation, not left implicit:

1. Shared onboarding state vs per-admin onboarding state
   - Current foundation is tenant-scoped: one `tenant_onboarding_progress` row per tenant.
   - If BFN only needs one shared workspace-level onboarding truth, reuse that table.
   - If each admin needs their own resume point or banner dismissal, add a dedicated user-scoped companion table such as `tenant_onboarding_user_state` rather than overloading the shared row ambiguously.
2. Where cohort defaults live
   - Prefer `tenants.settings.acceleratorAdmin` for program/cohort/review preferences.
   - Do not create a new cohort-settings table unless relational querying or multi-cohort history becomes a hard requirement.
3. Where onboarding step details live
   - Prefer accelerator-specific keys inside `tenant_onboarding_progress.completed_step_keys` plus `metadata`.
   - Do not keep the generic `workspace_named` / `first_engagement` step model as the real source of truth for accelerator admins.
4. Whether assignment history matters
   - Current `accelerator_tenant_mentor_assignments` stores current state cleanly.
   - If product needs historical audit, reassignment history, or undo trails, add an append-only assignment-event table instead of encoding history in UI state.
5. Whether founder roster import/sync state needs first-class storage
   - If onboarding must explicitly show "roster imported", "sync failed", or "review pending", persist that state in tenant settings or a dedicated ingestion-status table.
   - Do not make that status a transient frontend-only flag.

### Backend Work That Is Likely Required

1. Extend the accelerator onboarding read/write layer so it can derive accelerator-specific steps from persisted tenant, mentor, assignment, and founder data.
2. Store accelerator onboarding metadata in a stable server-side shape, likely under `tenant_onboarding_progress.metadata`.
3. Ensure invitation acceptance can hand off into accelerator onboarding using server-known tenant context, not only client redirects.
4. Confirm `tenants.settings.acceleratorAdmin` contains every AO-3 field that the compact cohort intake needs.
5. Keep mentor and assignment writes tenant-scoped and validated against real `engagements` rows.
6. Make readiness counts queryable from persisted data so the setup hub can survive refresh and render consistently across devices.
7. Preserve or add RLS and role checks for every new read/write path touched by onboarding.
8. Expose accepted-applicant ingestion state in settings from real persisted source rows and config, not from frontend heuristics.

### Explicit Non-Goals At The Data Layer

- no new billing, subscription, or plan-selection schema for this flow
- no onboarding-only duplicate founder roster table if `engagements` and accelerator projections already own the truth
- no mobile/tablet/desktop-specific persistence forks
- no client-only "temporary complete" onboarding state

## Global Rules

These apply to every PR in this checklist:

1. The BFN admin is claiming a pre-created workspace, not provisioning one.
2. No PR may add billing, checkout, or plan-selection requirements to this flow.
3. The first-run flow must stay operator-focused: cohort setup, founder oversight, mentor management.
4. Airtable remains the source of truth for applicant acceptance for this client; CoArray must not introduce a duplicate acceptance workflow.
5. The settings page must treat "accepted applicant -> directory entry" as a first-class workflow, not as a buried technical integration.
6. Mentor invitation and mentor assignment must use real accelerator APIs and persisted state, not component-local mock state.
7. Mobile must be a supported completion path for the full onboarding flow, not a degraded "come back on desktop" path.
8. Tablet and desktop may enhance layout, but they may not fork the business logic or step model.
9. The onboarding state must be resumable after refresh, auth bounce, or interruption.
10. Existing accelerator settings and assignment logic should be reused or extracted, not duplicated into a second truth model.
11. No PR may branch on a hard-coded tenant slug to decide whether onboarding works.
12. Founder-facing directory or portfolio surfaces must not absorb admin onboarding logic.

## Review Contract

Every PR or implementation pass derived from this checklist must include:

1. `Goal`
2. `Admin problem fixed`
3. `Allowed files touched`
4. `Banned files intentionally not touched`
5. `What Zendesk pattern was reused or intentionally dropped`
6. `How mobile, tablet, and desktop behavior differ`
7. `Live source of truth used`
8. `What was deferred`
9. `Tests actually run`

## Dependency Graph

```mermaid
flowchart TD
  A1["AO-1 Invite claim and route handoff"] --> A2["AO-2 Accelerator onboarding state"]
  A2 --> A3["AO-3 Compact admin profile and cohort intake"]
  A3 --> A4["AO-4 Setup hub and readiness checklist"]
  A4 --> A5["AO-5 Airtable intake settings and directory automation"]
  A5 --> A6["AO-6 Mentor registry and founder roster"]
  A6 --> A7["AO-7 Mentor assignment and finish state"]
```

## AO-1 Invite Claim And Accelerator Route Handoff

### Goal

Make invitation acceptance feel like claiming an existing BFN incubator workspace, not joining a generic tenant or trial funnel.

### Allowed Existing Files

- [src/app/invite/[token]/page.tsx](../src/app/invite/%5Btoken%5D/page.tsx)
- [src/app/invite/[token]/InviteAcceptClient.tsx](../src/app/invite/%5Btoken%5D/InviteAcceptClient.tsx)
- [src/app/api/tenant/invitations/accept/route.ts](../src/app/api/tenant/invitations/accept/route.ts)
- [src/lib/accelerator/workspace-routes.ts](../src/lib/accelerator/workspace-routes.ts)

### Allowed New Files

- `src/components/dashboard/accelerator/onboarding/*`
- `src/lib/accelerator/onboarding/*`

### Banned Files

- [src/lib/tenant/provision.ts](../src/lib/tenant/provision.ts)
- `src/app/api/workspace/billing/*`
- hospitality renderers and hospitality preview routes

### Implementation Checklist

1. Add BFN-aware invitation framing: workspace name, role, and "workspace already prepared" copy.
2. Preserve invitation token through sign-in or account-creation bounce.
3. Route successful invite acceptance to BFN onboarding, not a generic dashboard dead-end.
4. Keep the current email-mismatch recovery path explicit and easy to understand.
5. Design the screen mobile-first, then widen spacing and supporting context at tablet and desktop widths.
6. If accelerator-specific post-accept routing context is needed, store it in invitation metadata or a server-owned handoff contract rather than relying on a client-only redirect assumption.

### Acceptance Criteria

1. An invited admin can immediately tell they are claiming an existing BFN workspace.
2. Accept success leads into accelerator onboarding with the correct tenant context.
3. The same invite-claim logic works on mobile, tablet, and desktop.

### Reject If

- the page reads like self-serve trial signup
- accept success drops the user into settings without onboarding context
- the route adds billing or workspace-creation language

### Required Tests

- invite accept success path
- invite email mismatch path
- auth redirect with invitation token preserved
- local visual verification at phone, tablet, and laptop widths

## AO-2 Accelerator Onboarding Step Model And Persistence

### Goal

Replace the generic tenant onboarding step model with an accelerator operator step model backed by real BFN state.

### Allowed Existing Files

- [src/lib/tenant/onboarding.ts](../src/lib/tenant/onboarding.ts)
- [src/app/api/tenant/onboarding/route.ts](../src/app/api/tenant/onboarding/route.ts)
- [src/app/dashboard/onboarding/page.tsx](../src/app/dashboard/onboarding/page.tsx)
- [src/components/dashboard/onboarding/OnboardingWizard.tsx](../src/components/dashboard/onboarding/OnboardingWizard.tsx)

### Allowed New Files

- `src/lib/accelerator/onboarding/state.ts`
- `src/lib/accelerator/onboarding/steps.ts`
- `src/components/dashboard/accelerator/onboarding/*`

### Banned Files

- hospitality lifecycle and fleet configuration files
- founder-facing portfolio renderers
- billing routes

### Implementation Checklist

1. Define accelerator onboarding steps such as:
   - `admin_profile`
   - `cohort_setup`
   - `mentor_registry`
   - `founder_roster`
   - `mentor_assignment`
   - `launch_review`
2. Derive completion from real settings, mentor registry data, founder roster data, and assignment state where possible.
3. Persist current step, completed steps, dismissal state, and resume behavior.
4. Keep the API boundary stable enough that tenant onboarding still works, while allowing accelerator tenants to use accelerator-specific step contracts.
5. Ensure the progress model remains readable and compact on phone widths.
6. Make an explicit decision on whether onboarding progress is shared per tenant or personalized per admin, and reflect that in the schema instead of leaving behavior accidental.

### Acceptance Criteria

1. Accelerator admins no longer see generic first-run tasks like "create your first portal".
2. Step completion can be refreshed from persisted data.
3. Interrupted sessions resume cleanly after refresh or return.

### Reject If

- onboarding steps stay generic and only rename labels
- completion state lives only in client-local state
- accelerator onboarding depends on hospitality lifecycle assumptions

### Required Tests

- step-derivation unit tests
- onboarding API GET/POST tests
- resume and dismissal regression tests

## AO-3 Compact Admin Profile And Cohort Intake Wizard

### Goal

Build a short operator questionnaire inspired by Zendesk's multi-step signup, but trimmed for a pre-created BFN workspace.

### Allowed Existing Files

- [src/components/dashboard/onboarding/OnboardingWizard.tsx](../src/components/dashboard/onboarding/OnboardingWizard.tsx)
- [src/app/api/workspace/settings/route.ts](../src/app/api/workspace/settings/route.ts)
- [src/app/api/accelerator/settings/route.ts](../src/app/api/accelerator/settings/route.ts)
- [src/lib/accelerator/admin-settings.ts](../src/lib/accelerator/admin-settings.ts)

### Allowed New Files

- `src/components/dashboard/accelerator/onboarding/ClaimProfileStep.tsx`
- `src/components/dashboard/accelerator/onboarding/CohortSetupStep.tsx`
- `src/components/dashboard/accelerator/onboarding/SetupSummaryRail.tsx`

### Banned Files

- [src/lib/tenant/provision.ts](../src/lib/tenant/provision.ts)
- marketing landing pages
- public founder intake pages

### Implementation Checklist

1. Keep the required fields minimal:
   - full name confirmation
   - optional phone
   - program name
   - cohort label
   - review/publish preference
   - mentor-assignment preference
2. Do not ask for billing, plan, or workspace-creation data.
3. Add inline validation and explicit error states for incomplete or invalid fields.
4. Persist draft state so refresh does not wipe progress.
5. Use a mobile-first single-column step layout, then add a summary rail on tablet and desktop.
6. Persist cohort/program/operator defaults into `tenants.settings.acceleratorAdmin` unless a new relational need is proven.

### Acceptance Criteria

1. An admin can complete the intake in minutes, not in an extended questionnaire.
2. Captured values map cleanly into workspace settings or accelerator admin settings.
3. No screen requires horizontal scrolling at phone width.

### Reject If

- the flow asks for information already known from the invitation or pre-created workspace
- desktop-only multi-column form assumptions leak into mobile
- the wizard drifts into generic CRM/workspace setup unrelated to BFN cohort operations

### Required Tests

- form validation tests
- settings persistence tests
- local visual verification at phone, tablet, and desktop widths

## AO-4 First-Run Checklist Hub And Cohort Readiness Overview

### Goal

Land admins on a guided onboarding hub that reflects real incubator setup work instead of a generic ordered list.

### Allowed Existing Files

- [src/app/dashboard/onboarding/page.tsx](../src/app/dashboard/onboarding/page.tsx)
- [src/components/dashboard/onboarding/OnboardingBanner.tsx](../src/components/dashboard/onboarding/OnboardingBanner.tsx)
- [src/components/dashboard/onboarding/OnboardingWizard.tsx](../src/components/dashboard/onboarding/OnboardingWizard.tsx)
- [src/lib/accelerator/bfn/pages.tsx](../src/lib/accelerator/bfn/pages.tsx)

### Allowed New Files

- `src/components/dashboard/accelerator/onboarding/AdminSetupHub.tsx`
- `src/components/dashboard/accelerator/onboarding/ReadinessCard.tsx`
- `src/components/dashboard/accelerator/onboarding/ResponsiveChecklistNav.tsx`

### Banned Files

- founder portfolio widget renderers
- hospitality preview and operator workspace files
- billing and checkout routes

### Implementation Checklist

1. Show checklist items grounded in real operator work:
   - confirm cohort settings
   - invite mentors
   - review founder roster
   - assign mentors
   - review launch settings
2. Provide progress counts and quick links to relevant BFN surfaces.
3. Render the hub as stacked cards on mobile.
4. Use a left checklist rail and right detail panel on tablet and desktop when helpful.
5. Keep the hub revisitable from a banner or settings entry point after the first session.

### Acceptance Criteria

1. The admin can see what is done, what is blocked, and what comes next.
2. The hub reads like BFN operations, not generic tenant onboarding.
3. The same step truth powers the hub and any onboarding banner.

### Reject If

- the hub is just the existing generic list with renamed labels
- checklist completion diverges from real mentor or founder data
- mobile turns into a compressed desktop panel wall

### Required Tests

- accelerator onboarding hub render test
- banner and hub state sync test
- local visual verification across phone, tablet, and desktop widths

## AO-5 Airtable Intake Settings And Accepted-To-Directory Automation

### Goal

Make the settings and onboarding experience reflect this client's real value path: applicants are accepted in Airtable, then automatically pushed into the BFN directory without manual re-acceptance in CoArray.

### Allowed Existing Files

- [src/components/dashboard/accelerator/settings/AcceleratorAdminSettingsPage.tsx](../src/components/dashboard/accelerator/settings/AcceleratorAdminSettingsPage.tsx)
- [src/components/dashboard/accelerator/rollout-controls/AcceleratorRolloutControlCenter.tsx](../src/components/dashboard/accelerator/rollout-controls/AcceleratorRolloutControlCenter.tsx)
- [src/lib/accelerator/operator-workspace/load.ts](../src/lib/accelerator/operator-workspace/load.ts)
- [src/app/api/intake/founder/airtable/route.ts](../src/app/api/intake/founder/airtable/route.ts)
- `src/lib/accelerator/productization/*`

### Allowed New Files

- `src/components/dashboard/accelerator/settings/airtable/*`
- `src/components/dashboard/accelerator/onboarding/AirtableIntakeStep.tsx`
- `src/lib/accelerator/settings/*`

### Banned Files

- any new duplicate applicant-acceptance queue inside CoArray
- billing and checkout routes
- founder-facing directory matching rules as the primary settings truth

### Implementation Checklist

1. Make Airtable connection and founder-intake health visible in settings, not only in rollout surfaces.
2. State the source-of-truth model clearly:
   - Airtable owns applicant acceptance
   - CoArray receives accepted founder records
   - CoArray should not ask the admin to accept applicants a second time
3. Surface the accepted-to-directory automation rules explicitly:
   - what acceptance state triggers ingestion
   - whether accepted applicants auto-create founder/directory records
   - whether records become admin-visible first or publicly visible immediately
4. Show concise field-mapping and required-field coverage so the admin can trust that accepted records will land correctly.
5. Show sync health and exception visibility:
   - last sync
   - linked founder portals
   - active sources
   - records needing attention
   - link to deeper operational detail when needed
6. Keep webhook URL, auth posture, and low-level integration mechanics available, but visually secondary to business outcomes.
7. Do not let the settings page become a giant applicant CRM mirror; it should focus on the post-acceptance automation path.

### Acceptance Criteria

1. The settings page answers:
   - is Airtable connected
   - will accepted applicants land in the directory
   - what publish/review policy applies after ingestion
   - are any records stuck or needing attention
2. The admin can understand the accepted-applicant workflow without reading webhook documentation.
3. CoArray does not introduce a second manual acceptance step for records already accepted in Airtable.

### Reject If

- the settings page treats mentor assignment as the first or only primary value path for this client
- Airtable sync health remains buried in rollout-only surfaces
- the UI implies that applicant acceptance must happen in both Airtable and CoArray
- technical webhook details dominate the page while business-state clarity stays vague

### Required Tests

- settings render test for Airtable intake summary
- selector/load tests for Airtable founder intake status
- local visual verification at phone, tablet, and desktop widths

## AO-6 Mentor Registry And Founder Roster Setup

### Goal

Bring mentor invite and founder roster review into onboarding without creating a second settings-only truth model.

### Allowed Existing Files

- [src/components/dashboard/accelerator/settings/AcceleratorAdminSettingsPage.tsx](../src/components/dashboard/accelerator/settings/AcceleratorAdminSettingsPage.tsx)
- [src/app/api/accelerator/mentors/route.ts](../src/app/api/accelerator/mentors/route.ts)
- [src/app/api/accelerator/settings/route.ts](../src/app/api/accelerator/settings/route.ts)
- [src/lib/accelerator/admin-settings.ts](../src/lib/accelerator/admin-settings.ts)
- [src/lib/accelerator/bfn/pages.tsx](../src/lib/accelerator/bfn/pages.tsx)

### Allowed New Files

- `src/components/dashboard/accelerator/onboarding/MentorRegistryStep.tsx`
- `src/components/dashboard/accelerator/onboarding/FounderRosterStep.tsx`

### Banned Files

- mock data builders
- community wizard state files
- hospitality workspace files

### Implementation Checklist

1. Reuse real mentor registry and mentor creation flows from the accelerator settings surface.
2. Show founder roster counts, unassigned founder counts, and missing mentor coverage.
3. Make the roster summary clearly downstream of accepted Airtable records already pushed into CoArray.
4. Allow quick mentor invite from onboarding.
5. Keep mobile interactions sheet-friendly and tap-friendly.
6. Let tablet and desktop show denser lists and richer summaries without changing the underlying logic.
7. Founder roster data must read from real tenant-scoped accelerator records, not from onboarding-local copies.

### Acceptance Criteria

1. An admin can add at least one mentor from onboarding.
2. Founder roster status is visible before assignments begin.
3. The onboarding surface reads the same live mentor and founder data as settings.

### Reject If

- mentor invite writes only local onboarding draft state
- onboarding invents a second mentor registry model
- founder roster visibility depends on seeded mock data

### Required Tests

- mentor creation success and error-state tests
- founder roster summary selector tests
- local visual verification at phone and desktop widths

## AO-7 Responsive Mentor Assignment And Finish State

### Goal

Adapt Zendesk Talk's "choose agents" pattern into BFN mentor assignment, then close onboarding with a clean handoff into the workspace.

### Allowed Existing Files

- [src/components/dashboard/accelerator/settings/AcceleratorAdminSettingsPage.tsx](../src/components/dashboard/accelerator/settings/AcceleratorAdminSettingsPage.tsx)
- [src/app/api/accelerator/mentors/assignments/route.ts](../src/app/api/accelerator/mentors/assignments/route.ts)
- [src/components/admin/MentorAssignment.tsx](../src/components/admin/MentorAssignment.tsx)
- [src/lib/accelerator/bfn/pages.tsx](../src/lib/accelerator/bfn/pages.tsx)

### Allowed New Files

- `src/components/dashboard/accelerator/onboarding/MentorAssignmentStep.tsx`
- `src/components/dashboard/accelerator/onboarding/AssignmentSummary.tsx`

### Banned Files

- separate mobile-only assignment business logic
- founder-facing directory matching rules
- billing, checkout, or trial-plan surfaces

### Implementation Checklist

1. Surface unassigned founders, available mentors, and current assignment load.
2. Let admins create and remove mentor assignments from onboarding using the real assignment API.
3. Treat mentor assignment as a downstream activation step after accepted founders are landing correctly from Airtable.
4. Mobile pattern:
   - select founder first
   - then choose mentor in a sheet or stacked sub-step
5. Tablet pattern:
   - two-pane founder list and mentor detail
6. Desktop pattern:
   - broader split view with assignment summary and filters
7. End with a clear completion state that routes to the most relevant BFN workspace surface.
8. If assignment history or reassignment audit becomes part of acceptance, add an append-only backend event log instead of leaving the finish state dependent on transient UI memory.

### Acceptance Criteria

1. An admin can complete a first mentor assignment without leaving onboarding.
2. Assignment writes appear immediately in settings-derived counts and onboarding summaries.
3. Completion state redirects into the BFN workspace with onboarding still recoverable afterward.

### Reject If

- assignment only works comfortably on desktop
- onboarding completion hides unresolved unassigned founders
- assignment logic is duplicated instead of shared with accelerator settings

### Required Tests

- mentor assignment create/remove route tests
- onboarding completion regression test
- local visual verification at phone, tablet, and desktop widths
