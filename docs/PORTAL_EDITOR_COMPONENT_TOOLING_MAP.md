# Portal Editor Component Tooling Map

This document describes the canonical V1 portal editor at the component, state, and API level so product and engineering can build tools against the real system.

It is intentionally grounded in the current implementation, not the older portal widget docs and not the removed legacy editor.

## Canonical editor entrypoint

The live editor starts at `src/app/dashboard/portal-preview/[engagementId]/page.tsx`.

- `PortalPreviewPage` loads the engagement, client, contacts, recent events, and workspace settings, then passes them into `RevenueRoomClientPortal`.
- This page is the canonical internal edit surface for one engagement-scoped portal.
- It is not a reusable template management app. It is a builder for one engagement preview backed by `engagements.portal_state`.

Relevant implementation:

- `src/app/dashboard/portal-preview/[engagementId]/page.tsx:130`
- `src/app/dashboard/portal-preview/[engagementId]/page.tsx:142`
- `src/app/dashboard/portal-preview/[engagementId]/page.tsx:222`

## Top-level editor shell

The core runtime is `RevenueRoomClientPortal` in `src/components/dashboard/RevenueRoomClientPortal.tsx`.

This one component currently owns almost the entire portal editor system:

- presentation state
- stage generation
- persisted widget overlays
- widget editing
- action widget execution
- room hydration
- sidebar projection
- invite/share state
- autosave

Relevant implementation:

- `src/components/dashboard/RevenueRoomClientPortal.tsx:5599`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:5603`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:5634`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:5674`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:5723`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:5883`

## Primary state contracts

These are the main shapes tool builders should understand.

### Widget kinds

The editor supports a local registry of widget kinds:

- `summary`
- `action_registry`
- `next_steps`
- `data_grid`
- `documents`
- `faq`
- `timeline`
- `payment`
- `updates`

Direction note:

- These are current runtime/editor implementation kinds, not the desired long-term authoring model.
- The registry migration plan is documented in [WIDGET_REGISTRY_BLOCK_LIBRARY_ENACTMENT_PLAN.md](/Users/femiade/CoArray/docs/WIDGET_REGISTRY_BLOCK_LIBRARY_ENACTMENT_PLAN.md:1), which moves authoring toward preset-first block-library entries derived from `workspace/widget-registry`.

Relevant implementation:

- `src/components/dashboard/RevenueRoomClientPortal.tsx:65`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:275`

### `RoomWidget`

This is the canonical unit of portal content.

Fields:

- `id`
- `kind`
- `eyebrow`
- `title`
- `body`
- `bullets`
- `tags`
- `dataFields`
- `tone`
- `layout`
- `primaryButton`
- `secondaryButton`
- `actionItems`

Relevant implementation:

- `src/components/dashboard/RevenueRoomClientPortal.tsx:122`

### `ActionWidgetAction`

This is the embedded action model used only by `action_registry` widgets.

Fields:

- `id`
- `type`
- `mode`
- `title`
- `detail`
- `cta`
- `targetSection`
- `targetRoomKey`
- `linkUrl`
- `requestDescription`
- `responsePlaceholder`

Supported modes:

- `room_section`
- `upload_file`
- `submit_text`
- `external_link`

Relevant implementation:

- `src/components/dashboard/RevenueRoomClientPortal.tsx:84`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:87`

### `StageConfig`

Each portal stage is a full presentation bundle, not just a label.

Fields include:

- stage identity and labels
- owner information
- stage task list
- attention/action items
- stage widget stack

Relevant implementation:

- `src/components/dashboard/RevenueRoomClientPortal.tsx:148`

### `PersistedRevenueRoomState`

This is the persisted draft/published widget tree for the new editor.

It stores:

- `currentStage`
- `stageConfigs[stage].widgets`

Relevant implementation:

- `src/components/dashboard/RevenueRoomClientPortal.tsx:183`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:4604`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:4651`

### `PersistedPortalPresentationState`

This stores the presentation overrides around the room, not the widgets themselves.

It includes:

- workspace branding
- logo mode and image/text
- client/contact labels
- owner labels
- room title
- service and commercial labels
- use case selection
- stage template ids

Relevant implementation:

- `src/components/dashboard/RevenueRoomClientPortal.tsx:188`

## How the editor is composed

The live system breaks down into six practical layers.

### 1. Stage/template compiler

`buildStages(...)` produces default `StageConfig[]` from presentation data plus optional consultant use-case templates.

This is important for tooling because the saved room is not fully standalone. The final stage map is:

- generated stage defaults
- plus persisted widget overrides
- plus attention overrides

That means any diff tool or migrator needs to understand both the generated base and the persisted overlay.

Relevant implementation:

- `src/components/dashboard/RevenueRoomClientPortal.tsx:1825`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:5634`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:5690`

### 2. Widget canvas/runtime

The canvas is the per-stage widget list. Each widget renders through `WidgetCard(...)`.

Important behavior:

- `WidgetCard` is the general renderer for all normal widgets.
- `action_registry` is a special case that diverts to `ActionRegistryWidgetCard`.
- widget selection, insertion, deletion, and ordering are all local React state changes on the stage widget array.

Relevant implementation:

- `src/components/dashboard/RevenueRoomClientPortal.tsx:3485`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:3510`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:6108`

### 3. Action widget subsystem

This is the most important subsystem if you want to build tools.

The action system is not a separate domain model. It is embedded JSON inside one widget kind.

How it works:

- author configures action steps in the editor
- runtime resolves each action into a step descriptor
- upload/text actions are considered complete by inspecting room blocks with matching `metadata.actionId`
- public/client submissions write new blocks into `engagement_rooms`

Core execution functions:

- `collectPersistedActionSubmissions(...)`
- `resolveConfiguredActionStepDescriptor(...)`
- `ConfiguredActionInlinePreview(...)`
- `ConfiguredActionProgressNav(...)`
- `ActionRegistryWidgetCard(...)`

Relevant implementation:

- `src/components/dashboard/RevenueRoomClientPortal.tsx:2581`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:2622`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:3007`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:3187`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:3371`

What this means for tooling:

- there is no standalone action table to lint against
- action correctness depends on `targetSection`, `targetRoomKey`, and `mode`
- completion depends on block metadata conventions
- an action validator is a very high-value tool

### 4. Builder panel

`PanelContent(...)` is the builder-side editing surface.

It has two modes:

- `registry`: add widgets from the local registry
- `editor`: edit the selected widget

For normal widgets, it edits:

- eyebrow
- title
- body
- tone
- layout
- bullet lines
- data fields
- button labels

For `action_registry`, it edits:

- action ordering
- action type
- action behavior mode
- action title
- CTA label
- client-facing detail
- linked sidebar section
- target contribution room
- request description
- response placeholder
- external URL

Relevant implementation:

- `src/components/dashboard/RevenueRoomClientPortal.tsx:3926`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:4038`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:4110`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:4234`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:4257`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:4295`

### 5. Sidebar projection layer

The portal sidebar is not separately authored. It is projected from:

- current stage config
- presentation state
- `engagementRooms`
- runtime uploads

The sidebar sections are:

- `Messages`
- `Files`
- `Forms`
- `Contracts`
- `Billing`

Core shapes:

- `SidebarSectionData`
- `EngagementRoomSummary`
- `ActionSubmissionEntry`

Core functions:

- `buildSidebarSectionsData(...)`
- `SidebarSectionView(...)`

Relevant implementation:

- `src/components/dashboard/RevenueRoomClientPortal.tsx:4436`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:4451`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:4459`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:4703`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:4932`

What this means for tooling:

- sidebar QA should inspect projection inputs, not just rendered output
- room/action mismatches show up here first
- file/form/contract/billing widgets are partly presentation shells over room/backend data

### 6. Controls/back-office panel

`ControlsBack(...)` is effectively a built-in debugging and operations surface.

Tabs:

- `backend`
- `ingestion`

What it currently exposes:

- mock/live-looking backend system records
- ingestion source cards
- consultant use case selection
- stage template assignment
- branding overrides
- manual preview data

Relevant implementation:

- `src/components/dashboard/RevenueRoomClientPortal.tsx:5089`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:5124`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:5158`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:5290`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:5320`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:5455`

What this means for tooling:

- this is the natural place to mount preflight, validation, and diagnostics tools
- it already frames the room as “systems + ingestion + presentation”

## Persistence model

The canonical editor persists into `engagements.portal_state`.

Key top-level fields for the new editor:

- `revenueRoom`
- `revenueRoomPresentation`
- `publishedRevenueRoom`
- `publishedRevenueRoomPresentation`
- `publishedClientRooms`

Relevant route behavior:

- `GET /api/engagements/[id]/portal-state`
- `PATCH /api/engagements/[id]/portal-state`
- `POST /api/engagements/[id]/portal-state` with `publish` or `restore_published`

Relevant implementation:

- `src/app/api/engagements/[id]/portal-state/route.ts:91`
- `src/app/api/engagements/[id]/portal-state/route.ts:116`
- `src/app/api/engagements/[id]/portal-state/route.ts:143`
- `src/app/api/engagements/[id]/portal-state/route.ts:190`
- `src/app/api/engagements/[id]/portal-state/route.ts:221`

Important current behavior:

- autosave writes `revenueRoom` and `revenueRoomPresentation`
- the route now merges incoming `portalState` into the existing JSON before normalization
- publish copies draft state into published revenue-room fields and snapshots client-visible rooms

Relevant implementation:

- `src/components/dashboard/RevenueRoomClientPortal.tsx:5883`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:5895`

## Room and block substrate

Action widgets and client contributions do not persist into `revenueRoom`. They persist into engagement rooms and blocks.

Internal editor room hydration:

- `GET /api/engagements/[id]/rooms`

Public/client room hydration:

- `GET /api/portal/[slug]/rooms/[roomKey]`

Client-written context:

- `POST /api/portal/[slug]/context`

Client-uploaded files:

- `POST /api/portal/[slug]/upload`

Internal file upload for action widgets:

- `POST /api/engagements/[id]/files`

Internal text block creation:

- `POST /api/engagements/[id]/rooms/[roomKey]/blocks`

Relevant implementation:

- `src/app/api/engagements/[id]/rooms/route.ts:10`
- `src/app/api/engagements/[id]/rooms/route.ts:118`
- `src/app/api/portal/[slug]/rooms/[roomKey]/route.ts:11`
- `src/app/api/portal/[slug]/rooms/[roomKey]/route.ts:37`
- `src/app/api/portal/[slug]/context/route.ts:9`
- `src/app/api/portal/[slug]/context/route.ts:88`
- `src/app/api/portal/[slug]/upload/route.ts:9`
- `src/app/api/portal/[slug]/upload/route.ts:115`
- `src/app/api/engagements/[id]/files/route.ts:8`
- `src/app/api/engagements/[id]/files/route.ts:92`
- `src/app/api/engagements/[id]/rooms/[roomKey]/blocks/route.ts:42`
- `src/app/api/engagements/[id]/rooms/[roomKey]/blocks/route.ts:127`

Important consequence:

- widgets describe requests
- room blocks capture responses
- action completion is inferred by joining those two layers

## Publish and share layer

Invites are gated on the portal being published.

Relevant routes:

- `GET /api/engagements/[id]/portal-invites`
- `POST /api/engagements/[id]/portal-invites`

Important behavior:

- invite list returns whether the portal is published
- invite creation is blocked until `publishedRevenueRoom` exists with `publishedAt`

Relevant implementation:

- `src/app/api/engagements/[id]/portal-invites/route.ts:107`
- `src/app/api/engagements/[id]/portal-invites/route.ts:146`
- `src/app/api/engagements/[id]/portal-invites/route.ts:154`
- `src/app/api/engagements/[id]/portal-invites/route.ts:192`

## Stable tooling surfaces

These are the safest current seams for tool-building.

### 1. Portal state linter

Lint:

- invalid widget kinds
- duplicate widget ids
- invalid layout/tone combinations
- empty required widget fields
- invalid stage ids
- bad token placeholders in template mode

Best input:

- `revenueRoom`
- `revenueRoomPresentation`

### 2. Action registry validator

Lint:

- actions missing `targetSection` for `room_section`
- actions missing `targetRoomKey` for `upload_file` or `submit_text`
- `external_link` actions missing `linkUrl`
- unreachable contribution rooms
- duplicate action ids
- actions pointing at non-client-edit rooms

Best input:

- widget JSON from `revenueRoom`
- room list from `GET /api/engagements/[id]/rooms`

### 3. Publish preflight

Check:

- portal has at least one stage and widget
- current stage is valid
- action widgets do not point to missing rooms
- contribution rooms exist and are client editable
- invite gating will succeed
- published room snapshot can be generated

Best place to surface:

- `ControlsBack`

### 4. Portal diff viewer

Diff:

- draft vs published
- generated stage defaults vs persisted overrides
- stage-by-stage widget changes
- action config changes
- presentation label changes

Critical nuance:

- compare normalized persisted state, not raw JSON
- understand that current output is “generated defaults + overrides”

### 5. Room binding inspector

Map:

- each action item
- its target room or sidebar section
- matching submitted blocks
- completion state

This is the most useful diagnostic when clients say “the checklist didn’t update.”

### 6. Token/template inspector

Show:

- literal text values
- tokenized preview values
- placeholder replacement coverage

Important limitation:

- current template mode is string substitution, not a real context binding engine

Relevant implementation:

- `src/components/dashboard/RevenueRoomClientPortal.tsx:5825`
- `src/components/dashboard/RevenueRoomClientPortal.tsx:5857`

## Do not build against these surfaces

Avoid building new tools against:

- `ClientPortalWidgets`
- `src/components/portal/widgets/*`
- old `draft/published` snapshot editing as the primary authoring model

Those are not the canonical V1 editor anymore.

## Recommended tool roadmap

If the goal is to make the editor operable and easier to extend, build tools in this order:

1. `portal-state` normalizer + linter
2. action registry validator
3. publish preflight panel
4. draft vs published diff viewer
5. room binding inspector
6. migration/export utility for stage/widget JSON

## Bottom line

The canonical portal editor is not a generic widget platform with a separate action engine.

It is a single engagement-scoped builder with four real persistence layers:

- `revenueRoom` for stage/widget configuration
- `revenueRoomPresentation` for branding and copy overrides
- `engagementRooms` and `engagement_blocks` for client contributions
- published revenue-room and room snapshots for the public portal

If you build tools against those four layers, they will match the real system.
If you build against the old generalized widget docs, they will drift.
