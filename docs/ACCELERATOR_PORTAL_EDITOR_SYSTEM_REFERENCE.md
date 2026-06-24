# Accelerator Portal Editor System Reference

Status: Reference capture  
Captured: 2026-05-17  
Source: user-provided `Founder portal · editor` HTML reference  
Primary implementation target: `/dev/dynamic-portal-builder`
Line-cap status: exempt as source/reference material
Raw capture: [ACCELERATOR_PORTAL_EDITOR_SYSTEM_REFERENCE_RAW.html](./ACCELERATOR_PORTAL_EDITOR_SYSTEM_REFERENCE_RAW.html)

## Purpose

This document preserves the portal editor reference system before implementation work continues. The full raw HTML/CSS/JS capture lives in [ACCELERATOR_PORTAL_EDITOR_SYSTEM_REFERENCE_RAW.html](./ACCELERATOR_PORTAL_EDITOR_SYSTEM_REFERENCE_RAW.html); this markdown file extracts the architecture, rules, and implementation gates from that source.

Reference captures should preserve enough source material to guide the build and are not constrained by the implementation file-size rule. The 350-line rule applies to production implementation files and engineering-plan execution artifacts, not to raw UI references.

The reference is not a generic mockup. It defines the intended interaction model for the Accelerator portal design surface:

- an editor-mode portal preview
- a collapsible inspector that opens only when a widget or token is selected
- widget drilldown workspaces
- token-level data binding
- source selection for each token
- a preview that behaves like the real end portal rather than a detached block list

## Product Rule

The portal editor edits a portal contract, not loose UI.

The architecture is data-token-first. The UI is a renderer over a versioned blueprint, and the blueprint is a tree of `{token}` references plus bindings to resolved sources.

There are exactly four object types:

| Object | Meaning | Boundary |
| --- | --- | --- |
| Source | Where data lives: Airtable base, portal upload, manual entry, system primitive, request system | Tenant-bound, not blueprint-bound |
| Token | Abstract `{datapack.member.bio}` path | Does not know about sources until bound |
| Widget | Typed render component such as `founder.profile`, `venture.brief`, `tag_list`, `kpi_tile`, `document_shelf` | Declares and renders accepted tokens; owns no data |
| Blueprint | Versioned array of widget instances plus binding map, layout, visibility, and theme | Published as signed releases |

If data appears inside a widget component instead of arriving through tokens and bindings, the implementation is wrong.

Every editable block row must carry contract language as data:

- `input`
- `data_bank`
- `projection/runtime`
- `render`
- `action.<primitive>`
- `canon_bank`

Visual labels are allowed only as projections of that contract. They must not become the source of truth.

## Language Engineering Research Notes

The block language is a domain-specific language, not a display string. The implementation should keep the same pipeline used by real language tooling:

1. Parse source text into an AST.
2. Validate the AST against the portal runtime rules.
3. Compile the AST into runtime targets.
4. Hash the compiled manifest so releases and Temporal inputs can prove which contract they executed.

Research references:

- [Langium grammar language](https://langium.org/docs/reference/grammar-language/) frames grammar rules as the source of a typed AST in TypeScript. Applied here: `PortalBlockRuntimeLanguageAst` is the source of truth, and the DSL string is only a serialization of that AST.
- [Xtext grammar language](https://eclipse.dev/Xtext/documentation/301_grammarlanguage.html) treats parser rules as the bridge from concrete syntax to semantic model. Applied here: the semantic model is the portal runtime contract, not the UI row.
- [Retool docs](https://docs.retool.com/) separate apps, queries, data sources, and workflows. Applied here: widget render, token binding, source connector, and action primitive stay separate, then meet through a compiled contract.
- [Temporal TypeScript workflow basics](https://docs.temporal.io/develop/typescript/workflows/basics) emphasize serializable workflow parameters and deterministic workflow code. Applied here: release manifests pass stable hashes and explicit primitive targets into Temporal instead of recomputing UI state inside workflows.

Negation gate: if the editor can render a block without a parsed AST, manifest hash, primitive target list, and release graph node, the implementation has regressed to mock UI.

## Render Contract

Every widget has two registered renders:

- `compact`: the dashboard tile
- `workspace`: the expanded/drilldown canvas surface

Both renders read the same `dataBinding` object. Updating the binding for a token such as `datapack.founder.bio` must update compact and workspace renders simultaneously.

The intended runtime call is:

```text
accelerator.snapshot.read_runtime({ role, blueprint_id })
```

That runtime returns a resolved token tree. Widget renders template against that tree only. They do not fetch and they do not own source data.

## Binding Map

The blueprint stores bindings as a flat map keyed by token path:

```json
{
  "datapack.founder.bio": {
    "source": "airtable.members",
    "field": "bio",
    "fallback": "Tell your story",
    "transform": "none"
  },
  "datapack.startup.summary": {
    "source": "airtable.startups",
    "field": "summary",
    "fallback": null,
    "transform": "markdown"
  }
}
```

At runtime, `snapshot.read_runtime` walks this map, fetches source fields, applies transforms, and produces the resolved tree. Missing source values render fallbacks; missing fallback values render an intentional empty state.

## Editor State Machine

The editor state must be modeled as one object:

```ts
type PortalEditorSelection = {
  widgetId: string | null;
  drilledToken: string | null;
  mode: "dashboard" | "workspace";
};
```

Required states:

```text
{ widgetId: null, drilledToken: null, mode: "dashboard" }
{ widgetId: "venture", drilledToken: null, mode: "dashboard" }
{ widgetId: "venture", drilledToken: "datapack.startup.summary", mode: "dashboard" }
{ widgetId: "founder_note", drilledToken: null, mode: "workspace" }
```

When `widgetId` is null, the inspector column collapses. When it is non-null, the inspector expands. Workspace mode hides the dashboard grid, renders the matching workspace surface, updates breadcrumb, and keeps inspector connected to the parent widget.

## Widget Primitive Registry

Every widget type registers itself once:

```ts
type PortalWidgetPrimitiveRegistration = {
  id: string;
  compact: React.ComponentType<PortalWidgetRenderProps>;
  workspace: React.ComponentType<PortalWidgetRenderProps>;
  defaultTokens: string[];
  layoutPresets: ("s" | "m" | "wide" | "large")[];
  validBreakpoints: ("desktop" | "tablet" | "mobile")[];
};
```

Adding a new widget must not require editor code changes. If adding `kpi_tile` requires opening an editor file, the editor is too coupled to the widgets.

## CI Boundaries

The following should become tests or lint checks:

- Widget renders may not import from editor modules.
- Widget renders may not call `fetch`, `useQuery`, or data hooks.
- Blueprints may not contain literal data values; demo values live in fixtures.
- Tenant runtime bundles may not import editor components.
- Every widget used by the blueprint must have compact and workspace renders.
- Every `data-token` surfaced by a render must either have a binding or an explicit missing-binding state.
- Temporal validation must evaluate the same binding/source/primitive contracts that publish uses.

## Layout Reference

The root editor uses two regions:

```text
┌───────────────────────────────────────────┬──────────────┐
│ Canvas / preview pane                     │ Inspector    │
│                                           │ collapses    │
└───────────────────────────────────────────┴──────────────┘
```

The inspector is collapsed by default. Selecting a widget expands the layout from:

```text
grid-template-columns: 1fr 0
```

to:

```text
grid-template-columns: 1fr 320px
```

The canvas pane owns the scroll. The inspector owns its own scroll.

## Visual Tokens

The reference uses a tight neutral system:

```text
--bg: #FAFAF8
--surface: #FFFFFF
--surface-2: #F7F6F2
--muted: #F2F1ED
--hover: #EAE9E3
--text: #1A1A19
--text-2: #6B6A65
--text-3: #9A9893
--border: rgba(0,0,0,0.07)
--border-strong: rgba(0,0,0,0.14)
--select: #185FA5
--select-bg: #E6F1FB
--green: #1D9E75
--green-bg: #E1F5EE
--r-sm: 6px
--r-md: 8px
--r-lg: 12px
--r-card: 20px
```

The editor can translate these into app tokens, but the behavior and density should stay close to this reference.

## Canvas Structure

The canvas frame has three layers:

1. Preview strip
2. Context bar
3. Portal dashboard or expanded workspace

The preview strip includes:

- label: `Member preview`
- breadcrumb: `Dashboard / <workspace name>`
- mode pill: `Editor mode`

The context bar includes:

- tenant chip: `Demo Tenant`
- page label: `My portfolio`
- role pill: `Founder`

## Dashboard Widgets

The dashboard is a four-column grid with draggable/selectable cards.

Required reference widgets:

| ID | Name | Type | Role |
| --- | --- | --- | --- |
| `founder_note` | Founder note | `founder.profile` | Hero/profile workspace entry |
| `venture` | Venture | `venture.brief` | Venture summary/read model |
| `open_to` | Open to | `tag_list` | Networking intent/action context |
| `documents` | Deck & data room | `document_shelf` | Document workflow surface |
| `activity` | Network activity | `line_chart` | Runtime activity projection |

Each widget must carry:

- stable `id`
- display `name`
- widget `type`
- icon token
- size/span
- render tokens
- contract metadata

## Token Editing

Any editable portal text can expose:

```html
data-token-editable
data-token="datapack.member.firstName"
```

Token examples from the reference:

- `datapack.member.firstName`
- `datapack.member.displayName`
- `datapack.member.role`
- `datapack.member.location`
- `datapack.member.linkedin`
- `datapack.startup.name`
- `datapack.startup.oneLiner`
- `datapack.startup.summary`
- `datapack.startup.industry`
- `datapack.founder.bio`
- `datapack.founder.yearsExp`
- `datapack.founder.venturesCount`
- `datapack.founder.capitalRaised`

Clicking a token inside workspace mode opens token drilldown in the inspector.

The selected token should visually highlight in the preview with `active-edit` behavior.

## Inspector Behavior

The inspector has four tabs:

- Data
- Layout
- Visibility
- Actions

Data tab behavior:

- scans selected widget for tokens
- deduplicates tokens
- displays token rows
- maps token to a source namespace
- clicking a token row drills into token binding

Token drilldown includes:

- token path
- field name
- source binding options
- current value
- fallback value

Required source binding options:

- Airtable/member source
- Portal upload/profile source
- Manual operator entry

The drilldown is an inspector state, not a page section that pushes the canvas content down.

## Workspace Drilldown

Clicking a widget expand affordance opens a workspace inside the preview frame.

Workspace mode:

- hides the dashboard greeting and widget grid
- shows one workspace view
- updates breadcrumb from `Dashboard` to `Dashboard / <widget name>`
- keeps inspector connected to the selected widget

Required workspaces from the reference:

- `workspace-founder_note`
- `workspace-venture`

The founder workspace includes:

- profile header
- summary
- highlights
- work experience
- education
- expertise
- languages
- links

The venture workspace includes:

- venture header
- summary
- currently seeking section

## Interaction Contract

Required user interactions:

1. Click a widget card: select it and open the inspector.
2. Click close in inspector: clear selection and collapse inspector.
3. Click widget expand affordance: open the widget workspace.
4. Click `Dashboard` in breadcrumb: exit workspace and collapse inspector.
5. Click a token in workspace mode: open token binding drilldown.
6. Click `Back to widget`: return from token drilldown to the selected widget inspector.
7. Click a source card: mark that token source as selected.
8. Click an inspector tab: switch active tab without losing selected widget.

## Backend Wiring Rule

The UI may render a sample portal, but every editable surface must point back to a backend-ready contract.

The implementation must be able to derive:

- the widget registry entry
- the block row DTO
- token bindings
- source mappings
- required primitive actions
- render contract
- publication/runtime contract
- canon bank write/read path

No widget may exist only as a visual card.

## Decomposition Requirements

The implementation should decompose the editor into reusable primitives:

- root shell
- preview strip
- context bar
- portal grid
- widget card
- feature widget card
- workspace view
- inspector shell
- inspector tabs
- token row
- token drilldown
- source binding card

Implementation files should not exceed 350 lines. Reference captures are intentionally exempt.

## Negation Gates

Before this reference is considered implemented, an engineering negation pass must challenge:

- Does the UI still work if sample values are replaced with `{token}` mappings?
- Can the block row DTO reconstruct the exact widget contract?
- Is every action routed through `action.<primitive>` rather than component-local handlers?
- Is the inspector editing contract state rather than DOM-only state?
- Can a published portal render without this editor UI?
- Can Temporal evaluate the same contracts after instantiation?
- Are UI primitives reusable outside this page?
- Is the preview close enough to the end portal to validate layout decisions?

The implementation may only move forward when these critiques are answered in code, tests, or explicit audit notes.
