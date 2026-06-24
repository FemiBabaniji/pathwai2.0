# BFN Mercury Database Reference

Status: Active visual reference  
Audience: Design engineer, product engineer, reviewer, AI coding agent  
Last Updated: 2026-05-03

Related docs:
- [BFN_UI_GUIDELINES.md](./BFN_UI_GUIDELINES.md) — canonical UI guidelines (supersedes the checklists below)
- Historical, archived: [BFN_MERCURY_STYLE_PORTAL_UI_SYSTEM_CHECKLIST.md](./archive/BFN_MERCURY_STYLE_PORTAL_UI_SYSTEM_CHECKLIST.md), [BFN_MERCURY_STYLE_PORTAL_UI_SYSTEM_PR_CHECKLIST.md](./archive/BFN_MERCURY_STYLE_PORTAL_UI_SYSTEM_PR_CHECKLIST.md), [BFN_BENTO_UI_SYSTEM_PR_CHECKLIST.md](./archive/BFN_BENTO_UI_SYSTEM_PR_CHECKLIST.md)

Reference inputs studied on 2026-05-03:
- `/Users/femiade/Downloads/refero.design 2d8437fa-ad1c-41ba-b01b-8567df925917.jpg`
- `/Users/femiade/Downloads/refero.design 800d8105-cdc0-4d60-b4c7-a571bb49092b.jpg`
- `/Users/femiade/Downloads/refero.design f694e064-888d-4e7b-8de4-11055bef8c92.jpg`
- `/Users/femiade/Downloads/cfe04dc4-1d4c-45a6-bc7a-ff71ca749796.png`
- `/Users/femiade/Desktop/Screenshot 2026-05-03 at 14.09.16.png`
- Refero Mercury investor database and investor detail screens

## Purpose

This document captures the design behaviors worth borrowing from Mercury for BFN accelerator portal work.

The point is not to clone Mercury’s marketing site.

The point is to extract the calm structural patterns that make Mercury feel:

- smooth
- frictionless
- readable
- premium
- reusable

Repo interpretation:

- Keep the same portal structure and product flows.
- Borrow Mercury’s spacing, hierarchy, restraint, and list/detail behavior.
- Apply those lessons through tokens and primitives so the outcome is a system, not a page mimic.

## Non-Negotiable Product Constraint

These references are visual references, not permission to redesign core portal behavior.

The following logic must stay the same unless a later PR explicitly scopes a behavior change:

1. Portal widget drill-down behavior
2. Right rail state ownership and contextual logic
3. The fact that drill-down detail can live in the right rail rather than spawning duplicate competing inspectors
4. Existing portal structure and product workflows unless explicitly re-scoped

Translation rule:

- borrow Mercury’s visual calm
- do not borrow Mercury’s product model where it would flatten our existing drill-down and right-rail workflow

## Reference Image Set

Primary Mercury references:

1. Full investor detail page
   - `/Users/femiade/Downloads/refero.design 2d8437fa-ad1c-41ba-b01b-8567df925917.jpg`
2. Tools and database landing page
   - `/Users/femiade/Downloads/refero.design 800d8105-cdc0-4d60-b4c7-a571bb49092b.jpg`
3. Investor database list page
   - `/Users/femiade/Downloads/refero.design f694e064-888d-4e7b-8de4-11055bef8c92.jpg`
4. Detail-page crop from the same Mercury investor reference
   - `/Users/femiade/Desktop/Screenshot 2026-05-03 at 14.09.16.png`

Comparison or anti-reference for current BFN state:

1. Current BFN directory card capture
   - `/Users/femiade/Downloads/cfe04dc4-1d4c-45a6-bc7a-ff71ca749796.png`

## Screens Studied

## 1. Current BFN Directory Card Capture

Source:
- `/Users/femiade/Downloads/cfe04dc4-1d4c-45a6-bc7a-ff71ca749796.png`

Observed pattern:

- Large boxed card with many nested containers
- Strong border presence everywhere
- Multiple chip rows with the same visual treatment for different meanings
- Match explainer box nested inside the main card
- Large branded lockup consuming the top of the card
- Footer metadata and actions competing with already dense content above

Why it is useful in this reference doc:

1. It shows exactly what feels loud in the current system.
2. It is the anti-reference that later PRs should calm down.
3. It confirms that the issue is not lack of information, but how much chrome the information is wrapped in.

## 2. Mercury Full Investor Detail Page

Source:
- `/Users/femiade/Downloads/refero.design 2d8437fa-ad1c-41ba-b01b-8567df925917.jpg`

Observed pattern:

- Identity block sits first with almost no decorative framing
- The page is organized by horizontal rules and section labels
- Section titles are calm and matter-of-fact
- Metadata is distributed into columns without feeling like a dashboard
- Contact actions are quiet and compact
- Chips are present but visually soft

What matters for us:

1. A detail page can feel rich without becoming loud.
2. The page earns hierarchy through structure, not through giant cards.
3. This is the right emotional model for founder or member detail views.

## 3. Mercury Tools and Database Landing

Source:
- `/Users/femiade/Downloads/refero.design 800d8105-cdc0-4d60-b4c7-a571bb49092b.jpg`

Observed pattern:

- Large centered hero with one clear headline
- Short explanatory support copy
- Long vertical sections broken up by thin horizontal dividers
- Soft utility cards with low-contrast backgrounds
- Repeated content blocks that feel systemized
- Quiet CTA band before the footer
- Large dark footer with dense but orderly navigation

What matters for us:

1. The page is calm because content groups are predictable.
2. Section changes are communicated by spacing and dividers, not by dramatic visual chrome.
3. Utility cards are soft and quiet, not loud feature boxes.
4. The page uses repetition in a disciplined way, which makes it feel reliable.

## 4. Mercury Investor Database List

Source:
- `/Users/femiade/Downloads/refero.design f694e064-888d-4e7b-8de4-11055bef8c92.jpg`

Observed pattern:

- Strong left-aligned page title and support copy
- Single clear CTA near the title
- Compact filter row
- Applied filters shown as pale removable chips
- Search input is quiet and structurally integrated
- Results are displayed in a scan-first row format
- Rows are separated by dividers rather than by card boxes
- Metadata stays readable without becoming visually dominant
- Pagination and count controls are understated

What matters for us:

1. Mercury treats the database as a browsing surface first, not as a gallery of cards.
2. Controls are compact and subordinate to the results.
3. Chips are informational, not decorative.
4. The list is premium because nothing is overemphasized.

## 5. Mercury Detail Crop Validation

Source:
- `/Users/femiade/Desktop/Screenshot 2026-05-03 at 14.09.16.png`

Observed pattern:

- Even when cropped down, the detail page still reads as clean and spacious
- The left section label plus right content block structure remains obvious
- Typography stays quiet and legible at every level
- The page keeps working without relying on the marketing header or footer

What matters for us:

1. The calmness is in the interior information architecture, not just in the public-site shell.
2. This confirms we should borrow the section rhythm for detail and drill-down surfaces inside the portal.
3. We should translate the visual structure, while keeping our existing portal drill-down and right-rail logic.

## Why Mercury Feels Smooth

Mercury feels smooth because it commits to one quiet system.

It does not mix:

- multiple typography dialects
- multiple navigation models
- multiple control languages
- heavy card treatments and heavy rail treatments on the same screen

Instead it consistently uses:

1. one sans-led typography system
2. large whitespace and generous vertical rhythm
3. hairline dividers
4. pale secondary surfaces
5. soft chips
6. restrained accent color
7. scan-first result layouts

## Core Visual Behaviors To Borrow

## 1. Typography

Mercury behavior:

- Sans only
- Large but restrained page titles
- Strong hierarchy between title, body, labels, and metadata
- No ornamental serif interruptions

BFN translation:

- Use one sans family for accelerator/admin portal surfaces
- Remove the current random serif moments from shell, directory, and related views
- Make labels and metadata feel quiet and consistent
- Let hierarchy come from type scale and spacing, not font-family switching

## 2. Spacing

Mercury behavior:

- Wide content breathing room
- Clear section starts and stops
- Repeated internal rhythm

BFN translation:

- Add a more disciplined page gutter and section gap system
- Increase clarity between intro, filters, results, and secondary tools
- Stop stacking dense visual chrome too tightly

## 3. Dividers Over Containers

Mercury behavior:

- Uses thin lines to structure long pages
- Avoids card-on-card-on-card overload in scan surfaces

BFN translation:

- Replace much of the current boxed directory treatment with open layout and dividers
- Use lighter grouping for rails and metadata
- Reserve cards for true content modules, not every single repeated element

## 4. Soft Utility Surfaces

Mercury behavior:

- Utility blocks use pale background fills and light borders
- They support the page instead of shouting

BFN translation:

- Secondary rail, saved searches, and campaign helpers should feel quieter
- Export, AI, and helper states should read as tools, not main content
- Soft surfaces should be systemized in theme tokens

## 5. Scan-First Lists

Mercury behavior:

- Database rows are designed to compare quickly
- Each row answers the important questions without turning into a mini-landing page

BFN translation:

- Move the directory from a loud profile-card grid toward a calmer row/list pattern
- Keep the high-signal fields visible
- Push secondary explanation and richer narrative into detail views

## 6. Restrained Accent Color

Mercury behavior:

- Accent is mostly used for a single clear CTA
- The rest of the page relies on contrast and structure

BFN translation:

- Reduce the number of simultaneously “important” buttons on screen
- Make one primary action obvious
- Treat utility actions as secondary or tertiary

## 7. One Navigation Model

Mercury behavior:

- The page has one clear structural navigation model
- It does not duplicate route ownership inside the content area

BFN translation:

- If the left rail owns route navigation, interior pages should not repeat those same route controls
- Mobile should also preserve one navigation model, just in a different container

## Design System Rules Derived From Mercury

## Tokens

The Mercury reference implies these token priorities:

1. Typography tokens matter more than decorative color tokens.
2. Divider tokens matter more than shadow tokens.
3. Density tokens matter more than arbitrary card sizes.
4. Surface hierarchy should be semantic:
   - page
   - surface
   - subtle surface
   - utility surface
5. Chips need distinct semantic meanings:
   - active filter
   - taxonomy
   - status
   - helper

## Primitives

The Mercury reference implies these reusable primitives:

1. Page container
2. Page intro block
3. Toolbar row
4. Search field
5. Filter pill
6. Applied filter chip
7. Result row
8. Section divider
9. Section label
10. Quiet CTA band

## Page Patterns

The Mercury reference implies these page-level patterns:

1. Database list page
2. Detail/profile page
3. Utility card section page
4. Secondary helper rail

Important interpretation:

- A Mercury-like visual detail pattern is compatible with our current portal widget drill-down model.
- The right rail can become quieter and better structured without losing its existing logic or product responsibility.

## What Not To Copy Literally

Do not copy these things blindly:

1. Mercury’s public marketing-site header and footer as product chrome
2. Mercury’s exact brand color
3. Mercury’s exact information model
4. Mercury’s exact table schema
5. Mercury’s exact public-site copy tone

What to copy instead:

1. structural calm
2. spacing discipline
3. scan-first list behavior
4. restrained surfaces
5. quiet hierarchy
6. section-rule based detail layouts

What to preserve from our own product:

1. portal widget drill-down logic
2. right rail contextual behavior
3. selected-node or selected-member detail ownership when that detail already belongs in the rail
4. existing portal workflows and state model

## BFN Translation Summary

If we apply the Mercury reference correctly, the BFN portal should become:

- less loud
- less card-heavy
- less typographically inconsistent
- less duplicated in navigation
- more scan-first
- more reusable

The directory should become:

- a calm database page
- with one stable search and filter model
- one clear primary action
- row-based or table-like result presentation
- secondary helpers pushed into a quieter support role

The detail view should become:

- a structured founder or member dossier
- with identity first
- section labels and dividers
- quiet contact actions
- no ornamental chrome overload

## Definition Of Successful Translation

We have translated the Mercury reference successfully when:

1. The BFN portal still feels like our product, not Mercury’s site.
2. The UI feels quieter and more intentional immediately.
3. Repeated surfaces are backed by shared tokens and primitives.
4. The directory is faster to scan than the current card grid.
5. Detail pages are richer than list pages without becoming louder than them.
