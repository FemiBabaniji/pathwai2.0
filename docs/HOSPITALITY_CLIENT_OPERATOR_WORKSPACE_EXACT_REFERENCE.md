# Hospitality Client + Operator Workspace Exact Reference

This document pins the exact UI direction for the hospitality portal system using repo-local reference images.

The goal is not “inspired by.”

The goal is:
- exact visual system direction
- live lifecycle-backed data
- no mock fallback surfaces
- one client workspace
- one operator workspace
- both driven by the same live record

Execution of this plan is governed by:

- [HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_SENIOR_ENGINEERING_AUDIT.md](./HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_SENIOR_ENGINEERING_AUDIT.md)
- [HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md](./HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md)

If this reference doc and the audit ever appear to disagree, the audit wins on architecture and sequencing.

## Reference Files

Client workspace reference:
`docs/references/hospitality-portal-surface-system/client-workspace-reference.png`

Client workspace alternate:
`docs/references/hospitality-portal-surface-system/client-workspace-alt-reference.png`

Operator workspace reference:
`docs/references/hospitality-portal-surface-system/operator-workspace-reference.png`

These are the source-of-truth references for the next implementation pass.

## Embedded References

### Client workspace reference

![Client workspace reference](references/hospitality-portal-surface-system/client-workspace-reference.png)

### Client workspace alternate

![Client workspace alternate](references/hospitality-portal-surface-system/client-workspace-alt-reference.png)

### Operator workspace reference

![Operator workspace reference](references/hospitality-portal-surface-system/operator-workspace-reference.png)

## Core Decision

The current system still thinks in terms of a generic widget registry and separate prototype/editor chrome.

That is the wrong abstraction now.

The correct abstraction is:

- `Client workspace`
- `Operator workspace`
- `Shared surfaces`

This is a live surface system, not a mock widget drawer.

## Non-Negotiables

1. No seeded fake content in the live portal.
2. No inferred placeholder packages in the client workspace.
3. No prototype-only registry language in the live editor path.
4. Operator mode must be a first-class preview/runtime mode, not just “open controls”.
5. Client and operator must read the same live lifecycle record, with different visibility and controls.

## Exact Product Model

### 1. Client Workspace

The client-facing portal should match the reference system:

- calm top rail
- progress rail across lifecycle stages
- welcome card
- property summary
- recommendation card
- next steps
- key metrics
- rationale / why this recommendation
- comments
- booking / call section
- proposal documents section
- floating assistant

This is the public-facing owner/client workspace.

It should feel like a premium guided workspace, not a generic portal shell.

### 2. Operator Workspace

The operator view should match the operator reference system:

- explicit operator mode header
- tabs like `Overview`, `Details`, `Finances`, `Documents`, `Activity`
- editable recommendation surface
- override controls
- AI ledger / change history
- internal notes
- checklist
- operator package/document controls
- right-side override panel when editing a metric

This is not the same thing as the current control drawer.

This is a real operator workspace surface rendered from live data.

### 3. Shared Surface Rules

Both modes share:

- lifecycle stage
- recommendation record
- package/document membership
- progress state
- notes and activity primitives

But they do **not** share the same interaction surface.

The client view is reduced and client-safe.

The operator view is denser, editable, and ledger-aware.

## Exact Runtime Rule

There must be two render modes over the same live engagement:

- `client`
- `operator`

The public route stays client-facing.

The preview/editor route must support both.

Meaning:

- `/portal/[slug]` renders client workspace only
- `/dashboard/portal-preview/[engagementId]` can switch between client and operator mode

`Controls` remains a production control-room surface, but it is not the same as the operator workspace itself.

## Updated Registry Direction

The existing “widget registry” is obsolete for this use case.

### Replace It With A Surface Catalog

Instead of:

- Templates
- Library
- Recommended widgets

The live builder should use:

- `Client surfaces`
- `Operator surfaces`
- `Shared surfaces`

Each catalog item must describe:

- title
- surface type: `client | operator | shared`
- lifecycle fit: `review | proposal | agreement | setup | live`
- truth owner: `engine | operator | hybrid`
- visibility: `customer | operator | both`
- source bindings
- live readiness

### Surface Catalog Examples

Client surfaces:

- Welcome
- Property summary
- Recommendation
- Next steps
- Key metrics
- Proposal documents
- Comment thread
- Booking / call card

Operator surfaces:

- Operator summary
- Recommendation editor
- AI ledger
- Metric override panel
- Internal notes
- Checklist
- Document packages
- Activity stream

Shared surfaces:

- Stage progress rail
- Status chips
- Contact panel
- Stage banner

## No More Mock Fallback

The following concepts should not continue to define the live surface:

- prototype registry cards as primary builder model
- seeded package docs in the client portal
- fake template bundles shown as if they are attached files
- draft-only placeholder surfaces rendered in the live portal

If live data is missing:

- show empty state
- show setup-required state
- show operator action needed

Do **not** invent content.

## Exact Files To Update

### Client / Preview / Runtime

- [src/app/portal/[slug]/page.tsx](/Users/femiade/CoArray/src/app/portal/[slug]/page.tsx:1)
  - keep client workspace as the public runtime

- [src/app/dashboard/portal-preview/[engagementId]/page.tsx](/Users/femiade/CoArray/src/app/dashboard/portal-preview/[engagementId]/page.tsx:1)
  - add `Client | Operator` mode switch in header
  - keep `Controls`
  - keep fullscreen preview
  - operator mode should render operator workspace, not just controls

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](/Users/femiade/CoArray/src/components/dashboard/hospitality/CorporateBlockTree.tsx:3737)
  - keep as the client workspace renderer
  - continue removing seeded/fake package behavior
  - support the exact client surface system from the reference

### Operator Workspace

- [src/components/dashboard/portal-controls/PortalControlsPanel.tsx](/Users/femiade/CoArray/src/components/dashboard/portal-controls/PortalControlsPanel.tsx:1204)
  - remains the live control-room data source
  - should be mined for operator data and actions
  - should not remain the final operator workspace UI by itself

- New recommended component:
  - `src/components/dashboard/hospitality/OperatorWorkspace.tsx`
  - live operator-facing surface matching the operator reference

### Registry / Builder

- [src/components/dashboard/panels/SlideOverPanel.tsx](/Users/femiade/CoArray/src/components/dashboard/panels/SlideOverPanel.tsx:216)
  - replace prototype registry UI with a live surface catalog

- [src/lib/revenue-room/builders.tsx](/Users/femiade/CoArray/src/lib/revenue-room/builders.tsx:189)
  - replace `registryItems` / prototype registry entry builders with surface catalog entry builders

- [src/components/dashboard/RevenueRoomClientPortal.types.ts](/Users/femiade/CoArray/src/components/dashboard/RevenueRoomClientPortal.types.ts:552)
  - replace prototype registry types with surface-catalog types

## Operator Mode Requirements

The preview page must expose:

- `Client`
- `Operator`
- `Controls`

Behavior:

- `Client`: current client/owner portal view
- `Operator`: operator workspace surface
- `Controls`: control-room/editor support surface

Operator mode should also expose:

- clear operator badge
- `View as client` return path
- live stage chip
- edit / override actions

## Live Data Rules

Everything in both workspaces must come from live sources:

- published portal instance snapshot
- lifecycle record
- package/document group state
- room file blocks
- qualification state
- timeline/activity
- live comments/notes

No surface should be fed from mock preview-only bundles once a live record exists.

## Constant Audit Rule

This plan is not allowed to run as an open-ended design build.

Every implementation step must be continuously audited against the senior engineering guidance.

That means:

1. every PR must name which guardrails from the audit it touches
2. every PR must prove it did not widen renderer responsibility
3. every PR must prove it did not reintroduce prototype or seeded fallback behavior
4. every PR must stop at the correct boundary instead of "just adding one more mode"

The goal is not just to ship the reference.

The goal is to ship the reference **without** creating:

- boolean soup
- role-switched monoliths
- fake operator shells
- mixed prototype/live registries
- presentation components that fetch and mutate their own truth

## Senior Guardrails That Override Convenience

These are always in force while executing this plan:

1. `CorporateBlockTree` stays client-only.
2. `PortalControlsPanel` stays a control-room surface, not the final operator workspace shell.
3. The preview route must move to a real mode enum: `client | operator | controls`.
4. The live surface catalog must not reuse `PrototypeRegistry*` builders or simulation functions.
5. Missing live data must produce empty/setup states, never invented content.
6. Package membership must stay persisted and canonical; `unpackaged` is derived UI only.

See the senior audit doc for exact file references and rationale.

## Acceptance Criteria

The work is done only when all of the below are true:

1. The preview route can switch between client and operator workspace.
2. The client workspace visually matches the client references closely.
3. The operator workspace visually matches the operator reference closely.
4. The registry is a live surface catalog, not a generic widget library.
5. The client portal never shows seeded fake documents as real documents.
6. Operator actions mutate the live system and are reflected back in client view.
7. No new live path depends on `PrototypeRegistry*`, simulation helpers, or seeded package content.
8. The final implementation still honors the one-surface-one-renderer rule from the senior audit.

## Implementation Order

### Step 0. Baseline audit lock

Before implementation starts:

- read [HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_SENIOR_ENGINEERING_AUDIT.md](./HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_SENIOR_ENGINEERING_AUDIT.md)
- identify which files are allowed to change in the step
- identify which files are explicitly forbidden from taking on more responsibility

No implementation starts without that file-level boundary call.

### Step 1. Preview route mode cleanup

Deliver:

- `Client | Operator | Controls` header switch
- real route-level mode enum
- `fullscreen` kept as presentation state only

Audit gate:

- no additional boolean mode branches
- no operator UI added to `CorporateBlockTree`

### Step 2. Extract operator selectors and actions

Deliver:

- live operator selectors
- extracted action wrappers
- shared runtime types for operator mode

Audit gate:

- `PortalControlsPanel` must get thinner, not fatter
- no fake local override state may stand in for persisted lifecycle state

### Step 3. Create `OperatorWorkspace.tsx`

Deliver:

- dedicated live operator workspace
- same live record as client mode
- exact operator-mode surface direction from the reference images

Audit gate:

- operator workspace is a separate renderer
- client renderer remains client-only

### Step 4. Replace prototype registry with live surface catalog

Deliver:

- `Client surfaces`
- `Operator surfaces`
- `Shared surfaces`
- live catalog types and builder path

Audit gate:

- no reuse of `PrototypeRegistry*`
- no simulation helpers
- no "mock preview only" semantics in live registry paths

### Step 5. Remove remaining seeded fallback document behavior

Deliver:

- only real package members in client documents
- explicit empty/setup states where live content is missing

Audit gate:

- no inferred placeholder packages
- no fake proposal docs rendered publicly

### Step 6. Exact visual alignment pass

Deliver:

- client workspace tuned to client references
- operator workspace tuned to operator reference

Audit gate:

- visual work does not widen component responsibility
- no new architecture shortcuts are allowed during polish

## Required Audit Check At The End Of Every Step

Every step must close with a short audit note in the PR description or linked doc answering:

1. What live source of truth did this step use?
2. Which renderer responsibilities got narrower, stayed flat, or widened?
3. Did this step touch `CorporateBlockTree`, `PortalControlsPanel`, preview route, or registry code?
4. Did this step remove any fake or prototype behavior?
5. What was explicitly **not** done to avoid spaghetti?

If those answers are not written down, the step is not complete.

## Direct Instruction

Do not build another prototype layer.

Do not add new mock registry abstractions.

Do not preserve fake template content in the live portal just to make the page feel “full.”

Build the exact client and operator workspaces shown in the reference images, but drive them from the live lifecycle/portal-instance system already in this repo, with continuous enforcement of the senior engineering audit.
