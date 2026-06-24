# Relationship Workspace Redesign System

## Purpose

This system replaces the current portal-first mental model with a `relationship workspace with governed publication`.

The portal remains important, but it is no longer the source of truth.

The new system should answer:
- what is true
- who can change it
- what is approved
- what is client-visible
- where it came from
- when it became stale

## Product Boundary

### Canonical In This Product

- publication
- approvals
- client-visible decisions
- next actions
- provenance-backed summaries
- relationship status

### Synced Into This Product

- evidence
- notes
- artifacts
- commercial inputs
- delivery signals

### Not Canonical Here

- raw note capture
- full project management execution
- CRM internals
- raw file storage as the main system of record

## Core Objects

### Workspace

Represents the consultant-client relationship surface.

Owns:
- engagement linkage
- workspace identity
- stage view
- workflow track summaries
- publication context

Example shape:

```ts
type Workspace = {
  id: string;
  engagementId: string;
  templateId?: string | null;
  currentStageView: PortalStage;
  status: "active" | "archived";
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};
```

### Decision

Represents an explicit client-facing or internally-governed decision.

Examples:
- approve scope
- confirm recommendation
- approve kickoff
- confirm milestone direction

```ts
type Decision = {
  id: string;
  workspaceId: string;
  title: string;
  summary: string;
  decisionType: "commercial" | "delivery" | "stakeholder" | "strategic";
  state: "draft" | "proposed" | "approved" | "rejected" | "superseded";
  visibility: "internal" | "client_visible";
  ownerId: string;
  createdAt: string;
  updatedAt: string;
};
```

### Approval

Represents an approval request and its outcome.

Examples:
- internal signoff
- client approval
- legal approval
- commercial approval

```ts
type Approval = {
  id: string;
  workspaceId: string;
  targetType: "decision" | "publication_unit" | "artifact";
  targetId: string;
  approvalType: "internal" | "client" | "commercial" | "legal";
  state: "pending" | "approved" | "rejected" | "expired";
  requestedBy: string;
  requestedAt: string;
  resolvedBy?: string | null;
  resolvedAt?: string | null;
  note?: string | null;
};
```

### Artifact

Represents a governed artifact that can support a summary or be shown directly.

Examples:
- proposal memo
- scoped document
- pricing sheet
- implementation deck
- proof pack

```ts
type Artifact = {
  id: string;
  workspaceId: string;
  artifactType: "document" | "deck" | "link" | "recording" | "site";
  title: string;
  sourceUrl?: string | null;
  state: "draft" | "approved" | "published" | "stale";
  visibility: "internal" | "client_visible";
  createdAt: string;
  updatedAt: string;
};
```

### Stakeholder

Represents a person relevant to the relationship, not just a display contact.

Examples:
- buyer champion
- executive approver
- delivery lead
- client stakeholder

```ts
type Stakeholder = {
  id: string;
  workspaceId: string;
  name: string;
  role: string;
  organization?: string | null;
  email?: string | null;
  stakeholderType: "client" | "internal" | "approver" | "observer";
  influenceLevel?: "low" | "medium" | "high" | null;
  status: "active" | "inactive";
};
```

### Task

Represents a next action or relationship obligation.

Examples:
- send revised recommendation
- confirm kickoff attendees
- complete payment
- review agreement

```ts
type Task = {
  id: string;
  workspaceId: string;
  title: string;
  summary?: string | null;
  taskType: "client" | "internal" | "approval" | "delivery";
  state: "pending" | "in_progress" | "blocked" | "complete";
  visibility: "internal" | "client_visible";
  ownerStakeholderId?: string | null;
  dueAt?: string | null;
  blocker?: string | null;
  createdAt: string;
  updatedAt: string;
};
```

### Publication Unit

Represents the publishable block of client-visible truth.

This is the core replacement for page-level publish.

Examples:
- overview summary
- recommendation block
- pricing block
- stakeholder update block
- progress block

```ts
type PublicationUnit = {
  id: string;
  workspaceId: string;
  sectionType: WorkspaceSectionType;
  objectType:
    | "decision"
    | "approval"
    | "artifact"
    | "task"
    | "summary"
    | "contact";
  objectId?: string | null;
  draftContent: Record<string, unknown>;
  publishedContent?: Record<string, unknown> | null;
  state: "draft" | "proposed" | "approved" | "published" | "disputed" | "stale";
  version: number;
  publishedAt?: string | null;
  publishedBy?: string | null;
};
```

### Provenance Link

Tracks where a visible statement came from.

```ts
type ProvenanceLink = {
  id: string;
  workspaceId: string;
  targetType: "publication_unit" | "decision" | "artifact";
  targetId: string;
  sourceType: "meeting" | "note" | "file" | "integration" | "manual" | "ai_draft";
  sourceId?: string | null;
  authoredBy?: string | null;
  confidence?: "low" | "medium" | "high" | null;
  createdAt: string;
};
```

## Workflow Model

## Stage View

Keep stage as the visible narrative:

```ts
type PortalStage =
  | "intake"
  | "discovery"
  | "proposal"
  | "payment_pending"
  | "active_plan"
  | "ongoing_review";
```

But stage is no longer the sole truth.

## Workflow Tracks

These drive the real operational state.

```ts
type WorkflowTrack =
  | "commercial"
  | "delivery"
  | "stakeholder"
  | "evidence";
```

Example track model:

```ts
type WorkspaceTrackState = {
  workspaceId: string;
  track: WorkflowTrack;
  state: "not_started" | "active" | "blocked" | "complete";
  summary?: string | null;
  updatedAt: string;
};
```

### Rule

`currentStageView` is derived from track and object truth, not manually treated as the only lifecycle state.

## Authority States

Use explicit authority states across objects and publication units:

```ts
type AuthorityState =
  | "draft"
  | "proposed"
  | "approved"
  | "published"
  | "disputed"
  | "stale";
```

### Meaning

- `draft`
  editable, not authoritative
- `proposed`
  intended for approval or review
- `approved`
  accepted as authoritative internally or by target approver
- `published`
  client-visible authoritative state
- `disputed`
  challenged and no longer fully trusted
- `stale`
  upstream source changed after approval or publication

## Visibility Model

```ts
type VisibilityScope =
  | "internal"
  | "approved_internal"
  | "client_visible";
```

### Rule

No object moves to `client_visible` without explicit publication semantics.

## Versioning Model

Page-level snapshots are not enough.

Need:
- object version
- publication unit version
- publication event history
- restore target

Example:

```ts
type PublicationVersion = {
  id: string;
  publicationUnitId: string;
  version: number;
  content: Record<string, unknown>;
  state: "published" | "restored";
  createdBy: string;
  createdAt: string;
};
```

## Rendering Model

The portal becomes a view over canonical objects.

## Rendering Layers

### 1. Object Layer

Canonical objects:
- decision
- approval
- task
- artifact
- stakeholder
- publication unit

### 2. Section Layer

Section types:

```ts
type WorkspaceSectionType =
  | "overview"
  | "mutual_action_plan"
  | "recommended_plan"
  | "proof"
  | "pricing"
  | "stakeholders"
  | "resources"
  | "contact";
```

Each section renders a filtered set of publication units and canonical objects.

### 3. Widget Layer

Widgets remain render primitives only.

They do not own truth.
They format truth into UI.

## Widget System Redesign

The widget system should be redesigned, but demoted.

It remains useful as the rendering and editing primitive, not as the product architecture.

### New Widget Role

Widgets should do only these jobs:
- render canonical objects
- render publication units
- render section-specific UI states
- provide local interaction patterns for editing and review

Widgets should not do these jobs:
- define workflow truth
- define publication truth
- define approval truth
- define stage truth
- act as the long-term source of client-visible state

### New Widget Hierarchy

The widget system should sit under:

```ts
workspace -> stage view -> section -> publication units / canonical objects -> widget renderers
```

That means:
- `workspace` owns the relationship context
- `stage view` chooses the narrative frame
- `section` chooses what kind of room block is being shown
- `publication units` and canonical objects provide the actual content/state
- `widgets` choose how that content is rendered

### Widget Types

Keep widgets, but recategorize them by role.

#### Object Widgets

Render a first-class object directly.

Examples:
- `decision_card`
- `approval_status`
- `task_list`
- `artifact_gallery`
- `stakeholder_list`

#### Summary Widgets

Render a publication unit or synthesized object summary.

Examples:
- `overview_summary`
- `recommendation_summary`
- `progress_summary`
- `pricing_summary`

#### Reference Widgets

Render supporting material.

Examples:
- `document_gallery`
- `site_preview`
- `resource_links`

#### Action Widgets

Render an explicit next action or approval step.

Examples:
- `approve_decision_cta`
- `sign_agreement_cta`
- `complete_payment_cta`
- `review_next_steps`

### Widget Contracts

Each widget should declare what it is allowed to render.

Example:

```ts
type WidgetContract = {
  type: string;
  renders:
    | "decision"
    | "approval"
    | "artifact"
    | "stakeholder"
    | "task"
    | "publication_unit";
  allowedSections: WorkspaceSectionType[];
  allowedStages: PortalStage[];
  editableFields: string[];
  supportsProvenance: boolean;
  supportsApprovalState: boolean;
};
```

This is the key redesign rule:

Do not let every widget render everywhere.

The current system has some stage compatibility already. Keep that idea, but make it stricter and object-aware.

### Widget Instances

Widget instances should stop storing primary authored truth as raw payload blobs where possible.

Instead, a widget instance should mostly store:
- layout
- renderer options
- object binding
- publication unit binding

Example:

```ts
type WorkspaceWidgetInstance = {
  id: string;
  widgetType: string;
  sectionType: WorkspaceSectionType;
  stageView: PortalStage;
  bindsTo: {
    objectType?: "decision" | "approval" | "artifact" | "stakeholder" | "task";
    objectId?: string | null;
    publicationUnitId?: string | null;
  };
  placement: {
    order: number;
    width: "full" | "half";
    slide?: number;
  };
  visible: boolean;
  rendererOptions?: Record<string, unknown>;
};
```

### Editing Model

The widget editing model should also change.

#### Inline Editing Stays

Keep:
- click-to-edit
- blur/enter/escape exit
- contextual drawer

#### But Inline Editing Must Target Real Objects

When editing happens, it should mutate:
- a decision draft
- a task
- a publication unit draft
- an artifact summary

It should not primarily mutate a free-form widget payload blob.

### Widget Registry Redesign

The registry should move from “all widgets that exist” to “widgets allowed for a section/object context.”

Better shape:

```ts
type SectionWidgetRegistry = Record<
  WorkspaceSectionType,
  {
    allowedWidgetTypes: string[];
    defaultWidgetTypes: string[];
  }
>;
```

And each widget type should map to a renderer contract:

```ts
type WidgetRendererRegistry = Record<
  string,
  {
    contract: WidgetContract;
    render: (props: WidgetRenderProps) => React.ReactNode;
  }
>;
```

### Widget System Rules

- Widgets render truth, they do not define truth.
- Widgets may draft content, but only into governed draft states.
- Widgets must declare allowed stages and sections.
- Widgets must declare what object types they render.
- Widgets cannot publish autonomously.
- Widgets cannot bypass provenance or approval rules.
- Widget layout state is separate from relationship truth.

### What To Keep From Current Widget System

- stage compatibility rules
- section-aware grouping
- click-to-edit pattern
- slide-out detail surface
- explicit width/order placement
- specialized renderers for important room surfaces

### What To Remove From Current Widget System

- treating widget payload as the primary source of truth
- free-form add-anything mental model
- page-builder semantics
- snapshot-only content ownership
- weak distinction between authored content and authoritative content

### Migration Strategy For Widgets

Use this migration path:

1. keep current widgets rendering as-is
2. introduce object bindings and publication-unit bindings
3. dual-read from old payloads and new canonical objects
4. move major widgets first:
   - recommendation/proposal
   - payment/approval
   - next steps/tasks
   - documents/artifacts
   - stakeholder updates
5. keep old payloads only as compatibility fallback
6. eventually reduce widget payloads to renderer options only

### End State

The end-state widget system is:
- strict
- object-bound
- section-aware
- stage-aware
- publication-aware
- provenance-aware

That is the right redesign.

The widget system should survive, but only as the rendering layer under the relationship workspace model.

## UI System

## Dashboard-Aligned Portal Style

The portal should use the same visual language as the dashboard.

Do not create a separate portal brand system.

### Keep Aligned With Dashboard

- type scale
- border treatment
- radius family
- chip and button styling
- panel and drawer styling
- neutral-first palette
- spacing rhythm

### Change Only These Things

- portal density
- viewport behavior
- room hierarchy
- contextual drawer behavior
- section emphasis

### Styling Rules

- no landing-page hero treatment inside portal stages
- no oversized promotional blocks inside proposal or payment views
- no heavy nested card-on-card-on-card stacks unless hierarchy truly requires it
- use dashboard panel surfaces first, not bespoke portal chrome
- use one calm main canvas with lighter section separation
- use stronger surfaces only for approvals, decisions, and primary actions
- keep reference and supporting material visually quieter

### View-Type Styling

#### Embedded Editable Portal
- compact density
- dashboard panel shell
- room body scroll
- right drawer styled like dashboard side panel

#### Embedded Preview Portal
- compact density
- no hard clipping
- no always-open inspector

#### Full Portal Preview
- dashboard-aligned section and panel styling
- client-facing but not presentation-deck styling

#### Slideshow
- keep stage frame
- remove any marketing-page visual behavior

### Styling Anti-Patterns To Avoid

- big gradients in proposal/payment canvases
- oversized hero copy inside the portal body
- equal visual weight across all blocks
- promotional feature grids inside operational room surfaces
- bespoke portal styling that drifts away from dashboard

### Summary Rule

Preserve dashboard visual language.

Change portal information architecture and density, not visual identity.

## View Types

### 1. Embedded Editable Portal

Used in dashboard studio.

Rules:
- viewport-bounded shell
- internal scroll in room body
- slide-out right drawer for selected object/widget details
- compact density

### 2. Embedded Preview Portal

Used in workspace/onboarding or preview contexts.

Rules:
- compact density
- no hard clipping shell
- no permanent inspector

### 3. Full Portal Preview

Used for direct preview route or full-page review.

Rules:
- client-facing rendering
- approval and publication state visible to internal reviewer where needed
- no builder feel

### 4. Slideshow / Stage Walkthrough

Used when stage-by-stage presentation is the main experience.

Rules:
- stage navigation
- bounded frame
- stage summary stays narrative, not authoritative truth source

## Drawer System

The right drawer is contextual only.

It should show:
- source/provenance
- approval state
- style controls
- publication state
- action controls

It should not be the main editing environment for the whole room.

## AI System

AI should only draft into known semantic slots.

AI may:
- propose summary copy
- propose decision framing
- propose task phrasing
- propose proof summaries

AI may not:
- publish autonomously
- bypass approval states
- invent authority
- replace source-backed truth silently

## Operational System

## Drift

Published or approved content becomes `stale` when upstream source changes materially.

## Failure States

The product must surface:
- broken sync
- missing provenance
- stale published state
- disputed content
- approval pending
- partial publication

## Audit

Need durable history for:
- who changed what
- who approved what
- what was published
- what the client saw
- what changed after publication

## Required Invariants

- No client-visible content without explicit publication authority.
- Every published object must have provenance or explicit manual authorship.
- Internal-only and client-visible states must be hard-separated.
- Stage must never contradict underlying workflow truth.
- Source changes must not silently overwrite published client truth.
- Approval status must be explicit and durable.
- Restore must target versioned publication units.
- Drift and failure states must be visible.
- Permissions must be enforced server-side.

## Mapping From Current System

### Keep

- stage-based narrative
- section-first portal structure
- widgets as render primitives
- compact portal shell
- slide-out drawer
- draft/published UX cues

### Demote

- page snapshot as truth
- widget payloads as primary content authority
- stage as sole workflow state

### Replace

- page-level publish model
- flat portal-state ownership
- UI-first editing assumptions

## Immediate Implementation Priority

Build the system in this order:

1. canonical object schema
2. object state transitions
3. publication/version model
4. provenance
5. permissions and visibility
6. workflow tracks
7. compatibility adapter from current portal state
8. repoint portal rendering

## Summary

The redesign system is:

- `relationship workspace` as the product boundary
- `authoritative objects` as the source of truth
- `publication units` as the client-visible truth layer
- `stage` as orchestration and narrative
- `sections` as room structure
- `widgets` as rendering primitives
- `drawer` as contextual detail

That is the point where the portal stops being a polished composition surface and becomes serious software.
