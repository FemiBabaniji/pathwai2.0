# Portal Template System Phased Implementation Plan

This document turns the current portal/template audit into a concrete implementation sequence.

It is deliberately grounded in the current repo shape:

- canonical editor: `src/components/dashboard/RevenueRoomClientPortal.tsx`
- canonical instance storage: `engagements.portal_state`
- automation room creation: `src/app/api/automation/v1/rooms/route.ts`
- current non-portal template system: `render_templates`

Companion product spec:

- [PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md](./PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md)
- [PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md](./PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md)

The goal is to move from:

- one engagement-scoped portal document

to:

- real portal templates
- immutable template versions
- engagement instances with lineage
- instance overlays
- a unified ledger read model

without breaking Sarah’s working flow.

## Current state

What is real today:

- `RevenueRoomClientPortal` is the canonical portal editor/runtime.
- `engagements.portal_state` is the authority for `revenueRoom` and `revenueRoomPresentation`.
- the public portal reads published revenue-room state plus published room snapshots.
- automation can create rooms through `POST /api/automation/v1/rooms`.
- automation outbound webhooks exist and can notify `n8n`.
- observations, signals, events, and document runs already exist as separate ledgers.

What is not real yet:

- portal templates as first-class runtime records
- immutable portal template versions
- `engagement -> template version` lineage
- overlay storage separate from the resolved portal document
- template-bound listener config, workflow config, and document recipes
- one unified instance ledger API

## Non-goals

Do not do these in the first template pass:

- do not overload `render_templates`
- do not make the public portal render directly from template tables
- do not auto-upgrade existing instances to new template versions
- do not rebuild the whole portal editor at the same time as the template model

## Core rule

Keep `engagements.portal_state` as the compatibility render document until V1.3 is stable.

That means:

- template versions are resolved into the same `revenueRoom` and `revenueRoomPresentation` shape the editor already uses
- template-bound engagements still materialize a resolved portal document into `portal_state`
- the editor and public portal can stay mostly unchanged while template lineage and overlays are added around them

This is the lowest-risk path.

## Namespace rule

Do not build the new portal template system on `/api/templates` or `render_templates`.

That system already means something else in this repo:

- room schema
- render intents
- render layer presets

Create a separate namespace:

- routes: `/api/portal-templates/*`
- tables: `portal_templates`, `portal_template_versions`

## V1

### Objective

Ship one polished, engagement-scoped portal flow with a single effective template path, but do not expose a true template runtime yet.

### Product scope

- make the stage hero match the intended product surface
- make one action system canonical
- keep the current compiler path from workspace/use-case presets into runtime widgets
- keep `engagements.portal_state` authoritative

### Required UI/runtime changes

1. Render the full stage surface already present in `StageConfig`.

Implement in `RevenueRoomClientPortal`:

- render `secondaryAction`
- render a real advisor card from `owner`, `ownerRole`, `ownerNote`
- show a client-facing stage progress indicator, not just builder-stage pills

2. Choose one action model.

Recommended V1 choice:

- keep stage-level `actions` as the canonical client-facing action system
- treat `action_registry` as legacy compatibility input
- stop promoting `action_registry` as the primary authoring path for new portals

3. Keep the current compiler boundary.

The repo already does:

- richer workspace preset families
- richer workspace stage/use-case config
- compile down into a smaller live widget runtime

That is good enough for V1. Do not replace it yet.

### Schema changes

None required for the first cut.

Optional metadata only if needed:

```sql
alter table public.engagements
  add column if not exists portal_compiler_version integer not null default 1;
```

### Route changes

None required for the first cut.

### Files to change

- `src/components/dashboard/RevenueRoomClientPortal.tsx`
- `src/lib/workspace/widget-registry.ts`
- `src/lib/workspace/use-case-config.ts`

### Acceptance criteria

- the live portal shows hero, advisor, actions, and widget grid cleanly
- `secondaryAction` is visible where configured
- the client can understand stage progress without entering builder mode
- one new portal can be created and published without touching legacy editor paths
- the current Sarah automation flow still works

### Tests

Add or expand:

- portal public rendering tests
- portal state save/publish tests
- action rendering tests
- one smoke test for `RevenueRoomClientPortal` stage/action behavior

## V1.2

### Objective

Introduce real portal templates and immutable template versions, but keep instance rendering copy-based for compatibility.

This is the phase where templates become real records.

### Runtime model

- `engagement` remains the instance record
- a template version resolves to `{ revenueRoom, revenueRoomPresentation }`
- creating an instance from a template copies the resolved payload into `engagements.portal_state`
- the engagement also stores lineage to the template and template version used

This gives you:

- template history
- reproducible origin
- backwards compatibility with the existing editor/runtime

### Schema additions

```sql
create table if not exists public.portal_templates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  slug text not null,
  name text not null,
  description text null,
  current_version_id uuid null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, slug)
);

create table if not exists public.portal_template_versions (
  id uuid primary key default gen_random_uuid(),
  template_id uuid not null references public.portal_templates(id) on delete cascade,
  version_number integer not null,
  status text not null check (status in ('draft', 'published', 'deprecated')),
  payload_json jsonb not null,
  listener_config_json jsonb not null default '{}'::jsonb,
  automation_config_json jsonb not null default '{}'::jsonb,
  document_recipe_config_json jsonb not null default '{}'::jsonb,
  compiler_version integer not null default 1,
  published_by uuid null references auth.users(id),
  published_at timestamptz null,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique (template_id, version_number),
  check (jsonb_typeof(payload_json) = 'object'),
  check (jsonb_typeof(listener_config_json) = 'object'),
  check (jsonb_typeof(automation_config_json) = 'object'),
  check (jsonb_typeof(document_recipe_config_json) = 'object')
);

alter table public.portal_templates
  add constraint portal_templates_current_version_fk
  foreign key (current_version_id)
  references public.portal_template_versions(id)
  deferrable initially deferred;

alter table public.engagements
  add column if not exists portal_template_id uuid null references public.portal_templates(id),
  add column if not exists portal_template_version_id uuid null references public.portal_template_versions(id),
  add column if not exists portal_instance_mode text not null default 'embedded'
    check (portal_instance_mode in ('embedded', 'template_bound'));
```

### Template version payload shape

For V1.2, keep the payload close to the current editor shape:

```json
{
  "revenueRoom": {},
  "revenueRoomPresentation": {},
  "editorMetadata": {
    "workspaceUseCaseId": "optional",
    "stageTemplateIds": {}
  }
}
```

Do not invent a second incompatible portal payload.

### Route additions

Create a new namespace:

- `GET /api/portal-templates`
- `POST /api/portal-templates`
- `GET /api/portal-templates/[templateId]`
- `PATCH /api/portal-templates/[templateId]`
- `GET /api/portal-templates/[templateId]/versions`
- `POST /api/portal-templates/[templateId]/versions`
- `POST /api/portal-templates/[templateId]/versions/[versionId]/publish`

Add create-from-template paths:

- internal create path: extend `POST /api/engagements`
- automation create path: extend `POST /api/automation/v1/rooms`

New request fields:

```json
{
  "portalTemplateId": "uuid",
  "portalTemplateVersionId": "uuid optional"
}
```

Behavior:

- if template fields are absent: current behavior
- if template fields are present: resolve version, seed `portal_state`, set lineage columns

### Route changes

1. `POST /api/automation/v1/rooms`

Add:

- `portalTemplateId`
- `portalTemplateVersionId`

If provided:

- resolve template version
- materialize `revenueRoom` and `revenueRoomPresentation`
- create engagement with lineage columns set
- still seed `room_schema` and participants normally

2. `POST /api/engagements`

Add the same template fields for internal manual creation.

### Service additions

Add a small portal-template service layer:

- `src/lib/portal-templates/types.ts`
- `src/lib/portal-templates/repository.ts`
- `src/lib/portal-templates/resolve.ts`
- `src/lib/portal-templates/instantiate.ts`

Core functions:

- `loadPortalTemplateVersion(templateId, versionId?)`
- `resolvePortalTemplatePayload(version)`
- `instantiateEngagementPortalFromTemplate(args)`

### UI additions

Do not rewrite the editor yet.

Add only:

- a simple template index page or drawer under a new route
- template publish action
- “create engagement from template” flow

### Migration strategy

Existing engagements remain:

- `portal_instance_mode = 'embedded'`
- `portal_template_id = null`
- `portal_template_version_id = null`

No forced backfill.

Optional operator tool:

- “Create template draft from this engagement”

That is enough to bootstrap the first real template.

### Acceptance criteria

- one tenant can create and publish a portal template
- a new engagement can be created from a template version
- the new engagement opens in the current portal editor with the correct content
- template lineage is stored on the engagement
- existing non-template engagements still work unchanged
- automation create-room can create from a template version

### Tests

Add:

- template CRUD tests
- template publish tests
- engagement creation from template tests
- automation create-room with template tests
- regression tests proving legacy embedded engagements still render

## V1.3

### Objective

Convert template-bound engagements from “copied template payload” into “template lineage + explicit overlay,” while keeping `portal_state` as the resolved compatibility document.

This is the phase where you get real template instances.

### Runtime model

After V1.3, a template-bound engagement is:

- template version
- optional overlay
- resolved output materialized into `engagements.portal_state`

So the instance model becomes real, while the editor and public portal can still read the resolved state they already understand.

### Schema additions

```sql
create table if not exists public.engagement_portal_overlays (
  id uuid primary key default gen_random_uuid(),
  engagement_id uuid not null unique references public.engagements(id) on delete cascade,
  template_version_id uuid not null references public.portal_template_versions(id) on delete cascade,
  overlay_json jsonb not null default '{}'::jsonb,
  overlay_state text not null default 'clean'
    check (overlay_state in ('clean', 'has_overrides', 'conflicted')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_by uuid null references auth.users(id),
  updated_at timestamptz not null default now(),
  check (jsonb_typeof(overlay_json) = 'object')
);
```

Optional but recommended:

```sql
alter table public.engagements
  add column if not exists portal_overlay_updated_at timestamptz null;
```

### Overlay contract

Do not store a second full portal copy in `overlay_json`.

Store only the changed subtree payload:

- stage widget edits
- presentation overrides
- stage-level action overrides

For V1.3, subtree merge is acceptable.
Stable-ID patch operations can wait until a later phase.

### Route additions

- `GET /api/engagements/[id]/portal-instance`
- `GET /api/engagements/[id]/portal-overlay`
- `PATCH /api/engagements/[id]/portal-overlay`
- `GET /api/engagements/[id]/ledger`

Optional but high-value:

- `POST /api/engagements/[id]/portal-template/promote-draft`

### Route behavior

1. `GET /api/engagements/[id]/portal-instance`

Return:

- engagement template refs
- template version summary
- overlay summary
- resolved payload
- published state summary

2. `PATCH /api/engagements/[id]/portal-overlay`

Behavior:

- load template version payload
- merge overlay payload
- resolve final `{ revenueRoom, revenueRoomPresentation }`
- update `engagement_portal_overlays`
- materialize resolved result back into `engagements.portal_state`

3. `GET /api/engagements/[id]/ledger`

Return a merged timeline from:

- `raw_observations`
- `intelligence_signals`
- `engagement_events`
- `document_generation_runs`
- client activity events where available

### Editor changes

At this phase, the editor should stop writing directly to `portal_state` for template-bound engagements.

Instead:

- embedded engagements keep current autosave behavior
- template-bound engagements write to `portal-overlay`
- the server resolves and materializes the compatibility document into `portal_state`

This is the key mode split.

### Service additions

Add:

- `src/lib/portal-templates/overlay.ts`
- `src/lib/portal-templates/materialize.ts`
- `src/lib/portal-templates/ledger.ts`

Core functions:

- `resolveEngagementPortalInstance(engagementId)`
- `mergeTemplatePayloadWithOverlay(templatePayload, overlayJson)`
- `materializeResolvedPortalToEngagement(engagementId, resolvedPayload)`
- `buildEngagementLedger(engagementId)`

### Materialization rule

For V1.3, keep these fields in sync:

- `portal_state.revenueRoom`
- `portal_state.revenueRoomPresentation`
- publish flow still writes:
  - `publishedRevenueRoom`
  - `publishedRevenueRoomPresentation`
  - `publishedClientRooms`

That means:

- public portal routes can stay mostly unchanged
- portal invites can stay mostly unchanged
- the editor can migrate incrementally

### Acceptance criteria

- a template-bound engagement stores only lineage plus overlay changes
- editing a template-bound engagement no longer mutates template payload directly
- resolved portal output still renders in the current editor and public portal
- one ledger endpoint returns a unified timeline for a single engagement
- one engagement can be promoted into a draft template without manual JSON copying

### Tests

Add:

- overlay merge tests
- template-bound autosave tests
- materialization tests
- ledger aggregation tests
- publish tests for template-bound engagements

## V1.4

Not required for the first real template-instance cut, but this is the next obvious phase.

### Objective

Template upgrades and diffs.

### Likely additions

- `POST /api/engagements/[id]/portal-upgrade/preview`
- `POST /api/engagements/[id]/portal-upgrade/apply`

Add:

- template version diffing
- overlay compatibility checks
- upgrade preview UI

This is where “move one old Sarah from v1 to v2” becomes safe.

## Recommended execution order

### Sequence

1. Finish V1 portal surface
2. Add `portal_templates` and `portal_template_versions`
3. Extend create-room flows to instantiate from template versions
4. Add template lineage to engagements
5. Add overlay table and template-bound autosave mode
6. Add unified ledger API
7. Add promote-to-template-draft helper
8. Add upgrade preview later

### Why this order

- it preserves the current working portal
- it preserves Sarah’s automation flow
- it avoids mixing template lineage, overlays, and upgrade semantics in one change
- it keeps the public portal stable while the authoring model evolves

## Practical cut lines

### “Good enough to ship a first portal template”

Ship after V1.2 if:

- one published template can create new engagements
- new engagements record template lineage
- those engagements render correctly in the existing portal runtime

### “Real template instances”

Ship after V1.3 if:

- template-bound engagements write overlays instead of copying full payloads
- resolved portal output still materializes cleanly into `portal_state`
- ledger aggregation exists

## Bottom line

The clean path is:

- V1: polish the engagement-scoped portal you already have
- V1.2: add real portal templates and immutable versions
- V1.3: add overlays and ledger so template instances are real

Do not merge the portal template system into `render_templates`.
Do not rewrite the public portal to consume template tables directly in the first pass.
Use template resolution plus materialized `portal_state` as the compatibility bridge.

That gets you from current code to real template instances without breaking the product already in motion.
