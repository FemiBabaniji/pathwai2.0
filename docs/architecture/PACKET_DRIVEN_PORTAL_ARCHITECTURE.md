# Packet-Driven Portal Architecture

Status: Architecture contract  
Audience: Product engineering, platform engineering, AI implementation agents  
Last Updated: 2026-04-29

Related implementation reference:

- [BFN_FOUNDER_INTAKE_ENRICHMENT_LEGEND.md](./BFN_FOUNDER_INTAKE_ENRICHMENT_LEGEND.md) — widget-by-widget direct-map versus AI-enriched legend for the BFN founder pipeline

## North Star

The portal is not manually designed page-by-page.

It is a rendered projection of a canonical Data Packet.

The Controller listens to edits, client interactions, ingestion events, and enrichment processes, then converts those events into approved packet mutations.

Widgets are only display and edit surfaces. They do not own truth.

- The Data Packet owns truth.
- The Controller owns change.
- Widgets own rendering.
- Listeners own events.
- Resolvers own projection.
- Policies own permission and visibility.
- The Widget Shell owns layout composition.

## Mental Model

Use React and reducer mental models, but apply them to portal operations rather than only to browser UI.

```txt
Data Packet = state
Widgets = components
Shell = layout/render tree
Controller = event handler + reducer/orchestrator
Listeners = subscriptions/effects
Ingestion = external state updates
Hidden processing = derived state / background jobs
Approval = commit gate
Published portal = rendered projection
```

Closest engineering patterns:

- React state model
- Redux or Zustand reducer discipline
- CQRS
- Event sourcing
- Workflow orchestration
- Headless CMS-style content modelling
- Rules and policy engines

## Canonical System Flow

```txt
CRM / Form / Email / Meeting / Operator Input
                  ↓
              Ingestion
                  ↓
             Data Packet
                  ↓
        Widget Prop Resolver
                  ↓
            Portal Shell
                  ↓
             Client View
                  ↓
        Client Interactions
                  ↓
             Controller
                  ↓
          Data Packet Updates
                  ↓
             Re-render
```

Rules:

- The Data Packet is the single source of truth.
- The Portal Shell does not invent business information.
- The Controller does not mutate the UI directly.
- Widgets receive resolved props and render.

## Current Repo Mapping

These are the nearest current equivalents in this codebase:

- `Data Packet`
  - accelerator: [src/lib/accelerator/packet/types.ts](/Users/femiade/CoArray/src/lib/accelerator/packet/types.ts)
  - accelerator projector entry: [src/lib/accelerator/projector/build-portal-state.ts](/Users/femiade/CoArray/src/lib/accelerator/projector/build-portal-state.ts)
- `Published portal projection`
  - accelerator snapshot builder: [src/lib/accelerator/projection/build-presentation.ts](/Users/femiade/CoArray/src/lib/accelerator/projection/build-presentation.ts)
  - public route render handoff: [src/app/portal/[slug]/page.tsx](/Users/femiade/CoArray/src/app/portal/%5Bslug%5D/page.tsx)
- `Shell`
  - accelerator shell entry: [src/components/accelerator/StartupPortfolioCanvas.tsx](/Users/femiade/CoArray/src/components/accelerator/StartupPortfolioCanvas.tsx)
- `Controller-like mutation layer`
  - accelerator packet mutation service: [src/lib/accelerator/update-packet/service.ts](/Users/femiade/CoArray/src/lib/accelerator/update-packet/service.ts)
  - intake writes: [src/app/api/intake/founder/route.ts](/Users/femiade/CoArray/src/app/api/intake/founder/route.ts), [src/app/api/intake/founder/airtable/route.ts](/Users/femiade/CoArray/src/app/api/intake/founder/airtable/route.ts), [src/app/api/intake/accelerator/route.ts](/Users/femiade/CoArray/src/app/api/intake/accelerator/route.ts)
  - operator update writes: [src/app/api/accelerator/portals/[id]/update/route.ts](/Users/femiade/CoArray/src/app/api/accelerator/portals/%5Bid%5D/update/route.ts)
- `Ownership and source policy`
  - packet ownership policy: [src/lib/accelerator/packet/ownership.ts](/Users/femiade/CoArray/src/lib/accelerator/packet/ownership.ts)

Important limitation:

- The accelerator path is packet-driven today, but it is not yet a full widget-instance and controller-event architecture.
- Some mutation flows still call packet rebuild services directly rather than dispatching through one generic controller event bus.

## Architectural Contract

Build and preserve a packet-driven portal rendering architecture.

The portal must not be hardcoded around arbitrary mock data.

It should render from a canonical `data_packet` object.

Each widget conceptually has:

1. `widget_type`
2. `widget_instance`
3. `data_binding`
4. `resolved_props`
5. visibility rules
6. edit permissions
7. interaction listeners

The controller is responsible for:

1. direct packet edits
2. ingestion updates
3. client interaction events
4. derived fields
5. hidden or internal processing
6. approval gates
7. publishing packet changes to the portal shell

## Core Objects

Target `DataPacket` shape:

```ts
type DataPacket = {
  id: string;
  engagementId: string;
  packetType: "founder_portfolio" | "property_owner" | "client_room";
  version: number;
  status: "draft" | "review" | "published";
  visibility: "internal" | "client_visible";
  data: {
    visible: Record<string, unknown>;
    internal: Record<string, unknown>;
    system: Record<string, unknown>;
  };
  meta: {
    createdAt: string;
    updatedAt: string;
    sourceSummary: unknown[];
    completeness: unknown;
  };
};
```

Target `WidgetInstance` shape:

```ts
type WidgetInstance = {
  id: string;
  packetId: string;
  widgetType: string;
  shellRegion: "hero" | "main" | "side" | "footer";
  orderIndex: number;
  binding: WidgetBinding;
  visibility: "internal" | "client_visible" | "operator_only";
  editable: boolean;
  settings?: Record<string, unknown>;
};
```

Target `WidgetBinding` shape:

```ts
type WidgetBinding = {
  mode: "direct" | "derived" | "manual" | "hybrid";
  paths: string[];
  resolver?: string;
};
```

Target `ControllerEvent` shape:

```ts
type ControllerEvent = {
  id: string;
  packetId: string;
  type:
    | "FIELD_EDITED"
    | "CLIENT_INTERACTION"
    | "INGESTION_RECEIVED"
    | "AI_ENRICHMENT_PROPOSED"
    | "APPROVAL_GRANTED"
    | "PUBLISH_REQUESTED";
  actor: {
    type: "client" | "operator" | "system" | "ai";
    id?: string;
  };
  payload: Record<string, unknown>;
  visibilityImpact: "none" | "internal_only" | "client_visible";
  requiresApproval: boolean;
  createdAt: string;
};
```

## Command / Read Split

CQRS discipline for portals:

- Write side
  - edit founder bio
  - ingest CRM update
  - record client interaction
  - approve AI enrichment
  - publish packet changes
- Read side
  - render founder portfolio
  - render owner portal
  - render operator workspace
  - render fleet and dashboard views

Widgets are read projections.

The controller handles write commands.

## Event-Sourcing Discipline

The system should remember what happened, not only the latest field values.

That means the runtime must be able to answer:

- who changed this field
- whether the value came from operator input, ingestion, AI, or client interaction
- whether the change was approved
- whether the change is client-visible or internal-only

This is the purpose of controller events, patch records, ingestion logs, and audit tables.

## Hidden / Internal Processing

Some data must influence the system without rendering directly to the client.

Examples:

- readiness score
- missing fields
- stale fields
- source confidence
- risk flags
- approval queue state
- operator notes

Therefore packet truth should be logically separated into:

- `data.visible`
- `data.internal`
- `data.system`

Client viewers must never receive internal or system-only fields through widget prop resolution unless a rule explicitly permits it.

## Rendering Flow

Target flow:

```ts
const packet = await getDataPacket(packetId);
const widgets = await getWidgetInstances(packetId);

return (
  <PortalShell>
    {widgets.map((widget) => (
      <WidgetRenderer
        key={widget.id}
        widget={widget}
        packet={packet}
        viewer="client"
      />
    ))}
  </PortalShell>
);
```

Target renderer contract:

```ts
export function WidgetRenderer({
  widget,
  packet,
  viewer,
}: {
  widget: WidgetInstance;
  packet: DataPacket;
  viewer: "client" | "operator";
}) {
  const Component = widgetRegistry[widget.widgetType];
  if (!Component) return null;

  const props = resolveWidgetProps({ widget, packet, viewer });
  if (!props) return null;

  return <Component {...props} />;
}
```

## Resolver Contract

All visible widget data must flow through resolvers.

The resolver must:

1. read allowed packet fields
2. apply viewer visibility rules
3. return props only for the current widget contract
4. refuse to leak internal or system-only fields to client viewers

## Controller Contract

Widgets and operator surfaces must not update packet truth directly.

They must dispatch events through a controller service or endpoint.

The controller must:

1. validate permissions
2. classify event type
3. create or normalize a patch
4. decide whether approval is required
5. apply the patch or queue it
6. increment packet version when applied
7. write audit and controller-event logs
8. trigger packet rebuild or projection refresh

## Ingestion Rule

Ingestion must not directly overwrite important client-visible fields.

Expected flow:

```txt
source payload received
→ normalize payload
→ compare against current packet
→ build proposed patch
→ require approval when needed
→ commit packet mutation
→ re-project portal
```

For BFN specifically:

- intake and Airtable may create and seed the portal
- once the founder has claimed the portal, founder-managed profile fields must not be overwritten by Airtable
- this rule is already partially enforced in [docs/BFN_FOUNDER_PACKET_OWNERSHIP_MATRIX.md](/Users/femiade/CoArray/docs/BFN_FOUNDER_PACKET_OWNERSHIP_MATRIX.md)

## Additional Guardrails

The biggest failure mode is not "bad UI." It is accidentally turning the system into a JSON page builder with AI glued on.

Protect this split:

```txt
Data Packet owns truth.
Controller owns change.
Widgets own rendering.
Listeners own events.
Resolvers own projection.
Policies own permission and visibility.
```

### 1. Packet Schema Versioning

Packets will evolve across verticals and over time. Every packet must declare its schema version.

```ts
type DataPacket = {
  id: string;
  packetType: "founder_portfolio" | "insurance_client" | "property_owner";
  schemaVersion: "founder_portfolio.v1";
  data: {
    visible: Record<string, unknown>;
    internal: Record<string, unknown>;
    system: Record<string, unknown>;
  };
};
```

Required discipline:

- `schemaVersion` on every packet
- migration functions for old packet versions
- backward-compatible resolvers during transitions
- packet-type-specific validation

### 2. Field Provenance

Important fields need provenance, not just values.

```ts
type FieldValue<T> = {
  value: T;
  source: string;
  sourceId?: string;
  confidence?: number;
  lastUpdatedAt: string;
  approvedBy?: string;
  visibility: "client_visible" | "internal_only" | "system_only";
};
```

The controller must be able to answer:

- where a value came from
- whether it was manually edited, ingested, inferred, or approved
- whether it is stale
- whether it is safe to render

Without provenance, the packet becomes operationally untrustworthy.

### 3. Draft Versus Published State

Do not let every write immediately change the client-facing portal.

Prefer one of these models:

- separate `draftData` and `publishedData`
- separate draft and published packet versions

```ts
type PacketPublicationState = {
  status: "draft" | "review" | "published";
  draftData: PacketData;
  publishedData: PacketData;
};
```

This lets operators edit, review, preview, and publish deliberately.

### 4. Visibility Policy Layer

Visibility must not live only inside widgets. It needs a reusable policy layer.

```ts
type VisibilityLevel =
  | "public"
  | "client_visible"
  | "authenticated_member"
  | "operator_only"
  | "admin_only"
  | "system_only";

declare function canViewField(input: {
  viewerRole: string;
  fieldPath: string;
  packetType: string;
  packetStatus: string;
}): boolean;
```

Resolvers should call policy helpers before handing data to widgets.

### 5. Patch Model, Not Full JSON Overwrite

Frontend and ingestion flows should produce patches, not overwrite whole packet blobs.

```ts
type PacketPatch = {
  op: "replace" | "add" | "remove";
  path: string;
  value?: unknown;
};
```

Why:

- auditability
- approval queues
- rollback
- conflict detection
- field-level permissions

### 6. Conflict Resolution

Multiple sources will eventually disagree on the same field. The controller needs explicit conflict handling.

```ts
type PacketConflict = {
  path: string;
  currentValue: unknown;
  incomingValue: unknown;
  currentSource: string;
  incomingSource: string;
  status: "open" | "resolved" | "ignored";
};
```

Recommended early rules:

- approved operator edits beat ingestion
- approved patches beat unapproved AI suggestions
- "newest value wins" is not a sufficient strategy
- internal and system fields may allow more automation than client-visible fields

### 7. Widget Contract Definitions

Each widget should declare what it depends on and what it may emit.

```ts
type WidgetContract = {
  type: string;
  requiredFields: string[];
  optionalFields: string[];
  emits: string[];
  editableFields: string[];
};
```

This enables:

- completeness checks
- widget readiness
- publish gating
- listener validation
- better tooling for AI implementers

### 8. Completeness Gates

Lifecycle and publishing rules should be first-class contracts, not ad hoc UI checks.

```ts
type StageGate = {
  stage: string;
  requiredFields: string[];
  requiredWidgets: string[];
  requiredApprovals: string[];
};
```

The controller decides whether a packet can move from `draft -> review -> published` or from one lifecycle stage to another.

### 9. Operator Review Queue

Controller intelligence needs an operator-visible queue.

```ts
type ReviewItem = {
  id: string;
  packetId: string;
  type:
    | "proposed_patch"
    | "missing_field"
    | "conflict"
    | "approval_required"
    | "client_request"
    | "stale_data";
  severity: "low" | "medium" | "high";
  title: string;
  description: string;
  actionLabel: string;
  status: "open" | "resolved" | "dismissed";
};
```

This is how operators see proposed changes, conflicts, stale data, and blocked publish states.

### 10. Event Taxonomy

Event names must be disciplined enough to support audit, analytics, and automation.

Prefer:

- `FIELD_EDITED`
- `PACKET_PATCH_PROPOSED`
- `PACKET_PATCH_APPROVED`
- `PACKET_PUBLISHED`
- `CLIENT_CONNECT_CLICKED`
- `CLIENT_MESSAGE_REQUESTED`
- `INGESTION_RECEIVED`
- `SOURCE_NORMALIZED`
- `WIDGET_PROPS_RESOLVED`
- `STAGE_ADVANCE_REQUESTED`
- `STAGE_ADVANCE_BLOCKED`

Avoid vague event names like `update`, `save`, `submit`, or `change`.

### 11. Listener Registry

Listeners should not be hidden across random widget files. Prefer a registry.

```ts
const listenerRegistry = {
  client_connect_clicked: [
    recordInteraction,
    createOperatorFollowUp,
    notifyFounder,
  ],
  schedule_clicked: [recordInteraction, incrementIntentScore],
  field_edited: [validatePatch, markPacketDirty, createAuditLog],
};
```

This keeps the event system extensible and reviewable.

### 12. Derived Fields

Some fields should always be computed, not manually edited.

Common examples:

- completion score
- relationship score
- days in stage
- last client activity time
- readiness status
- missing required fields
- staleness indicators

```ts
type DerivedFieldDefinition = {
  path: string;
  dependsOn: string[];
  compute: (packet: DataPacket) => unknown;
};
```

### 13. Override System

Operators need a deliberate override path when AI or ingestion is wrong.

```ts
type FieldOverride = {
  path: string;
  value: unknown;
  reason: string;
  actorId: string;
  createdAt: string;
  expiresAt?: string;
};
```

Rule:

- if a field has an active manual override, ingestion may suggest but should not auto-apply

### 14. Source Priority Rules

Source priority should be explicit, not implicit.

```ts
const sourcePriority = {
  operator: 100,
  client_form: 90,
  crm: 80,
  ingestion: 70,
  ai: 50,
  imported_csv: 30,
};
```

This gives the controller a policy basis for evaluating proposed changes.

### 15. Multi-View Rendering

The same packet should support multiple projected views.

Examples:

- public share view
- client or founder view
- operator view
- mentor view
- investor view
- admin view

This means the resolver contract is really:

```txt
data -> policy -> resolver -> widget props -> shell -> viewer-specific portal
```

### 16. Template Inheritance

Template layering should cascade cleanly:

```txt
tenant template
-> program template
-> fleet template
-> packet override
-> widget override
```

For BFN this may look like:

```txt
UofT Entrepreneurship base template
-> BFN program template
-> Smart Start cohort template
-> individual founder portfolio instance
```

Each layer may define:

- allowed widgets
- default layout
- required fields
- branding
- stage gates
- visibility rules
- copy defaults

### 17. Lifecycle Stage Integration

Packets should belong to an explicit lifecycle record, not float independently.

```ts
type LifecycleRecord = {
  id: string;
  packetId: string;
  currentStage: string;
  stageEnteredAt: string;
  gateStatus: "met" | "partial" | "blocked";
};
```

This is where the system becomes an operating layer rather than only a portal surface.

### 18. Field Permissions and Ownership

Permissions should be field-level where necessary.

```ts
type FieldPermission = {
  path: string;
  canView: string[];
  canEdit: string[];
  requiresApprovalFrom?: string[];
};
```

Example founder-portfolio split:

- founder edits bio, socials, pitch, contact
- program operator edits cohort, stage, goals, and internal notes
- mentors may comment without publishing
- admins edit template and policy contracts

### 19. Audit Log UX

Audit is not only a backend table concern. Operators should be able to see:

- who last changed a field
- whether a value came from Airtable, founder edit, operator action, or AI
- whether draft differs from published
- whether approval is pending

Trust requires a readable audit surface.

### 20. Widget Error and Fallback States

Each widget should have a render-state contract.

```ts
type WidgetRenderState =
  | "ready"
  | "missing_required_data"
  | "partial_data"
  | "loading"
  | "error"
  | "hidden_by_policy"
  | "pending_approval"
  | "stale";
```

That prevents silent failures and inconsistent portal states.

## Folder Target

The preferred long-form refactor target is:

```txt
src/
  app/
    api/
      controller/
        dispatch/
      packets/
      ingestion/

  components/
    portal-shell/
      PortalShell.tsx
      WidgetRenderer.tsx
      regions.ts
    widgets/
    controller/

  lib/
    packets/
      types.ts
      schema.ts
      get-packet.ts
      update-packet.ts
      apply-patch.ts
      resolve-widget-props.ts
    controller/
      types.ts
      dispatch-event.ts
      classify-event.ts
      apply-controller-event.ts
      approval-rules.ts
      visibility-rules.ts
      audit-log.ts
    widgets/
      registry.ts
      bindings.ts
      resolvers.ts
    ingestion/
      normalize-source-payload.ts
      create-proposed-patch.ts
      source-confidence.ts
```

This is a target architecture, not a statement that the current repo already fully matches it.

## Minimum Table Model

Minimum viable persistence model:

```txt
data_packets
widget_instances
controller_events
packet_patches
client_interactions
ingestion_events
```

The current codebase already has useful neighboring concepts like `engagements.portal_state`, `raw_observations`, `engagement_observation_sources`, and engagement events, but those are not yet the full generalized packet/controller schema.

## Verification Checklist

Any implementation claiming alignment with this architecture should pass these checks:

1. No widget imports sample founder data directly.
2. No widget fetches Supabase directly.
3. Every widget receives props through a renderer boundary.
4. The renderer calls a resolver layer.
5. The resolver enforces client versus operator visibility.
6. Client viewers do not receive `data.internal` or `data.system` by accident.
7. Direct edits flow through controller dispatch, not arbitrary table updates from widget components.
8. Controller mutations write event or audit records.
9. Client interaction clicks are persisted as interaction or controller events.
10. Ingestion creates reviewed or policy-aware packet mutations rather than blind overwrites.
11. Publishing uses packet status and version semantics.
12. Demo data is isolated in fixtures or seed builders rather than embedded inside production widgets.
13. Packets declare schema versions and migration expectations.
14. Important client-visible fields preserve provenance or source metadata.
15. Manual overrides block unsafe ingestion auto-apply.
16. Stage or publish gates can block incomplete packets.
17. Widgets declare contract requirements rather than ad hoc assumptions.
18. Multiple viewer roles can render the same packet without leaking internal fields.

## Anti-Patterns To Avoid

Do not allow these patterns to creep in:

- widgets fetching Supabase directly
- widgets writing packet truth directly
- hardcoded sample data embedded in production components
- one giant unversioned packet schema
- no draft versus published split
- AI updating visible fields without approval or policy review
- ingestion overwriting manual or founder-managed edits
- permissions enforced only in the frontend
- visibility decided by CSS hiding instead of policy
- vague event names like `update` for everything
- no provenance, no audit trail, and no source priority rules

## Recommended Implementation Order

Do not attempt the full system in one PR. The sane order is:

1. Data packet foundation
2. Widget registry and resolver
3. Portal shell and widget renderer
4. Controller dispatch with patch application and audit writes
5. Client interaction listeners
6. Ingestion normalization plus proposed patch flow
7. Draft versus published split
8. Completeness and stage gate engine

## BFN Interpretation

For the BFN/UofT founder profile specifically:

- the BFN shell is a white-label render surface
- the shell must remain packet-driven
- each shell block should become a widget or widget-like render module with explicit props
- lifecycle truth must come from packet fields, controller evaluation, and configured listener outcomes, not hidden JSX conditionals

That means the current shell work is acceptable only if it remains on the path toward:

`packet -> resolver/view-model -> widget props -> shell -> client portal`

not:

`hardcoded page component -> local mock object -> scattered side effects`
