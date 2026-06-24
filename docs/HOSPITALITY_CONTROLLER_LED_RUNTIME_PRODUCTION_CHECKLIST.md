# Hospitality Controller-Led Runtime Production Checklist

Status: Draft for execution  
Audience: Product lead, tech lead, senior implementer, reviewer  
Last Updated: 2026-04-29

Related docs:
- [PORTAL_ENGINE_STATE_DRIVEN_STRICT_PR_CHECKLIST.md](./PORTAL_ENGINE_STATE_DRIVEN_STRICT_PR_CHECKLIST.md) — portal engine sequencing and review rules
- [FLEET_STAGE_CONFIGURATION_CONTROLLER_GATES_PR_CHECKLIST.md](./FLEET_STAGE_CONFIGURATION_CONTROLLER_GATES_PR_CHECKLIST.md) — stage gate UI and controller-gate requirements
- [PR6_LIFECYCLE_BOUND_WIDGETS_AND_FLEET.md](./PR6_LIFECYCLE_BOUND_WIDGETS_AND_FLEET.md) — lifecycle-bound widget intent
- [CLIENT_PORTAL_WIDGET_SYSTEM.md](./CLIENT_PORTAL_WIDGET_SYSTEM.md) — widget catalog constraints

## Purpose

This document turns the current hospitality portal runtime into a strict production refactor sequence.

The target is not a nicer renderer.

The target is:

- one canonical hospitality controller packet
- listeners that normalize raw portal/operator events into packet evidence
- one controller decision object for stage readiness
- fleet-configured stage order as the progression authority
- auto-advance written by the controller, not hidden projector heuristics
- widgets rendered from shared runtime state instead of renderer-local assumptions

## Scope Boundary

This checklist is explicitly scoped to the hospitality brand portal runtime.

It must stay separate from any new tenant that is building its own system.

Rules:

- No new generic cross-tenant abstraction unless the same shape is already proven in hospitality first.
- New runtime files for this work live under `src/lib/hospitality/`.
- Fleet policy remains a hospitality fleet concern, not a global tenant workflow engine.
- Other tenants may build their own runtime contract later, but they must not silently couple to hospitality internals during this refactor.

## Current Problem

Today the system is partially correct but still split:

- client/operator actions do refresh live portal and lifecycle state
- widgets now consume shared widget runtime summaries
- manual stage override is blocked by controller gates

But:

- there is no single canonical packet object for controller truth
- packet facts are still inferred from `portalState`, room blocks, lifecycle record, and renderer helpers in multiple places
- lifecycle stage resolution still contains projector heuristics
- controller gates are not yet the sole source of advancement authority
- `autoAdvanceOnGateMet` exists as policy, but is not yet the true stage transition engine

## Target Runtime

Canonical flow:

```mermaid
flowchart LR
  A["Client / operator action"] --> B["Listener normalization"]
  B --> C["Canonical hospitality controller packet"]
  C --> D["Controller decision"]
  D --> E["Stage order resolver"]
  E --> F["Lifecycle writeback"]
  F --> G["Published portal snapshot"]
  C --> G
  D --> G
```

Product rule:

- widgets render from `packet + controller decision`
- stage progression comes from `controller decision + fleet stage order`
- no renderer or projector may invent separate readiness truth

## Architecture Goal

After this refactor, the source of truth should be:

- `hospitalityLifecycle.packet`
- `hospitalityLifecycle.controllerDecision`

Everything else becomes derived:

- widget runtime
- owner portal summaries
- operator readiness labels
- advancement blocking
- advancement promotion

## Exact Implementation Order

Do these in order. Do not skip ahead.

### Step 1. Canonical packet source

Status: Completed

Add a hospitality-only canonical runtime packet:

- `src/lib/hospitality/controller-packet/types.ts`
- `src/lib/hospitality/controller-packet/build-live-controller-packet.ts`

The packet must summarize:

- profile completeness
- assignment state
- stage document evidence
- stage photo evidence
- signature state
- booking/payment state
- recent activity timestamps
- lifecycle blocker/readiness state

Acceptance:

- packet is stamped into `hospitalityLifecycle.packet`
- packet exists in live runtime and configure preview
- no new DB tables

### Step 2. Listener-to-packet normalization

Status: Completed

Normalize events into packet evidence instead of widget-local state:

- `client_context_submitted`
- `client_file_uploaded`
- `agreement_sent/viewed/signed`
- `booking_*`
- operator document/package actions

Acceptance:

- raw events update packet evidence through one hospitality listener normalization layer
- event interpretation is not duplicated across unrelated widget helpers

### Step 3. Controller decision object

Status: Completed

Add a single controller decision snapshot:

- current stage
- passing/blocking/optional counts
- guard evaluations
- next stage candidate
- action: `stay | advance`
- reason

Acceptance:

- widgets, configure, and operator workspace read the same decision snapshot

### Step 4. Fleet stage-order resolver

Status: Completed

Replace stage progression authority with fleet-configured order:

- current stage from lifecycle record
- next stage from `policy.stageOrder`
- no hidden template-specific stage jump logic for hospitality owner portals

Acceptance:

- fleet order is the progression path
- projector heuristics no longer decide next stage for owner portals

### Step 5. Auto-advance writeback

Status: Completed

Move auto-advance into controller writeback:

- if required gates pass
- and `autoAdvanceOnGateMet` is on
- controller writes next stage transition

Acceptance:

- controller can auto-promote stage without manual override
- direct API advancement cannot bypass failed required gates

## Required Review Questions

Reviewer must confirm:

1. Is the canonical packet stamped into runtime state?
2. Are widgets reading controller-derived runtime instead of local assumptions?
3. Does stage progression come from fleet-configured stage order?
4. Is `autoAdvanceOnGateMet` enforced by the controller path rather than passive copy?
5. Did this stay hospitality-scoped without creating a hidden cross-tenant base system?

## Reject If

Reject the PR if it:

- introduces a second hospitality packet shape in UI code
- keeps stage progression authority inside projector heuristics
- adds mock packet data or hardcoded controller statuses
- creates a generic multi-tenant runtime abstraction before hospitality is stable
- updates widgets without routing those changes through the canonical packet path
- lets API or operator actions bypass failed required gates

## Verification Harness

Minimum checks after each step:

- `npm run typecheck`
- focused unit tests for the touched runtime layer
- one live preview or renderer test proving the new runtime state is consumed

Manual proof target by the end of the sequence:

1. Require `Property photos` for a stage.
2. Confirm no photo means controller is blocking.
3. Upload a photo through the live portal.
4. Confirm packet evidence updates.
5. Confirm controller flips to ready.
6. Confirm stage auto-advances when fleet policy allows it.
