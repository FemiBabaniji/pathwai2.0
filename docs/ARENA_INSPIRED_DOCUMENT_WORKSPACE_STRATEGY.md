# Are.na-Inspired Document Workspace Strategy

Date: 2026-05-15

## Why this plan exists

The current documents workspace is already cleaner than a typical enterprise file manager, but it still reads as a managed tool surface instead of a quiet document canvas. The main issue is not lack of capability. It is too much frame.

Today the experience layers:

- a workspace header
- a hero header
- an explorer header
- explicit group headers
- permanent management copy
- a large upload zone
- always-visible action affordances

That adds up to too much chrome around objects that should feel primary.

This plan studies Are.na as a reference for minimal document sharing and adapts the parts that fit CoArray without losing our operational requirements around uploads, processing, security, and matter context.

## What Are.na is actually doing

Based on the current Are.na help docs, developer docs, and public API behavior:

- The core unit is the `block`, not the folder.
- A `channel` is a light container for mixed objects, not a heavy file system.
- Meaning comes from sequence, adjacency, title, caption, and connections.
- Metadata is attached to the object and edited in the object view, not sprayed across the whole page.
- Intake is friction-light: drag files, paste URLs, paste text.
- The UI removes unnecessary frame so the object preview, title, and context trail do most of the work.

Important patterns worth borrowing:

1. Object-first, not folder-first
Each file should feel like a reusable object with its own identity, preview, caption, and context.

2. Context through connections
Are.na uses connections instead of deep hierarchy. For us, the right equivalent is not social channels, but `used in`, `attached to`, `required by`, `generated from`, and `referenced in`.

3. Manual or editorial ordering
Are.na channels feel authored. The order of things matters. Our default document view should feel curated, not auto-filed into rigid buckets first.

4. Detail lives in the object view
The title, caption, source, related contexts, and secondary actions belong in a lightbox or drawer for a specific file, not in page-level chrome.

5. Controls stay quiet until needed
Search, filters, delete, processing, and admin actions should stay available, but they should not dominate the first read of the page.

## What the current CoArray system already has

The good news is that the system already has most of the underlying ingredients:

- first-class document items with `kind`, `contentType`, `contentOrigin`, `documentClassification`, and `portalGroup`
- upload and delete flows in the founder and immigration workspaces
- a dedicated documents workspace route
- packet-backed and portal-backed render models
- operational overlays for immigration workflows

Relevant current touchpoints:

- [src/components/accelerator/shell/AcceleratorEditorialDocumentsWorkspacePage.tsx](/Users/femiade/CoArray/src/components/accelerator/shell/AcceleratorEditorialDocumentsWorkspacePage.tsx)
- [src/components/accelerator/portfolio/widgets/documents/shared.tsx](/Users/femiade/CoArray/src/components/accelerator/portfolio/widgets/documents/shared.tsx)
- [src/components/accelerator/portfolio/widgets/documents/drilldown.tsx](/Users/femiade/CoArray/src/components/accelerator/portfolio/widgets/documents/drilldown.tsx)
- [src/lib/accelerator/portfolio/render-model/shared-impl.ts](/Users/femiade/CoArray/src/lib/accelerator/portfolio/render-model/shared-impl.ts)
- [src/lib/accelerator/update-packet/document-resource.ts](/Users/femiade/CoArray/src/lib/accelerator/update-packet/document-resource.ts)
- [src/components/portal/immigration/ImmigrationWorkspaceCanvas.tsx](/Users/femiade/CoArray/src/components/portal/immigration/ImmigrationWorkspaceCanvas.tsx)

## What is making the UI feel too chromed

The biggest offenders are structural, not decorative:

1. Repeated headers
We currently repeat identity, title, count, and explanatory copy across multiple stacked regions.

2. Grouping before browsing
The documents explorer defaults to explicit groups and labeled sections. That makes the experience feel sorted before it feels discoverable.

3. Permanent management language
Copy like `Packet-backed`, `Sorted by packet group`, and processing-focused labels keep the user in tool mode.

4. Actions are too page-level
Processing, upload, delete, and filtering are all promoted at once instead of appearing at the moment of need.

5. Too many containers
Cards, borders, labels, and helper copy are wrapping content that would feel better if it sat more directly on the page.

## Product direction

We should shift the documents workspace from `file manager with previews` to `document canvas with operational depth`.

That means:

- the first read should be visual and editorial
- the second read should expose context and relationships
- the third read should expose management controls

In practice, the default experience should feel closer to a quiet channel than a dashboard.

## Proposed information architecture

### 1. Make documents the primary unit

Each document tile should represent one durable object with:

- preview
- title
- short caption
- type
- quiet status indicators only when important

Secondary metadata should move into the document detail view:

- source
- uploaded by
- created or uploaded date
- classification
- scan or processing state
- actions

### 2. Replace hard grouping with views

Do not lead with `Pitch & investor / Pilot results / Reference` sections.

Instead:

- default view: `All`
- optional view: `Type`
- optional view: `Context`
- optional view: `Status` when operationally relevant

`Context` is the Are.na-inspired move. It shows where a file matters, not just what format it is.

Examples:

- `Used in request`
- `Required for stage`
- `Referenced by note`
- `Generated artifact`
- `Shared publicly`

### 3. Add a real document detail surface

The current system opens links directly and has only a lightweight placeholder drilldown in some legacy surfaces. We need a first-class detail surface that behaves like a lightbox or drawer.

That detail surface should include:

- large preview
- title and caption
- quiet metadata row
- `Used in` connections list
- `Open`, `Download`, and `More`
- delete or admin actions only when the user can act

This is the single most important behavioral shift.

### 4. Treat connections as the new hierarchy

Are.na does not rely on folders because blocks gain meaning from where they appear. We should mirror that by deriving relationships from our runtime.

For each document, build a connection list from:

- questionnaire blocks that saved it
- requests that reference it
- matter stages that require it
- generated forms or artifacts that use it
- AI context or notes that cite it

This gives us a more powerful model than folders while still feeling light.

## UI direction

### Default workspace

The default documents page should become:

- one quiet title line
- optional tiny subline if needed
- object grid immediately below

No hero block.
No repeated file count.
No repeated sorting label.
No large management explanation.

### Toolbar

Use a single slim utility row.

Rules:

- search stays inline and low-contrast
- filters stay collapsed until there are enough files to justify them
- add/upload stays as one button
- process/admin actions move into `More` unless the current vertical truly needs them exposed

### Grid

The grid should feel less card-based than it does now.

Direction:

- lighter or no surrounding tile container
- stronger emphasis on preview object itself
- titles under the preview
- hover reveals actions instead of permanent action affordances
- fewer border treatments

### Grouping

If the user switches to `Type` or `Context`, use understated section labels separated by whitespace, not boxed folders.

### Upload affordance

Replace the full-width dashed upload tray as the default resting state.

Preferred behavior:

- inline `Add` action in toolbar
- drag-and-drop overlay only when dragging
- large empty-state upload affordance only when the workspace has no items

## Chrome reduction checklist

These should be the first UI cuts:

- remove the sticky workspace header in most contexts
- remove the hero section in most contexts
- remove `Sorted by packet group`
- remove `Packet-backed`
- stop showing both workspace-level and explorer-level titles
- move destructive actions out of the default tile state
- collapse processing tools into a secondary menu where possible
- reduce permanent borders and wrappers around the content grid

## Data model additions

We can ship a meaningful first pass without schema changes, but a stronger Are.na-inspired model will benefit from a few new concepts.

Recommended additions:

- `displayOrder`
- `caption` as a first-class editable field where not already present
- `coverPreference` or preview override
- `documentContexts[]` or a derived connection model
- `visibilityMode` such as `workspace_only`, `public_shared`, `operator_only`

We should avoid adding a deep folder model. If we need grouping, it should be derived or view-based.

## Implementation plan

### Phase 1: reduce chrome with the current data model

Goal: make the workspace immediately feel lighter without changing backend behavior.
Hard constraints: no file over `350` lines and reusable UI built from primitives.

Changes:

- split [src/components/accelerator/portfolio/widgets/documents/shared.tsx](/Users/femiade/CoArray/src/components/accelerator/portfolio/widgets/documents/shared.tsx) into small primitives and thin feature shells
- simplify [src/components/accelerator/shell/AcceleratorEditorialDocumentsWorkspacePage.tsx](/Users/femiade/CoArray/src/components/accelerator/shell/AcceleratorEditorialDocumentsWorkspacePage.tsx)
- make upload affordance inline by default
- hide advanced actions until hover or menu
- reduce section framing and labels

### Phase 2: add document lightbox or drawer

Goal: move metadata and actions into object detail.

Changes:

- create a dedicated `DocumentDetail` surface
- route `onItemOpen` to the detail surface instead of direct navigation where appropriate
- keep `Open in new tab` and `Download`, but make them secondary to inspection

### Phase 3: introduce context-based organization

Goal: replace folder-feeling groupings with useful relationships.

Changes:

- extend render model with derived `connections`
- add `All / Type / Context / Status` views
- default to `All`
- preserve existing portal groups as derived metadata, not the primary first view

### Phase 4: add authored ordering and lighter intake

Goal: make the space feel curated instead of auto-sorted.

Changes:

- support explicit display order
- support quick reordering for editable workspaces
- support paste URL and lightweight note/link blocks where relevant

## Vertical-specific guidance

### Accelerator

Lean harder into editorial presentation. This surface is closer to a public-facing reference shelf.

Priority:

- quiet grid
- authored ordering
- better per-document detail
- reduced page chrome

### Immigration

Keep the same visual restraint, but do not lose operational depth.

Priority:

- clean default canvas
- operations hidden behind secondary controls
- strong document detail view with security and workflow context
- `Used in` relationships tied to requests, stages, and generated forms

Operational overlays can remain, but they should not dominate the resting page state.

## Primitive decomposition

Do not ship the next pass by extending the current monolith.

Target split:

- `documents/primitives/DocumentPreview.tsx`
- `documents/primitives/DocumentTile.tsx`
- `documents/primitives/DocumentsToolbar.tsx`
- `documents/primitives/DocumentsSectionLabel.tsx`
- `documents/primitives/DocumentsUploadSurface.tsx`
- `documents/DocumentDetailDrawer.tsx`
- `documents/DocumentsExplorerGrid.tsx`

Keep containers thin, keep primitives reusable across accelerator and immigration, and keep every file under `350` lines.

## Research references

- Are.na help: Channels: https://help.are.na/docs/getting-started/channels
- Are.na help: Blocks: https://help.are.na/docs/getting-started/blocks
- Are.na help: Adding blocks: https://help.are.na/docs/getting-started/blocks/adding-blocks
- Are.na help: Editing blocks: https://help.are.na/docs/getting-started/blocks/editing-blocks
- Are.na help: Connections: https://help.are.na/docs/getting-started/connections
- Are.na help: Creating personal taxonomies: https://help.are.na/docs/guides/creating-personal-taxonomies
- Are.na API example: https://api.are.na/v2/channels/good-sign-offs
