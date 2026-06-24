# Portal Engine Advanced System Flow Visual Reference

Status: Reference  
Audience: Product, design, architecture, implementation  
Last Updated: 2026-04-28

## Purpose

This document captures the target advanced-system-flow visualization for the portal engine configure surface.

Use this as the visual reference when shaping:

- the overview canvas
- the advanced system-flow canvas
- the data-packet / listener / controller relationship
- the modular portal-output widget contract
- the controller lane and its decision authority

This reference is not just aesthetic.

It represents the intended operating model:

- `Sources` create or update inputs
- `Data packet` is the mechanical ledger
- `Portal output` renders modular widgets from the packet
- `Listeners` capture portal, engine, and integration events
- `Controller` decides packet mutations and portal updates

## View Boundary

This system-flow UI must live **only** inside the dedicated `Data engine view` / advanced engine surface.

It must **not** spill into or structurally replace:

- the normal portal preview canvas
- the configure form view
- the existing fleet header and stage shell
- the rest of the right-rail policy / editor surfaces unless that rail is explicitly acting on the selected engine node

Practical rule:

- `Portal preview view` keeps the normal client workspace rendering model
- `Configure view` keeps the existing block / field editing model
- `Data engine view` is where the source -> packet -> listeners -> controller -> portal-output system map appears

Outside `Data engine view`, the rest of the UI should stay structurally the same unless a separate checklist PR explicitly widens that scope.

## Visual Reference

![Portal Engine advanced system flow reference](./references/portal-engine/portal-engine-advanced-system-flow-reference.png)

## Structural Read

### Top row

- `1. Sources (inputs)`
- `2. Data packet (mechanical ledger)`
- `3. Portal output (client experience)`

### Middle row

- `Listeners` grouped as:
  - portal listeners
  - engine listeners
  - external listeners

### Bottom row

- `4. Controller (decision engine)`
  - foundation
  - decision engine
  - packet actions
  - output actions
  - controller status

### Right rail support

- legend
- data-binding meaning
- AI enrichment entry point
- how-it-works explanation

## Implementation Interpretation

This reference implies the following product constraints:

1. `Data packet` is the canonical ledger, not an inspection-only blob.
2. `Portal output` is composed of modular widgets with explicit binding modes.
3. `Listeners` are not the decision-maker; they feed the controller.
4. `Controller` is a first-class system surface and must be shown as the place where rules, enrichment, validation, and write actions happen.
5. The configure surface must let an operator move between:
   - overview
   - data packet
   - listeners
   - controller
   - activity log
   - advanced system flow
6. The advanced system flow should visually explain rendering truth, not act as a decorative diagram.

## Binding Semantics

The visual reference assumes widget bindings can be represented as:

- `Direct map`
- `AI enriched`
- `Calculated`
- `Not used`

The engine implementation may internally support additional modes such as:

- `writeback`
- `operator_override`
- `derived`

But the configure UI should still present a clean semantic layer consistent with this reference.

## Checklist Linkage

This reference is the visual anchor for:

- [PORTAL_ENGINE_STATE_DRIVEN_STRICT_PR_CHECKLIST.md](./PORTAL_ENGINE_STATE_DRIVEN_STRICT_PR_CHECKLIST.md)

When the checklist mentions:

- top row
- packet domains
- listeners
- controller lane
- widget-level output contracts

it is referring to this visual structure.
