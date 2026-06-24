# BFN Mercury-Style Portal UI System PR Checklist

Status: Active portal redesign rollout checklist  
Audience: Design engineer, product engineer, reviewer, AI coding agent  
Last Updated: 2026-05-03

Related docs:
- [BFN_MERCURY_STYLE_PORTAL_UI_SYSTEM_CHECKLIST.md](./BFN_MERCURY_STYLE_PORTAL_UI_SYSTEM_CHECKLIST.md) — full system checklist from tokens through QA
- [BFN_BENTO_UI_SYSTEM_PR_CHECKLIST.md](./BFN_BENTO_UI_SYSTEM_PR_CHECKLIST.md) — prior white-surface BFN UI quality bar
- [PR_6_VISUAL_ALIGNMENT_GUIDE.md](./PR_6_VISUAL_ALIGNMENT_GUIDE.md) — visual consistency and spacing discipline

Reference inputs studied on 2026-05-03:
- Mercury investor database list
- Mercury investor profile detail
- Mercury tools/database listing patterns
- Refero Mercury web screens for list and profile layouts

## Purpose

This checklist turns the Mercury-inspired portal direction into a staged PR rollout.

The target is not:

- a single giant redesign PR
- another page-local style pass with inline constants
- a directory-only facelift that leaves the rest of the accelerator shell inconsistent
- a premium-looking list page sitting inside a still-loud portal shell
- a copy of Mercury’s marketing site instead of a reusable portal system

The target is:

- a reusable token-backed portal UI system
- a calm, scan-first directory and detail pattern
- a quiet shell that works across directory, campaigns, settings, and fleet
- a rollout that can be reviewed in slices without losing the overall design intent

## North-Star Interpretation

Mercury works here because it is:

1. Type-led
2. Divider-led
3. Low-shadow
4. Quiet in accent usage
5. Consistent in hierarchy
6. Strong at list scanning
7. Structured enough that detail pages feel richer without feeling louder

Repo interpretation:

- Keep the CoArray accelerator portal structure.
- Borrow Mercury’s interaction restraint and information hierarchy.
- Standardize the system in tokens and primitives before repainting every page.
- Treat the directory as the proving ground for the broader portal surface language.

## Global Rules

These apply to every PR in this checklist:

1. Preserve routes, permissions, and product logic.
2. Preserve the current portal IA unless a PR explicitly scopes an IA change.
3. No new recurring visual pattern may be introduced without a token or primitive.
4. No new serif usage on accelerator/admin portal surfaces.
5. No duplicated navigation systems in the same viewport.
6. Mobile content order must be deliberate, not inherited accidentally from desktop composition.
7. A calmer UI must come from system changes, not from deleting useful product features.
8. If a surface pattern is reused twice, it belongs in a primitive or composed pattern.

## Review Contract

Every PR derived from this checklist must include:

1. `Goal`
2. `User-facing problem fixed`
3. `Allowed files touched`
4. `Banned files intentionally not touched`
5. `Token/primitives introduced or changed`
6. `What Mercury behavior or pattern informed the work`
7. `What was deferred`
8. `Execution result: ready | blocked | rejected`
9. `Tests actually run`

## Dependency Graph

```mermaid
flowchart TD
  P1["PR-1 Token and theme baseline"] --> P2["PR-2 Primitive and control layer"]
  P2 --> P3["PR-3 Portal rail and shell cleanup"]
  P2 --> P4["PR-4 Directory information architecture and toolbar"]
  P4 --> P5["PR-5 Directory results surface"]
  P5 --> P6["PR-6 Founder or member detail pattern"]
  P3 --> P7["PR-7 Broader accelerator rollout and regression"]
  P6 --> P7
```

## PR-1 Token And Theme Baseline

### Goal

Create a calmer portal token system and theme contract so the redesign is driven by semantic UI rules rather than page-local style constants.

### Allowed Existing Files

- [src/lib/design-system/pathwai/style.ts](../src/lib/design-system/pathwai/style.ts)
- [src/lib/design-system/typography/tokens.ts](../src/lib/design-system/typography/tokens.ts)
- [src/lib/design-system/typography/fonts.ts](../src/lib/design-system/typography/fonts.ts)
- [src/components/accelerator/network/directory-branding.ts](../src/components/accelerator/network/directory-branding.ts)

### Allowed New Files

- theme-specific helpers under `src/lib/design-system/` if truly needed

### Banned Files

- route files
- API routes
- accelerator data loading logic
- business logic unrelated to styling contracts

### Implementation Checklist

1. Expand the theme contract to cover divider, shadow, spacing, layout width, and control-height semantics.
2. Replace page-local BFN directory visual tokens with theme-backed values.
3. Define a Mercury-style portal palette variant for BFN accelerator surfaces.
4. Standardize typography roles for page title, section title, body, label, chip, and table meta.
5. Remove design-token dependence on serif display styles for portal surfaces.
6. Reduce radius and shadow values to a calmer baseline.
7. Add density tokens for comfortable, compact, table, and mobile contexts.

### Acceptance Criteria

1. The directory no longer needs its own private token map inside the page component.
2. Typography and control scales are defined semantically rather than by page-specific names.
3. Theme values are good enough to support list pages, rail pages, and detail pages without local rewrites.

### Reject If

- the redesign still depends on large page-local CSS variable objects
- new tokens are still named after one page rather than one semantic role

### Required Tests

- `pnpm` or package-manager-equivalent typecheck if touched types require it
- local visual inspection on directory shell after token migration

## PR-2 Primitive And Control Layer

### Goal

Build the reusable primitive layer needed to express Mercury-like calmness across portal pages.

### Allowed Existing Files

- [src/components/pathwai/PathwaiPrimitives.tsx](../src/components/pathwai/PathwaiPrimitives.tsx)
- [src/components/dashboard/accelerator/PathwaiAcceleratorDashboardPrimitives.tsx](../src/components/dashboard/accelerator/PathwaiAcceleratorDashboardPrimitives.tsx)

### Allowed New Files

- additional primitive files under `src/components/pathwai/`
- additional composed dashboard primitives under `src/components/dashboard/accelerator/`

### Banned Files

- route files
- shell pages
- data fetching logic

### Implementation Checklist

1. Audit existing frame, button, tag, and kicker primitives for overly decorative behavior.
2. Add calmer primitives for:
   - page container
   - page header
   - section rule
   - section label
   - toolbar row
   - search field
   - quiet chip
   - result row
   - result meta
   - empty state
3. Standardize control states across button, input, select, chip, and row primitives.
4. Add density support where list pages and forms need different spacing.
5. Reduce the “panel everywhere” tendency in dashboard primitives.

### Acceptance Criteria

1. A list-style portal page can be composed mostly from primitives instead of ad hoc JSX and inline styles.
2. Search, filter, and utility actions can share one control language.
3. Primitive styling no longer defaults every interaction into loud rounded panels.

### Reject If

- directory work still requires inventing bespoke controls
- primitive changes only repaint existing heavy surfaces without improving reuse

### Required Tests

- typecheck
- local render verification for primitive-heavy surfaces

## PR-3 Portal Rail And Shell Cleanup

### Goal

Make the accelerator shell quiet enough that page content can lead.

### Allowed Existing Files

- [src/components/dashboard/accelerator/campaigns/AcceleratorCampaignSidebar.tsx](../src/components/dashboard/accelerator/campaigns/AcceleratorCampaignSidebar.tsx)
- [src/lib/accelerator/bfn/pages.tsx](../src/lib/accelerator/bfn/pages.tsx)
- relevant shell wrappers that frame accelerator pages

### Allowed New Files

- none required unless a shared shell primitive is introduced

### Banned Files

- founder profile widgets
- API routes
- business logic

### Implementation Checklist

1. Flatten the left rail from stacked white cards into a quieter structural navigation rail.
2. Standardize nav item styling and active state treatment.
3. Remove duplicated interior top navigation from pages whose routes are already represented by the rail.
4. Introduce mobile-safe shell behavior for the rail.
5. Ensure shell spacing and background align with the new token system.

### Acceptance Criteria

1. Navigation appears once per viewport.
2. The shell frames content instead of competing with it.
3. Mobile pages are no longer squeezed by desktop-first rail assumptions.

### Reject If

- the rail still feels like a page of cards inside another page of cards
- shell cleanup leaves interior pages responsible for route navigation duplication

### Required Tests

- local directory render on desktop and mobile widths
- local campaigns/settings shell smoke check

## PR-4 Directory Information Architecture And Toolbar

### Goal

Rebuild the directory’s header, search, filters, and utility action hierarchy into one stable, reusable database-page pattern.

### Allowed Existing Files

- [src/components/accelerator/network/BfnNetworkDirectory.tsx](../src/components/accelerator/network/BfnNetworkDirectory.tsx)
- shared primitives introduced in PR-2

### Allowed New Files

- optional composed directory toolbar or header helpers under `src/components/accelerator/network/`

### Banned Files

- directory inference route
- directory load logic
- backend matching logic

### Implementation Checklist

1. Build one stable page header structure:
   - title
   - support copy
   - primary action
   - search and filter row
   - result meta
2. Remove search duplication across breakpoints.
3. Redesign misleading controls such as filters that do not behave like filters.
4. Separate primary browsing actions from secondary utility actions such as export.
5. Demote AI and helper states so they support browsing without taking visual priority.
6. Keep mobile reading order content-first.

### Acceptance Criteria

1. Search lives in one predictable place across breakpoints.
2. The top of the page reads clearly in this order:
   - where am I
   - what can I search
   - what results am I looking at
3. Utility actions no longer compete equally with the core browse task.

### Reject If

- search still jumps between main content and rail depending on breakpoint
- the top of the page still has equal visual weight across three unrelated action clusters

### Required Tests

- local visual verification on mobile, tablet, and desktop
- smoke check of query input and filter-mode behavior

## PR-5 Directory Results Surface

### Goal

Replace the current loud card-grid result surface with a calmer scan-first list or table-row pattern.

### Allowed Existing Files

- [src/components/accelerator/network/BfnNetworkDirectory.tsx](../src/components/accelerator/network/BfnNetworkDirectory.tsx)
- [src/components/accelerator/identity/UnifiedPortalCard.tsx](../src/components/accelerator/identity/UnifiedPortalCard.tsx)
- any new row/list primitives from PR-2

### Allowed New Files

- optional dedicated result-row component under `src/components/accelerator/network/`

### Banned Files

- backend matching logic
- permission logic
- portal routing logic

### Implementation Checklist

1. Replace the directory-first card grid with a list-first results pattern.
2. Keep only the information necessary for quick comparison in the default row.
3. Move verbose narrative and rich chrome out of the list view.
4. Use dividers and row spacing rather than boxed card repetition.
5. Standardize contextual tags by meaning.
6. Make filtered and global counts unambiguous.
7. Ensure the pattern works at desktop and mobile densities.

### Acceptance Criteria

1. Results can be scanned much faster than before.
2. The surface feels quieter even when many results are present.
3. Result metadata is clearly structured and visually subordinate to identity.

### Reject If

- the new list is just the old card content compressed into a row
- chip usage still conflates taxonomy, status, and actions into one style

### Required Tests

- local visual verification with default, filtered, and empty states
- smoke check of export and result count behavior

## PR-6 Founder Or Member Detail Pattern

### Goal

Introduce a reusable Mercury-style detail-page pattern for founder or member profiles linked from the directory.

### Allowed Existing Files

- [src/components/accelerator/identity/UnifiedPortalCard.tsx](../src/components/accelerator/identity/UnifiedPortalCard.tsx)
- directory-linked founder or member detail surface files
- shared section and meta primitives from PR-2

### Allowed New Files

- optional detail-section primitives under `src/components/pathwai/` or accelerator-specific composed components

### Banned Files

- access control logic
- tenant resolution
- unrelated founder packet or rendering pipeline files

### Implementation Checklist

1. Create a detail-page layout with:
   - identity hero
   - left section label
   - right content region
   - thin section rules
   - quiet contact actions
2. Standardize about, fit, support, industry, and link treatments.
3. Keep the detail page richer than the list but still restrained.
4. Ensure mobile stacks read intentionally rather than as collapsed desktop columns.

### Acceptance Criteria

1. The detail page feels like a natural extension of the directory list language.
2. It is structured by hierarchy and dividers rather than nested panels.
3. Contact and profile actions are available without dominating the page.

### Reject If

- the detail page reintroduces loud card stacking and mixed typography
- the list and detail pages feel like unrelated products

### Required Tests

- local visual verification of linked detail destination
- smoke check of action links and mobile stacking

## PR-7 Broader Accelerator Rollout And Regression

### Goal

Apply the proven shell, token, and component language to the rest of the key accelerator admin surfaces without breaking product behavior.

### Allowed Existing Files

- accelerator shell surfaces under:
  - `src/components/dashboard/accelerator/campaigns/`
  - `src/components/dashboard/accelerator/settings/`
  - `src/components/dashboard/accelerator/fleet-workspace/`
- any shared shell or primitive layers introduced earlier

### Allowed New Files

- none required beyond composed helpers if duplication remains high

### Banned Files

- backend logic
- database schema
- unrelated hospitality surfaces unless explicitly shared

### Implementation Checklist

1. Apply the calmer shell and control system to campaigns, settings, and fleet surfaces.
2. Replace duplicated nav and button dialects with shared patterns.
3. Standardize headings, support copy, chips, and empty states.
4. Remove unnecessary heavy panels where open layout or lighter grouping is better.
5. Audit all touched pages for mobile behavior and hierarchy consistency.

### Acceptance Criteria

1. Directory, campaigns, settings, and fleet read like one product family.
2. The design system feels intentionally shared, not copied page to page.
3. The shell and page interiors both support the same quiet UI language.

### Reject If

- only the directory feels calm while adjacent pages remain visually loud
- rollout produces three slightly different versions of the same component role

### Required Tests

- local smoke verification for each major accelerator route touched
- relevant typecheck and unit tests if touched files require them

## Final Exit Criteria

This rollout is only complete when all of the following are true:

1. The portal no longer feels like multiple competing design systems stitched together.
2. Shared tokens explain most recurring visual decisions.
3. Shared primitives explain most recurring component decisions.
4. The directory is scan-first and calm.
5. Detail pages are richer but not louder.
6. The shell is quieter and mobile-safe.
7. New accelerator pages can be built from the system without inventing fresh visual rules.

