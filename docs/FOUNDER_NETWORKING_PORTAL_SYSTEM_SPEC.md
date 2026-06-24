# Founder Networking Portal System Spec

## Agent Brief

This document translates the founder networking portal vision into one product and engineering spec.

It combines:

- PRD
- screen and state spec
- event and schema spec
- user journey map
- engineering architecture

It should be used as the shared reference for product, design, controller, portfolio, and tenant-controller work.

## Product Summary

The product is a founder-facing networking portal that is auto-generated from intake, improved through guided widget completion, enriched through AI contextualization, and connected to tenant-wide matching and operator automation.

Core promise:

1. Intake auto-creates the founder's first portal.
2. The founder sees a polished networking interface immediately.
3. The system detects weak or missing information and guides the founder to improve the right widget.
4. A floating contextualization agent accepts text, documents, context, and updates.
5. AI turns that input into widget-scoped proposals.
6. The founder reviews and confirms changes before visible truth is updated.
7. The controller applies the update to canonical portfolio truth.
8. The tenant controller uses the updated datapack for AI search, matching, and cohort intelligence.
9. Operators can automate nudges, refresh requests, and bulk update campaigns.

## Problem

Today, founder information is too fragmented and too manual.

- Intake captures useful data, but the founder does not immediately experience that as a living networking profile.
- Missing or weak networking signal is not always obvious to the founder.
- New context from notes, documents, and updates is hard to place into the right surface.
- AI enrichment risks becoming uncontrolled if it writes directly into visible truth.
- Operator follow-up is too manual and too dependent on ad hoc messaging.
- Matching and AI search are only as good as the quality and freshness of portfolio data.

## Product Goals

- Auto-generate a founder portal from intake with minimal manual setup.
- Make the portal feel like the founder's networking interface, not an admin form.
- Detect insufficient information and guide the founder to improve specific widgets.
- Accept ongoing context through a floating ingestion agent.
- Require review and confirmation before founder-visible truth changes.
- Keep canonical portfolio truth, controller events, and tenant-wide matching in sync.
- Enable operators to trigger and automate update requests at scale.

## Non-Goals

- This is not a free-form profile editor with no structure.
- This is not a hidden AI auto-rewrite system.
- This is not a tenant-wide intelligence surface inside a widget.
- This is not a direct-write workflow where route handlers mutate arbitrary truth without event semantics.

## Personas

### Founder

Needs:

- a profile that looks credible immediately
- clear prompts when the profile is weak or incomplete
- easy ways to add new wins, context, goals, and supporting documents
- confidence that AI suggestions can be reviewed before publishing
- useful discovery and matching across the tenant

### Operator

Needs:

- configurable intake and onboarding flow
- automation to tell founders their portal is ready
- visibility into sparse or stale founder profiles
- bulk outreach for updates
- confidence that founder-facing truth stays controlled and auditable

### Tenant Controller

Needs:

- stable per-portal truth inputs
- a normalized tenant-wide read model
- controlled event-driven refresh
- safe proposal and recommendation pathways

## Product Requirements

### Requirement 1: Intake bootstraps the first portal

After intake submission, the system must generate an initial founder portal automatically.

Outcomes:

- first visible founder profile exists without extra manual setup
- widget defaults are filled from intake and initial packet projection
- founder receives a clear "your portal is ready" notification

### Requirement 2: Widgets support three clear interaction states

Every true content widget should support:

- `default`: glanceable networking showcase state
- `dropdown`: lightweight expansion with more context and gap cues
- `drilldown`: full review and editing state

### Requirement 3: The system detects insufficient information

The system should assess widget completeness, confidence, and freshness.

It must:

- identify weak widgets
- surface the right prompt near the affected widget
- guide the founder toward improvement instead of exposing raw internal scoring

### Requirement 4: A floating contextualization agent accepts new input

The founder can add:

- `Text`
- `Document`
- `Context`
- `Update`

The system must classify, interpret, and route that input into structured widget-scoped proposals.

### Requirement 5: AI proposals require founder confirmation

AI may propose updates, but may not directly change visible founder-facing truth.

The founder must be able to:

- review
- edit
- undo
- confirm

### Requirement 6: Confirmed updates mutate canonical truth

Once the founder confirms, the system must:

- update portfolio truth
- update datapack and published snapshot inputs
- preserve provenance
- emit controller events
- refresh tenant-level intelligence as needed

### Requirement 7: AI matching and search run on tenant-wide data

Founder matching and AI search must use tenant-controller inputs, not page-local widget state.

### Requirement 8: Operators can automate notifications and update campaigns

Operators must be able to:

- configure welcome and onboarding messaging
- nudge founders to improve weak widgets
- send bulk requests for updated founder context
- trigger refresh or enrichment campaigns

## Screen And State Spec

## Screen 1: Intake Completion and Portal Ready

Purpose:

- tell the founder their portal has been generated
- explain that this is their networking interface
- direct them into the portal

Founder-visible elements:

- portal-ready notification
- short explanation of what the portal is for
- CTA to open portal
- optional explanation that some sections may need more detail

Operator-configurable elements:

- welcome copy
- send timing
- reminder cadence if founder does not visit

## Screen 2: Founder Portal Shell

Purpose:

- present the founder's networking identity
- make the profile feel polished, useful, and alive

Shell responsibilities:

- header and framing
- navigation and utility controls
- portal status messaging
- contextualization agent launcher
- notification entrypoints

Shell should not own:

- hidden widget data contracts
- tenant-wide matching logic
- direct mutation logic

## Screen 3: Widget `default` State

Purpose:

- showcase the founder clearly and confidently
- make the profile useful for discovery

Characteristics:

- compact
- readable
- polished
- minimal editing controls
- may show subtle completion cues

Examples:

- founder snapshot summary
- venture one-liner
- open-to tags
- current goals headline

## Screen 4: Widget `dropdown` State

Purpose:

- provide a little more context without turning into a full editor

Characteristics:

- secondary facts
- summary of missing signal
- suggestion that more context would improve matching
- quick preview of provenance or freshness

This state should not become the full edit workflow.

## Screen 5: Widget `drilldown` State

Purpose:

- handle deep review, provenance, and editing

Characteristics:

- full detail
- structured fields
- source/provenance display
- AI proposal review
- confirmable updates

This is the correct place for:

- proposed widget changes
- edit controls
- source display
- update history

## Screen 6: Floating Contextualization Agent

Purpose:

- give the founder one easy place to add new information

Input types:

- `Text`: candidate display copy or new structured founder information
- `Document`: resume, PDF, deck, award note, article, or other source material
- `Context`: background information that helps reasoning but should not be directly displayed
- `Update`: a progress item, achievement, or status change

Behavior:

1. founder opens floating agent
2. selects input type
3. submits text, file, or context
4. AI contextualizes the input
5. system maps proposed changes to associated widget(s)
6. founder sees a proposal review surface

## Screen 7: Proposal Review Card

Purpose:

- review AI-generated updates before changing visible truth

Actions:

- `Undo`
- `Edit`
- `Confirm`

Expected content:

- short summary of what AI changed
- affected widget name
- proposed updated fields
- maybe before/after or changed sections

Important rule:

Only `Confirm` should commit the change into founder-visible truth.

## Screen 8: AI Match and Search

Purpose:

- help founders discover other members in the tenant workspace through AI-assisted search and matching

Capabilities:

- natural-language search over tenant portfolio index
- recommended founder matches
- human-readable reasons for matches
- optional intro request or connection action

Source of truth:

- tenant portfolio index
- tenant controller capabilities

Not allowed:

- direct matching from raw page-local widget state

## Screen 9: Operator Notification and Campaign Surface

Purpose:

- let operators automate founder communications around portal quality and freshness

Operator actions:

- configure intake follow-up
- send portal-ready notifications
- nudge sparse profiles
- request updates from specific widget classes
- trigger bulk founder-context refresh campaigns

## Widget State Model

```text
default   = showcase
dropdown  = lightweight expansion + gap cues
drilldown = full review + provenance + editing + confirmable AI proposals
```

## User Journey Map

## Journey A: Founder onboarding and first publish

```mermaid
flowchart LR
  A["Founder submits intake"] --> B["System builds initial portal datapack"]
  B --> C["Portal is auto-generated"]
  C --> D["Founder receives portal-ready notification"]
  D --> E["Founder opens networking portal"]
  E --> F["Founder sees default widget states"]
  F --> G["System flags low-signal widgets"]
  G --> H["Founder opens dropdown or drilldown"]
  H --> I["Founder adds context through floating agent"]
  I --> J["AI proposes widget updates"]
  J --> K["Founder reviews and confirms"]
  K --> L["Controller applies update"]
```

## Journey B: Ongoing founder enrichment

```mermaid
sequenceDiagram
  participant Founder
  participant Portal
  participant Agent as Contextualization Agent
  participant Controller
  participant Tenant as Tenant Controller

  Founder->>Portal: Open floating agent
  Founder->>Agent: Submit text/document/context/update
  Agent->>Controller: Create AI enrichment proposal
  Controller-->>Portal: Return widget-scoped proposal
  Founder->>Portal: Confirm update
  Portal->>Controller: Submit confirmed mutation
  Controller->>Controller: Update portfolio truth + provenance
  Controller->>Tenant: Request tenant index refresh
  Tenant-->>Portal: Future search and match quality improves
```

## Journey C: Operator-driven refresh campaign

1. Operator identifies stale or sparse profiles.
2. Operator configures a notification or campaign.
3. Founders receive update request.
4. Founders add context through portal widgets or floating agent.
5. Confirmed updates refresh portfolio truth and tenant intelligence.

## Event And Schema Spec

## Core Domain Objects

### `PortfolioDataPack`

Canonical per-portal truth used for founder-facing rendering.

### `PortfolioWidget`

A content surface with:

- owned fields
- state model
- completeness rules
- edit policy

### `ContextSubmission`

Founder- or operator-provided input accepted by the contextualization agent.

### `EnrichmentProposal`

AI-generated suggested change scoped to one or more widgets.

### `TenantPortfolioIndexRecord`

Normalized cross-portal tenant read model for search, matching, and insights.

### `NotificationCampaign`

Operator-authored or automated outreach for portal updates.

## Suggested TypeScript Shapes

```ts
type ContextSubmissionKind = "text" | "document" | "context" | "update";

type ContextSubmission = {
  id: string;
  portalId: string;
  actorId: string | null;
  actorType: "founder" | "operator" | "system";
  kind: ContextSubmissionKind;
  text?: string | null;
  fileRef?: string | null;
  metadata?: Record<string, unknown>;
  createdAt: string;
};

type EnrichmentProposal = {
  id: string;
  portalId: string;
  widgetIds: string[];
  sourceSubmissionId: string | null;
  summary: string;
  changes: Array<{
    canonicalPath: string;
    previousValue: unknown;
    proposedValue: unknown;
  }>;
  status: "proposed" | "edited" | "confirmed" | "rejected" | "reverted";
  provider?: string | null;
  model?: string | null;
  createdAt: string;
  confirmedAt?: string | null;
};

type WidgetGapSignal = {
  widgetId: string;
  severity: "low" | "medium" | "high";
  reason: string;
  suggestedAction: string;
  detectedAt: string;
};

type NotificationCampaign = {
  id: string;
  tenantId: string;
  audience: "all_founders" | "segment" | "specific_portals";
  purpose: "portal_ready" | "update_request" | "context_refresh" | "stale_profile_nudge";
  status: "draft" | "scheduled" | "sent" | "cancelled";
  targetPortalIds: string[];
  subject: string;
  body: string;
  scheduledAt?: string | null;
  sentAt?: string | null;
};
```

## Required Event Types

### Bootstrap and intake

- `INTAKE_SUBMITTED`
- `PORTAL_BOOTSTRAPPED`
- `PORTAL_READY_NOTIFICATION_REQUESTED`
- `PORTAL_READY_NOTIFICATION_SENT`

### Widget quality and guidance

- `WIDGET_GAP_DETECTED`
- `WIDGET_GAP_DISMISSED`
- `WIDGET_GUIDANCE_VIEWED`

### Context ingestion

- `CONTEXT_SUBMITTED`
- `DOCUMENT_INGESTED`
- `AI_ENRICHMENT_PROPOSED`
- `AI_ENRICHMENT_EDITED`
- `AI_ENRICHMENT_CONFIRMED`
- `AI_ENRICHMENT_REJECTED`
- `AI_ENRICHMENT_REVERTED`

### Portfolio truth updates

- `PORTFOLIO_WIDGET_UPDATED`
- `PORTFOLIO_PACKET_REBUILT`
- `PORTFOLIO_PUBLISHED_SNAPSHOT_REFRESHED`

### Tenant intelligence

- `TENANT_INDEX_REFRESH_REQUESTED`
- `TENANT_INDEX_REFRESHED`
- `TENANT_MATCH_QUERY_EXECUTED`
- `TENANT_MATCHES_RECOMPUTED`

### Operator automation

- `NOTIFICATION_CAMPAIGN_CREATED`
- `NOTIFICATION_CAMPAIGN_SCHEDULED`
- `NOTIFICATION_CAMPAIGN_SENT`
- `FOUNDER_BULK_UPDATE_REQUESTED`

## Event Rules

- AI proposal events may not directly mutate founder-visible truth.
- Confirm events are the mutation boundary for founder-facing updates.
- Tenant intelligence refresh should happen after meaningful truth changes.
- Bulk operator notifications should be recorded as first-class events.

## Engineering Architecture

## Core Principle

```text
intake truth
-> portfolio truth
-> proposal review
-> confirmed controller mutation
-> tenant-wide intelligence refresh
```

## System Layers

### 1. Intake Layer

Responsibilities:

- collect structured founder/application data
- classify required fields
- trigger first portal bootstrap

Primary output:

- intake payload and normalized accelerator patch

### 2. Portfolio Layer

Responsibilities:

- own per-portal truth
- own widget contracts
- own default/dropdown/drilldown rendering model
- own provenance and activity

Repo ownership:

- `src/lib/accelerator/portfolio/*`
- `src/components/accelerator/portfolio/*`

### 3. Contextualization Layer

Responsibilities:

- accept text, documents, context, and updates
- parse or summarize input
- map inferred changes to the correct widget
- emit proposals, not direct writes

### 4. Controller Layer

Responsibilities:

- validate mutations
- apply confirmed changes
- preserve provenance
- update datapack and packet state
- emit downstream events

### 5. Tenant Controller Layer

Responsibilities:

- read normalized published portal truth
- build tenant portfolio index
- power AI search, founder matching, cohort insights, and recommendations

Repo ownership:

- `src/lib/accelerator/tenant-controller/*`

### 6. Notification and Automation Layer

Responsibilities:

- send portal-ready notifications
- send widget-specific update prompts
- send bulk founder context refresh requests
- support operator-configured automation

## Target Data Flow

```mermaid
flowchart TD
  A["Intake submission"] --> B["Portfolio bootstrap"]
  B --> C["Founder portal render model"]
  C --> D["Default / dropdown / drilldown widgets"]
  D --> E["Floating contextualization agent"]
  E --> F["AI proposal engine"]
  F --> G["Proposal review card"]
  G --> H["Controller-confirmed mutation"]
  H --> I["Updated portfolio datapack + snapshot"]
  I --> J["Tenant index refresh"]
  J --> K["AI search / matching / operator automation"]
```

## Write Authority Rules

- Intake may create initial truth.
- AI may propose changes.
- Founder or authorized operator confirmation may commit changes.
- Route handlers should become thin transport layers.
- Tenant controller should recommend or propose, not directly rewrite arbitrary portal fields.

## Required Boundaries

### Belongs in `portfolio/`

- per-portal truth
- widget contracts
- render model
- provenance
- latest activity
- widget-local editing semantics

### Belongs in `tenant-controller/`

- cross-portal normalization
- tenant-wide search
- founder matching
- cohort insights
- recommendations

### Belongs in shell / UI composition

- header
- portal framing
- navigation
- launcher controls
- visual orchestration

### Does not belong in route handlers

- duplicated patch logic
- duplicated provenance logic
- hidden business rules for widget ownership

## Pre-Start Engineering Requirements

Before implementation expands, these rules should be locked:

1. Canonical mutation boundary is `proposal -> confirm -> controller apply`.
2. Widget ownership lives in shared widget definitions, not shell files.
3. Tenant search and matching consume tenant index records, not page-local widget state.
4. Sensitive fields are classified before broader tenant-level discovery.
5. Notification automation has explicit audience, purpose, and event logging.

## MVP Release Scope

### MVP 1

- intake bootstraps portal
- founder sees initial networking profile
- system flags incomplete widgets
- contextualization agent accepts text and updates
- AI creates reviewable widget proposals
- founder confirms and visible widget updates

### MVP 2

- document ingestion
- tenant AI search and founder matching
- operator-configured nudges and campaigns
- bulk update requests for founder context

### MVP 3

- stronger cohort intelligence
- automated recommendation loops
- richer operator decision surfaces

## Success Metrics

- percentage of founders who visit portal after intake
- percentage of founders who confirm at least one AI proposal
- reduction in sparse-profile rate
- improvement in matchable tenant profiles
- number of operator update campaigns completed
- average time from intake submission to credible networking profile

## Acceptance Criteria

- intake can generate first founder-visible portal state
- widgets expose default/dropdown/drilldown clearly
- contextualization agent can ingest text, document, context, and update inputs
- AI proposals are reviewable before visible truth changes
- confirm action updates canonical portfolio truth through controller semantics
- tenant intelligence reads from normalized cross-portal data
- operator notifications and bulk update requests are first-class system actions

## Open Questions

- Which founder-facing fields are safe for broad tenant discovery by default?
- Should document ingestion create one proposal per widget or one grouped proposal with widget sections?
- Should operator review be required for some high-impact proposal classes?
- Which notifications are fully automated versus operator-approved?
- Should some widget gaps block publish quality states while others remain soft prompts?
