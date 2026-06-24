# BFN Mercury-Style Portal UI System Checklist

Related docs:
- [BFN_UI_GUIDELINES.md](./BFN_UI_GUIDELINES.md) — canonical quiet, exception-first BFN UI guidance
- [BFN_BENTO_UI_SYSTEM_PR_CHECKLIST.md](./BFN_BENTO_UI_SYSTEM_PR_CHECKLIST.md) — founder-facing bento review checklist

## Intent

Use this checklist to migrate the BFN portal surfaces toward a calmer, Mercury-inspired design system without changing the underlying portal structure, routes, or product logic.

Use [BFN_UI_GUIDELINES.md](./BFN_UI_GUIDELINES.md) as the source of truth for the shared BFN surface language. This checklist should help migrate older portal surfaces into that system, not define a competing one.

The target feel is:

- quiet
- scan-first
- low-shadow
- high-whitespace
- type-led
- reusable

## Non-Negotiables

- [ ] Preserve portal structure, routes, and data flow.
- [ ] Preserve core product workflows for directory, campaigns, settings, and founder portal access.
- [ ] Remove visual loudness by changing hierarchy, spacing, type, and component language rather than adding more UI.
- [ ] Back every recurring visual decision with tokens or primitives before repeating it.
- [ ] Do not add new page-local one-off visual systems when a shared primitive should exist.

## 1. Design Principles

- [ ] Define a single portal UI thesis in the repo:
  Calm, content-first, structured by spacing and dividers rather than decorative containers.
- [ ] Commit to one sans-serif portal font stack.
- [ ] Remove serif usage from accelerator and admin portal surfaces.
- [ ] Use accent color sparingly for one primary action or one key state at a time.
- [ ] Prefer dividers, alignment, and white space over stacked cards and shadows.
- [ ] Prefer scan-first list and detail patterns over noisy dashboard-chrome-heavy layouts.

## 2. Token Foundation

### Color

- [ ] Refactor portal color tokens into semantic roles instead of page-local values.
- [ ] Add semantic colors for:
  - [ ] page background
  - [ ] surface background
  - [ ] subtle surface
  - [ ] primary text
  - [ ] secondary text
  - [ ] muted text
  - [ ] border
  - [ ] divider
  - [ ] accent
  - [ ] accent soft
  - [ ] success
  - [ ] warning
  - [ ] critical
- [ ] Add a restrained Mercury-inspired portal palette variant for BFN surfaces.

### Typography

- [ ] Consolidate portal typography into a single scale in `src/lib/design-system/typography/tokens.ts`.
- [ ] Ensure the scale includes:
  - [ ] display
  - [ ] page title
  - [ ] section title
  - [ ] body large
  - [ ] body default
  - [ ] body compact
  - [ ] label
  - [ ] chip
  - [ ] button
  - [ ] table meta
- [ ] Remove mixed type dialects across sidebar, page shell, cards, and rails.
- [ ] Standardize letter-spacing and line-height per role.

### Spacing

- [ ] Add semantic spacing tokens for:
  - [ ] section gap
  - [ ] block gap
  - [ ] inline gap
  - [ ] row padding
  - [ ] control padding
  - [ ] container padding
  - [ ] page top offset
- [ ] Define density tokens:
  - [ ] comfortable
  - [ ] compact
  - [ ] table
  - [ ] mobile

### Radius, Border, Shadow, Motion

- [ ] Reduce portal radii to a calmer system.
- [ ] Add explicit radius tokens for:
  - [ ] chip
  - [ ] control
  - [ ] panel
  - [ ] rail
- [ ] Add border and divider tokens as first-class tokens.
- [ ] Reduce shadow vocabulary to a minimal set.
- [ ] Add motion tokens for:
  - [ ] hover
  - [ ] press
  - [ ] expand-collapse
  - [ ] focus ring

## 3. Theme Contract

- [ ] Expand `src/lib/design-system/pathwai/style.ts` into a fuller theme contract.
- [ ] Ensure the theme contract covers:
  - [ ] palette
  - [ ] typography mappings
  - [ ] radius
  - [ ] border
  - [ ] divider
  - [ ] shadow
  - [ ] spacing
  - [ ] layout widths
  - [ ] control heights
  - [ ] chip tones
  - [ ] action hierarchy
- [ ] Move BFN directory visual variables out of page files and into theme definitions.
- [ ] Ensure token names are semantic and reusable, not page-specific.

## 4. Primitive Layer

Audit and extend `src/components/pathwai/PathwaiPrimitives.tsx`.

- [ ] Keep `PathwaiButton`, `PathwaiTag`, `PathwaiFrame`, and `PathwaiKicker` as core primitives.
- [ ] Remove decorative bias from primitives that makes the UI feel inflated.
- [ ] Add or formalize these reusable primitives:
  - [ ] `PageContainer`
  - [ ] `PageHeader`
  - [ ] `PageIntro`
  - [ ] `SectionRule`
  - [ ] `SectionLabel`
  - [ ] `SectionBlock`
  - [ ] `MetaPair`
  - [ ] `QuietChip`
  - [ ] `SearchField`
  - [ ] `FilterPill`
  - [ ] `ToolbarRow`
  - [ ] `ActionCluster`
  - [ ] `ResultRow`
  - [ ] `EmptyState`
- [ ] Make every primitive support theme input.
- [ ] Make every primitive support density input where relevant.
- [ ] Standardize hover, active, focus-visible, and disabled states.

## 5. Dashboard Primitive Layer

Audit `src/components/dashboard/accelerator/PathwaiAcceleratorDashboardPrimitives.tsx`.

- [ ] Reduce the current “panel everywhere” tendency.
- [ ] Introduce open-layout primitives for pages that should breathe more.
- [ ] Standardize input fields, selects, and textareas on top of the shared control tokens.
- [ ] Add reusable list/table primitives for scan-first pages.
- [ ] Add reusable toolbar/filter row primitives for database-like surfaces.
- [ ] Add reusable result meta primitives for count, paging, state, and support copy.

## 6. Component Contracts

- [ ] Define one reusable contract for sidebar navigation.
- [ ] Define one reusable contract for list rows and results.
- [ ] Define one reusable contract for detail/profile sections.
- [ ] Define one reusable contract for chips/tags by meaning:
  - [ ] taxonomy chip
  - [ ] status chip
  - [ ] active filter chip
  - [ ] contextual chip
- [ ] Define one reusable contract for AI/state messaging so it stays quiet and secondary.

## 7. Navigation System

### Left Rail

- [ ] Redesign the portal left rail as a quiet structural rail.
- [ ] Remove stacked card styling from the sidebar shell.
- [ ] Standardize one nav item style for active and inactive states.
- [ ] Ensure the rail visually frames navigation instead of competing with content.

### Interior Navigation

- [ ] Remove duplicate top navigation pills from page interiors if the left rail already owns those routes.
- [ ] Keep one navigation model per viewport.

### Mobile

- [ ] Convert desktop left rail into a mobile drawer or sheet.
- [ ] Prevent fixed desktop sidebar columns from squeezing mobile content.
- [ ] Ensure mobile pages lead with content rather than navigation chrome.

## 8. Directory Page Pattern

### Structure

- [ ] Replace the current loud card-grid-first directory with a calmer results-first structure.
- [ ] Build a reusable database-page header:
  - [ ] title
  - [ ] support copy
  - [ ] primary action
  - [ ] filters/search
  - [ ] result meta
- [ ] Keep the structure scan-first and low-friction.

### Search and Filters

- [ ] Create one stable search location across breakpoints.
- [ ] Do not swap search ownership between main content and side rail depending on breakpoint.
- [ ] Use one reusable toolbar for search, filters, reset, and utility actions.
- [ ] Rename or redesign controls whose behavior does not match their label.
- [ ] Separate primary browsing actions from utility actions like export.

### Results

- [ ] Replace directory cards with reusable result rows or a calm table/list hybrid.
- [ ] Ensure rows show only what is useful for fast comparison.
- [ ] Move verbose narrative and decorative chrome out of the list view.
- [ ] Use dividers and row padding instead of boxes around every record.
- [ ] Standardize row density for desktop and mobile.

### Metadata

- [ ] Make stats and counts context-aware.
- [ ] Ensure filtered counts and tenant-wide counts are clearly separated.
- [ ] Standardize result-state copy such as:
  - [ ] all results
  - [ ] filtered results
  - [ ] AI-ranked results
  - [ ] empty results

## 9. Detail/Profile Pattern

- [ ] Build a Mercury-style founder/member detail pattern with:
  - [ ] identity hero
  - [ ] thin section dividers
  - [ ] left section label
  - [ ] right content area
  - [ ] quiet contact actions
- [ ] Replace page-local detail layouts with reusable section primitives.
- [ ] Standardize bio, support, industry, links, and intro-fit blocks.
- [ ] Ensure detail pages are richer than lists but still restrained.

## 10. Sidebar and Secondary Rail Pattern

- [ ] Convert the current right rail into a reusable secondary-tools pattern.
- [ ] Decide which content belongs in:
  - [ ] always-visible support rail
  - [ ] drawer/sheet
  - [ ] inline utility panel
- [ ] Ensure the right rail never outranks the main browsing task.
- [ ] On mobile, collapse secondary tools behind a deliberate entry point.
- [ ] Standardize tabs, helper copy, suggested searches, and campaign tools under one secondary pattern.

## 11. Reuse Rules

- [ ] Every repeated surface must be backed by tokens.
- [ ] Every repeated pattern must be backed by a primitive or composed pattern.
- [ ] No component may invent its own spacing scale.
- [ ] No component may invent its own radius scale.
- [ ] No component may invent its own type scale.
- [ ] No page may own a private visual language when it belongs to the shared system.

## 12. Codebase Targets

### Core System

- [ ] Refactor `src/lib/design-system/pathwai/style.ts`
- [ ] Refactor `src/lib/design-system/typography/tokens.ts`
- [ ] Audit `src/components/pathwai/PathwaiPrimitives.tsx`
- [ ] Audit `src/components/dashboard/accelerator/PathwaiAcceleratorDashboardPrimitives.tsx`

### Primary BFN Surfaces

- [ ] Refactor `src/components/dashboard/accelerator/campaigns/AcceleratorCampaignSidebar.tsx`
- [ ] Refactor `src/components/accelerator/network/BfnNetworkDirectory.tsx`
- [ ] Refactor or replace the directory variant in `src/components/accelerator/identity/UnifiedPortalCard.tsx`

### Follow-On Accelerator Surfaces

- [ ] Audit directory, campaigns, settings, fleet, and related operator surfaces for visual duplication and loudness.
- [ ] Migrate those surfaces to the shared token and primitive layer after the directory system is proven.

## 13. Documentation

- [ ] Add a short portal design-system guide describing the new visual language.
- [ ] Document when to use:
  - [ ] row
  - [ ] panel
  - [ ] detail section
  - [ ] rail
  - [ ] toolbar
- [ ] Document chip semantics so one pill style is not used for every meaning.
- [ ] Add before/after screenshots for:
  - [ ] one list page
  - [ ] one detail page
- [ ] Add guidance discouraging new inline bespoke styling on portal surfaces.

## 14. QA Checklist

### Hierarchy

- [ ] Navigation appears once per viewport.
- [ ] The page headline, search, and results are always the first clear reading path.
- [ ] Secondary tools stay visually secondary.

### Typography

- [ ] No serif remains on accelerator/admin portal surfaces.
- [ ] Type scale is consistent across shell, content, and utilities.
- [ ] Labels, meta, and body text each have one stable treatment.

### Layout

- [ ] Desktop pages breathe without feeling sparse.
- [ ] Mobile pages lead with content, not chrome.
- [ ] Search/filter location is stable across breakpoints.

### Visual Restraint

- [ ] Accent color is not overused.
- [ ] Shadows are minimal.
- [ ] Borders and dividers are consistent.
- [ ] Cards are only used where they genuinely help.

### Accessibility

- [ ] Focus-visible states are obvious.
- [ ] Keyboard navigation works for search, filters, rows, tabs, and rails.
- [ ] Touch targets are large enough on mobile.
- [ ] Contrast is sufficient for text, controls, and muted states.

### Reuse

- [ ] The same role looks the same everywhere:
  - [ ] nav item
  - [ ] chip
  - [ ] toolbar button
  - [ ] search field
  - [ ] section divider
  - [ ] result row

## 15. Definition of Done

- [ ] The portal no longer feels like multiple competing design systems stitched together.
- [ ] The directory is scan-first and calm.
- [ ] Founder/member detail pages feel structured and quiet.
- [ ] Shared tokens and primitives explain the UI better than page-local inline styles.
- [ ] New accelerator surfaces can be built from the shared system without inventing new visual rules.
