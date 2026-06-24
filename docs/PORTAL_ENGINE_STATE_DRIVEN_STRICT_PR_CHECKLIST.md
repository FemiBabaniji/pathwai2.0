# Portal Engine State-Driven Strict PR Checklist

Status: Draft for execution  
Audience: Tech lead, senior reviewer, junior implementer  
Last Updated: 2026-04-28

Related docs:
- [HOSPITALITY_BRAND_LIVE_WORKFLOW_PR_CHECKLIST.md](./HOSPITALITY_BRAND_LIVE_WORKFLOW_PR_CHECKLIST.md) — strict PR checklist reference for sequencing and review standards
- [PORTAL_ENGINE_ADVANCED_SYSTEM_FLOW_REFERENCE.md](./PORTAL_ENGINE_ADVANCED_SYSTEM_FLOW_REFERENCE.md) — visual reference for the advanced overview / system-flow canvas
- [PORTAL_ENGINE_ARCHITECTURE_DELTA_AUDIT.md](./PORTAL_ENGINE_ARCHITECTURE_DELTA_AUDIT.md) — architecture gap framing
- [PORTAL_ENGINE_PLATFORM_FIRST_CUTOVER_PLAN.md](./PORTAL_ENGINE_PLATFORM_FIRST_CUTOVER_PLAN.md) — platform-first engine direction
- [FLEET_BLUEPRINT_ADDENDUM_E_STATE_MACHINE_PRIMITIVE.md](./FLEET_BLUEPRINT_ADDENDUM_E_STATE_MACHINE_PRIMITIVE.md) — state-driven primitive reference
- [STATE_MACHINES_AND_GIT_LOGIC.md](./STATE_MACHINES_AND_GIT_LOGIC.md) — state and transition framing
- [PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md](./PORTAL_TEMPLATE_EDITOR_AND_LEDGER_SPEC.md) — ledger and packet direction
- [PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md](./PORTAL_AUTOMATIONS_TRIGGER_ACTION_SPEC.md) — listener and trigger framing
- [CLIENT_PORTAL_WIDGET_SYSTEM.md](./CLIENT_PORTAL_WIDGET_SYSTEM.md) — widget system constraints

## Purpose

This document turns the state-driven portal-engine idea into a strict merge sequence.

The target is not a looser “preview UI refresh.”

The target is:

- real sources creating canonical packet inputs
- a real packet acting as mechanical ledger
- a real controller deciding packet mutations and transition readiness
- real listeners capturing portal, operator, and integration events
- a real portal projection rendered from shared widget contracts
- a real configure surface that edits that system without mocks

Every PR below has:

- one architectural goal
- one system layer unblocked
- one allowed file set
- one banned file set
- real acceptance gates
- explicit reject conditions
- test requirements

If a PR needs to touch files outside its allowed set, update this checklist first and get senior sign-off before implementation continues.

## System Target

The portal engine is state-driven, but it does **not** need to adopt a literal third-party state-machine library if that creates unnecessary coupling.

The requirement is that the runtime behaves like a state-driven engine:

- `Source` creates or updates packet inputs
- `Data packet` is the canonical ledger/context
- `Listeners` capture signals from portal, operator, integrations, and engine jobs
- `Controller` decides packet mutations, transition readiness, and projection changes
- `Portal output` is a projection of packet + lifecycle/controller state

Canonical flow:

```mermaid
flowchart TB
  subgraph top["Top row"]
    direction LR
    S["1. Sources<br/>CRM • forms • internal inputs"]
    P["2. Data packet<br/>Mechanical ledger / canonical packet"]
    O["3. Portal output<br/>Modular client-facing widgets"]
    S -->|"Pulls data"| P
    P -->|"Renders"| O
  end

  subgraph middle["Listeners"]
    direction LR
    LP["Portal listeners<br/>submissions • uploads • signatures • widget events"]
    LE["Engine listeners<br/>packet updated • stage advanced • AI complete • policy matched"]
    LX["External listeners<br/>CRM update • notifications • webhooks • analytics"]
  end

  subgraph bottom["4. Controller"]
    direction LR
    CF["Foundation<br/>lifecycle • policy • requirements • mappings"]
    CD["Decision engine<br/>evaluate • enrich • validate • resolve"]
    CW["Packet actions<br/>write / normalize / version"]
    CO["Output actions<br/>render / condition / notify"]
    CF --> CD --> CW --> CO
  end

  O -. "Client interaction" .-> LP
  P -. "System change" .-> LE
  S -. "Integration sync" .-> LX
  LP -. "Event / change" .-> CD
  LE -. "Event / change" .-> CD
  LX -. "Event / change" .-> CD
  CD -->|"Update packet"| P
  CO -->|"Update portal"| O
```

Visual product rule:

- top row = `Source -> Data packet -> Portal output`
- bottom row = `Controller`
- listeners connect packet, controller, and output
- portal output is divided by modular widgets
- clicking a widget, packet group, source, or listener must open its associated real configuration in the rail or tabbed engine editor
- this system map appears only inside `Data engine view`; portal preview and configure form surfaces otherwise keep their current structural UI model

Reference visual:

- [PORTAL_ENGINE_ADVANCED_SYSTEM_FLOW_REFERENCE.md](./PORTAL_ENGINE_ADVANCED_SYSTEM_FLOW_REFERENCE.md)

## Current Baseline

As of 2026-04-28, the codebase already contains some of the right primitives:

- a partial canonical packet builder in [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
- lifecycle projection logic in [src/lib/hospitality/projector/lifecycle-projector.ts](../src/lib/hospitality/projector/lifecycle-projector.ts)
- preview rebuild logic in [src/lib/hospitality/fleet-workspace/configure-owner-preview.ts](../src/lib/hospitality/fleet-workspace/configure-owner-preview.ts)
- shared owner portal rendering through [src/components/dashboard/hospitality/CustomerPortalView.tsx](../src/components/dashboard/hospitality/CustomerPortalView.tsx) and [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- fleet configure workspace shell in [src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx](../src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx)

But the baseline is still materially short of the target:

- the packet is not yet a formal ledger contract
- listeners are still mostly configuration/inspection metadata
- the controller is not yet a first-class decision layer in configure UX
- widget binding modes are not yet a real contract
- parts of owner rendering still rely on renderer-level fallback logic
- configure preview still patches preview state directly instead of going through a controller-led packet/update path

This checklist closes that gap.

## Imported Prerequisites

These imported gates matter before opening PRs here that affect the live portal runtime:

### Hard Floor Gates

- `PR 12` — CI/CD pipeline
- `PR 13` — observability foundation
- `PR 14` — typecheck/test stabilization
- `PR 25` — durable queue foundation
- `PR 44` — audit log immutability

### Conditional Sidecar Gates

- `PR 15` — webhook security + rate limiting
  Required for:
  - public portal event listeners
  - upload listeners
  - signature listeners
  - CRM / webhook-fed sources

- `PR 41` — AI safety + cost controls
  Required for:
  - AI enrichment
  - AI-assisted requirement verification
  - AI-computed widget content
  - qualification/proposal intelligence

### Imported Dependency Map

| Imported PR | Why it matters | Required by |
|---|---|---|
| `PR 12` | merge gates prevent engine regressions from slipping into live portal flows | `PE1-PE12` |
| `PR 13` | render, listener, and controller failures need visibility | `PE2-PE12` |
| `PR 14` | this system spans renderer, projection, packet, and policy; weak test floors will break it | `PE1-PE12` |
| `PR 15` | public listeners must not trust unsigned traffic | `PE3`, `PE8`, `PE11`, `PE12` |
| `PR 25` | enrichments, webhooks, and controller recomputation need durable async work | `PE3`, `PE8`, `PE10`, `PE11`, `PE12` |
| `PR 41` | AI enrichment and AI verification must use the central audited AI boundary | `PE8`, `PE9`, `PE10`, `PE11` |
| `PR 44` | packet mutations and controller decisions need append-only audit truth | `PE2-PE12` |

## Global Rules

These apply to every PR:

1. `CorporateBlockTree` stays the client workspace renderer until a PR in this checklist explicitly authorizes renderer-boundary widening.
2. The portal engine must be **state-driven**, but it does not have to be a literal external state-machine framework.
3. `hospitalityDataPack` or its replacement must be the canonical packet/ledger path; no second shadow packet may be introduced in UI code.
4. No portal widget may invent customer-facing truth outside the packet/controller/projection path.
5. No configure view may show a button, node, lane, or control that is not backed by a real persisted field, real rule, or real runtime contract.
6. Packet groups must be treated as contracts, not a long stacked list of ad hoc strings.
7. Listeners are collectors and emitters of signals; decision authority belongs to the controller.
8. Widget bindings must declare whether fields are:
   - `direct_map`
   - `derived`
   - `ai_enriched`
   - `writeback`
   - `operator_override`
9. Required engagement fields must distinguish verifier kinds:
   - manual
   - system
   - AI-assisted
10. If a PR makes the engine look more complete than its real runtime, it fails review.
11. No PR may solve missing architecture with seeded demo values, fallback fake labels, or UI-only state.
12. If a selected-node detail can live in the real right rail, it must not spawn an extra duplicate inspector inside the canvas.
13. The advanced source/packet/listener/controller/output map may exist only inside `Data engine view`; it must not leak into the standard portal preview or configure form surfaces.

## Review Contract

Every PR description must include:

1. `Goal`
2. `System layer unblocked`
3. `Allowed files touched`
4. `Banned files intentionally not touched`
5. `Live source of truth used`
6. `Packet fields or controller rules added/changed`
7. `Blocked states surfaced truthfully`
8. `What was explicitly deferred to avoid fake completeness`

If that section is missing, the PR is incomplete.

## Critical Path Graph

```mermaid
flowchart TB
  subgraph floor["Imported floor"]
    direction LR
    PR12["PR 12<br/>CI / CD"]
    PR13["PR 13<br/>Observability"]
    PR14["PR 14<br/>Typecheck / tests"]
    PR25["PR 25<br/>Durable queue"]
    PR15["PR 15<br/>Webhook security"]
    PR41["PR 41<br/>AI safety"]
    PR44["PR 44<br/>Audit log"]
    PR12 --> PR13 --> PR14 --> PR25
    PR13 --> PR15
    PR13 --> PR41
    PR13 --> PR44
  end

  subgraph shell["Configure shell and advanced view"]
    direction LR
    PE5["PE5<br/>Engine shell + nav"]
    PE6["PE6<br/>Overview / advanced system flow"]
    PE5 --> PE6
  end

  subgraph top["Top row alignment"]
    direction LR
    subgraph sources["1. Sources"]
      direction TB
      S1["Covered by PE1 source provenance<br/>and PE7 packet/source editing"]
    end

    subgraph packet["2. Data packet"]
      direction TB
      PE1["PE1<br/>Canonical packet contract"]
      PE7["PE7<br/>Data packet tab + grouped fields"]
      PE1 --> PE7
    end

    subgraph output["3. Portal output"]
      direction TB
      PE4["PE4<br/>Widget render contracts"]
      PE11["PE11<br/>Shared portal cutover"]
      PE4 --> PE11
    end
  end

  subgraph listeners["Listeners"]
    direction LR
    PE3["PE3<br/>Listener runtime"]
    PE8["PE8<br/>Listener routing + editor"]
    PE3 --> PE8
  end

  subgraph controller["4. Controller"]
    direction LR
    PE2["PE2<br/>Transition / mutation ownership"]
    PE9["PE9<br/>Rules, verifiers, requirement kinds"]
    PE10["PE10<br/>Context engine + AI enrichment"]
    PE2 --> PE9 --> PE10
  end

  PR25 --> PE3
  PR15 --> PE8
  PR41 --> PE10
  PR44 --> PE2

  PE1 --> PE2 --> PE3 --> PE4 --> PE5
  PE6 --> PE7 --> PE8 --> PE9 --> PE10 --> PE11
  PE8 -. listener feeds .-> PE11
  PE10 -. controller enriches .-> PE11

  PE11 --> PE12["PE12<br/>Readiness + no-mock gate"]
```

Interpretation:

- `PE5` and `PE6` create the configure shell and the advanced-system-flow surface shown in the reference image.
- `PE1` and `PE7` establish the packet as the real ledger behind the `Data packet` column.
- `PE3` and `PE8` make the `Listeners` row real runtime logic instead of inspection-only metadata.
- `PE2`, `PE9`, and `PE10` turn the `Controller` lane into the real decision layer.
- `PE4` and `PE11` ensure the `Portal output` column renders from shared widget contracts, not custom preview logic.
- The architecture canvas above is scoped to `Data engine view`; the rest of the configure UI should remain structurally stable while this system is added.

## Success Bar

This checklist is complete only when all of the following are true:

1. Sources can be modeled explicitly as CRM, form, or internal/operator source paths.
2. The packet is a canonical ledger with real grouped fields and provenance.
3. The controller is the system that decides packet mutation and transition readiness.
4. Listeners are real configured runtime feeds, not descriptive side metadata.
5. Portal widgets read through real packet-binding contracts.
6. Widget field bindings can be configured as direct, derived, enriched, or writeback where appropriate.
7. Required engagement checks are typed and visible as manual/system/AI-assisted logic.
8. The configure surface can inspect source, packet, listeners, controller, and portal output without fake nodes or fake controls.
9. The same shared renderer powers public portal, portal editing, and fleet configure preview.
10. No seeded or fallback fake portal truth remains in the live owner runtime path.

---

## PE1: Formalize The Canonical Packet Contract

### Goal

Turn the current hospitality packet into an explicit portal-engine ledger contract with grouped packet sections, provenance-ready fields, and packet-level ownership.

### System Layer Unblocked

`source inputs -> canonical packet`

### Allowed Existing Files

- [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
- [src/lib/hospitality/fleet-workspace/types.ts](../src/lib/hospitality/fleet-workspace/types.ts)
- [src/lib/hospitality/fleet-workspace/page-data.ts](../src/lib/hospitality/fleet-workspace/page-data.ts)

### Allowed New Files

- `src/lib/portal-engine/packet/*`
- `src/lib/hospitality/packet/*`
- `tests/unit/portal-engine-packet-contract.test.ts`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx](../src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx)

### Deliverables

- explicit packet group model
- field-level source/provenance metadata model
- grouped packet contract for:
  - identity and room
  - property
  - stage and progress
  - client steps
  - documents
  - financials
  - requirements
  - operator/internal context
  - policy/context engine

### Acceptance Criteria

- packet groups are formalized in code, not implicit scattered arrays
- packet fields can declare source and visibility metadata
- renderer-facing consumers can read grouped packet sections through one contract

### Reject If

- the PR only renames existing packet helpers without changing the contract shape
- grouped fields still exist only as renderer-local transforms
- the packet remains a bag of stage-specific ad hoc values

### Required Tests

- unit tests for packet group normalization
- unit tests for field provenance metadata shape
- type-level test proving packet consumers do not need renderer-local fallback parsing

---

## PE2: Establish Controller-Owned Transition And Mutation Contracts

### Goal

Make the controller the explicit owner of transition reasoning, blocked state, next action, and packet mutation decisions.

### System Layer Unblocked

`packet -> controller decision`

### Allowed Existing Files

- [src/lib/hospitality/projector/lifecycle-projector.ts](../src/lib/hospitality/projector/lifecycle-projector.ts)
- [src/lib/hospitality/repositories/lifecycle-record-repository.ts](../src/lib/hospitality/repositories/lifecycle-record-repository.ts)
- [src/lib/lifecycle/projector/project-lifecycle-record.ts](../src/lib/lifecycle/projector/project-lifecycle-record.ts)

### Allowed New Files

- `src/lib/portal-engine/controller/*`
- `tests/unit/portal-engine-controller-contract.test.ts`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx](../src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx)

### Deliverables

- controller contract for:
  - current state
  - transition candidates
  - guard failures
  - packet mutations
  - emitted next action
  - render-affecting decision summary
- explicit distinction between:
  - packet context
  - controller decision
  - projected portal state

### Acceptance Criteria

- transition logic is represented as controller-owned data/contracts
- blocked state and next action flow from controller output, not renderer fallbacks
- controller output can be inspected independently of JSX

### Reject If

- the PR leaves transition reasoning embedded in renderer-only helpers
- next action is still mostly computed in widget JSX
- controller output cannot be serialized or tested without rendering the page

### Required Tests

- unit tests for controller decision contract
- unit tests for blocked-state derivation
- unit tests for next-action derivation

---

## PE3: Make Listeners A Real Runtime Layer

### Goal

Convert listeners from descriptive config metadata into typed runtime listener contracts that can feed controller decisions.

### System Layer Unblocked

`portal/operator/integration events -> listeners`

### Allowed Existing Files

- [src/lib/hospitality/context-loaders.ts](../src/lib/hospitality/context-loaders.ts)
- [src/lib/hospitality/templates.ts](../src/lib/hospitality/templates.ts)
- [src/app/dashboard/portal-editor/page.tsx](../src/app/dashboard/portal-editor/page.tsx)
- [src/app/api/engagements/[id]/whatsapp-listener/route.ts](../src/app/api/engagements/%5Bid%5D/whatsapp-listener/route.ts)

### Allowed New Files

- `src/lib/portal-engine/listeners/*`
- `tests/unit/portal-engine-listeners.test.ts`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx](../src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx)

### Deliverables

- typed listener contract with:
  - source kind
  - event family
  - packet groups affected
  - controller action target
  - runtime ownership
  - visibility
- separation of:
  - portal listeners
  - engine/system listeners
  - external/integration listeners

### Acceptance Criteria

- listeners can be reasoned about as real runtime inputs
- listener definitions explicitly map to controller-relevant consequences
- configure/editor can inspect listener type and affected groups from one contract

### Reject If

- listeners remain only summary cards with no runtime semantics
- packet groups affected by listeners are still inferred in UI code
- controller still cannot explain which listener families influence a state

### Required Tests

- unit tests for listener normalization
- unit tests for packet-group impact mapping
- tests for enabled/disabled listener visibility in the engine contract

---

## PE4: Extract Widget Render Contracts From The Owner Renderer

### Goal

Pull widget-level binding and dependency knowledge out of renderer fallbacks and into explicit widget render contracts.

### System Layer Unblocked

`controller + packet -> widget contract`

### Allowed Existing Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/components/dashboard/hospitality/CustomerPortalView.tsx](../src/components/dashboard/hospitality/CustomerPortalView.tsx)
- [src/lib/hospitality/fleet-workspace/configure-owner-preview.ts](../src/lib/hospitality/fleet-workspace/configure-owner-preview.ts)

### Allowed New Files

- `src/lib/portal-engine/widgets/*`
- `tests/unit/portal-engine-widget-contracts.test.ts`

### Banned Files

- [src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx](../src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx)
- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)

### Deliverables

- explicit widget contract definitions for:
  - progress strip
  - current stage hero
  - property snapshot
  - current stage card
  - next steps
  - next up
  - help
  - metrics
  - rationale/history/comment
  - document package
- each widget declares:
  - packet groups used
  - controller outputs used
  - allowed binding modes
  - edit surface/panel

### Acceptance Criteria

- widget dependency knowledge no longer lives only in JSX branches
- configure and preview can inspect widget contracts from shared code
- renderer consumes contracts instead of re-deriving packet dependencies ad hoc

### Reject If

- the PR only wraps current JSX in a new helper without contract extraction
- widget dependency rules still require reading large renderer sections to understand
- packet-to-widget mapping remains preview-only knowledge

### Required Tests

- unit tests for widget contract lookup
- unit tests for widget-to-packet group mappings
- rendering regression for shared owner portal view

---

## PE5: Build The Configure Engine Navigation Shell

### Goal

Turn fleet configure into a true portal-engine shell with top-level engine sections:

- Overview
- Data packet
- Listeners
- Controller
- Activity log

### System Layer Unblocked

`configure UX shell`

### Allowed Existing Files

- [src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx](../src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx)

### Allowed New Files

- `src/components/dashboard/fleet-workspace/portal-engine/*`
- `tests/unit/portal-engine-configure-shell.test.ts`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)

### Deliverables

- top engine navigation
- clear split between:
  - portal preview
  - engine overview
  - engine detail tabs
- rail behavior that stays consistent across tabs

### Acceptance Criteria

- configure no longer conflates packet editing, preview, and random stage forms in one canvas
- engine sections are explicit and navigable
- the shell makes it clear which area is preview versus engine editing

### Reject If

- preview and engine editing remain stacked in one undifferentiated screen
- the rail duplicates the same content shown in the center pane
- tab switching only changes labels while preserving the same mixed content structure

### Required Tests

- rendering tests for engine tabs
- interaction tests for switching tabs
- regression test for preview mode retaining current draft

---

## PE6: Ship The Overview Canvas And Controller Lane

### Goal

Implement the overview canvas as the system map:

- top row = source, packet, portal output
- bottom row = controller
- listeners bridge the system

### System Layer Unblocked

`engine overview visualization`

### Allowed Existing Files

- [src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx](../src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx)
- packet/controller/listener/widget contracts introduced by `PE1-PE4`

### Allowed New Files

- `src/components/dashboard/fleet-workspace/portal-engine/overview/*`
- `tests/unit/portal-engine-overview-canvas.test.ts`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx)

### Deliverables

- source cards
- compact packet groups
- listener lanes
- portal widget nodes
- controller lane across bottom
- right-rail-driven node selection

### Acceptance Criteria

- selected-node detail lives in the right rail, not as a duplicate tray inside the canvas
- source, packet, listener, controller, and widget nodes all have consistent interaction behavior
- the controller lane visually and semantically reads as the decision maker

### Reject If

- a selected-node overlay reappears in the canvas
- the controller is still implied rather than explicitly represented
- packet groups remain a giant vertical form dump

### Required Tests

- interaction test for node selection -> right rail
- rendering test for compact packet groups
- rendering test for controller lane presence

---

## PE7: Implement The Data Packet Tab

### Goal

Give the packet its own editing surface where packet groups, fields, provenance, and binding modes can be reviewed and configured without abusing the overview canvas.

### System Layer Unblocked

`packet inspection -> packet editing`

### Allowed Existing Files

- [src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx](../src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx)
- packet contracts from `PE1`

### Allowed New Files

- `src/components/dashboard/fleet-workspace/portal-engine/data-packet/*`
- `tests/unit/portal-engine-data-packet-tab.test.ts`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/lib/hospitality/projector/lifecycle-projector.ts](../src/lib/hospitality/projector/lifecycle-projector.ts)

### Deliverables

- packet group browser
- field-level view showing:
  - label
  - path
  - source
  - current value
  - visibility
  - binding mode
  - writable behavior
- direct access to base context / policy context where applicable

### Acceptance Criteria

- packet fields are editable or inspectable through one coherent contract surface
- packet editing is distinct from controller editing and widget editing
- packet group editing does not require understanding renderer internals

### Reject If

- the packet tab is only a prettier version of raw JSON
- field provenance is hidden or hand-waved
- packet editing writes into arbitrary preview-only objects

### Required Tests

- rendering test for packet groups
- interaction test for field selection
- regression test proving packet edits affect preview through the shared runtime path

---

## PE8: Implement Listener Tabs And Event Routing

### Goal

Give listeners their own editing surface, grouped by runtime role, and wire them to controller-facing event consequences.

### System Layer Unblocked

`listeners -> controller routes`

### Allowed Existing Files

- [src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx](../src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx)
- [src/lib/hospitality/context-loaders.ts](../src/lib/hospitality/context-loaders.ts)
- listener contracts from `PE3`

### Allowed New Files

- `src/components/dashboard/fleet-workspace/portal-engine/listeners/*`
- `tests/unit/portal-engine-listeners-tab.test.ts`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)

### Deliverables

- grouped listener views:
  - portal/client listeners
  - engine/system listeners
  - external listeners
- route detail showing:
  - source kind
  - event family
  - affected packet groups
  - controller consequence
  - status

### Acceptance Criteria

- listeners are explainable from configure without reading template internals
- each listener clearly shows whether it writes packet, triggers controller evaluation, or only emits activity
- public webhook-style listeners are clearly separated from internal engine events

### Reject If

- listener UI only shows human descriptions with no routing semantics
- affected packet/controller surfaces remain implicit
- the PR blurs collectors and deciders again

### Required Tests

- listener grouping tests
- event-route mapping tests
- regression test for listener inspection in overview and tab views

---

## PE9: Implement Controller Rules, Verifiers, And Requirement Types

### Goal

Make controller logic configurable: stage guards, requirement verifier kinds, approvals, and packet mutation rules.

### System Layer Unblocked

`controller decision and verification`

### Allowed Existing Files

- [src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx](../src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx)
- [src/lib/hospitality/projector/lifecycle-projector.ts](../src/lib/hospitality/projector/lifecycle-projector.ts)
- [src/lib/hospitality/fleet-workspace/policy-settings.ts](../src/lib/hospitality/fleet-workspace/policy-settings.ts)

### Allowed New Files

- `src/components/dashboard/fleet-workspace/portal-engine/controller/*`
- `src/lib/portal-engine/verifiers/*`
- `tests/unit/portal-engine-controller-tab.test.ts`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/app/portal/[slug]/page.tsx](../src/app/portal/%5Bslug%5D/page.tsx)

### Deliverables

- controller tab
- guard and verifier editing for:
  - manual checks
  - system checks
  - AI-assisted checks
- controller consequence model:
  - stay in state
  - mutate packet
  - transition
  - require approval
  - emit audit entry

### Acceptance Criteria

- required engagement fields are no longer just a checkbox list
- verifier type is visible and configurable
- controller can explain why a stage can or cannot advance

### Reject If

- requirements remain a flat form with no distinction between human, system, and AI logic
- controller consequences still require reading projector code to understand
- AI-assisted checks are treated the same as manual form-fill checks

### Required Tests

- controller guard tests
- verifier-kind tests
- packet mutation/transition decision tests

---

## PE10: Add Context Engine And AI Enrichment Policies

### Goal

Create a formal context-engine and AI-enrichment layer for packet fields and controller rules.

### System Layer Unblocked

`AI enrichment + contextual packet mutation`

### Allowed Existing Files

- [src/lib/hospitality/fleet-workspace/policy-settings.ts](../src/lib/hospitality/fleet-workspace/policy-settings.ts)
- [src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx](../src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx)
- [src/app/api/records/[id]/qualification/assist/route.ts](../src/app/api/records/%5Bid%5D/qualification/assist/route.ts)

### Allowed New Files

- `src/lib/portal-engine/enrichment/*`
- `src/components/dashboard/fleet-workspace/portal-engine/context/*`
- `tests/unit/portal-engine-ai-enrichment.test.ts`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)

### Deliverables

- editable base context
- enrichment policy definitions
- field-level enrichment mode support
- AI-assisted verifier configuration
- explicit distinction between:
  - direct map
  - AI enriched
  - calculated
  - operator override

### Acceptance Criteria

- AI enrichment settings can be inspected as controller/packet behavior, not just policy prose
- fields can declare enrichment mode through contract, not only through renderer assumptions
- base context meaningfully plugs into packet or controller surfaces

### Reject If

- the context engine is only a text box with no runtime significance
- AI enrichment is added only as UI badges
- configure claims a field is enriched without a real contract path

### Required Tests

- unit tests for enrichment contract normalization
- unit tests for binding mode semantics
- regression test proving configure context updates reach preview through shared runtime

---

## PE11: Cut Portal Rendering Over To Contract-Led State Projection

### Goal

Remove remaining renderer-level fallback logic so the public owner portal renders from shared widget contracts, packet groups, and controller output.

### System Layer Unblocked

`controller + packet -> live portal output`

### Allowed Existing Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)
- [src/components/dashboard/hospitality/CustomerPortalView.tsx](../src/components/dashboard/hospitality/CustomerPortalView.tsx)
- [src/lib/hospitality/fleet-workspace/configure-owner-preview.ts](../src/lib/hospitality/fleet-workspace/configure-owner-preview.ts)
- [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)
- [src/lib/hospitality/projector/lifecycle-projector.ts](../src/lib/hospitality/projector/lifecycle-projector.ts)

### Allowed New Files

- `tests/unit/portal-engine-live-projection.test.ts`

### Banned Files

- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)
- prototype or simulation helpers anywhere in `src/lib/prototype*`

### Deliverables

- owner portal widgets render from explicit contracts
- renderer fallbacks reduced to truthful empty-state handling only
- preview, editor, and public portal remain on the same renderer path

### Acceptance Criteria

- “what we’re reviewing,” next-step messaging, and stage CTAs do not come from renderer-only hardcoding
- packet/controller output is sufficient to explain widget render behavior
- public portal and configure preview stay structurally aligned

### Reject If

- the PR preserves hidden renderer-specific truth branches for owner state
- widget render behavior still cannot be explained from packet + controller contracts
- the portal still invents content when packet/controller truth is absent

### Required Tests

- shared rendering regression tests
- packet/controller projection tests for owner portal
- empty-state honesty tests

---

## PE12: Readiness, Auditability, And No-Mock Gate

### Goal

Make the portal engine operationally reviewable: activity log, controller logs, packet diff visibility, and final no-mock cleanup.

### System Layer Unblocked

`production readiness gate`

### Allowed Existing Files

- [src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx](../src/components/dashboard/fleet-workspace/FleetConfigureLifecycle.tsx)
- [src/lib/hospitality/fleet-storage/audit.ts](../src/lib/hospitality/fleet-storage/audit.ts)
- [src/lib/hospitality/fleet-workspace/configure-lifecycle.ts](../src/lib/hospitality/fleet-workspace/configure-lifecycle.ts)
- [src/lib/hospitality/fleet-workspace/page-data.ts](../src/lib/hospitality/fleet-workspace/page-data.ts)

### Allowed New Files

- `src/components/dashboard/fleet-workspace/portal-engine/activity-log/*`
- `tests/unit/portal-engine-readiness.test.ts`

### Banned Files

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx) unless fixing residual truthful empty-state behavior
- [src/lib/revenue-room/builders.tsx](../src/lib/revenue-room/builders.tsx)

### Deliverables

- activity-log tab
- packet diff visibility
- controller decision visibility
- explicit “unwired” or “not configured” states where runtime is incomplete
- final mock-path audit

### Acceptance Criteria

- operator can inspect what changed, why, and what listener/controller path caused it
- no configure surface implies a live rule or runtime that does not exist
- remaining incomplete surfaces are visibly blocked or marked as not configured

### Reject If

- the PR hides unresolved engine gaps behind optimistic labels
- packet/controller/listener state changes are not auditable
- fake sample values remain in live configure or live portal paths

### Required Tests

- activity-log rendering test
- packet diff serialization test
- end-to-end no-mock regression for preview and public portal

---

## Ready-To-Execute Rule

This checklist is ready to execute now under these conditions:

1. `PE1` may open immediately.
2. No later `PE*` PR may open unless all prior dependencies in the critical path are merged and stable.
3. If a PR needs to widen the renderer boundary or replace packet/controller ownership, update this checklist first.
4. If a proposed shortcut introduces a preview-only truth path, fake widget contract, or UI-only controller, stop and rewrite the PR scope before implementation starts.
