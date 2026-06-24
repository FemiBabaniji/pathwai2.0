# Hospitality Client + Operator Workspace Senior Engineering Audit

Status: Active audit  
Audience: Staff / Senior engineer, tech lead, junior implementer  
Last Updated: 2026-04-26

Related docs:
- [HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_EXACT_REFERENCE.md](./HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_EXACT_REFERENCE.md)
- [HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md](./HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_PR_CHECKLIST.md)
- [PORTAL_ENGINE_PLATFORM_FIRST_CUTOVER_PLAN.md](./PORTAL_ENGINE_PLATFORM_FIRST_CUTOVER_PLAN.md)
- [PR4_CONTROL_ROOM_LIVE_DESIGN.md](./PR4_CONTROL_ROOM_LIVE_DESIGN.md)

## Verdict

The product direction is right. The implementation risk is high.

The repo already has enough live infrastructure to build the exact client and operator workspaces, but the current code shape makes it very easy for a junior engineer to create spaghetti:

- the client renderer is already too broad
- the control-room panel is already a UI and data monolith
- the old prototype registry still exists and still contains fake behavior
- the preview route already branches on multiple booleans instead of a clean mode model

If the next implementation pass is done by "just adding onto what exists," the result will almost certainly be a fourth hybrid system instead of a finished live one.

## What The Junior Must Understand First

This work is **not**:

- "add operator widgets"
- "add a better registry"
- "reuse the control drawer as operator mode"
- "copy the screenshot into the current component tree"

This work **is**:

- define clean runtime surfaces
- enforce hard boundaries between client, operator, and controls
- make the live lifecycle record the only truth source
- delete or quarantine mock/prototype semantics from the live path

## Findings

### 1. High: `CorporateBlockTree` is already too large to absorb operator mode

The client renderer already carries too many concerns:

- `portalDocumentManagement` is threaded into the public client renderer in [src/components/dashboard/hospitality/CorporateBlockTree.tsx:1296](../src/components/dashboard/hospitality/CorporateBlockTree.tsx#L1296)
- the owner block tree also takes the same document-management config in [src/components/dashboard/hospitality/CorporateBlockTree.tsx:1332](../src/components/dashboard/hospitality/CorporateBlockTree.tsx#L1332)

That is already a warning sign. This file is the live client workspace renderer. It should not become the operator workspace.

Senior recommendation:

- keep `CorporateBlockTree` client-only
- allow it to consume shared live state
- forbid operator-only editing, override, registry, or ledger UI from landing here

If operator mode is built into this file, the public renderer will become a role-switched monolith that nobody can reason about safely.

### 2. High: `PortalControlsPanel` is too monolithic to become the operator workspace directly

`PortalControlsPanel` is currently a control-room surface, a data loader, an action client, and a mode-toggling shell all at once:

- component entry in [src/components/dashboard/portal-controls/PortalControlsPanel.tsx:1204](../src/components/dashboard/portal-controls/PortalControlsPanel.tsx#L1204)
- it holds room files, document runs, WhatsApp, generator state, upload state, group state, and viewer role in one component from [src/components/dashboard/portal-controls/PortalControlsPanel.tsx:1262](../src/components/dashboard/portal-controls/PortalControlsPanel.tsx#L1262) onward
- it already contains a local `viewerRole` switch in [src/components/dashboard/portal-controls/PortalControlsPanel.tsx:1280](../src/components/dashboard/portal-controls/PortalControlsPanel.tsx#L1280)

This is useful as a live data source. It is not a good final operator workspace shell.

Senior recommendation:

- mine this component for selectors, derived data, and action handlers
- do not keep stretching this file into the operator workspace
- create a separate `OperatorWorkspace.tsx` that consumes extracted live view models

If a junior keeps adding sections here, the operator experience will become impossible to refactor without breaking control-room behavior.

### 3. High: The prototype registry path is still live in the repo and still contains fake behavior

The old prototype path is not neutral. It actively encourages mock semantics:

- `prototypeRegistryView` state in [src/components/dashboard/panels/SlideOverPanel.tsx:216](../src/components/dashboard/panels/SlideOverPanel.tsx#L216)
- simulated upload action in [src/components/dashboard/panels/SlideOverPanel.tsx:297](../src/components/dashboard/panels/SlideOverPanel.tsx#L297)
- simulated generate action in [src/components/dashboard/panels/SlideOverPanel.tsx:315](../src/components/dashboard/panels/SlideOverPanel.tsx#L315)
- old widget-kind registry in [src/lib/revenue-room/builders.tsx:189](../src/lib/revenue-room/builders.tsx#L189)
- prototype registry entry builder in [src/lib/revenue-room/builders.tsx:376](../src/lib/revenue-room/builders.tsx#L376)
- explicit mock note in [src/lib/revenue-room/builders.tsx:439](../src/lib/revenue-room/builders.tsx#L439)

This is the single biggest anti-pattern to avoid.

Senior recommendation:

- do not extend `PrototypeRegistry*` types or builders for the new live surface catalog
- do not add more "simulation" behavior to bridge the new operator/client workspace work
- either replace this path cleanly or isolate it as legacy editor-only scaffolding

If a junior reuses this code for the new registry, mock semantics will leak back into the live portal again.

### 4. High: The preview route still uses boolean branching where it needs a real mode model

The preview route currently pivots mainly on:

- `controlsOpen` in [src/app/dashboard/portal-preview/[engagementId]/page.tsx:178](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx#L178)
- the main branch between `PortalControlsPanel` and `HospitalityCorporateBlockTree` in [src/app/dashboard/portal-preview/[engagementId]/page.tsx:632](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx#L632) through [src/app/dashboard/portal-preview/[engagementId]/page.tsx:667](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx#L667)
- a second fullscreen branch in [src/app/dashboard/portal-preview/[engagementId]/page.tsx:669](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx#L669) through [src/app/dashboard/portal-preview/[engagementId]/page.tsx:729](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx#L729)

This is already starting to drift toward boolean soup.

Senior recommendation:

- replace the current route flags with one explicit preview mode model:
  - `client`
  - `operator`
  - `controls`
- keep `fullscreen` separate as presentation state, not business mode
- build one route-level view model function that decides which surface renders

If the junior keeps adding more `if controlsOpen`, `if owner view`, `if fullscreen`, `if operator`, the preview route will become brittle immediately.

### 5. Medium: The operator reference implies backend contracts that do not fully exist yet

There is some operator action infrastructure:

- `stage_override` action handling exists in [src/lib/control-room/operator-actions.ts:109](../src/lib/control-room/operator-actions.ts#L109)
- document-group persistence exists in [src/lib/control-room/operator-actions.ts:192](../src/lib/control-room/operator-actions.ts#L192)

But the operator reference system implies richer live concepts:

- metric overrides
- recommendation overrides
- AI ledger with rationale and impact previews
- right-side focused edit panels
- stage-aware operator surface composition

Those are not the same as the current generic action hooks.

Senior recommendation:

- define missing backend contracts first
- do not let the junior ship operator UI that fakes override systems in component-local state
- every editable operator surface must map to persisted lifecycle-backed state

If the UI is built ahead of the contracts, the team will end up with fake shells that look finished but cannot survive real writes.

### 6. Medium: Document packages are now live, but the packaging model still needs discipline

The current package/document system is finally live-backed, which is good, but it is still vulnerable to UI-driven drift:

- `documentGroups` is being normalized from live record state in [src/components/dashboard/portal-controls/PortalControlsPanel.tsx:1324](../src/components/dashboard/portal-controls/PortalControlsPanel.tsx#L1324)
- an inferred inbox model is layered on top in [src/components/dashboard/portal-controls/PortalControlsPanel.tsx:1344](../src/components/dashboard/portal-controls/PortalControlsPanel.tsx#L1344)

That is acceptable as a surface behavior, but only if the rules stay explicit.

Senior recommendation:

- keep `documentGroups` persisted and canonical
- keep `unpackaged` as a derived UI bucket, not a stored pseudo-group
- never infer customer-facing packages from stage defaults again

If the junior starts mixing inferred stage packages and real package groups, documents will drift again.

## Architectural Guardrails

These are non-negotiable.

### Guardrail 1: One surface, one renderer

Allowed:

- `CorporateBlockTree` for client workspace
- `OperatorWorkspace` for operator workspace
- `PortalControlsPanel` for controls

Not allowed:

- one renderer with a pile of `isOperator`, `isControls`, `isOwnerView`, `isEditorMode` branches

### Guardrail 2: One route-level mode enum

Use one explicit route model:

```ts
type PreviewSurfaceMode = "client" | "operator" | "controls";
```

Do not continue layering booleans for mode semantics.

`fullscreen` is allowed as presentation state only.

### Guardrail 3: No live work on top of `PrototypeRegistry*`

The following concepts are banned from the new live surface system:

- `PrototypeRegistryView`
- `buildPrototypeRegistryEntries`
- `buildPrototypeRegistryTemplateCards`
- `simulateDocumentUpload`
- `simulateDocumentGenerate`

If a new registry is needed, it must be a new live surface catalog model.

### Guardrail 4: Extract view models before shipping more UI

Before building the operator workspace UI, extract:

- operator summary selector
- documents/package selector
- recommendation selector
- activity selector
- notes selector
- action executor wrappers

These should live in dedicated selector/action modules, not inside `PortalControlsPanel`.

### Guardrail 5: No seeded fallback content in live portal or preview

If live data is missing:

- show empty state
- show setup-required state
- show operator action required

Do not:

- synthesize package files
- invent proposal docs
- render template placeholders as if they are attached files

### Guardrail 6: Public portal remains client-safe

The public portal route must never depend on operator-only UI state.

Allowed:

- reading live packages
- reading published recommendation
- reading client-safe lifecycle state

Not allowed:

- control-room override widgets
- internal notes
- proposal drafts
- AI ledger

### Guardrail 7: No new fetch logic inside presentation components

Presentation components should not become data routers.

Allowed:

- route/component boundary loads data
- selectors transform data
- renderers render props

Not allowed:

- `CorporateBlockTree` directly fetching new operator data
- package widgets calling ad hoc APIs just to render themselves

## Recommended Target Architecture

### 1. Preview route becomes an orchestrator only

File:

- [src/app/dashboard/portal-preview/[engagementId]/page.tsx](../src/app/dashboard/portal-preview/%5BengagementId%5D/page.tsx)

Responsibilities:

- load live engagement, portal instance, and case file
- derive one `previewRuntime` object
- derive one `mode`
- render one of:
  - `ClientWorkspacePreview`
  - `OperatorWorkspace`
  - `PortalControlsPanel`

The route should not own detailed surface behavior.

### 2. Keep client workspace isolated

File:

- [src/components/dashboard/hospitality/CorporateBlockTree.tsx](../src/components/dashboard/hospitality/CorporateBlockTree.tsx)

Responsibilities:

- render client workspace only
- accept shared live data
- accept optional client-safe document actions in edit mode

Not responsible for:

- operator editing
- registry browsing
- AI ledger
- control room management

### 3. Create a dedicated operator workspace component

New file:

- `src/components/dashboard/hospitality/OperatorWorkspace.tsx`

Responsibilities:

- render the exact operator reference surface
- consume extracted live selectors
- use extracted action handlers
- remain visually dense but structurally clean

This file should not reuse the `PortalControlsPanel` section shell directly.

### 4. Split live selector logic from control-room UI

New recommended files:

- `src/lib/hospitality/operator-workspace/selectors.ts`
- `src/lib/hospitality/operator-workspace/actions.ts`
- `src/lib/hospitality/operator-workspace/types.ts`

This keeps:

- live data shape
- derived operator summaries
- stage-aware catalog decisions
- package/group transforms

out of the JSX monoliths.

### 5. Create a new live surface catalog

New recommended files:

- `src/lib/hospitality/surface-catalog/catalog.ts`
- `src/lib/hospitality/surface-catalog/types.ts`
- `src/components/dashboard/panels/SurfaceCatalogPanel.tsx`

Catalog entries should describe:

- `surface`: `client | operator | shared`
- `stageFit`
- `truthOwner`
- `visibility`
- `sourceBindings`
- `liveReadiness`

This is distinct from `WidgetKind`.

## Implementation Sequence

### PR 1: Route mode cleanup

Deliverables:

- add explicit preview surface mode model
- add `Client | Operator | Controls` header switch
- move branching logic out of boolean soup

Do not:

- redesign the registry yet
- add operator override UI yet

### PR 2: Extract operator selectors and actions

Deliverables:

- selector modules
- action wrappers
- shared runtime types

Do not:

- build the full operator reference UI inside `PortalControlsPanel`

### PR 3: Ship operator workspace shell

Deliverables:

- new `OperatorWorkspace.tsx`
- live data only
- no mocks

Do not:

- couple it to the public client renderer

### PR 4: Replace prototype registry with live surface catalog

Deliverables:

- new live surface catalog model
- new panel UI
- no `PrototypeRegistry*` reuse in live path

Do not:

- keep simulation actions in any live editor path

### PR 5: Delete dead prototype paths from live workflows

Deliverables:

- remove or isolate mock builder paths
- tighten test coverage around no-fake-content rules

## Code Review Checklist For Junior PRs

Reject the PR if any of the following are true:

- it adds more mode booleans instead of one route mode enum
- it adds operator-only UI to `CorporateBlockTree`
- it reuses `PrototypeRegistry*` types or builders for live surfaces
- it introduces seeded or inferred fake package content
- it adds network fetches directly inside render-heavy presentation components
- it uses component-local state to fake operator overrides that are supposed to persist
- it adds new features to `PortalControlsPanel` without extracting shared logic first

Approve only if all of these are true:

- one surface has one renderer
- data truth is lifecycle-backed
- client and operator share data, not UI shell
- empty states are explicit instead of mocked
- route state is simpler after the change, not more complex

## Test Requirements

Every PR in this area should include:

- unit tests for new selectors
- route-level tests for preview mode switching
- rendering tests proving client mode does not expose operator-only surfaces
- rendering tests proving operator mode does not depend on mock registry entries
- document package tests proving only real file-backed package items render publicly

If a PR changes both runtime truth flow and UI structure without adding tests, it should not merge.

## Bottom Line

The current repo can support the exact client and operator workspace system you want.

But only if the team is disciplined about boundaries.

The junior engineer should not be told "make it match the screenshots."

They should be told:

1. keep `CorporateBlockTree` client-only
2. build `OperatorWorkspace` as a separate live renderer
3. extract selectors/actions out of `PortalControlsPanel`
4. replace the prototype registry with a live surface catalog
5. never invent content when data is missing

That is how this becomes a clean live system instead of another layer of portal spaghetti.
