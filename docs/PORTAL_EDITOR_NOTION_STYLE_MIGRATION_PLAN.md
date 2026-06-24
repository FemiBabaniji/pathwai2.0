# Portal Editor - Notion-Style Migration Plan

Status: Draft
Owner: Product Engineering
Last Updated: 2026-04-20

This plan replaces the current hospitality template editor with a block-based editor that behaves like a focused Notion surface, while finishing the branding work that has already started in the repo.

The original draft was directionally right but assumed a clean slate. The codebase is not at zero:

- `portal_templates.branding` already exists in [`066_portal_template_branding.sql`](../supabase/migrations/066_portal_template_branding.sql)
- the editor already has a `Branding` slide-over in [`BrandingSlideOver.tsx`](../src/components/portal-editor/BrandingSlideOver.tsx)
- template branding types and CSS variable mapping already exist in [`src/lib/portal-branding/types.ts`](../src/lib/portal-branding/types.ts)
- the customer-facing hospitality portal still hard-codes most visual values in [`CustomerPortalView.tsx`](../src/components/dashboard/hospitality/CustomerPortalView.tsx)
- template loading for live portals still only reads the legacy draft shape in [`src/lib/hospitality/automation-room.ts`](../src/lib/hospitality/automation-room.ts)

This version of the plan starts from that reality.

---

## Goals

1. Ship visible branding to the live portal first.
2. Introduce a block model without breaking existing templates or published rooms.
3. Build the editor against the same render surface the customer sees.
4. Preserve a small, opinionated design system with hard shell constraints.

---

## Current State

### What exists today

- Template storage is tenant-scoped in [`portal_templates`](../supabase/migrations/055_portal_templates.sql), with `draft` and `published` JSONB.
- The template editor at [`src/app/dashboard/portal-editor/page.tsx`](../src/app/dashboard/portal-editor/page.tsx) is still a table-and-chip schema editor.
- Hospitality runtime hydration normalizes the legacy draft shape: `stages`, `intakeFields`, `documents`, `enrichmentSources`, `portfolioPreview`, `listenerConfig`, `automationConfig`.
- The customer portal surface is still mostly hard-coded JSX, especially for hospitality corporate and owner views.

### What is already partially landed

- Template branding storage
- Branding sanitization and CSS variable mapping
- Branding upload route
- Branding slide-over in the editor

### What is missing

- Tenant-level branding default merge
- Live portal consumption of branding
- Any use of `--portal-*` variables by the hospitality customer view
- Block storage, block renderer, or block editing
- A schema version for template payload evolution

---

## UX Principles

These remain non-negotiable for the editor surface.

1. Chrome is invisible until needed.
2. The block is its own UI.
3. Slash menu is the command palette.
4. Selection toolbar floats.
5. Keyboard is first-class.
6. Hierarchy comes from type and whitespace, not boxes.
7. Consistency beats configurability.

Two additions:

8. Locked shell means locked. No warning-only mode.
9. Storage is product-owned. Editor libraries do not define the canonical document shape.

---

## Scope For V1

### In scope

- Corporate hospitality template path first
- Branding in live and preview renders
- Additive block schema on top of the current template document
- Corporate block renderer
- Block editor for corporate stages
- Typed token insertion for text blocks

### Explicitly out of scope for the first release

- Investor and cleaner parity
- Runtime-registered tenant custom block types
- Comments
- AI writing blocks
- Solving the separate 5-stage product model vs 4-stage runtime model mismatch

Owner support can follow once the corporate abstraction is stable. Investor and cleaner should not be counted inside the initial schedule because the customer portal surface does not currently support them at parity.

---

## Architecture Decisions

### 1. Use additive schema versioning

Do not replace the legacy draft shape in one shot. Add a versioned block document alongside the existing arrays first.

Recommended shape:

```ts
type PortalBlock = {
  id: string;
  type: BlockType;
  props: Record<string, unknown>;
  children?: PortalBlock[];
};

type PortalStageMeta = {
  id: string;
  slug: string;
  label: string;
  role: "intake" | "scoping" | "decision" | "delivery";
};

type PortalTemplateDocumentV2 = {
  schemaVersion: 2;
  stages: PortalStageMeta[];
  intakeFields: HospitalityFieldSchema[];
  shell: {
    header: { type: "portal_header"; locked: true };
    tabNavigation: { type: "tab_navigation"; locked: true } | null;
    footer: { type: "portal_footer"; locked: true };
  };
  blocksByStage: Record<string, PortalBlock[]>;
  branding?: Branding;
};
```

Important: keep `stages` and `intakeFields` at the top level so the current APIs and preview path can continue to function during migration. Do not try to jump straight to `draft.blocks` only.

### 2. Keep shell separate from stage content

`portal_header`, `tab_navigation`, and `portal_footer` are shell, not stage blocks. They should not be duplicated inside every stage tree.

### 3. Store our own block format

Use BlockNote as an editor adapter, not as the saved document model. The saved format should remain `PortalBlock[]` and a local registry.

### 4. Corporate-first registry

The initial catalog must match what the hospitality runtime actually renders today, not an idealized reduced catalog.

---

## Phase 0 - Finish The Landed Branding Work

This is the real first phase. The schema and editor UI already exist; the runtime plumbing does not.

### Deliverables

- Merge tenant defaults from `tenants.settings.branding` with template overrides
- Return resolved branding from template loading and preview APIs
- Wrap preview and live hospitality render surfaces in `<TemplateBrandingProvider>`
- Replace hard-coded hospitality colors, radii, and font choices with `--portal-*` variables where practical
- Show uploaded tenant and customer logos in the shell

### Acceptance criteria

- Changing branding in the editor updates the preview immediately
- Publishing a template causes the live portal to render with the published branding
- No-op branding values fall back cleanly to tenant defaults, then to product defaults

### Notes

- The comment in [`066_portal_template_branding.sql`](../supabase/migrations/066_portal_template_branding.sql) says tenant default inheritance exists; it does not yet exist in code.
- The current customer portal hard-codes values like `#2c2c2a`, `#f5f4ef`, serif headings, and fixed radii in [`CustomerPortalView.tsx`](../src/components/dashboard/hospitality/CustomerPortalView.tsx).

Estimate: 2-3 days

---

## Phase 1 - Schema Guardrails And Dual Read Path

Before introducing blocks, make template evolution safe.

### Deliverables

- Add `schemaVersion` handling for template drafts and published payloads
- Extend template validation in [`src/app/api/hospitality/templates/[slug]/route.ts`](../src/app/api/hospitality/templates/%5Bslug%5D/route.ts) to allow additive block fields
- Teach template loaders to read:
  - v1 legacy schema
  - v2 schema with `blocksByStage`
- Keep legacy arrays intact during the rollout

### Acceptance criteria

- Existing templates continue to render unchanged
- A template can save `schemaVersion: 2` and block metadata without breaking preview or live hydration

Estimate: 1-2 days

---

## Phase 2 - Block Registry And Corporate Block Model

Introduce the local registry and the first real catalog.

### Initial corporate catalog

Shell:

- `portal_header` locked
- `tab_navigation` locked
- `portal_footer` locked

Structured blocks:

- `hero`
- `overview_card`
- `next_steps_tracker`
- `documents`
- `inventory_gallery`
- `pricing_summary`
- `booking_embed`
- `action_registry`
- `stakeholder_card`
- `pricing_table`
- `agreement_preview`
- `metric_card_grid`
- `team_roster`
- `issues_list`
- `billing_status`
- `extension_cta`
- `resources_list`

Textual utility blocks:

- `heading`
- `text`
- `divider`

This is intentionally broader than the earlier 12-block draft because the current runtime already depends on these more specific shapes.

### Deliverables

- `PortalBlock` type
- Zod schema per block type
- Local block registry: `render`, `edit`, `schema`, `locked`, `supportsChildren`
- Sample corporate stage trees seeded from the current hospitality output

### Acceptance criteria

- Every registered block can round-trip through save and load
- Block schemas reject malformed props early

Estimate: 2 days

---

## Phase 3 - Corporate Renderer Parity

Build a new renderer before building the editor.

### Deliverables

- `<PortalShell />` for locked header, tabs, and footer
- `<BlockTree />` for body blocks
- Block render components for the corporate catalog
- Token resolver for plain text props
- Unknown-token treatment that is visibly broken but non-fatal

### Renderer rules

- Unknown tokens render as a subtle error pill in preview and production
- Locked shell blocks cannot be omitted by stage content
- Stage switching edits only `blocksByStage[currentStageSlug]`

### Acceptance criteria

- The corporate hospitality template can render from blocks with visual parity to the current customer output
- The renderer can sit behind a feature flag without changing published portals by default

### Scope cut

Do not promise four-template parity here. Corporate is the first parity target.

Estimate: 4-6 days

---

## Phase 4 - Seed Migration And Dual Render Path

Convert existing templates without cutting over published traffic immediately.

### Deliverables

- `scripts/migrate-hospitality-templates-to-blocks.ts`
- Feature flag for block rendering
- One-time seed conversion for corporate templates first
- Fallback logic:
  - render from blocks when `schemaVersion === 2` and flag is on
  - otherwise render from legacy runtime

### Migration rule

Published portals keep their snapshots. This migration affects template documents, not historical customer portal state.

### Acceptance criteria

- Turning the flag off returns traffic to the legacy renderer
- Existing published rooms do not mutate

Estimate: 2-3 days

---

## Phase 5 - Notion-Style Editor Surface

Only start this after renderer parity exists.

### Library choice

Use [BlockNote](https://www.blocknotejs.org/docs) for rich text behaviors:

- slash menu
- selection toolbar
- keyboard behaviors
- drag handles

Do not store raw BlockNote documents as source of truth.

### Editor layout

- Full-width canvas
- Top bar only: tenant filter, template selector, Branding, Fields, Save draft, Publish
- Stage tab strip below the top bar
- Canvas is the portal itself, not a separate preview frame
- Hover reveals handle and insert affordance
- Structured blocks edit inline or in small popovers
- No persistent right-side configuration rail

### Deliverables

- BlockNote integration for text-like blocks
- Block chrome for custom structured blocks
- Slash menu backed by the local registry
- Drag and reorder within a stage
- Duplicate, delete, turn-into, copy-link context actions
- Locked-shell suppression of delete and drag affordances

### Acceptance criteria

- Text editing feels native on the canvas
- Adding and reordering blocks does not open secondary inspector panels
- The editor writes valid `PortalBlock[]` back to template storage

Estimate: 2-3 weeks

---

## Phase 6 - Typed Bindings And Fields Popover

Graduate from flat `{{company}}` tokens.

### Target namespaces

- `{{intake.company}}`
- `{{datapack.corporate.units[0].title}}`
- `{{customer.name}}`
- `{{customer.logo}}`
- `{{owner.name}}`

### Deliverables

- Dotted and indexed token resolution
- Field catalog grouped by namespace
- Searchable Fields popover
- Token insertion at cursor for text blocks
- Inline unknown-token warnings

### Acceptance criteria

- Operators do not need to memorize raw keys
- Fields shown in the popover are derived from real available data, not a static list

Estimate: 2-3 days

---

## Phase 7 - Owner Parity And Cleanup

Once corporate is stable:

- migrate owner surface to the same shell and block system
- remove now-redundant legacy controls from the template editor
- keep investor and cleaner on legacy paths until dedicated customer-view support exists

### Cleanup targets

- Stages table
- Intake fields table
- Documents chip editor
- Enrichment chip editor
- Legacy preview scaffolding that only exists to mimic the future editor

Estimate: 3-5 days

---

## Total Effort

| Phase | Estimate |
| --- | --- |
| 0 - Finish landed branding work | 2-3 days |
| 1 - Schema guardrails | 1-2 days |
| 2 - Block registry | 2 days |
| 3 - Corporate renderer parity | 4-6 days |
| 4 - Migration and dual render | 2-3 days |
| 5 - Editor surface | 2-3 weeks |
| 6 - Typed bindings | 2-3 days |
| 7 - Owner parity and cleanup | 3-5 days |
| **Total** | **~5-6 weeks** |

This is more realistic than the earlier 4-week estimate because the earlier estimate treated branding and block rendering as greenfield work and assumed four-template parity too early.

---

## Open Decisions

1. **BlockNote vs Tiptap direct**
   Recommendation: BlockNote for editor ergonomics, custom storage format for persistence.

2. **Branding scope**
   Recommendation: tenant defaults plus template overrides.

3. **Customer logo source**
   Recommendation: explicit upload and known customer records first; auto-fetch later.

4. **Locked shell**
   Recommendation: hard lock.

5. **Cutover order**
   Recommendation: corporate first, then owner. Do not include investor and cleaner in the first cutover plan.

---

## Acceptance Checklist

- Branding edits affect both preview and published customer portals.
- Existing templates remain editable during the schema transition.
- Corporate template rendering can come from either legacy runtime or block renderer behind a flag.
- The editor operates on the same surface as the customer portal.
- Locked shell blocks cannot be deleted, reordered, or structurally altered.
- Token insertion is typed and discoverable.

---

## References

- [Notion help](https://www.notion.so/help)
- [BlockNote docs](https://www.blocknotejs.org/docs)
- [Tiptap docs](https://tiptap.dev/docs)
- [`HB_PORTAL_TEMPLATE_SPECS_V1.md`](./HB_PORTAL_TEMPLATE_SPECS_V1.md)
- [`HB_PORTAL_WIDGET_CATALOG_V1.md`](./HB_PORTAL_WIDGET_CATALOG_V1.md)
- [`src/app/dashboard/portal-editor/page.tsx`](../src/app/dashboard/portal-editor/page.tsx)
- [`src/components/dashboard/hospitality/CustomerPortalView.tsx`](../src/components/dashboard/hospitality/CustomerPortalView.tsx)
- [`src/lib/hospitality/automation-room.ts`](../src/lib/hospitality/automation-room.ts)
- [`src/components/portal-editor/BrandingSlideOver.tsx`](../src/components/portal-editor/BrandingSlideOver.tsx)
- [`src/lib/portal-branding/types.ts`](../src/lib/portal-branding/types.ts)
