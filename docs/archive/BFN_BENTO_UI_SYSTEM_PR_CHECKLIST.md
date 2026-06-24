# BFN Bento UI System PR Checklist

Status: Active design and implementation checklist  
Audience: Design engineer, product engineer, reviewer, AI coding agent  
Last Updated: 2026-05-01

Related docs:
- [BFN_UI_GUIDELINES.md](./BFN_UI_GUIDELINES.md) — canonical quiet, exception-first BFN UI guidance
- [BFN_UOFT_STARTUP_PORTFOLIO_PR_CHECKLIST.md](./BFN_UOFT_STARTUP_PORTFOLIO_PR_CHECKLIST.md) — overall BFN founder-portfolio system checklist
- [PR_6_VISUAL_ALIGNMENT_GUIDE.md](./PR_6_VISUAL_ALIGNMENT_GUIDE.md) — visual consistency and spacing discipline
- [PORTAL_ENGINE_STATE_DRIVEN_STRICT_PR_CHECKLIST.md](./PORTAL_ENGINE_STATE_DRIVEN_STRICT_PR_CHECKLIST.md) — renderer/runtime discipline

Reference inputs studied on 2026-04-30:
- [Vercel Web Interface Guidelines](https://vercel.com/design/guidelines)
- [Vercel Geist Grid](https://vercel.com/geist/grid)
- [Linear Features](https://linear.app/features)
- [Apple Intelligence](https://www.apple.com/apple-intelligence)
- [B12: Bento grids and kinetic typography](https://www.b12.io/resource-center/website-design/web-design-guide-bento-grids-and-kinetic-typography/)

## Purpose

This checklist defines what "production-level bento UI" means for BFN founder-facing portal work in this repo.

Use [BFN_UI_GUIDELINES.md](./BFN_UI_GUIDELINES.md) as the canonical spec for tokens, motion, component behavior, drill-down rules, and mobile behavior. This checklist is a review gate layered on top of that shared system, not a replacement for it.

The target is not:

- a random collection of rounded cards
- a brochure page with oversized whitespace
- a masonry wall of unrelated blocks
- a dashboard that breaks when data is sparse
- a pretty shell that ignores editing, access, and tenant context

The target is:

- a modular founder portfolio that reads fast
- a bento layout with clear visual hierarchy and deliberate asymmetry
- cards that work in sparse, average, and dense data states
- strong mobile and laptop behavior
- accessible, shippable, packet-driven UI

## White-Surface Widget Reference

Use this reference when the BFN founder portfolio needs a white-background, institutional, profile-first surface system rather than the darker atmospheric exploration shell.

![BFN white-surface widget reference](./assets/bfn-widget-white-surface-reference.png)

Non-negotiable cues from this reference:

1. The page background is warm white, not charcoal or cinematic gradient.
2. Cards are white or near-white with very light borders and minimal shadow weight.
3. The top navigation is a slim branded control bar, not a hero banner.
4. The founder identity widget is the dominant hero card and should span the full content width.
5. The identity widget has two internal zones:
   - left: avatar, founder name, summary, social / action chips
   - right: role, location, company metadata, and confidence/progress treatment
6. Supporting cards below the hero should feel like dossier modules, not dashboard tiles.
7. Document, deck, website, and video widgets should read as real content artifacts inside clean framed surfaces.
8. Metric widgets should use whitespace, dividers, and label discipline instead of dense boxed tiles.
9. Bottom-row utility cards should stay quiet and scannable, with actions demoted to compact chips.
10. One dark primary action is acceptable, but most controls should be outlined or ghosted.

Implementation interpretation:

- If a BFN shell task calls for “white background widget style,” this reference takes precedence over darker shell explorations.
- Use typography, spacing, and content hierarchy to create premium feel before adding visual atmosphere.
- Treat the page as an institutional profile dossier with networking utilities, not as a startup landing page or generic admin dashboard.

Implementation tokens:

```ts
const page = "bg-[#F7F3EC]";

const cardShell = "rounded-[22px] bg-[#FFFDF9]";

const radius = {
  pageShell: "rounded-[24px]",
  card: "rounded-[22px]",
  innerCard: "rounded-[16px]",
  buttons: "rounded-[12px]",
  avatar: "rounded-[14px]",
  pills: "rounded-full",
};

const padding = {
  largeCard: "p-7",
  mediumCard: "p-6",
  compactCard: "p-5",
  innerBlock: "p-4",
};
```

Structure rule:

- Keep the current founder-portal layout and composition structure intact while applying these visual tokens.

## What Modern Bento Means Here

Modern bento UI in this repo should follow these principles:

1. One dominant hero, not five equal cards.
2. Uneven card widths create hierarchy, but heights still feel intentional.
3. Each card tells one story only.
4. Dense information is allowed, but visual noise is not.
5. Empty states are designed, not accidental whitespace.
6. Interaction chrome is compact and secondary to content.
7. Layout asymmetry must collapse gracefully on narrower screens.

## North-Star Interpretation

From the references above, the practical takeaways are:

- Vercel: treat grid, spacing, focus, empty states, and responsive behavior as system work, not decoration
- Linear: modular cards should feel like product surfaces, not marketing tiles
- Apple: cards can be visually soft and premium without losing legibility or structure
- B12: bento works when it clarifies hierarchy, and fails when every cell competes equally

## Layout Rules

These are mandatory for BFN founder-profile surfaces:

1. The first screen must establish a clear order:
   - identity
   - traction/status
   - next actions
2. The hero card should usually span more width than a secondary card.
3. Avoid nested split-panels inside already narrow grid cells unless the wider breakpoint truly supports them.
4. Prefer width-based hierarchy over forced row spans when content density is low.
5. Use a 12-column desktop grid or equivalent explicit structure.
6. On laptop widths, cards should keep strong alignment without cropped avatars, clipped pills, or awkward gutters.
7. On mobile, the layout may stack, but the reading order must still feel intentional.

## Widget Surface Contract

The BFN founder shell should be implemented as a widget surface, not a one-off page.

Required structure:

1. `header` zone
   - full width
   - identity and primary status surfaces live here
2. `left` column
   - independent vertical flow
   - widgets stack based on their own rendered height
3. `right` column
   - independent vertical flow
   - widgets stack based on their own rendered height

Required implementation rules:

1. Every widget gets a stable widget ID.
2. Layout is driven by widget metadata, not only JSX order.
3. Widgets should be movable-ready even if drag-and-drop is not shipped yet.
4. Column placement must be explicit.
5. Removing one widget must not collapse the entire shell logic.

## Widget State Contract

Every non-header founder widget should support three explicit states:

| State | What you see | Trigger |
| --- | --- | --- |
| `default` | Compact card in the grid; just enough information to identify the widget | Resting |
| `hovered` | Expanded preview with inner-card previews visible | Mouse enters |
| `focused` | Full takeover of the artefact viewport for deep reading and interaction | Click |

Implementation rules:

1. Left-column widget height is measured from rendered content and stored as a locked height.
2. The paired right-column widgets share that locked height.
3. Resting split in the right column is proportional to estimated content density.
4. On hover, the active right widget receives `availableHeight - 60px`.
5. The sibling right widget collapses to `60px`.
6. Inter-widget gap is `18px`.

Animation constants:

- `hover`
  - duration: `0.3s`
  - ease: `cubic-bezier(0.4, 0, 0.2, 1)`
- `focusEnter`
  - duration: `0.4s`
  - ease: `cubic-bezier(0.16, 1, 0.3, 1)`
- `focusExit`
  - duration: `0.3s`
  - ease: `cubic-bezier(0.4, 0, 0.2, 1)`
- `contentFade`
  - duration: `0.15s`
  - ease: `linear`

## Card Rules

Every bento card must pass all of these:

1. One primary message per card.
2. One obvious focal line per card.
3. One secondary metadata zone at most.
4. Padding should feel tight and premium, not roomy and vague.
5. Borders, radii, and shadows must be consistent across the surface.
6. If a card has no meaningful data, it must show a purposeful empty state.
7. No card should render as a blank white rectangle.
8. Avoid duplicate headings, subtitles, or editor labels in read-only mode.
9. On white-surface variants, card polish should come from spacing, borders, and hierarchy rather than heavy shadow or tinted fills.

## Typography Rules

1. Hero typography may be expressive, but supporting cards should stay compact.
2. Labels should be small, high-signal, and consistent.
3. Avoid repeating the same title in both a heading and a secondary label.
4. Long copy belongs in one or two cards only.
5. Metric values should use stable sizing that does not explode or collapse awkwardly with longer text.

## Interaction Rules

1. Action buttons should be compact chips or concise controls, not bulky toolbar slabs.
2. Viewer mode should not show editor scaffolding unless it is actively useful.
3. Owner editing affordances should appear inline and locally, not as duplicated system chrome everywhere.
4. Overlays must not hide the key content path on standard laptop widths.
5. Focus states and hit targets must remain production-safe.

## Data-State Rules

Every founder-facing bento layout must explicitly handle:

1. Sparse data:
   - cards collapse gracefully
   - empty states explain what belongs there
2. Messy data:
   - low-signal content is filtered or rewritten before it damages the layout
3. Dense data:
   - cards preserve hierarchy
   - long text wraps without breaking composition
4. Read-only mode:
   - no edit scaffolding clutter
5. Owner mode:
   - inline editing remains discoverable

## BFN Founder Portal Specific Rules

For the BFN founder portal specifically:

1. The founder identity card is the anchor surface.
2. Metrics should read as one horizontal bento strip.
3. Founder snapshot, venture summary, and program goals should feel like peer cards.
4. `Open To`, AI suggestions, and contact should read as networking utilities, not generic filler.
5. Directory access should be visible from the hero area.
6. Save/claim flows must not visually dominate the page after the founder has context.
7. The BFN shell should feel institutionally credible and modern, not like hospitality UI with renamed copy.
8. White-surface mode should preserve generous whitespace and subtle borders rather than reintroducing dark-shell chrome.
9. Supporting artifact widgets such as website, pitch deck, one-pager, and intro video should feel native to the same card system.

## Production Review Checklist

Use this before merging any BFN bento UI PR.

### Composition

- Is there a dominant hero card?
- Do the secondary cards support one clear narrative each?
- Does the page still feel like a bento composition when viewed at laptop width?
- Are there any cropped, clipped, or cramped internal layouts?

### Density

- Is padding deliberate rather than oversized?
- Are buttons visually smaller than the content they act on?
- Are empty sections purposeful instead of blank?
- Are there any duplicated labels or toolbar artifacts in read-only mode?

### Responsiveness

- Does the layout hold up on mobile, laptop, and wide desktop?
- Does asymmetry collapse cleanly?
- Are there any cards that become awkwardly tall or awkwardly empty at intermediate widths?

### Accessibility

- Are headings ordered properly?
- Are controls named and keyboard-reachable?
- Do buttons and chips meet reasonable hit targets?
- Is contrast strong enough for labels, metadata, and borders?

### Runtime Integrity

- Is every visible value packet-driven?
- Are edit affordances still owner-scoped?
- Are sparse/empty states still tenant-safe and truthful?
- Did the refactor avoid introducing tenant-specific visual spaghetti?

## PR Description Addendum

Any PR that changes the BFN founder portal shell should include:

1. `Bento goal`
2. `Cards changed`
3. `What became tighter`
4. `What became clearer`
5. `Sparse-state handling`
6. `Laptop-width verification`
7. `Mobile verification`
8. `Read-only vs owner-mode verification`

## Reject Conditions

Reject the PR if any of these are true:

- the page looks like stacked generic cards instead of a composed surface
- a hero card contains a cramped nested layout
- empty cards render with no explanatory state
- read-only viewers still see duplicate edit scaffolding
- row spans are forcing obviously bad whitespace
- the result is visually cleaner in one viewport but broken in another

## Working Rule For This Repo

When in doubt:

- prefer fewer, stronger cards
- prefer width hierarchy over decorative complexity
- prefer compact controls over heavy toolbars
- prefer real empty states over silence
- prefer systemized spacing over one-off pixel nudges
