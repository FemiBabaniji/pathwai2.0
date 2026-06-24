# Control Plane Production Plan

This document proposes the production architecture for evolving Artefact from an engagement backend with portal views into a multi-tenant product with onboarding, source connections, automation control, and fleet management.

It is intentionally detailed.
The point is not to describe a nice future.
The point is to make the next build phase legible enough to execute.

## Executive Summary

Artefact already has the beginnings of the right core:

- evidence ingestion
- candidate and truth modeling
- engagement rooms
- revision and render concepts
- client portal projection

What is missing is the product control plane.

Today, a user can enter the system and touch engagement mechanics.
What they cannot do clearly is:

- understand where they are
- onboard a workspace
- connect upstream systems
- configure intake
- configure automation policy
- manage many engagements at once
- operate the platform across a team

The production architecture should therefore split the platform into three layers:

1. Integration and intake layer
2. Orchestration and truth layer
3. Product control plane layer

The engagement backend remains the core engine.
The new work is to build the operating layer above it without weakening the state-driven truth model underneath.

## Product Framing

Externally, the product should be framed simply:

> Give us your intake and source connections, and we will maintain a living client portal and engagement workspace that stays current over time.

Internally, the product remains a governed truth system:

- evidence enters
- signals are extracted
- candidates are reviewed or auto-promoted under policy
- canonical state is updated
- client-safe portal projections are refreshed

Clients do not need to understand the truth engine.
Operators do.

This is the critical separation:

- surface promise: simple, useful, current client workspace
- internal architecture: state-driven, review-aware, explainable truth engine

## Current System Reality

Based on the existing docs and codebase, the current platform already contains:

- engagement objects
- room structures and room visibility
- portal routes and portal rendering
- ingestion routes
- integration clients
- candidate and revision modeling in the docs
- render-layer direction

The current architecture is strongest in the core workflow engine and weakest in the product shell.

Primary product gaps:

- weak onboarding
- sidebar/navigation does not yet behave like a reliable app shell
- no clear setup path for CRM or upstream source connection
- no explicit automation configuration surface
- no workspace-level operating model for teams managing many engagements
- insufficient admin and observability layer for scaled usage

Primary architectural risk:

- if these features are added ad hoc inside engagement pages, the system will become a pile of local settings and route-specific logic rather than a coherent platform

## Architectural Thesis

Do not bolt onboarding, integrations, and automation onto the side of the engagement system.

Instead:

> Build a control plane above the engagement engine.

That control plane should govern:

- workspace setup
- source connection lifecycle
- intake routing
- automation policy
- review policy
- publication policy
- fleet visibility
- user and role management

The engagement engine remains the runtime truth system.
The control plane becomes the operating system for humans.

## System Layers

## 1. Integration and Intake Layer

Purpose:

- receive information from outside the platform
- normalize it
- preserve source lineage
- hand it into orchestration without directly mutating client-facing truth

Responsibilities:

- CRM connectors
- form intake
- email and calendar ingestion
- meeting transcript ingestion
- document sync
- manual upload
- identity matching
- source policy enforcement
- sync health and retry handling

Hard rule:

- this layer does not publish directly to portals
- this layer produces evidence, events, and sync state

## 2. Orchestration and Truth Layer

Purpose:

- decide what incoming information means
- govern legitimacy, review, revision, and render eligibility

Responsibilities:

- engagement state machine
- candidate generation and resolution
- canonical object mutation
- room routing
- automation execution
- review queues
- revision checkpoints
- portal projection eligibility
- render invalidation and publication state

Hard rule:

- this layer is state-driven, not page-driven
- the UI reads from and writes intents into this layer

## 3. Product Control Plane Layer

Purpose:

- give operators a clear way to understand, configure, and run the system

Responsibilities:

- onboarding
- app shell and navigation
- workspace settings
- source connection setup
- intake flow configuration
- automation rule configuration
- engagement directory
- client and account management
- portal management
- health and alerts
- admin analytics

Hard rule:

- this layer should not contain shadow business logic
- it configures and observes the orchestration layer

## Core Domain Objects

To make the next phase coherent, the platform needs a stable top-level object model.

## Workspace

Represents a firm, team, or operating account.

Owns:

- users
- roles
- clients
- source connections
- workspace defaults
- automation policies
- engagement templates
- branding and portal defaults

Why it matters:

- the current product feels engagement-first
- production needs a workspace-first boundary

## User

Represents a human operator.

Attributes:

- workspace membership
- role
- permissions
- notification preferences
- default views

Roles at minimum:

- workspace_admin
- operator
- reviewer
- viewer

## Client

Represents an external customer account.

Owns:

- CRM references
- company profile
- contacts
- portal identity
- engagement history

Why it matters:

- right now the system risks flattening everything into engagements
- production needs a persistent client record across many engagements

## Engagement

Represents the managed operational unit.

Owns:

- lifecycle phase
- rooms
- participants
- canonical objects
- revisions
- portal state
- policies overridden from workspace defaults

## Portal

Represents the audience-facing projection of engagement state.

Owns:

- visibility policy
- published/live render pointers
- access settings
- portal sections/widgets
- last-updated status

Important distinction:

- the engagement is the operational truth container
- the portal is one derived audience-facing projection

## SourceConnection

Represents a configured upstream source.

Examples:

- HubSpot
- Salesforce
- Gmail
- Outlook
- Slack
- Zoom
- Notion
- Typeform
- manual CSV import

Owns:

- auth state
- sync cursor
- health
- source policy
- mapping config
- webhook/subscription state

## IntakeFlow

Represents how new client or project information becomes an engagement.

Examples:

- CRM deal moved to a new stage
- form submission from client
- new client manually created by operator
- imported opportunity from spreadsheet

Owns:

- trigger conditions
- field mapping
- engagement creation policy
- required review steps
- room bootstrap logic
- initial portal publishing behavior

## AutomationPolicy

Represents rules controlling automatic system behavior.

Examples:

- auto-create engagement when CRM stage becomes `won`
- auto-create scope room blocks from form answers
- route extracted decisions into review queue
- auto-publish low-risk portal updates
- require human review for anything client-visible

Owns:

- trigger
- conditions
- action
- review threshold
- failure behavior
- retry policy

## ReviewQueueItem

Represents a human legitimacy checkpoint.

Examples:

- approve extracted decision
- resolve candidate merge
- approve portal-safe summary
- confirm client-visible scope update

Why it matters:

- this is the boundary that keeps automation from becoming untrusted magic

## Navigation and Product Surface

The app shell needs to stop being a loose set of screens and become a coherent operating surface.

Recommended top-level navigation:

- Home
- Clients
- Engagements
- Portals
- Sources
- Automations
- Review
- Analytics
- Settings

Optional pinned/favorite views:

- Needs review
- Failed syncs
- Stale portals
- New intake
- Recently updated engagements

This is where the Linear influence matters:

- clear top-level objects
- obvious orientation
- stable sidebar behavior
- no mystery about where configuration lives

This is where the Notion influence matters:

- workspace feeling
- connected context
- easy movement between object surfaces

This is where the Assembly influence matters:

- client-facing portal as a first-class product surface
- source and operations setup as part of the same system

## Onboarding Architecture

Onboarding should be a workspace setup flow, not a tutorial modal.

The first-login experience should answer five questions:

1. What is this workspace for?
2. Where does intake come from?
3. Which systems should be connected?
4. How automated should the system be?
5. What should a first client portal look like?

Recommended onboarding flow:

## Step 1. Workspace Setup

- workspace name
- team type
- brand defaults
- default portal language

## Step 2. Connect Sources

- CRM
- email
- calendar/calls
- document systems
- form intake

UX requirement:

- each integration must show status clearly:
  - connected
  - needs re-auth
  - syncing
  - failing

## Step 3. Choose Intake Model

Options:

- CRM-driven intake
- form-driven intake
- manual operator-created intake
- hybrid

## Step 4. Configure Automation Defaults

Examples:

- create engagement automatically
- draft portal automatically
- hold client-visible changes for review
- auto-notify owners on extraction failures

## Step 5. Define Review Policy

Examples:

- all client-visible changes require approval
- decisions and approvals always require human review
- low-risk factual updates may auto-apply

## Step 6. Create First Engagement or Import Pipeline

- import from CRM
- create manually
- use demo data

## Step 7. Publish First Portal

- preview
- review visible rooms
- publish
- share

This onboarding should persist as configuration state, not disappear after completion.

## CRM and Intake Architecture

The system direction described in product terms is:

> automated funnel that pushes intake into a client portal that contextualizes and updates over time

That requires explicit intake architecture.

Recommended intake pipeline:

```text
Source trigger
  -> normalized intake event
  -> client identity resolution
  -> engagement lookup or creation
  -> bootstrap/merge policy
  -> candidate generation
  -> review/auto-approval under policy
  -> canonical state update
  -> portal projection update
  -> notification / audit / analytics
```

Important rule:

- CRM updates should not directly mutate portal text
- they should enter the truth pipeline as typed intake events or candidates

Minimum supported intake types:

- new client
- new opportunity
- stage change
- intake form submission
- meeting summary
- document upload
- contact update
- milestone completion

## Automation Architecture

Automation should be first-class.
Not hidden inside routes, not implied by cron behavior, and not spread across connector code.

Define automation as:

> typed rules that react to events and request state transitions under policy

Recommended automation model:

## Trigger

Examples:

- `crm.deal.stage_changed`
- `intake.form.submitted`
- `meeting.transcript.ingested`
- `candidate.approved`
- `engagement.phase.changed`
- `render.published`

## Conditions

Examples:

- workspace type is consulting
- client segment is enterprise
- engagement phase is intake or signed
- confidence above threshold
- source marked authoritative for scope fields

## Actions

Examples:

- create engagement
- create or update room block candidate
- assign review queue item
- notify operator
- request render refresh
- publish portal update
- create client task

## Governance fields

- run mode: auto / review_required / suggestion_only
- actor attribution
- retry policy
- failure destination
- audit reason

Why this matters:

- without a formal automation layer, “automation” will become scattered hidden behavior
- that makes trust, debugging, and scale much worse

## Workspace and Multi-Tenant Model

The production plan must assume many users and many engagements.

At minimum, the platform needs:

- workspace boundary
- user membership
- role and permission model
- workspace-scoped source connections
- workspace defaults
- workspace audit log

Likely multi-tenant rules:

- every top-level operational object belongs to a workspace
- source credentials and sync state are workspace-scoped
- cross-workspace data access is impossible by default
- portals are linked to a workspace-owned engagement

Recommended data ownership chain:

```text
workspace
  -> users
  -> clients
  -> source_connections
  -> automation_policies
  -> engagements
     -> rooms
     -> canonical objects
     -> revisions
     -> renders
     -> portal projections
```

## Data Model Additions

The exact schema can vary, but these tables or table-equivalents are likely needed.

Workspace/control plane tables:

- `workspaces`
- `workspace_members`
- `workspace_roles`
- `clients`
- `client_contacts`
- `source_connections`
- `source_connection_sync_runs`
- `intake_flows`
- `automation_policies`
- `automation_policy_runs`
- `review_queue_items`
- `workspace_notifications`
- `workspace_audit_events`

Potential supporting tables:

- `crm_objects`
- `crm_object_links`
- `portal_publications`
- `portal_access_tokens`
- `workspace_settings`
- `engagement_templates`
- `integration_webhook_events`

Important design choice:

- automation runs and sync runs should be persisted as first-class operational records
- do not make debugging depend on raw logs alone

## API and Service Boundaries

The system should evolve toward explicit service boundaries even if implemented in one app initially.

Suggested logical service modules:

## App Shell Service

- navigation
- user context
- workspace selection
- default views

## Onboarding Service

- setup state
- integration checklist
- recommended next actions

## Integrations Service

- source connection CRUD
- auth callbacks
- health
- webhook ingestion
- sync execution state

## Intake Service

- intake flow definitions
- event normalization
- client resolution
- engagement creation requests

## Automation Service

- rule storage
- rule execution
- policy evaluation
- retries
- run history

## Review Service

- review queue
- candidate approvals
- policy-driven escalation

## Engagement Service

- engagement metadata
- phase transitions
- room structure
- participant and client links

## Portal Service

- portal projection
- publication state
- access control
- live vs published status

## Analytics and Operations Service

- sync failures
- stale renders
- review backlog
- portal freshness
- onboarding completion

Even if these remain Next.js route groups and lib modules for now, thinking in these service boundaries will reduce future sprawl.

## Event Model

The platform is moving toward event-driven behavior.
That needs to be explicit.

Examples of events we should normalize:

- `workspace.created`
- `source.connected`
- `source.sync.failed`
- `intake.received`
- `client.matched`
- `engagement.created`
- `engagement.phase.changed`
- `candidate.created`
- `candidate.approved`
- `review.requested`
- `review.completed`
- `portal.refresh.requested`
- `portal.published`
- `automation.run.failed`

Why events matter:

- they decouple source sync from state mutation
- they make automation legible
- they improve auditing
- they create a safer retry model

## Review and Trust Boundaries

This is the core product safety issue.

Not everything should auto-publish.
The system should support different legitimacy thresholds.

Recommended rule categories:

- evidence only
- suggestion only
- review required
- auto-apply internal
- auto-apply and client-visible

Suggested default policy:

- decisions: review required
- approvals: review required
- scope changes: review required
- risks: review required if client-visible
- contact/profile updates: may auto-apply
- status/milestone updates: may auto-apply under policy

The user should be able to understand why a portal changed.

That means every client-visible update should be traceable back to:

- source or operator
- automation rule or manual action
- review decision if applicable
- canonical object revision

## Portal Projection Model

The portal should remain a derived view.
Do not let it become a second truth system.

Portal responsibilities:

- audience-safe rendering
- clear last-updated state
- room/section visibility
- timeline/status presentation
- tasks and next steps where applicable

Portal should not become:

- the place where canonical truth is manually edited directly

Recommended portal status concepts:

- draft
- live
- stale
- published
- archived

Recommended portal update sources:

- engagement lifecycle changes
- approved candidate resolutions
- reviewed summaries
- approved deliverable state

## Operational Observability

For 100 users, there must be an operating dashboard.

Required operational visibility:

- source connection health
- webhook failures
- sync backlogs
- automation failures
- review queue backlog
- stale portal count
- engagements with no recent updates
- failed render builds
- integrations requiring re-auth

Without this, support burden will explode.

## Permissions and Security

Production hardening requires explicit access boundaries.

Minimum permission concerns:

- workspace admin vs operator vs reviewer
- client-visible publish permission
- source connection management permission
- automation editing permission
- access to consultant-only rooms
- audit log visibility

Portal access considerations:

- share link token model
- optional contact identity verification later
- expiration and revocation controls
- access logging

Important security rule:

- external integrations should never bypass workspace-level authorization concepts

## Non-Goals for This Phase

To avoid losing focus, this phase should not try to solve everything.

Non-goals:

- fully generalized workflow builder
- arbitrary no-code automation canvas
- real-time collaborative editor parity with Notion
- deep client-side customization system
- full marketplace/platform extensibility
- unlimited custom object schema

We need a disciplined operating layer, not a platform explosion.

## Phased Delivery Plan

## Phase 0. Foundation Audit and Stabilization

Goal:

- stabilize the existing engagement engine enough to safely build on it

Work:

- validate current route map and remove dead navigation
- make sidebar navigation reliable
- define canonical top-level information architecture
- inventory current integration routes and data flow
- confirm tenancy assumptions in current schema
- identify which current pages become app shell pages vs feature pages

Exit criteria:

- one agreed app shell map
- one agreed object model
- one agreed control-plane scope

## Phase 1. App Shell and Workspace Model

Goal:

- create a real product surface

Work:

- introduce workspace concept in UI and data model
- ship stable sidebar navigation
- add Home, Clients, Engagements, Sources, Automations, Review, Settings surfaces
- add workspace settings and user-role skeleton
- add empty-state design for first-login flow

Exit criteria:

- user can log in and understand the system shape immediately

## Phase 2. Onboarding and Source Connection Setup

Goal:

- make first-time setup operationally real

Work:

- workspace onboarding flow
- source connection manager
- connection health states
- auth callback normalization
- first integration checklist
- intake model selection

Exit criteria:

- new workspace can connect at least one source and complete setup without engineering help

## Phase 3. Intake and Automation Layer

Goal:

- turn inbound information into governed engagement creation and updates

Work:

- intake flow definitions
- automation policy definitions
- persisted automation runs
- event normalization
- client matching
- engagement bootstrap rules

Exit criteria:

- CRM or form intake can create/update engagements through explicit policy

## Phase 4. Review and Publication Controls

Goal:

- harden trust boundaries

Work:

- review queue UI
- candidate approval routing
- policy-based auto-apply vs review-required behavior
- portal publication states
- user-facing explanation of why updates happened

Exit criteria:

- client-visible changes are explainable and governable

## Phase 5. Fleet Management and Operations

Goal:

- operate the platform across many users and engagements

Work:

- source health dashboard
- stale portal dashboard
- review backlog dashboard
- automation failure dashboard
- engagement freshness reporting
- admin analytics

Exit criteria:

- workspace admin can operate the system at scale without raw DB inspection

## Workstream Breakdown for Agent Team

If this is executed by multiple engineering agents or parallel workstreams, split by write ownership rather than by vague themes.

Workstream A: App shell and navigation

- sidebar
- route map
- workspace switcher/context
- empty states

Workstream B: Workspace and tenant model

- schema additions
- membership
- roles
- workspace settings

Workstream C: Integrations and source connection manager

- source connection records
- auth flows
- sync status
- health reporting

Workstream D: Intake and automation engine

- event normalization
- automation policies
- automation run records
- intake flows

Workstream E: Review and portal governance

- review queue
- publication states
- portal freshness/status
- client-visible explanation model

Workstream F: Operations and analytics

- admin dashboard
- failure reporting
- stale state reporting
- queue backlog reporting

These workstreams can run partly in parallel if they align on the shared object model first.

## Decisions That Must Be Made Early

These decisions should not be deferred.

1. Is `workspace` the true top-level tenancy boundary?
2. What is the minimum supported CRM for the first production intake path?
3. Which updates are allowed to auto-apply without review?
4. Is portal publication manual, automatic, or hybrid by default?
5. Does one client have many engagements under one persistent client record?
6. Which user roles exist in v1 of the control plane?
7. What is the one canonical top-level navigation model?

If these stay fuzzy, implementation will sprawl.

## Success Metrics

We should measure whether the control plane actually solves the product gap.

Product metrics:

- time from login to completed onboarding
- time from source connection to first engagement created
- time from intake to first portal publish
- operator understanding of next action
- reduction in manual portal updates

Operational metrics:

- sync success rate
- automation failure rate
- review backlog age
- portal freshness lag
- stale render count
- integration re-auth incidence

Trust metrics:

- percentage of client-visible changes with explanation trail
- percentage of candidate outcomes with explicit resolution
- percentage of portal updates requiring manual correction

## Final Position

The right move is not to rebuild the engagement backend.

The right move is to preserve it as the governed truth engine and build a strong control plane above it.

That control plane should make the product feel:

- clear like Linear
- context-rich like Notion
- operationally useful like Assembly

But the underlying architecture should remain Artefact-specific:

- state-driven
- review-aware
- source-traceable
- portal-derived
- safe for scaled operation

That is the path from “interesting backend and portal demo” to an actual production system.
