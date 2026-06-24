# Widget Registry Block-Library Enactment Plan

## Purpose

This document defines how the portal editor's widget registry should evolve from a low-level "add a widget kind" picker into a block-library system that feels closer to the reference model:

- searchable
- organized by block families and presets
- stage-aware
- use-case-aware
- biased toward recommended blocks instead of raw primitives

The goal is not to copy the reference visually. The goal is to adopt its product model:

> users browse a library of meaningful blocks, templates, and reusable assets, not a flat list of implementation types.

## Current mismatch

The repo currently has **two different widget systems**:

### 1. Product-level registry

The workspace layer already models widgets the right way:

- file: `src/lib/workspace/widget-registry.ts`
- concepts:
  - `WorkspaceWidgetFamily`
  - `WorkspaceWidgetPreset`
  - `WorkspaceWidgetPresetDefinition`

This layer already thinks in:

- family
- preset
- recommended stages
- source bindings
- publish profile

This is the correct product abstraction.

### 2. Builder-panel registry

The builder panel still exposes a local, low-level list:

- file: `src/components/dashboard/RevenueRoomClientPortal.tsx`
- concept: `registryItems`

Today the editor exposes raw implementation kinds:

- `summary`
- `action_registry`
- `next_steps`
- `data_grid`
- `documents`
- `faq`
- `timeline`
- `payment`
- `updates`

That is an implementation convenience, not a good authoring model.

## Design principle

The registry should shift from:

- "Which widget type do you want to add?"

to:

- "Which block do you want in this room?"

The authoring surface should optimize for:

1. **room job**
2. **stage relevance**
3. **preset intent**
4. **reuse**
5. **safe defaults**

Not for:

- render-type literacy
- internal schema names
- CMS-like arbitrary block composition

## What the reference gets right

The references point to a better picker model:

### 1. Search-first

The user starts from:

- search
- recommended blocks
- reusable templates/library entries

not from a flat engineering taxonomy.

### 2. Meaningful categories

The reference groups blocks into:

- basic blocks
- recommended
- library/templates
- interactive widgets

This is easier to scan than a single undifferentiated list.

### 3. Reusable building blocks

The reference assumes:

- blocks can come from templates
- blocks can come from a library
- blocks can be recommended by context

That is much closer to how portal authoring should work.

## CoArray-specific interpretation

We should adopt the **structure** of the reference, not its generic-CMS behavior.

The CoArray registry should remain:

- room-safe
- stage-aware
- client-facing
- generated from a typed preset registry

It should **not** become:

- a generic Notion clone
- a freeform content board
- an unbounded marketplace of arbitrary block types

## Target registry model

The builder registry should have four sections.

### A. Recommended For This Stage

This is the default landing state.

It should show presets filtered by:

- current stage
- selected use case
- existing blocks already on the page
- room lifecycle context

Examples:

- on `discovery`:
  - `consultation_summary`
  - `next_steps`
  - `resource_library`
  - `stakeholder_map`
- on `proposal`:
  - `proposal_summary`
  - `approval_checklist`
  - `deliverables`
  - `fee_summary`

This should be the primary surface.

### B. Templates

This section shows curated combinations or higher-level starter blocks.

Examples:

- `Discovery prep section`
- `Proposal review section`
- `Onboarding starter section`

These are not new runtime widget types.
They are precomposed preset bundles that compile into existing stage blocks.

### C. Library

This section exposes the full preset library.

Organize by family:

- summary header
- assessment panel
- action plan
- asset shelf
- stakeholder panel
- confidence panel
- commercial panel
- timeline panel

This is where advanced users browse everything.

### D. Basic Blocks

This should exist, but be tightly constrained.

For CoArray, "basic blocks" should mean:

- text-led summary
- resource shelf
- timeline
- document shelf
- data field block

Not:

- arbitrary PDF/video/image embeds as first-class authoring primitives

If file/media primitives are exposed, they should be wrappers around room-safe asset widgets, not standalone CMS atoms.

## Source of truth

The source of truth should move to `WorkspaceWidgetPresetDefinition`.

### Keep

- `src/lib/workspace/widget-registry.ts` as the canonical preset registry
- `src/lib/workspace/use-case-config.ts` as the use-case/stage composition layer

### Deprecate

- `registryItems` in `RevenueRoomClientPortal.tsx` as the authoring source of truth
- `registryTemplate(kind)` as the primary insertion model

### Replace with

- a derived editor registry view model, generated from:
  - current stage
  - use case
  - preset definitions
  - family definitions
  - current room context

## Required architectural shift

### Current flow

`registryItems -> WidgetKind -> registryTemplate(kind) -> RoomWidget`

### Target flow

`WorkspaceWidgetPresetDefinition -> registry view model -> placement selection -> compile preset into RoomWidget`

This preserves the existing runtime while fixing the authoring model.

## Compiler boundary

Do **not** replace the live runtime yet.

The runtime can continue to render a smaller `RoomWidget` set.

The change is:

- authoring model becomes preset-first
- compile step resolves preset -> `RoomWidget`

That means:

- the editor becomes smarter
- the live room can stay simpler

## Audit Against Portal Engine And n8n

The block-library direction is correct, but it is incomplete unless it explicitly respects the current room-system boundary:

- the engine owns room state, signals, documents, and widget state
- Composio remains engine-internal infrastructure
- `n8n` orchestrates workflows around the engine

This matters because some blocks are not just presentational inserts.

They can be:

- auto-pulled from engine-readable sources
- generated by engine-owned document services
- projected from signals or room state
- externally triggered through `n8n`, but still materialized by the engine

So the registry cannot treat every block as equivalent "content."

### Non-negotiable rule

The registry may decide **which block exists**, but not **which system owns its truth**.

That means:

- `n8n` should never directly own widget payload state
- `n8n` can trigger commands or react to events
- the engine remains the source of truth for runtime widget state

## Required widget capability classes

The registry needs an explicit runtime capability model.

Minimum shape:

```ts
type WidgetRuntimeMode =
  | "manual"
  | "engine_projected"
  | "engine_generated"
  | "hybrid";
```

### `manual`

Examples:

- static summary block
- FAQ
- manually curated timeline
- manually curated resource shelf

Behavior:

- operator inserts it
- operator edits content directly
- no source binding required

### `engine_projected`

Examples:

- signal-driven recap
- account/context snapshot
- updates feed
- readiness / approval state block

Behavior:

- engine owns the data
- widget renders a projection of room state, ledger state, or resolved context
- insertion should open a setup/binding flow, not a pure copy editor

### `engine_generated`

Examples:

- proposal deck
- meeting recap memo
- kickoff slides

Behavior:

- engine owns generation
- widget can support upload / manual generation / auto-generation
- `n8n` may trigger generation indirectly, but the artifact still lands through engine-owned state

### `hybrid`

Examples:

- resource shelf mixing uploaded files and generated artifacts
- onboarding section mixing manual references and live deliverables

Behavior:

- some content is manual
- some content is projected/generated
- the editor must expose that clearly

## Registry metadata that must be added

The current plan uses:

- family
- preset
- recommended stages
- source bindings
- publish profile

That is not enough for the engine-aware registry.

Add registry-facing metadata like:

```ts
type BuilderRegistryEntry = {
  ...
  runtimeMode: "manual" | "engine_projected" | "engine_generated" | "hybrid";
  truthOwner: "engine" | "operator";
  requiresSourceBindings?: boolean;
  requiresRecipe?: boolean;
  requiresRoomProjection?: boolean;
  supportsAutomationTrigger?: boolean;
};
```

Without this:

- the picker cannot explain which blocks are auto-updating
- the editor cannot choose the right post-insert setup flow
- users cannot tell whether a widget is static, generated, or projected

## Ownership matrix

Use this as the implementation rule:

| Block category | Insert from registry | Runtime owner | `n8n` role |
|---|---|---|---|
| Summary / FAQ / copy blocks | yes | operator | optional external notification only |
| Signal-driven recap / context snapshot | yes | engine | none, or workflow around resulting events |
| Resource library | yes | operator or hybrid | optional workflow around uploads/approvals |
| Proposal / kickoff / recap document | yes | engine | may trigger generation/approval workflow |
| Action plan / checklist | yes | engine or hybrid | may react to completion events |
| Updates / activity feed | yes | engine | external effects only, not content ownership |

The critical principle is:

> `n8n` can influence lifecycle, but it should not become the truth source for widget payloads.

## Required insertion flows

The current plan implies:

`pick preset -> compile preset into RoomWidget`

That is only sufficient for manual blocks.

For dynamic blocks, insertion must branch:

### Manual block

`pick preset -> compile block -> open content editor`

### Engine-projected block

`pick preset -> compile block -> open projection/binding setup`

Example:

- choose `resource_library`
- select whether it is:
  - manual shelf
  - deliverables shelf
  - proof library

### Engine-generated block

`pick preset -> compile block -> open generation config`

Example:

- choose a proposal or kickoff artifact block
- configure:
  - recipe
  - trigger
  - approval requirement

### Hybrid block

`pick preset -> compile block -> open mixed setup`

Example:

- choose onboarding assets
- set one generated kickoff asset
- attach two manual references

## Specific gaps in the current plan

### Gap 1: Discovery UI is ahead of execution model

`Recommended / Templates / Library / Basic` improves findability, but does not yet specify how auto-powered blocks are configured after selection.

### Gap 2: Basic blocks can drift into CMS primitives

The references include generic media-like primitives.

For CoArray, these should only exist as room-safe wrappers:

- document shelf
- proof library
- resource shelf

Not as arbitrary freeform media atoms.

### Gap 3: Template bundles need source requirements

A bundle like `Proposal review section` should declare:

- required engine capabilities
- expected source bindings
- expected automations
- optional `n8n` pairings

Otherwise bundles will insert broken blocks.

### Gap 4: `n8n` role is under-specified

Some presets are naturally paired with:

- event-driven notifications
- approval workflows
- document generation triggers

That pairing belongs in automation/template config, not inside widget payload state, but the registry should still surface that the block is "workflow-aware."

## Registry UI contract

The registry panel should be rebuilt around this information architecture:

### Header

- search input
- optional stage/use-case chip
- current section label

### Tabs / sections

- `Recommended`
- `Templates`
- `Library`
- `Basic`

### Tile content

Every tile should show:

- label
- short description
- family
- why it is recommended here
- whether it is manual, auto-updating, or generated
- whether it needs connected sources
- optional source badges
- optional "best for stage X" hint

### Empty / hidden behavior

- if a preset is already present and should usually be unique, lower its priority or mark it as already used
- if a stage does not support a family well, do not lead with it

## Data needed for the new registry UI

Add a derived editor-only view model, for example:

`src/lib/workspace/registry-ui.ts`

Possible shape:

```ts
type BuilderRegistrySection = "recommended" | "templates" | "library" | "basic";

type BuilderRegistryEntry = {
  id: string;
  preset: WorkspaceWidgetPreset | null;
  family: WorkspaceWidgetFamily | null;
  label: string;
  description: string;
  section: BuilderRegistrySection;
  runtimeMode: "manual" | "engine_projected" | "engine_generated" | "hybrid";
  truthOwner: "engine" | "operator";
  recommendedReason?: string;
  sourceBindings: WorkspaceSourceBinding[];
  recommendedStages: WorkspaceLifecycleStage[];
  role: WorkspaceWidgetRole;
  requiresSourceBindings?: boolean;
  requiresRecipe?: boolean;
  requiresRoomProjection?: boolean;
  unique?: boolean;
  alreadyPresent?: boolean;
};
```

This should be computed, not handwritten into the React component.

## Mapping from old kinds to new presets

The existing `WidgetKind` set should become a compatibility layer:

| Old kind | New primary mapping |
|---|---|
| `summary` | `consultation_summary`, `client_summary_header`, `recommendation_summary`, `delivery_summary` |
| `next_steps` | `next_steps`, `required_documents`, `approval_checklist` |
| `action_registry` | `mutual_action_plan`, `onboarding_checklist` |
| `data_grid` | `financial_snapshot`, `priorities`, `stakeholder_map` depending on context |
| `documents` | `resource_library`, `deliverables`, `proof_library`, `required_documents` |
| `faq` | `faq`, `objection_handler`, `case_examples` |
| `timeline` | `timeline`, `review_cycle`, `implementation_sequence`, `milestones` |
| `payment` | `fee_summary`, `agreement_status`, `retainer_start` |
| `updates` | `delivery_dashboard`, `review_cycle` |

This mapping should be explicit and temporary.

## What changes in the builder

### Phase R1: Registry source-of-truth shift

Implement:

- new derived registry model from `workspace/widget-registry`
- include runtime capability metadata in that model
- builder panel reads presets, not raw widget kinds
- keep the old `addWidget(kind)` path behind a compatibility adapter

Files:

- `src/lib/workspace/widget-registry.ts`
- `src/lib/workspace/use-case-config.ts`
- new: `src/lib/workspace/registry-ui.ts`
- `src/components/dashboard/RevenueRoomClientPortal.tsx`

Acceptance:

- editor can add blocks from preset entries
- no user-facing tile exposes `summary` / `documents` / `updates` as raw implementation terms

### Phase R2: Registry UI rebuild

Implement:

- search
- `Recommended / Templates / Library / Basic` sections
- richer tile layout
- runtime/source requirement indicators
- "already on page" state

Acceptance:

- registry visually behaves like a block library, not a grid of implementation widgets

### Phase R3: Template bundles

Implement:

- reusable multi-block insertions
- source/dependency declarations on bundles
- stage starter bundles

Acceptance:

- one click can insert a coherent discovery/proposal/onboarding block set

### Phase R4: Remove legacy-first authoring

Implement:

- hide or delete raw `registryItems`
- keep only compatibility adapters in code

Acceptance:

- the registry model is preset-first everywhere

## What should not happen

Do not:

- add arbitrary media blocks with no room semantics
- expose implementation names in the primary picker
- rebuild the renderer around generic blocks before the authoring model is fixed
- introduce a separate, second registry that duplicates `workspace/widget-registry`

## Recommendation for the preview route

The preview should be used to validate the new registry structure before full rollout.

Specific preview prototype changes:

1. Replace the current flat widget registry in `RevenueRoomClientPortal.tsx` with:
   - `Recommended`
   - `Templates`
   - `Library`
   - `Basic`
2. Seed recommended entries from the Sarah fixture’s current stage.
3. Show one or two "template bundle" tiles to validate the mental model.
4. Keep insertion local-state only.

This is the right way to test the model quickly.

## Concrete acceptance criteria

The registry rewrite is successful when:

1. A user can add a useful block without knowing the implementation term for it.
2. The first screen of the registry is stage-relevant by default.
3. The same preset registry powers:
   - use-case defaults
   - builder recommendations
   - template bundles
   - post-insert setup branching
4. Dynamic blocks clearly indicate whether they are manual, projected, or generated.
5. Raw `WidgetKind` entries are no longer the primary authoring surface.
6. The preview route demonstrates the new picker model before runtime expansion.

## Immediate next implementation step

Do this next, in order:

1. Add a derived builder registry model from `WorkspaceWidgetPresetDefinition`, including runtime capability metadata.
2. Rebuild the builder panel to read that model.
3. Add post-insert branching for manual vs projected vs generated blocks.
4. Keep `registryTemplate(kind)` only as a compatibility adapter.
5. Prototype the `Recommended / Templates / Library / Basic` registry in `/portal-editor-preview`.

That is the minimum change that gets the product moving in the right direction without rewriting the whole portal runtime.
