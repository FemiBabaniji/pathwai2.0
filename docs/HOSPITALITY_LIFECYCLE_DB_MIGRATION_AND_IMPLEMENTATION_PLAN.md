# Hospitality Lifecycle DB Migration And Implementation Plan

## Purpose

This document turns the lifecycle-rendering architecture into a concrete implementation plan for this repo.

It is designed to sit on top of the current system, not replace it in one cut:

- `portal_templates` already exists and is tenant-scoped.
- `engagements` is still the outer case container.
- `engagement_events`, `engagement_rooms`, `engagement_blocks`, `raw_observations`, `document_generation_runs`, and the ledger tables already exist.
- hospitality currently projects lifecycle state onto `engagements.portal_state` instead of persisting a canonical lifecycle record.

The target end state is:

```txt
intake packet
-> ledger facts + lifecycle events
-> lifecycle record
-> portal instance projection
-> customer portal / control room
```

The key rule is:

> The database owns lifecycle definitions, lifecycle records, template versions, and published portal instances.
> Code owns the evaluator, projector, schema validation, and safety guarantees.

---

## Current Foundation In Repo

### Existing tables we should keep and integrate

- `portal_templates`
  - created in [055_portal_templates.sql](../supabase/migrations/055_portal_templates.sql)
  - currently stores `draft`, `published`, `version`, and tenant ownership
- `engagements.portal_state`
  - added in [032_engagement_portal_state.sql](../supabase/migrations/032_engagement_portal_state.sql)
  - currently acts as the live published portal snapshot
- `document_generation_runs`
  - created in [046_live_deal_room_signals_and_document_runs.sql](../supabase/migrations/046_live_deal_room_signals_and_document_runs.sql)
- ledger layer:
  - `engagement_slot_definitions`
  - `engagement_slot_values`
  - `engagement_stage_exit_criteria`
  - `engagement_document_templates`
  - `engagement_deliverables`
  - created in [059_ledger_foundation.sql](../supabase/migrations/059_ledger_foundation.sql)
- seeded hospitality template rows and vertical seeding
  - [067_tenant_vertical_lifecycle_seeds.sql](../supabase/migrations/067_tenant_vertical_lifecycle_seeds.sql)

### Existing code we should evolve, not duplicate

- template loading
  - `src/lib/hospitality/repositories/template-repository.ts`
- lifecycle contracts
  - `src/lib/hospitality/domain/lifecycle-record.ts`
  - `src/lib/hospitality/domain/transitions.ts`
- lifecycle projector
  - `src/lib/hospitality/projector/lifecycle-projector.ts`
- route-side writeback
  - `src/lib/hospitality/projector/portal-writeback.ts`
- public portal read path
  - `src/app/api/portal/[slug]/route.ts`
- customer writeback routes
  - `src/app/api/portal/[slug]/upload/route.ts`
  - `src/app/api/portal/[slug]/context/route.ts`
- legacy portal synthesis path
  - `src/lib/hospitality/automation-room.ts`
- owner UI heuristic layer that should shrink over time
  - `src/lib/hospitality/owner-portal-display.ts`
  - `src/components/dashboard/hospitality/CorporateBlockTree.tsx`
  - `src/components/dashboard/hospitality/CustomerPortalView.tsx`

---

## Design Principles

1. `engagements` remains the external object the app routes through.
2. `lifecycle_records` becomes the canonical hospitality case file.
3. `portal_templates` remains the template root, but versioned content moves into `portal_template_versions`.
4. `portal_instances` replaces `engagements.portal_state` as the published projection authority.
5. `engagements.portal_state` stays as a transitional cache until cutover is complete.
6. The portal editor can configure rules, but only as validated declarative JSON.
7. No tenant-authored lifecycle or template logic executes as code.

---

## Target Data Model

### New tables

- `lifecycle_definitions`
- `lifecycle_definition_versions`
- `lifecycle_records`
- `lifecycle_events`
- `portal_template_versions`
- `portal_instances`
- `portal_instance_versions`

### Existing tables to keep using as evidence/input layers

- `engagement_events`
- `engagement_slot_values`
- `engagement_deliverables`
- `document_generation_runs`
- `raw_observations`
- `engagement_rooms`
- `engagement_blocks`

---

## Supabase Migration Set

The migration set below is intentionally additive. It avoids a risky big-bang replacement of `engagements.portal_state`.

### Migration 068: `068_lifecycle_definitions.sql`

Purpose:

- add tenant-owned lifecycle contracts
- separate lifecycle definition identity from versioned content

#### Tables

```sql
CREATE TABLE IF NOT EXISTS public.lifecycle_definitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  record_type TEXT NOT NULL
    CHECK (record_type IN ('owner_property', 'corporate_account', 'investor_inquiry', 'immigration_case')),
  description TEXT,
  is_system BOOLEAN NOT NULL DEFAULT false,
  active_version_id UUID,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (tenant_id, slug)
);

CREATE TABLE IF NOT EXISTS public.lifecycle_definition_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lifecycle_definition_id UUID NOT NULL REFERENCES public.lifecycle_definitions(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  version INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'archived')),
  definition_json JSONB NOT NULL
    CHECK (jsonb_typeof(definition_json) = 'object'),
  schema_version INT NOT NULL DEFAULT 1,
  notes TEXT,
  published_at TIMESTAMPTZ,
  published_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (lifecycle_definition_id, version)
);
```

#### Notes

- `active_version_id` should be added after `lifecycle_definition_versions` exists, then backfilled.
- `definition_json` should hold:
  - stage registry
  - transition rules
  - next-action rules
  - blocker rules
  - visibility rules
  - reminder thresholds

#### RLS

- mirror the tenant-member access model used by `portal_templates`
- same tenant-owner / tenant-member / platform-admin access pattern

#### Seed

- insert one definition per vertical/persona:
  - owner hospitality
  - corporate hospitality
  - investor hospitality
  - immigration

---

### Migration 069: `069_portal_template_versions.sql`

Purpose:

- stop treating `portal_templates.draft` and `portal_templates.published` as the long-term version model
- keep `portal_templates` as identity + current pointers

#### Tables

```sql
CREATE TABLE IF NOT EXISTS public.portal_template_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  portal_template_id UUID NOT NULL REFERENCES public.portal_templates(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  version INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'archived')),
  template_json JSONB NOT NULL
    CHECK (jsonb_typeof(template_json) = 'object'),
  branding_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(branding_json) = 'object'),
  schema_version INT NOT NULL DEFAULT 1,
  notes TEXT,
  published_at TIMESTAMPTZ,
  published_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (portal_template_id, version)
);
```

#### Alter existing table

```sql
ALTER TABLE public.portal_templates
  ADD COLUMN IF NOT EXISTS active_draft_version_id UUID REFERENCES public.portal_template_versions(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS active_published_version_id UUID REFERENCES public.portal_template_versions(id) ON DELETE SET NULL;
```

#### Backfill

- create version `1` from current `draft`
- create version `1` published row from current `published` if present
- set active pointers

#### Transitional compatibility

- keep `draft` and `published` columns for one or two releases
- stop writing to them after app cutover
- eventually remove them in a later migration

---

### Migration 070: `070_lifecycle_records.sql`

Purpose:

- create the canonical lifecycle case file

#### Table

```sql
CREATE TABLE IF NOT EXISTS public.lifecycle_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  engagement_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  lifecycle_definition_version_id UUID NOT NULL REFERENCES public.lifecycle_definition_versions(id) ON DELETE RESTRICT,
  record_type TEXT NOT NULL
    CHECK (record_type IN ('owner_property', 'corporate_account', 'investor_inquiry', 'immigration_case')),
  subject_id UUID,
  owner_contact_id UUID,
  source_intake_packet_id UUID,
  current_stage_key TEXT NOT NULL,
  qualification_status TEXT NOT NULL DEFAULT 'unknown',
  readiness_status TEXT NOT NULL DEFAULT 'unknown',
  priority_score NUMERIC(8,3),
  blocked_reason TEXT,
  next_action_json JSONB
    CHECK (next_action_json IS NULL OR jsonb_typeof(next_action_json) = 'object'),
  assigned_operator_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  state_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(state_json) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (engagement_id)
);
```

#### What belongs in `state_json`

- qualification domain summaries
- booking state
- signature state
- derived document states
- surfaced owner-safe status string if needed as cache
- operator-only internal state fragments

#### What should not go in `state_json`

- full template shape
- full portal snapshot
- duplicate raw intake payload
- duplicate room blocks

---

### Migration 071: `071_lifecycle_events.sql`

Purpose:

- separate lifecycle-specific transitions and causality from generic `engagement_events`

#### Table

```sql
CREATE TABLE IF NOT EXISTS public.lifecycle_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  lifecycle_record_id UUID NOT NULL REFERENCES public.lifecycle_records(id) ON DELETE CASCADE,
  engagement_event_id UUID REFERENCES public.engagement_events(id) ON DELETE SET NULL,
  caused_by_lifecycle_event_id UUID REFERENCES public.lifecycle_events(id) ON DELETE SET NULL,
  event_code TEXT NOT NULL,
  event_scope TEXT NOT NULL
    CHECK (event_scope IN ('customer', 'operator', 'system', 'automation')),
  transition_from_stage TEXT,
  transition_to_stage TEXT,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(payload_json) = 'object'),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_type TEXT,
  automation_account_id UUID REFERENCES public.automation_accounts(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

#### Event taxonomy to seed in app code

- `intake_submitted`
- `record_normalized`
- `owner_file_uploaded`
- `owner_context_submitted`
- `blocker_logged`
- `blocker_cleared`
- `qualification_approved`
- `proposal_generated`
- `proposal_approved`
- `strategy_call_booked`
- `agreement_sent`
- `agreement_viewed`
- `agreement_signed`
- `stage_regressed`
- `stage_advanced`

#### Bridge strategy

- every new hospitality write should append:
  - one `engagement_event`
  - one `lifecycle_event`
- `lifecycle_events.engagement_event_id` keeps cross-system traceability

---

### Migration 072: `072_portal_instances.sql`

Purpose:

- move published customer portal authority out of `engagements.portal_state`

#### Tables

```sql
CREATE TABLE IF NOT EXISTS public.portal_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  engagement_id UUID NOT NULL REFERENCES public.engagements(id) ON DELETE CASCADE,
  lifecycle_record_id UUID NOT NULL REFERENCES public.lifecycle_records(id) ON DELETE CASCADE,
  portal_template_version_id UUID NOT NULL REFERENCES public.portal_template_versions(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'published'
    CHECK (status IN ('draft', 'published', 'superseded', 'archived')),
  current_version INT NOT NULL DEFAULT 1,
  published_snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb
    CHECK (jsonb_typeof(published_snapshot_json) = 'object'),
  last_projected_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (engagement_id, status) DEFERRABLE INITIALLY DEFERRED
);

CREATE TABLE IF NOT EXISTS public.portal_instance_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  portal_instance_id UUID NOT NULL REFERENCES public.portal_instances(id) ON DELETE CASCADE,
  version INT NOT NULL,
  snapshot_json JSONB NOT NULL
    CHECK (jsonb_typeof(snapshot_json) = 'object'),
  projected_from_lifecycle_event_id UUID REFERENCES public.lifecycle_events(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (portal_instance_id, version)
);
```

#### Cutover rule

- public portal route should read `portal_instances.published_snapshot_json`
- `engagements.portal_state` remains a synchronized cache during migration

---

### Migration 073: `073_hospitality_backfill.sql`

Purpose:

- backfill current owner/corporate/investor hospitality engagements into the new model

#### Backfill steps

1. create lifecycle definitions and initial published versions for hospitality
2. create portal template versions from existing `portal_templates`
3. create one `lifecycle_record` per hospitality engagement
4. derive initial stage from:
   - current hospitality `revenueRoom.currentStage`
   - existing projector rules
5. create one `portal_instance` per hospitality engagement
6. seed one `portal_instance_version` from the current projected snapshot

#### Backfill source mapping

- `engagements.phase`
  - coarse legacy phase
- `engagements.portal_state`
  - transitional hospitality snapshot
- `portal_templates`
  - template identity and content source
- `engagement_events`
  - prior action history
- `engagement_deliverables`
  - real document lifecycle if present

#### Safety

- only backfill rows where `engagements.persona in ('owner', 'corporate', 'investor')`
- only backfill tenant verticals already marked `hospitality`

---

### Migration 074: `074_hospitality_lifecycle_rpcs.sql`

Purpose:

- add stable DB-side helpers for projection, publish bookkeeping, and pointer updates

#### Recommended functions

- `append_lifecycle_event(...)`
- `set_active_lifecycle_definition_version(...)`
- `publish_portal_template_version(...)`
- `create_or_replace_portal_instance_snapshot(...)`
- `load_current_hospitality_runtime_context(p_engagement_id UUID)`

#### Scope

Keep these thin. They should:

- enforce referential integrity
- centralize version-pointer writes
- not contain the full lifecycle evaluation logic

The evaluator still belongs in application code.

---

### Migration 075: `075_cutover_engagement_portal_state.sql`

Purpose:

- finish cutover after application logic is switched

#### Steps

- make `engagements.portal_state` explicitly cache-only in code comments and naming
- optionally rename it later to `portal_state_cache`
- stop writing direct portal-authority data into it
- remove old portal-template `draft/published` JSON columns only after template-version cutover is stable

This migration should be delayed until production parity is proven.

---

## Lifecycle Definition JSON Contract

This is the shape the portal editor should write into `lifecycle_definition_versions.definition_json`.

```json
{
  "schemaVersion": 1,
  "stages": [
    {
      "key": "review",
      "label": "Review",
      "kind": "intake",
      "ownerSummary": "We're reviewing your property details."
    },
    {
      "key": "proposal",
      "label": "Proposal",
      "kind": "decision",
      "ownerSummary": "We've reviewed your property and prepared a recommended approach."
    },
    {
      "key": "agreement",
      "label": "Agreement",
      "kind": "closing",
      "ownerSummary": "We've aligned on the plan. Review and sign to begin onboarding."
    },
    {
      "key": "onboarding",
      "label": "Onboarding",
      "kind": "delivery",
      "ownerSummary": "We're preparing launch and onboarding."
    }
  ],
  "transitions": [
    {
      "from": "review",
      "to": "proposal",
      "when": [
        { "fact": "qualification.overall", "op": "eq", "value": "qualified" },
        { "fact": "deliverable.owner_brief.status", "op": "in", "value": ["approved", "sent"] }
      ]
    },
    {
      "from": "proposal",
      "to": "agreement",
      "when": [
        { "fact": "meetings.strategy_call.status", "op": "in", "value": ["held", "completed"] },
        { "fact": "proposal.acceptance.status", "op": "eq", "value": "accepted" }
      ]
    },
    {
      "from": "agreement",
      "to": "onboarding",
      "when": [
        { "fact": "agreement.signature.status", "op": "eq", "value": "signed" }
      ]
    }
  ],
  "nextActionRules": [
    {
      "stage": "review",
      "priority": 100,
      "when": [
        { "fact": "required_uploads.supporting_files.status", "op": "eq", "value": "missing" }
      ],
      "action": {
        "type": "upload",
        "label": "Upload supporting files",
        "description": "Upload supporting files to complete your review"
      }
    }
  ],
  "blockerRules": [
    {
      "priority": 100,
      "when": [
        { "fact": "required_uploads.supporting_files.status", "op": "eq", "value": "missing" }
      ],
      "blocker": {
        "kind": "missing_document",
        "label": "Supporting files requested",
        "ownerVisible": true
      }
    }
  ],
  "visibilityRules": [
    {
      "blockId": "owner-early-comps",
      "when": [
        { "fact": "record.current_stage_key", "op": "in", "value": ["proposal", "agreement"] }
      ]
    }
  ],
  "reminders": [
    {
      "key": "missing_supporting_files",
      "when": [
        { "fact": "required_uploads.supporting_files.status", "op": "eq", "value": "missing" }
      ],
      "delayHours": 48,
      "ownerChannel": "email",
      "operatorSignal": true
    }
  ]
}
```

### Allowed operators

- `eq`
- `neq`
- `in`
- `not_in`
- `exists`
- `not_exists`
- `gte`
- `lte`
- `contains`

No raw code and no freeform SQL.

---

## Portal Template JSON Contract

Move editor-authored template content into `portal_template_versions.template_json`.

Recommended top-level shape:

```json
{
  "schemaVersion": 1,
  "shell": {},
  "branding": {},
  "blocksByStage": {
    "review": [],
    "proposal": [],
    "agreement": [],
    "onboarding": []
  },
  "blockRegistryBindings": {},
  "copy": {},
  "previewFixtures": {}
}
```

The portal editor should keep owning:

- stage labels
- stage-local blocks
- owner-safe copy
- block visibility configuration
- CTA labels
- reminder copy

The lifecycle editor should own:

- transitions
- blocker rules
- next-action rules
- progression conditions
- regression conditions

---

## File-By-File Implementation Plan

This section is ordered by execution sequence.

## Phase 1: Database Foundation

### Add migrations

- `supabase/migrations/068_lifecycle_definitions.sql`
- `supabase/migrations/069_portal_template_versions.sql`
- `supabase/migrations/070_lifecycle_records.sql`
- `supabase/migrations/071_lifecycle_events.sql`
- `supabase/migrations/072_portal_instances.sql`
- `supabase/migrations/073_hospitality_backfill.sql`
- `supabase/migrations/074_hospitality_lifecycle_rpcs.sql`
- `supabase/migrations/075_cutover_engagement_portal_state.sql`

### Add migration verification tests

- `tests/unit/hospitality-schema-contract.test.ts`
  - assert lifecycle JSON contract validation
- `tests/unit/hospitality-template-versioning.test.ts`
  - assert template-version selection rules

---

## Phase 2: Repository Layer

### Add

- `src/lib/hospitality/repositories/lifecycle-definition-repository.ts`
  - load draft/published lifecycle definition versions
  - publish lifecycle definition version
  - select active definition version by tenant + persona

- `src/lib/hospitality/repositories/lifecycle-definition-repository.types.ts`

- `src/lib/hospitality/repositories/lifecycle-record-repository.ts`
  - load by engagement
  - upsert canonical record

- `src/lib/hospitality/repositories/lifecycle-event-repository.ts`
  - append lifecycle event
  - list lifecycle events by record

- `src/lib/hospitality/repositories/portal-instance-repository.ts`
  - load current published portal instance
  - write projected version
  - supersede previous published version

### Update

- `src/lib/hospitality/repositories/template-repository.ts`
  - stop treating `portal_templates.draft` / `published` as the long-term content authority
  - load from `portal_template_versions`
  - keep temporary fallback compatibility for old rows during migration

---

## Phase 3: Validation Layer

### Add

- `src/lib/hospitality/schema/lifecycle-definition-schema.ts`
  - zod schema for `definition_json`

- `src/lib/hospitality/schema/portal-template-version-schema.ts`
  - zod schema for `template_json`

- `src/lib/hospitality/schema/rule-evaluator-types.ts`
  - shared fact-path and operator contracts

### Update

- `src/lib/hospitality/blocks.ts`
  - ensure block props remain schema-validated
  - remove assumptions that stage identity comes only from legacy hospitality draft shape

---

## Phase 4: Lifecycle Engine

### Add

- `src/lib/hospitality/domain/lifecycle-facts.ts`
  - typed fact map consumed by rules
  - examples:
    - `record.current_stage_key`
    - `qualification.overall`
    - `required_uploads.supporting_files.status`
    - `deliverable.owner_brief.status`
    - `agreement.signature.status`

- `src/lib/hospitality/domain/lifecycle-rule-evaluator.ts`
  - evaluates declarative rules from DB

- `src/lib/hospitality/projector/lifecycle-fact-projector.ts`
  - builds fact graph from:
    - `engagement_slot_values`
    - `engagement_deliverables`
    - `document_generation_runs`
    - `engagement_blocks`
    - `engagement_events`
    - `raw_observations`

- `src/lib/hospitality/projector/lifecycle-record-projector.ts`
  - replaces the current portal-state-first projector
  - writes canonical `lifecycle_records`

### Update

- `src/lib/hospitality/projector/lifecycle-projector.ts`
  - reduce this file to compatibility wrapper or remove it after cutover
  - stop reading `revenueRoom.currentStage` as the primary truth

- `src/lib/hospitality/domain/lifecycle-record.ts`
  - align exactly to DB contract fields
  - keep app-level type parity with the new tables

- `src/lib/hospitality/domain/transitions.ts`
  - use DB-driven definitions for transition legality
  - keep static helpers only for fallback validation

---

## Phase 5: Portal Instance Projector

### Add

- `src/lib/hospitality/projector/portal-instance-projector.ts`
  - input:
    - lifecycle record
    - lifecycle definition version
    - portal template version
    - tenant branding
  - output:
    - customer-safe portal snapshot

- `src/lib/hospitality/projector/portal-stage-view-projector.ts`
  - stage-specific visible blocks
  - one primary CTA
  - owner-safe copy

- `src/lib/hospitality/projector/control-room-projector.ts`
  - internal asymmetrical view from the same lifecycle record

### Update

- `src/lib/hospitality/automation-room.ts`
  - remove responsibility for lifecycle truth
  - reduce to compatibility adapters, seed helpers, and legacy migration shims
  - stop generating deliverable visibility by stage index

- `src/lib/hospitality/projector/portal-writeback.ts`
  - stop rebuilding from `portal_state`
  - switch to:
    - append lifecycle event
    - project lifecycle record
    - project portal instance
    - persist instance version
    - mirror cache into `engagements.portal_state` only during transition

---

## Phase 6: Public Portal Read Path

### Update

- `src/app/api/portal/[slug]/route.ts`
  - read `portal_instances.published_snapshot_json`
  - load linked `lifecycle_record` for metadata when needed
  - stop treating `engagement.portal_state` as the source document

- `src/lib/portal/access.ts`
  - resolve portal access to `portal_instance` identity in addition to `engagement`

- `src/lib/portal/published-room-snapshot.ts`
  - keep room overlay logic for client-authored content where needed
  - stop assuming published portal state lives inside engagement snapshot

### Add

- `src/app/api/records/[id]/route.ts`
  - canonical lifecycle record projection endpoint

- `src/app/api/control-room/[recordId]/route.ts`
  - internal case file endpoint over lifecycle record

This can coexist temporarily with the current engagement control-room route.

---

## Phase 7: Customer Action Writeback

### Update

- `src/app/api/portal/[slug]/upload/route.ts`
  - keep block insert if needed for artifact history
  - also append `lifecycle_event`
  - run lifecycle projector
  - republish portal instance

- `src/app/api/portal/[slug]/context/route.ts`
  - same flow

- `src/app/api/portal/owner/upload/route.ts`
  - same flow

- `src/lib/live-deal-room/commands/create-document-run.ts`
  - when document is generated or approved, emit lifecycle events
  - update deliverable facts
  - recalculate lifecycle record
  - republish portal instance

- `src/lib/live-deal-room/commands/approve-document-run.ts`
  - same

### Add

- `src/app/api/portal/[slug]/actions/route.ts`
  - generic customer action endpoint
  - request payload:
    - `actionType`
    - `actionId`
    - `payload`
  - route-specific handlers can remain, but they should funnel through this service

- `src/app/api/portal/[slug]/booking/route.ts`
  - booking writeback

- `src/app/api/portal/[slug]/signature/route.ts`
  - signature writeback

- `src/lib/hospitality/services/append-customer-lifecycle-action.ts`
  - canonical customer writeback service

---

## Phase 8: Portal Editor

### Add

- `src/lib/hospitality/editor/lifecycle-definition-editor.ts`
  - load/save draft lifecycle versions

- `src/lib/hospitality/editor/lifecycle-preview-fixtures.ts`
  - synthetic states for:
    - review in progress
    - action needed
    - proposal ready
    - agreement pending
    - onboarding starting

- `src/app/api/hospitality/lifecycle-definitions/[slug]/route.ts`
  - CRUD for lifecycle definition drafts

- `src/app/api/hospitality/lifecycle-definitions/[slug]/publish/route.ts`
  - publish lifecycle definition version

### Update

- `src/app/dashboard/portal-editor/page.tsx`
  - split editor into:
    - template tab
    - lifecycle tab
    - preview tab
  - preview should render from:
    - selected template draft version
    - selected lifecycle draft version
    - selected synthetic record fixture

- `src/lib/hospitality/editor-preview.ts`
  - stop deriving stage preview from legacy `revenueRoom.currentStage`
  - accept explicit lifecycle fixture input

### Rule editing UI scope

The lifecycle tab should allow editing:

- stage order and labels
- allowed transitions
- owner-safe stage header copy
- next-action rules
- blocker rules
- visibility rules
- reminder thresholds

It should not allow:

- raw JavaScript
- raw SQL predicates
- custom renderer code

---

## Phase 9: Owner And Corporate Renderers

### Update

- `src/components/dashboard/hospitality/CorporateBlockTree.tsx`
  - stop computing stage summary from `buildOwnerPortalStageSummary`
  - read from projected lifecycle record block props
  - remove hardcoded stage/action derivation

- `src/components/dashboard/hospitality/CustomerPortalView.tsx`
  - same

- `src/lib/hospitality/owner-portal-display.ts`
  - reduce to:
    - token formatting
    - display helpers
    - owner-safe label formatting
  - remove it from being a behavioral source

### Add

- `src/components/dashboard/hospitality/view-models/owner-stage-summary.ts`
  - pure display formatting from canonical lifecycle record

- `src/components/dashboard/hospitality/view-models/document-cards.ts`
  - build package cards from canonical deliverable state

---

## Phase 10: Control Room Unification

### Update

- `src/app/api/engagements/[id]/control-room/route.ts`
  - stop being ledger-only
  - load lifecycle record + lifecycle events + deliverables + slot state

- `src/lib/ledger/server.ts`
  - keep ledger utilities, but use them as evidence inputs into lifecycle projection

### Add

- `src/lib/hospitality/control-room/build-case-file.ts`
  - internal asymmetrical case file from lifecycle record

- `src/lib/hospitality/control-room/build-blocker-queue.ts`
  - prioritized internal blocker list

The customer portal and control room should become two views of one lifecycle record.

---

## Phase 11: Transitional Compatibility And Cleanup

### Transitional compatibility

For one or two releases:

- write both:
  - `portal_instances.published_snapshot_json`
  - `engagements.portal_state`
- read primarily from `portal_instances`
- keep fallback read from `engagements.portal_state` only if no portal instance exists

### Later cleanup

#### Remove or downgrade

- direct `engagements.portal_state` authority
- legacy rebuild-first hospitality rendering in `src/lib/hospitality/automation-room.ts`
- heuristic owner summary generation in `src/lib/hospitality/owner-portal-display.ts`
- old `portal_templates.draft` / `published` runtime dependence

---

## Suggested Execution Order

1. ship migrations 068-072
2. add repository layer for lifecycle definitions, records, events, and instances
3. switch template repository to version rows
4. build lifecycle fact projector
5. build lifecycle record projector
6. build portal instance projector
7. patch writeback routes to event -> record -> instance
8. patch public portal read path to `portal_instances`
9. patch portal editor to draft lifecycle definitions
10. patch owner and corporate renderers to lifecycle-driven view models
11. unify control room over lifecycle records
12. run backfill migration 073 in production
13. keep dual-write period
14. remove legacy portal-state authority

---

## Acceptance Criteria

The system is in the correct state when all of these are true:

- a hospitality engagement has one canonical `lifecycle_record`
- every customer action appends a `lifecycle_event`
- public portal reads from `portal_instances`
- template content is versioned in `portal_template_versions`
- lifecycle rules are versioned in `lifecycle_definition_versions`
- the portal editor can edit lifecycle rules declaratively
- proposal and agreement stages advance because artifacts and events are real, not because stage index changed
- owner portal and control room disagree only in visibility, not in underlying truth
- `engagements.portal_state` is no longer the system of record

---

## What Not To Do

- do not put arbitrary code in DB rule blobs
- do not make the portal editor a code editor
- do not duplicate lifecycle truth into multiple write paths
- do not let UI widget state decide lifecycle progression
- do not gate proposal/agreement readiness purely by stage order
- do not make `portal_templates` and `portal_template_versions` diverge semantically

---

## Summary

The right professional architecture for this repo is:

- DB-owned lifecycle definitions
- DB-owned template versions
- DB-owned lifecycle records
- DB-owned portal instances
- ledger and document tables as evidence layers
- code-owned rule evaluation and projection
- editor-owned declarative configuration only

That lets hospitality become a real lifecycle-rendering engine instead of a portal-state snapshot system with heuristics layered on top.
