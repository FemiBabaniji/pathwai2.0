# Control Plane IA Plan

This document defines the information architecture and design-system direction for the next control-plane build phase.

It is downstream of the control-plane production plan.
Its job is narrower:

- define the operator-facing product surface
- define the top-level navigation
- define page responsibilities
- define shared computed states
- define the new control-plane design language
- define implementation order

The goal is to stop designing pages in isolation.
The control plane should behave like one product.

## Core Product Framing

Artefact should not feel like:

- a dashboard product
- a portal product
- an integrations product
- a settings-heavy admin console

It should feel like:

> a control plane for governed client operations

That means the system should help operators:

- understand workspace readiness
- run a fleet of engagements
- review legitimacy checkpoints
- manage source health
- govern automation behavior
- control publication state
- monitor trust and freshness across the system

The client portal remains important, but it is not the center of the control plane.
It is one output surface of the governed truth system.

## Top-Level Information Architecture

Recommended top-level navigation:

- Home
- Fleet
- Review
- Sources
- Automations
- Portals
- Clients
- Analytics
- Settings

This order is intentional.
It follows the operator loop:

1. orient
2. inspect the fleet
3. resolve judgment points
4. repair upstream source issues
5. govern system behavior
6. control publication state
7. inspect account memory
8. observe trends
9. change defaults and permissions

## Page Responsibilities

## Home

Purpose:

- workspace orientation and triage

Questions it must answer immediately:

- is this workspace operational?
- what needs action now?
- what is drifting?
- what should I do next?

It is not:

- the full fleet browser
- the settings hub
- the analytics hub

Primary modules:

- workspace readiness banner
- action required strip
- best next move
- fleet risk snapshot
- source health summary
- portal freshness summary
- recent critical changes

Modes:

- Setup Mode
- Operational Mode
- Degraded Mode

## Fleet

Purpose:

- manage many engagements as a portfolio

This is the main scaled operating surface.

Primary modules:

- saved views
- filter bar
- engagement table
- optional quick-detail side panel

Default table columns:

- Client
- Engagement
- Owner
- Phase
- Freshness
- Review
- Sources
- Portal
- Next issue
- Updated

## Review

Purpose:

- resolve legitimacy checkpoints

Primary modules:

- candidate approval queue
- publish approval queue
- escalations
- aging backlog
- reviewer ownership
- resolution surface

## Sources

Purpose:

- operate workspace-wide integration and intake health

Primary modules:

- source directory
- auth state
- sync state
- health state
- policy coverage
- recent failures
- affected engagements
- retry and re-auth actions

## Automations

Purpose:

- govern policy behavior and inspect run state

Primary modules:

- automation policy library
- run history
- failures
- retries
- run modes
- policy scope and inheritance

## Portals

Purpose:

- operate publication and audience-facing freshness

Primary modules:

- draft/live/stale/blocked views
- pending publication decisions
- freshness status
- publication history
- explanation links

## Clients

Purpose:

- persistent external account memory across many engagements

Primary modules:

- client directory
- contacts
- linked engagements
- portal identity
- source/account mapping

## Analytics

Purpose:

- operational and trust analytics

Not vanity analytics.

Primary modules:

- freshness lag
- review backlog age
- source degradation trends
- automation failure trends
- intake-to-publish time
- manual correction rate
- explanation coverage

## Settings

Purpose:

- workspace governance

Primary modules:

- workspace profile
- roles and permissions
- branding
- portal defaults
- notifications
- policy defaults
- security
- audit visibility
- inheritance defaults

Important rule:

- Settings must not become a junk drawer

## Canonical Shared States

These states should be backend-computed and reused across pages.
Do not let each page invent its own status language.

## workspace_readiness_summary

Represents:

- whether the workspace is operational
- what is blocking it
- how complete setup/governance is

Used by:

- Home
- Settings
- Sources

## action_required_summary

Represents:

- immediate operator-required work

Includes:

- review backlog
- failed sources
- blocked publications
- automation exceptions
- stale engagements

Used by:

- Home
- Fleet
- Review
- Sources
- Portals
- Automations

## best_next_move

Represents:

- the single most useful next operator action

Used by:

- Home only

## fleet_status_summary

Represents:

- the aggregate operational condition of the engagement portfolio

Used by:

- Home
- Fleet
- Analytics

## engagement_operational_state

Represents:

- one engagement's current operating condition

Includes:

- freshness
- review state
- source health
- publication state
- next issue

Used by:

- Fleet
- Home snapshot
- Clients

## source_health_summary

Represents:

- workspace-wide source condition

Used by:

- Home
- Sources
- Analytics

## automation_health_summary

Represents:

- policy execution health

Used by:

- Home
- Automations
- Analytics

## publication_status_summary

Represents:

- portal publication state across the workspace

Used by:

- Home
- Portals
- Analytics

## review_backlog_summary

Represents:

- legitimacy backlog and aging

Used by:

- Home
- Review
- Analytics

## New Control-Plane Design System

The design-system seed is the left column of `/workspace`.

That column should become the visual language for the full control plane.

This means:

- quiet bordered tiles
- indexed section labels
- strong one-line headlines
- calm density
- compact action strips
- restrained active states
- very little decorative color

The unit of composition should be the tile, not the dashboard card.

## Design Principles

The control plane should feel:

- clear
- calm
- dense
- legible
- operational

It should not feel:

- glossy
- overly visual
- marketing-derived
- card-soup-heavy

## Shared UI Primitives

Recommended shared components:

- `ControlTile`
- `ControlTileHeader`
- `ControlTileBody`
- `ControlTileFooter`
- `SectionIndexLabel`
- `StatusDot`
- `StatusChip`
- `ActionStrip`
- `ControlTableShell`
- `RightRailBlock`

## Visual Rules

- borders do more work than color
- active state uses subtle fill and border change
- metrics remain compact
- large numbers only appear when they are operationally important
- typography carries hierarchy, not decoration
- Home and Fleet should feel like the same system, not sibling products

## Page-Level Design Translation

## Home

Use tile language for:

- readiness banner
- action strip items
- best next move
- source health
- portal freshness
- recent changes

The page should read as:

- one operational board
- not a collage of unrelated widgets

## Fleet

Use tile language for:

- toolbar container
- saved views
- filters
- table shell
- side detail panel

This should be the densest surface.
Linear-like in density, but still within Artefact's tile system.

## Settings

Use stacked governance tiles, not a long form page.

Each tile should answer one governance question.

## Sources, Review, Automations, Portals, Analytics

Each should inherit:

- the same index/eyebrow pattern
- the same tile shell
- the same compact status language

No separate page-level visual systems.

## Recommended Repo Structure

## Routes

- `src/app/dashboard/page.tsx` -> Home
- `src/app/dashboard/fleet/page.tsx`
- `src/app/dashboard/review/page.tsx`
- `src/app/dashboard/sources/page.tsx`
- `src/app/dashboard/automations/page.tsx`
- `src/app/dashboard/portals/page.tsx`
- `src/app/dashboard/clients/page.tsx`
- `src/app/dashboard/analytics/page.tsx`
- `src/app/dashboard/settings/page.tsx`

## Shared control-plane UI

- `src/components/control-plane/ui/ControlTile.tsx`
- `src/components/control-plane/ui/SectionIndexLabel.tsx`
- `src/components/control-plane/ui/StatusDot.tsx`
- `src/components/control-plane/ui/StatusChip.tsx`
- `src/components/control-plane/ui/ActionStrip.tsx`
- `src/components/control-plane/ui/ControlTableShell.tsx`
- `src/components/control-plane/ui/RightRailBlock.tsx`

## Home

- `src/components/control-plane/home/WorkspaceReadinessBanner.tsx`
- `src/components/control-plane/home/ActionRequiredStrip.tsx`
- `src/components/control-plane/home/BestNextMovePanel.tsx`
- `src/components/control-plane/home/FleetRiskSnapshotTable.tsx`
- `src/components/control-plane/home/SourceHealthCard.tsx`
- `src/components/control-plane/home/PortalFreshnessCard.tsx`
- `src/components/control-plane/home/RecentCriticalChangesFeed.tsx`
- `src/components/control-plane/home/SetupChecklistPanel.tsx`
- `src/components/control-plane/home/RecoveryPanel.tsx`

## Fleet

- `src/components/control-plane/fleet/FleetToolbar.tsx`
- `src/components/control-plane/fleet/FleetSavedViews.tsx`
- `src/components/control-plane/fleet/FleetFilterBar.tsx`
- `src/components/control-plane/fleet/FleetTable.tsx`
- `src/components/control-plane/fleet/FleetSidePanel.tsx`
- `src/components/control-plane/fleet/FleetStatusBadge.tsx`

## Shared read models

- `src/lib/control-plane/types.ts`
- `src/lib/control-plane/home.ts`
- `src/lib/control-plane/fleet.ts`
- `src/lib/control-plane/review.ts`
- `src/lib/control-plane/sources.ts`

## Implementation Order

## Phase 1

Extract the shared control-plane tile primitives from `/workspace`.

Goal:

- establish one visual system before rebuilding pages

## Phase 2

Implement Home using:

- shared read models
- shared tile components

Goal:

- make `/dashboard` the real Home surface

## Phase 3

Implement Fleet.

Goal:

- create the main 100-engagement management surface

## Phase 4

Update sidebar navigation and route map.

Goal:

- align IA with actual product structure

## Phase 5

Roll the design system into:

- Review
- Sources
- Portals
- Automations
- Settings
- Analytics

## Near-Term Deliverables

The first concrete outputs should be:

1. shared control-plane UI primitives
2. Home page rebuild
3. Fleet page build
4. updated sidebar IA

These are the surfaces that define whether the control plane is coherent.

## Final Position

The control plane should not be built as a set of pages that happen to live under `/dashboard`.

It should be built as:

- one information architecture
- one shared status language
- one tile-based control-plane design system
- one operator-facing product surface

The left column of `/workspace` is the beginning of that system.
The next step is to make it reusable and let the rest of the control plane inherit from it.
