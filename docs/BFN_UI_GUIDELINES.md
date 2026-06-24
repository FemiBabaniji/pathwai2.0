# BFN Design System

Status: Canonical UI guidelines for BFN operator and founder surfaces  
Audience: Design engineer, product engineer, reviewer, AI coding agent  
Last Updated: 2026-05-04

This document is the canonical UI guidance for BFN operator and founder surfaces. The earlier bento, Mercury portal, and mobile-first widget PR checklists have been archived under [./archive/](./archive/) — read them only as historical context; this doc is the source of truth.

> "Quiet control, not continuous observability."

---

## Table of contents

1. [Philosophy](#1-philosophy)
2. [Design tokens](#2-design-tokens)
3. [Typography](#3-typography)
4. [Color & semantic meaning](#4-color--semantic-meaning)
5. [Spacing, sizing & layout](#5-spacing-sizing--layout)
6. [Border & elevation system](#6-border--elevation-system)
7. [Motion language](#7-motion-language)
8. [Component library](#8-component-library)
9. [Page patterns](#9-page-patterns)
10. [Drill-down (russian doll) system](#10-drill-down-russian-doll-system)
11. [Status & state language](#11-status--state-language)
12. [Iconography rules](#12-iconography-rules)
13. [Writing & tone](#13-writing--tone)
14. [Accessibility floor](#14-accessibility-floor)
15. [Mobile & responsive](#15-mobile--responsive)
16. [Anti-patterns](#16-anti-patterns)
17. [Page review checklist](#17-page-review-checklist)

---

## 1. Philosophy

### 1.1 Three operating principles

**Quiet by default, loud when warranted.** A surface should look almost empty until you need it to speak. Color, motion, and weight are reserves — spend them on the one thing that matters on this page right now.

**Exception-first visibility.** Healthy state is invisible. Issues, drafts, and "needs attention" surface themselves. If everything is fine, the page should feel boring. If something is off, it should be the first thing you see.

**Decision-first hierarchy.** Every page asks the user one question. Identify it before designing. The page's loudest element should be the affordance that answers that question. Everything else is supporting context.

### 1.2 The vibe

- **Attio**: hairline borders, near-monochrome surfaces, sentence case everywhere, lifted-card active states with 0.5px ring + 1px shadow
- **Stripe**: floating save bars, 28px-tall controls, ink-black primary CTAs, generous whitespace
- **Linear**: keyboard-first, structured drill-down, rich hover states, breadcrumbs that mean something

What we are **not**: gradient-heavy SaaS dashboards. Material Design. Glassmorphism. Neumorphism. Anything that screams "look at the UI."

### 1.3 The "would Stripe ship this?" test

Before shipping any surface:

- Would Stripe ship this with that color saturation? (probably not)
- Would Attio ship this with that border radius? (10px max)
- Would a senior engineer find this annoying after a week of daily use? (kill the animation)

---

## 2. Design tokens

All tokens are defined as CSS custom properties on `:root`. Never hardcode hex values in component CSS — always reference a token. This is what makes light/dark themability and brand re-skinning possible later.

```css
:root {
  /* Surfaces */
  --bg:            #FBFBFA;  /* page background — warm off-white */
  --surface:       #FFFFFF;  /* card, drawer, input fill */
  --surface-alt:   #F6F5F2;  /* segmented control track, code blocks */
  --surface-hover: #F1F0EC;  /* row hover, button hover */

  /* Ink (text) */
  --ink:    #1B1B18;  /* primary text, ink buttons, active labels */
  --ink-2:  #46443E;  /* body text, secondary labels */
  --ink-3:  #87857C;  /* tertiary text, placeholders, muted meta */
  --ink-4:  #B6B3A8;  /* disabled, decorative dividers, separators */

  /* Lines (borders) */
  --line:    rgba(27, 27, 24, 0.08);  /* default 0.5px borders */
  --line-2:  rgba(27, 27, 24, 0.14);  /* button borders, hover state */
  --line-3:  rgba(27, 27, 24, 0.22);  /* focus, emphasized borders */

  /* Semantic — used sparingly */
  --ok:         #1F7A4D;
  --ok-soft:    #E5F1EA;
  --warn:       #B07300;
  --warn-soft:  #FBF3DF;
  --magic:      #5B3FCC;  /* AI / smart features only */
  --magic-soft: #F0EDFB;

  /* Radius */
  --radius:    6px;   /* buttons, inputs, small chips */
  --radius-md: 8px;   /* nested cards, callouts */
  --radius-lg: 10px;  /* widgets, primary cards */
  --radius-xl: 14px;  /* avatars, hero logo tiles */

  /* Standard padding */
  --pad-x: 28px;  /* page horizontal padding */
}
```

### 2.1 Token naming conventions

- **Surface tokens** are named by *use*, not color (`--surface-hover` not `--gray-50`). When the brand changes, the use stays the same.
- **Ink tokens** scale by salience: `ink` is loudest, `ink-4` is quietest.
- **Line tokens** scale by emphasis the same way.
- **Semantic tokens** name the *meaning* (`--ok`, `--warn`, `--magic`), never the color.

### 2.2 What tokens we deliberately don't have

- No `--primary` / `--secondary` color — primary is `--ink`, period.
- No `--info` color — we use the magic ramp for AI signals only, and warn for "needs attention." Generic info is just text.
- No saturated `--accent` — accent is the absence of muted-ness, achieved by using ink-black on a hairline-bordered surface.

---

## 3. Typography

### 3.1 Font stack

```css
font-family: 'Inter', -apple-system, system-ui, sans-serif;
font-feature-settings: 'cv11', 'ss01', 'ss03';
-webkit-font-smoothing: antialiased;
```

Inter at weights 400, 450, 500, 550. Mono is JetBrains Mono for timestamps, IDs, file paths, and table values where alignment matters.

### 3.2 Scale

Five sizes do everything. Never invent a sixth.

| Token       | Size    | Weight | Use |
|-------------|---------|--------|----------------------------------|
| `page-h`    | 22px    | 500    | Page title (`Settings`, `Directory`) |
| `headline`  | 16px    | 500    | Card primary text, drawer title |
| `section-h` | 14px    | 500    | Group heading inside a page |
| `body`      | 13.5px  | 400    | Default body, table cells, controls |
| `caption`   | 12px    | 450    | Sub-labels, metadata |
| `micro`     | 11px    | 500    | UPPERCASE eyebrows, status pills |
| `nano`      | 10.5px  | 500    | Stat-card label, table headers |

### 3.3 Letter-spacing

| Size | Letter-spacing | Why |
|------|----------------|-----|
| 22px page header | `-0.018em` | Optical correction at size |
| 18–16px headline | `-0.015em` to `-0.01em` | Tightens display weight |
| 14–13.5px body | `-0.005em` | Subtle, almost imperceptible |
| 12px caption | `0` | Default |
| 11px UPPERCASE | `0.04em` | Caps need air |

### 3.4 Line-height

- Body text: `1.55`
- Display headers: `1.3`
- Tight UI labels: `1.4`
- Long prose (bio, summaries): `1.65`

### 3.5 Sentence case, always

All headings, all buttons, all labels. Never title case. Never ALL CAPS *except* for nano-sized eyebrow labels (`SECTION` style at 11px). One exception: brand pills (`BFN`, `U of T`).

### 3.6 Two weights only

400 regular, 500 medium. Occasionally 550 for very tight contexts (avatar initials). **Never** 600 or 700 — too heavy against a hairline UI.

---

## 4. Color & semantic meaning

### 4.1 The discipline

Color = meaning. If a color isn't carrying semantic weight, it should be a neutral.

| Color | Means | Don't use for |
|-------|-------|---------------|
| `--ok` | Success, live, verified, complete | Decoration, brand |
| `--warn` | Needs attention, draft, stale | "Important" generally |
| `--magic` | AI suggestion, smart match, automation outcome | UI accents, branding |
| `--ink` | Primary action, current state, focus | Decoration |

### 4.2 Tinting rules

- **Soft tints** (`--ok-soft`, `--warn-soft`, `--magic-soft`) are *only* used for callouts, badges, and tinted-strip backgrounds. Never as a button fill or page background.
- **Strong colors** (`--ok`, `--warn`, `--magic`) are used for: dots (5–6px circles), single-line text in callouts, the chip text *on* a soft-tint background.
- **Avatars** use desaturated category tints (sandstone, slate, plum, sage, etc.) — these are categorical only, never semantic. See [§4.4](#44-avatar-tints).

### 4.3 Color budget per page

A well-designed page in this system uses at most:
- 1 ink-black primary action
- 1 magic-purple AI moment (if applicable)
- 1 status-tint callout (if applicable, e.g., a warn-soft "3 items need attention")
- N quiet neutrals everywhere else

If you find yourself using two `warn-soft` strips on the same page, you've lost the budget — combine or escalate one.

### 4.4 Avatar tints

Seven category tints for avatars/initials. Assignment is hash-based on user ID, **never** semantic.

```css
.av-1 { background: #EFE6D9; color: #6B4F20; }  /* sandstone */
.av-2 { background: #DEE6F0; color: #294166; }  /* slate    */
.av-3 { background: #E5E1EE; color: #443873; }  /* plum     */
.av-4 { background: #DEEAE2; color: #1F4F38; }  /* sage     */
.av-5 { background: #F0DFE5; color: #6B2E45; }  /* dusty rose */
.av-6 { background: #F0E5D9; color: #6E4F1A; }  /* clay     */
.av-7 { background: #DDE9DC; color: #2C5727; }  /* moss     */
```

All paired bg/fg combos meet WCAG AA on text. Both stops come from the same hue family — the foreground is roughly the bg desaturated and darkened.

---

## 5. Spacing, sizing & layout

### 5.1 Page widths

| Surface type | Max width | Rationale |
|--------------|-----------|-----------|
| Settings, lists, forms | 720px | Single decision column |
| Profile/detail surfaces | 880–1100px | Two columns + breathing room |
| Canvas (campaigns flow) | full | Auto-flowing dot grid |
| Drawer (drill layer) | 560px | Single thread of context |
| Drawer (data-heavy) | 820px | Tables, ledgers, mappings |

### 5.2 Page padding

```css
.page { padding: 28px 28px 80px; }   /* extra bottom for floating bars */
.top  { padding: 14px 28px; }
.drawer body { padding: 22px 24px; }
```

### 5.3 Vertical rhythm

- Section to section: `28–32px`
- Heading to its content: `10–12px`
- Row to row inside a list: `9–14px` (size with content)
- Row internal padding: `9px 14px` (compact) to `12px 16px` (default)

### 5.4 Control sizing

All horizontal controls sit on a 28–30px height grid.

| Element | Height | Padding-x | Notes |
|---------|--------|-----------|-------|
| Default button | 28–30px | 11–12px | Tight, native-feeling |
| Compact button (table cell) | 24px | 8px | For inline row actions |
| Input / select | 28–32px | 10px | Match button height in a row |
| Segmented control button | 24px (in 28px container) | 9–11px | 2px outer pad |
| Toggle | 28×16px | — | Track 16px, thumb 12px |
| Stepper | 26px | — | `−` 24px, value 28px, `+` 24px |
| Avatar (row) | 24–28px | — | 24 in tight tables, 28 default |
| Avatar (hero) | 56–64px | — | 14px radius (ratio ~0.22) |
| Stat card | auto | 10px 12px | Min height ~64px |

### 5.5 Grid system for widget canvases

12-col grid is overkill. Use 6-col, with widgets spanning 2 / 3 / 4 / 6.

```css
.canvas {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 12px;
  grid-auto-rows: minmax(120px, auto);
}
.w.span-6 { grid-column: span 6; }
.w.span-4 { grid-column: span 4; }
.w.span-3 { grid-column: span 3; }
.w.span-2 { grid-column: span 2; }
```

### 5.6 The 0.5px rule

All hairline borders are **0.5px**, not 1px. On retina displays this renders as a single device pixel — feels like Stripe and Attio. On non-retina it falls back to 1px gracefully. Never use thicker borders than 1px except for:
- 1.5px tab underline on the active tab
- 2px focus ring (via `box-shadow`, not border, so layout doesn't shift)

---

## 6. Border & elevation system

We don't have shadows in the traditional sense. We have *implied surface lift*.

### 6.1 The four lift states

| State | Border | Background | Shadow | Where used |
|-------|--------|------------|--------|------------|
| **Flat** | none | inherits page | none | Inline rows, prose |
| **Hairline** | `0.5px var(--line)` | `--surface` | none | Default cards, widgets |
| **Tile** | `0.5px var(--line-2)` | `--surface` | `0 1px 0 rgba(27,27,24,0.02)` | Buttons, inputs |
| **Lifted** | `0.5px var(--line-2)` | `--surface` | `0 1px 2px rgba(0,0,0,0.04), 0 4px 12px rgba(0,0,0,0.04)` | Active card on hover, sticky save bar |
| **Floating** | `0.5px var(--line-2)` | `--surface` | `0 8px 24px rgba(0,0,0,0.08), 0 2px 6px rgba(0,0,0,0.04)` | Popovers, menus, drawer scrim |

### 6.2 Active selection state

The Attio active-card pattern. A list item that is "current" (selected nav, active tab in the rail, active campaign card):

```css
.active {
  background: var(--surface);
  color: var(--ink);
  font-weight: 500;
  box-shadow:
    0 0 0 0.5px var(--line-2),  /* hairline ring */
    0 1px 2px rgba(27,27,24,0.04); /* gentle lift */
}
```

This is the workhorse of the system. It works on nav items, scope tabs, segmented controls, selected canvas nodes — anywhere "this is the one."

### 6.3 Focus rings

Inputs and buttons on focus get a 3px ring via `box-shadow` (not `outline` — outline has rendering quirks on rounded corners):

```css
.input:focus {
  border-color: var(--ink-3);
  box-shadow: 0 0 0 3px rgba(27,27,24,0.06);
}
```

For magic/AI inputs, the focus ring uses magic:

```css
.search:focus-within {
  border-color: rgba(91,63,204,0.35);
  box-shadow: 0 0 0 4px rgba(91,63,204,0.08);
}
```

---

## 7. Motion language

### 7.1 Three durations only

- **120ms** — micro-interactions (hover state, color shifts)
- **220–260ms** — drawer slide, scrim fade, layer push
- **2.4–2.6s** — ambient breathe (live indicators, traveling pips)

### 7.2 Easing

- Hover/click: `ease` or default
- Drawer / panel slide: `cubic-bezier(0.2, 0.8, 0.2, 1)` (decelerate ease-out)
- Ambient pulse: `ease-in-out`

### 7.3 What gets animated

✅ Hover state changes (background, border, color)  
✅ Drawer slide-in (transform + scrim opacity)  
✅ Save-bar slide-up when dirty  
✅ Active toggle's ambient glow (live indicator only)  
✅ Live data flow on active automations (gradient + pip)  
✅ Number ticks on live counters (opacity flash)

### 7.4 What never gets animated

❌ Page load reveals (no entrance animations)  
❌ Decorative parallax / scroll effects  
❌ Hover scaling / hover lift on cards (only border/shadow shift)  
❌ Color cycle on idle elements  
❌ Text gradients, animated backgrounds, blur effects

### 7.5 The ambient breathe pattern

Used for "this is alive" indicators. Slow (2.6s), barely perceptible. If users notice it within 5 seconds of looking, it's too fast.

```css
@keyframes dot-breathe {
  0%, 100% { box-shadow: 0 0 0 0 rgba(31, 122, 77, 0.45); }
  50%      { box-shadow: 0 0 0 4px rgba(31, 122, 77, 0); }
}
.dot-live {
  background: var(--ok);
  animation: dot-breathe 2.6s ease-in-out infinite;
}
```

### 7.6 The traveling-pip pattern

Used to show subscribers/data flowing through an active automation. The connector becomes a downward gradient + a brighter dot that travels top-to-bottom every 2.2s.

```css
.canvas-active .connector {
  background: linear-gradient(180deg,
    rgba(31, 122, 77, 0) 0%,
    rgba(31, 122, 77, 0.55) 50%,
    rgba(31, 122, 77, 0) 100%);
  background-size: 100% 200%;
  animation: flow-down 2.2s linear infinite;
}
.canvas-active .connector::after {
  content: '';
  /* small bright pip travels top to bottom */
  animation: pip-travel 2.2s linear infinite;
}
```

### 7.7 The dirty-state save bar

Floating bar at the bottom of the page, off-screen by default, slides up only when there are unsaved changes:

```css
.savebar {
  position: fixed;
  left: 50%; bottom: 24px;
  transform: translateX(-50%) translateY(100px);
  transition: transform 0.22s cubic-bezier(0.2, 0.8, 0.2, 1);
}
.savebar.show { transform: translateX(-50%) translateY(0); }
```

Pattern: `<b>1</b> unsaved change · Reset · Save` where the count updates live. Reset is a quiet outlined button, Save is a contrasting white-on-ink primary.

### 7.6 Loading system

Canonical reference: [./BFN_LOADING_PATTERNS_HTML_REFERENCE.md](./BFN_LOADING_PATTERNS_HTML_REFERENCE.md)

BFN loading states follow the same quiet-control rules as the rest of the system:

- Use **splash** only for boot or first-entry shells, never for routine in-page mutations.
- Use the **top-bar progress strip** for internal page transitions, especially BFN operator navigation.
- Use **skeletons** when the page structure is known but the content is not yet available.
- Use the **magic processing** pattern for AI work that is actually reasoning, retrieving, or generating.
- Use **inline 3-dot loading** for local mutations like save, publish, refresh, or confirm actions.
- Use **determinate progress** only when the browser or backend exposes truthful measurable progress.
- Use the **dot-grid ambient** state for alive-but-waiting canvases and empty shells.
- Use **streaming text with cursor** for live AI answer delivery, not generic text loading.

Guardrails:

- No spinners as the primary loading language.
- No fake determinate progress bars.
- No simultaneous competing loaders on the same surface.
- All loading motion must respect `prefers-reduced-motion`.

---

## 8. Component library

### 8.1 Button

```html
<button class="btn">Default</button>
<button class="btn btn-ghost">Ghost</button>
<button class="btn btn-primary">Primary</button>
<button class="btn btn-magic">Ask AI</button>
```

Variants:
- `btn` — default, hairline border, white surface, ink-2 text
- `btn-ghost` — transparent, no border, hover gets surface-hover
- `btn-primary` — ink fill, white text, the page's main CTA
- `btn-magic` — purple text on white, magic-soft on hover (for AI features)

Sizing: `28–30px` height, `11–12px` horizontal padding. Compact variant `24px` for inline row actions. Always include `box-shadow: 0 1px 0 rgba(27,27,24,0.02)` on default — it's the subtle lift that distinguishes from ghost.

Icons inside buttons are `14px`, stroke-width `1.5`. Always paired with a 6px gap.

Keyboard hint: append `<span class="kbd">⌘K</span>` styled at 11px in JetBrains Mono with a hairline border. Used on Search button and similar.

### 8.2 Input & select

```html
<input class="input" placeholder="..." />
<select class="sel">...</select>
```

- Height 28–32px, 10px horizontal padding, 13px text, white surface
- 0.5px border `var(--line-2)`, hover deepens to `var(--line-3)`
- Focus: 3px ink-soft ring via box-shadow
- Selects use a custom inline SVG caret (10×10, ink-3, in `right 8px center`)

### 8.3 Segmented control

```html
<div class="seg">
  <button class="seg-btn">Optional</button>
  <button class="seg-btn active">Required</button>
</div>
```

- Track: `surface-alt` background, 6px radius, 2px inner padding
- Buttons: 4–5px vertical, 9–11px horizontal, no border by default
- Active: white surface, ink text, hairline ring (`0 0 0 0.5px var(--line-2)`)
- Mini variant for filter strips: smaller text (11.5px), counts in muted color (`<span class="ct">12</span>`)

### 8.4 Toggle

```html
<label class="toggle">
  <input type="checkbox" />
  <span class="track"></span>
</label>
```

- 28×16px track, 12px white thumb
- Off: gray (`#DBD9D2`) track
- On: `--ok` track + ambient `dot-breathe` animation when in "live" context (campaigns), plain ink in "settings" context
- Thumb has a 1px shadow for tactile feel

### 8.5 Stepper

For small integer values (1–20):

```html
<div class="stepper" data-stepper data-min="1" data-max="10">
  <button data-step="-1">−</button>
  <span class="v">3</span>
  <button data-step="1">+</button>
</div>
```

26px tall, hairline border around the trio, 0.5px dividers between segments, tabular-nums for the value.

### 8.6 Card / widget

```html
<div class="w span-3" data-widget="goals">
  <div class="w-head">
    <div class="w-head-l">
      <span class="w-icon"><svg>...</svg></span>
      <span class="w-title">Program goals</span>
    </div>
    <button class="w-drill"><svg>↗</svg></button>
  </div>
  <div class="w-body">...</div>
</div>
```

- White surface, hairline border, 10px radius, 14–16px padding
- Hover: border deepens to `--line-3`, lift shadow appears, drill button fills
- Header: 11px UPPERCASE label on left, 22px square `↗` ghost button on right
- Body: structured content (list, KV, prose, stats)
- Whole card is clickable when it has a drill target

### 8.7 Row pattern (settings, lists)

```html
<div class="row">
  <div class="row-l">
    <div class="row-name">Auto-matching</div>
    <div class="row-sub">Suggest mentors when readiness clears.</div>
  </div>
  <div class="row-r">
    <label class="toggle">...</label>
  </div>
</div>
```

- Left: name + optional sub-line, right: control
- 11px vertical padding, 0.5px bottom border (none on last child)
- Min-height ~44px for tap target compliance
- Sub-line is 12px, ink-3, only present when truly necessary

### 8.8 Status pill

```html
<span class="pill pill-draft"><span class="pill-dot"></span>Draft</span>
<span class="pill pill-live"><span class="pill-dot"></span>Live</span>
<span class="pill pill-done"><span class="pill-dot"></span>Completed</span>
```

- Draft: `--warn-soft` bg, warm dot
- Live: `--ok-soft` bg, breathing green dot
- Completed/done: `--surface-alt` bg, muted dot
- 11.5px text, 500 weight, 999px radius (full pill), 2px×8px padding

### 8.9 Stat card

```html
<div class="stat-card">
  <div class="lbl">Triggered (30d)</div>
  <div class="val">15</div>
</div>
```

- `--surface-alt` background, no border, 8px radius, 10px×12px padding
- Label: 10.5px UPPERCASE, ink-3, 500 weight
- Value: 18px, 500 weight, tabular-nums
- Used in 2-up grids inside drawer headers / detail panels

### 8.10 Callout (tinted strip)

```html
<div class="strip strip-warn">
  <div class="strip-l">
    <span class="dot dot-warn"></span>
    <span>3 records need attention</span>
  </div>
  <button class="strip-link">Review →</button>
</div>
```

Three variants: `strip-warn`, `strip-ok`, `strip-magic`. 8px radius, 0.5px tinted border, 10px padding. Used for exception messages above content sections.

### 8.11 Kbd hint

Inline keyboard shortcut indicator inside a button:

```html
<button class="btn">Search <span class="kbd">⌘K</span></button>
```

11px, JetBrains Mono, 0.5px hairline border, 4px radius, ink-3 color.

---

## 9. Page patterns

### 9.1 Top bar (page header)

```text
┌────────────────────────────────────────────────────────┐
│ [U of T pill] BFN Incubator / Campaigns    [Export] [+]│
└────────────────────────────────────────────────────────┘
```

- `12–14px` vertical padding, `28px` horizontal, 0.5px bottom border
- Sticky: `position: sticky; top: 0; z-index: 10`
- Left: partner pill + breadcrumbs (current page is `here` weight)
- Right: secondary actions (ghost buttons) + primary action (filled)

Breadcrumbs use `/` separators in `--ink-4`. Current page is `--ink` 500.

### 9.2 Sidebar (left rail)

240px fixed width, 0.5px right border, sticky full-height. Sections:

1. **Workspace switcher** — 26px ink-tile logo + name + sub-line + caret
2. **Primary nav** — items with 14px icons, 13px name, optional count on right
3. **Saved searches / contextual** — labeled section with bookmark items
4. **Settings link** — separator section
5. **Account footer** — 22px avatar + name + email, pinned via `margin-top: auto`

Active state uses the [§6.2 active selection pattern](#62-active-selection-state).

### 9.3 Page header (in-page)

```text
Settings
Program, automation, and integrations.

[scope tabs / utility links]

[content begins]
```

- 22px page title, `letter-spacing: -0.018em`, 500 weight
- 13px sub-line, ink-3, max ~56ch wide
- 22–28px gap before content

Avoid sub-lines that re-explain what the page is. Only include if it adds info.

### 9.4 Section header (inside page)

```html
<div class="sec-h">
  <h2>Audience</h2>
  <button class="sec-action">View criteria →</button>
</div>
```

- 14px section heading on left
- Quiet `→` action link on right (optional)
- 0.5px bottom border across the row, 8px padding-bottom, 12px margin-bottom

### 9.5 Tab rail (in-page)

For "Audience / Message / Launch" or similar:

```html
<div class="tabs">
  <button class="tab done"><span class="step-num">1</span>Audience</button>
  <button class="tab active"><span class="step-num">2</span>Message</button>
  <button class="tab"><span class="step-num">3</span>Launch</button>
</div>
```

- 8px×12px padding, 1.5px active underline
- When tabs represent a *flow* (wizard), include a step number circle:
  - Default: surface-alt bg, ink-3 number
  - Active: ink bg, white number
  - Done: surface-alt with ✓ instead of number

### 9.6 Floating action bar

For dirty-state save or always-visible primary actions on long pages:

```text
                      ┌──────────────────────────────┐
                      │ 1 unsaved change   Reset Save│
                      └──────────────────────────────┘
                              [bottom of viewport]
```

- Centered, 24px from bottom, 10px radius, lifted shadow
- Only appears when needed (slides up on dirty)
- Contains: summary text + 1–2 secondary actions + 1 primary action

### 9.7 Empty states

Rare and quiet. Two patterns:

**One-line muted empty** (preferred):

```html
<p class="empty">No campaigns yet — create one above.</p>
```

**Action-prompt empty** (when there's a clear next step):

```text
[Quiet illustration / icon]
No matches found yet
[Primary CTA: "Create your first match"]
```

Never use empty states as marketing. No "Welcome to your Campaigns dashboard! 🎉".

---

## 10. Drill-down (russian doll) system

Surfaces stack. Primary canvas → Layer 1 (drawer) → Layer 2 (drawer on drawer) → Layer 3 (max). Each layer is fully self-contained and breadcrumbed.

### 10.1 Layer mechanics

```text
[ Primary canvas ]                    ← dims, blurs 0.5px when L1 opens
  │
  └─[ Layer 1 ]                       ← drawer, slides in from right
       │                                560px wide (data-heavy: 820px)
       └─[ Layer 2 ]                  ← layered on top of L1
            │                           L1 shifts left 32px + dims
            └─[ Layer 3 ]             ← layered on top of L2
                                        max depth — third doll
```

- z-index ladder: L1 `31`, L2 `32`, L3 `33`
- Each higher layer offsets right by 16px so its left edge peeks through
- Lower layers get `.pushed` class: `transform: translateX(-32px)` + thin overlay

### 10.2 Layer header

Every layer has the same header:

```text
[← back]   Profile / Goals / Goal 1                        [actions]
─────────────────────────────────────────────────────────────────────
```

- Back button: 26px square, ink-3, becomes ink on hover
- Breadcrumbs: every crumb except current is clickable, pops to that depth
- Actions: optional ghost buttons (`Open full →`)

### 10.3 Navigation rules

- **Click outside (scrim)**: pops *all* layers
- **Esc**: pops *one* layer
- **Click any breadcrumb**: pops to that depth
- **Click back arrow**: pops one layer (or closes if at L1)

### 10.4 Layer body content

Each layer is rendered fresh from a content registry:

```js
const WIDGETS = {
  goals: {
    title: 'Program goals',
    parent: 'Profile',
    body: () => `<h2 class="l-title">...</h2>...`
  },
  // ...
};
```

Inside a layer, drillable rows have `data-drill="goal-1"` which pushes the next layer.

### 10.5 When to use drill-down vs full-page

| Use drill-down for | Use full-page navigation for |
|---|---|
| Reference data exploration (mappings, members, docs) | Major workflow steps (creating a campaign) |
| Maintaining context (peeking into a goal from a profile) | Standalone editor surfaces |
| Quick configuration of a single node | Multi-section forms with their own internal navigation |
| Reading a document | Heavy data-entry tasks |

Rule of thumb: if the user can productively answer their question and return to where they were, drawer. If they need to dedicate full attention, page.

### 10.6 The drill arrow visual language

Two distinct arrow icons signal where a click goes:

| Icon | Meaning | Where used |
|---|---|---|
| `↗` | "Opens externally" or "lifts to a layer" | Widget headers, link cards |
| `›` (chevron-right) | "Drills inside the current stack" | List rows, lane items |

Be consistent. Mixing creates confusion about "will this lose my context."

---

## 11. Status & state language

### 11.1 The dot vocabulary

A 5–6px circle is the system's primary state indicator. Color carries meaning:

| Dot color | State | Use |
|---|---|---|
| `--ok` (green) | Live, active, complete, healthy, online | Toggle on, automation running, founder online |
| `--warn` (amber) | Draft, needs attention, stale, unmapped | Issues, drafts, "not yet" |
| `--ink-4` (gray) | Inactive, completed-and-done, archived | Inactive automations, sent campaigns |
| `--magic` (purple) | AI-suggested, smart match | Match score indicators |

Combined with optional ambient breathe animation (§7.5) for *truly live* states. Static dot for non-live states.

### 11.2 Status pill structure

```text
[ • dot ]  word
```

The dot does the semantic work; the word reinforces. Never just text without dot, never dot without word. Pill wraps both in a tinted rounded container.

### 11.3 Healthy = invisible

The exception-first principle: a healthy state should not announce itself.

❌ "All systems operational ✓" big green strip at top of settings  
❌ "0 issues" — don't render a count when it's zero  
❌ Decorative checkmarks next to fields that are "fine"

✅ Soft warn strip *only* when `count > 0`  
✅ List of items with hairline rows and quiet status text per row, not group banners  
✅ "Synced 2m ago" sub-text only when the operator might want it; skip otherwise

---

## 12. Iconography rules

### 12.1 Source

Lucide is the default icon set. Icons are line-style, 1.5–1.6 stroke width, 24×24 viewbox, no fill except for "filled brand" icons (LinkedIn, X).

### 12.2 Sizing

| Context | Size | Stroke |
|---|---|---|
| Inline in body text | 12px | 1.6 |
| Button icon | 14px | 1.5 |
| Widget header icon | 13px | 1.6 |
| Section/large icon | 16px | 1.5 |
| Hero / illustration | 24px max | 1.6 |
| Decorative tile (32×32 container) | 14px inside | 1.6 |

### 12.3 Color

Icons follow text color by default (`color: currentColor` on stroke). They're decorative if next to a label. They become semantic *only* when:
- They're the entire content of a button (compact icon-button)
- They're inside a colored chip (e.g., live `✦` in magic-soft)

### 12.4 Don'ts

- ❌ No emoji as icons (🚀, 🔥, 💡)
- ❌ No filled circles behind icons unless it's a tile (decorative stat-card icon container)
- ❌ No icon without a text label *unless* the icon is universally legible (×, ↗, +, ›)
- ❌ Don't repeat the same icon across categorically different items (the screenshot's three sprout icons for three different help types)

---

## 13. Writing & tone

### 13.1 Voice

Direct, calm, lowercase-friendly. Like Linear or Notion's UI strings, not Mailchimp's.

| ✅ | ❌ |
|---|---|
| Send invite | Send Invite Now! |
| 3 records need attention | 3 records require your attention |
| Saved | All changes have been saved. |
| Reach out | Connect Now |
| Open to introductions | Open to networking opportunities |
| Discord | Connect to Discord |

### 13.2 Sentence case for everything

- ✅ `New campaign`
- ❌ `New Campaign`
- ❌ `NEW CAMPAIGN`

Exception: 11px UPPERCASE eyebrow labels (`SECTION`, `CURRENTLY SEEKING`) where the all-caps treatment is the visual distinction.

### 13.3 Numbers

- Always tabular-nums (`font-variant-numeric: tabular-nums`) for any displayed number
- Round before display: never `0.30000000000000004`
- Counts: `4 recipients` not `4 Recipients`
- Time: `12m ago`, `3d ago`, `2 weeks ago` (relative). Absolute date only when precision matters: `Apr 22`
- Currency: `$750k` not `$750,000` for at-a-glance contexts; full number in detail views
- Percentages: `92 / 100` reads better than `92%` for readiness scores; use `%` in charts

### 13.4 Empty values

If a field has no value, **hide the field**. Don't show `Not set`, `—`, or `N/A` unless the absence itself is meaningful.

### 13.5 Don't explain the obvious

- Page sub-lines should not re-state what the page does in different words
- Section sub-lines are optional; only include if they add genuine context
- Never `This page allows you to...` or `Use this section to...`

---

## 14. Accessibility floor

- WCAG AA minimum on all text/background combinations
- All interactive elements have focus rings (the `box-shadow` ring pattern, never just color)
- All icon-only buttons have a `title` or `aria-label`
- Avatar tints in §4.4 are hand-tuned to meet AA on initials
- Tap targets minimum 36×36px (rows have `min-height: 44px` in lists)
- All animations respect `prefers-reduced-motion` (the breathe, flow, and pip animations should be paused)

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 15. Mobile & responsive

The system is **content-first responsive**: surfaces work on phones because the structure is already simple, not because we built two designs. That said, mobile demands explicit choices — touch ergonomics, layout collapse, navigation patterns, and gesture grammar all need their own rules.

### 15.1 Breakpoint philosophy

Three breakpoints. No tablet-specific layout — tablets get the desktop layout if they have room, otherwise the mobile layout.

```css
/* Mobile: ≤ 720px — phones, narrow windows */
@media (max-width: 720px) { ... }

/* Tablet/small desktop: 721–960px — collapse some columns, keep nav */
@media (min-width: 721px) and (max-width: 960px) { ... }

/* Desktop: ≥ 961px — full canvas */
```

The cutoff at 720px is deliberate — it's where two-column profile layouts start cramping. Below that, single column, full width.

### 15.2 Layout collapse rules

| Surface | Desktop | Mobile (≤720px) |
|---|---|---|
| Sidebar (240px rail) | Sticky left | Slides in from left as drawer, triggered by hamburger |
| Two-column page (e.g. profile + rail) | `1fr 320px` | Single column, rail moves to bottom |
| Widget canvas (6-col grid) | `repeat(6, 1fr)` | `repeat(2, 1fr)` — span-6 → span-2, span-3 → span-2, span-4 → span-2 |
| Settings rows | `[label / control]` horizontal | Vertical: label on top, control below, full-width control |
| Drill drawer | 560px from right | Full-screen sheet from bottom (or right) |
| Top bar | Crumbs left, actions right | Crumb-back left, primary action right, others in `⋯` menu |
| Floating save bar | Centered at bottom | Anchored bottom edge, full width minus 16px gutter |

### 15.3 Touch target sizing

Apple's 44pt and Android's 48dp converge at ~44px. Our floor is **44×44px** for any tappable element on mobile.

| Element | Desktop | Mobile |
|---|---|---|
| Button height | 28–30px | **40px** |
| Compact button (row action) | 24px | **36px** |
| Icon-only button (top bar) | 28px square | **40px** square (with 8px tap padding via pseudo-element if visual is 32px) |
| Toggle | 28×16px | **40×24px** |
| Stepper | 26px | **36px** |
| Row min-height | 44px | **52px** |
| Tab pill | 28px | **36px** |

Sizes scale up. Padding inside scales proportionally — don't just stretch a 28px button to 40px without re-padding it.

### 15.4 Mobile sidebar pattern

Desktop sidebar becomes a **slide-out drawer** triggered by a hamburger in the top bar:

```text
┌─────────────────────────────┐
│ ☰   Campaigns        [+]    │   ← top bar, sticky
├─────────────────────────────┤
│                             │
│   Page content              │
│                             │
└─────────────────────────────┘

When hamburger tapped:

┌──────────────┬──────────────┐
│ [Sidebar]    │  ← page dimmed
│              │
│ Directory    │
│ Campaigns ✓  │
│ Matches      │
│ ...          │
└──────────────┴──────────────┘
```

- Slides in from left, 280px wide (slightly wider than desktop's 240px for touch)
- Same scrim treatment as drill-down drawer (`rgba(20,20,18,0.32)` + 2px backdrop blur)
- Tap outside or swipe-left to dismiss
- Active nav item still uses the §6.2 lifted-card pattern

### 15.5 Mobile drill-down (drawer → sheet)

Desktop drawer slides in from the right at 560px wide. Mobile has two options depending on context:

**Option A — full-screen sheet (preferred for content-heavy layers)**

```text
[Layer slides in covering the entire viewport]

┌─────────────────────────────┐
│ ←  Goals                ⋯   │   ← back arrow replaces close
├─────────────────────────────┤
│                             │
│   Layer content             │
│                             │
└─────────────────────────────┘
```

Used for venture detail, goal detail, document viewer. Full-screen because:
- Mobile screens are too narrow to show "stacked" layers meaningfully
- The breadcrumb at top still tells you where you are
- Back arrow + system gesture (swipe-right edge) both work

**Option B — bottom sheet (for quick configuration / short interactions)**

Used for filter panels, quick actions, confirmations. Half-height, drags up to expand:

```text
┌─────────────────────────────┐
│  Page content (still visible)│
│                             │
├─────────────────────────────┤
│  ─── (drag handle)          │
│  Filter                     │
│  [...]                      │
└─────────────────────────────┘
```

- Rounded top corners (`var(--radius-xl)` = 14px), straight bottom
- 6px×40px drag handle pill at top
- Snap points: 50% / 90% height
- Tap scrim or swipe down to dismiss

**Stack semantics on mobile:**

The russian-doll stack (§10) flattens. Instead of layers visibly stacking with offsets, each new layer fully replaces the previous; the breadcrumb does the orientation work. There's no point trying to show "L1 peeking behind L2" on a 375px screen.

### 15.6 Top bar on mobile

Two-row top bar is OK; three is too many. Compact one:

```text
┌─────────────────────────────────────────┐
│ [☰]  Page name              [primary] [⋯]│
└─────────────────────────────────────────┘
```

- Hamburger on the far left (40×40 tap target)
- Page name center-left, no breadcrumb (the back-arrow inside drill layers handles hierarchy)
- Primary action on the right (or condensed to icon-only if text is long)
- Secondary actions collapse into a `⋯` overflow menu — tap opens a popover with `Export`, `Share`, etc.

The U of T partner pill is dropped on mobile — it's context that the user already has from logging in. Re-introduce only on the workspace switcher inside the sidebar.

### 15.7 Widget canvas on mobile

The 6-col grid collapses to 2-col. Widget spans simplify:

| Desktop span | Mobile span |
|---|---|
| `span-6` (full row) | `span-2` (full row) |
| `span-4` | `span-2` (full row) |
| `span-3` | `span-1` (half) |
| `span-2` | `span-1` (half) |

Every widget keeps the same internal layout — header, body, drill arrow. Just narrower. If a widget body becomes unreadable at half-width, escalate it to `span-2` (full row) on mobile.

```css
@media (max-width: 720px) {
  .canvas { grid-template-columns: repeat(2, 1fr); }
  .w.span-6, .w.span-4 { grid-column: span 2; }
  .w.span-3, .w.span-2 { grid-column: span 1; }
}
```

### 15.8 Settings rows on mobile

The `[label] [control]` horizontal pattern doesn't work on phones — labels truncate, controls compress. Stack vertically:

```text
Auto-matching                          ← label, full width
Suggest mentors when readiness clears.  ← sub
[━━━━━━━○] On                          ← control, full width on next line
─────────────────────────
```

```css
@media (max-width: 720px) {
  .row {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }
  .row-r { justify-content: flex-end; }
  .row-r .seg, .row-r .sel { width: 100%; }
}
```

Toggles and steppers stay right-aligned (they're small enough). Segmented controls and selects go full-width.

### 15.9 Tables and ledgers on mobile

The trickiest collapse. Three strategies, in order of preference:

**A. Collapse columns** — drop secondary columns on mobile, keep primary identity + status:

```text
[avatar]  Name                Status
          Sub-line             dot
```

`Industries`, `Last active`, `Cohort` etc. tuck into the row's tap target — tap the row to drill into a layer that shows everything.

**B. Reflow as cards** — when columns can't be cut, transform each row into a stacked mini-card:

```text
┌─────────────────────────────┐
│ [AY] Amina Yusuf       Pilot│
│ Northline Carbon Labs       │
│ Climate Tech, Industrial    │
│ Active 12m ago              │
└─────────────────────────────┘
```

**C. Horizontal scroll with sticky first column** — last resort, only for genuine data tables (mappings, sync logs) where dense info matters:

```text
┌──────────────┬──→ scrolls →
│ Source field │ BFN field   Type   Status
│ ────────────│
│ Full Name   │ founder.name text   Mapped
└──────────────┴──→
```

The first column is `position: sticky; left: 0` with a hairline right border to anchor the eye.

### 15.10 Search & AI input on mobile

The big AI search bar from the Directory page becomes a single-line input that **expands on focus**:

**Collapsed (initial state):**

```text
┌─────────────────────────────┐
│ ✦ Ask anything...        [Q]│   ← 40px tall, single line
└─────────────────────────────┘
```

**Expanded (on tap/focus):**

```text
┌─────────────────────────────┐
│ ✦ "seed founders open to    │
│    pilot partners"          │   ← grows with content
│                          [Q]│
├─────────────────────────────┤
│ Try: chips wrap to 2 rows   │
└─────────────────────────────┘
```

Suggestion chips wrap to multiple rows naturally, no horizontal scroll. AI/Keyword mode toggle moves below the input on mobile (full-width segmented control).

### 15.11 Floating save bar on mobile

Spans the bottom edge minus 16px gutters, instead of being centered:

```css
@media (max-width: 720px) {
  .savebar {
    left: 16px;
    right: 16px;
    bottom: 16px;
    transform: translateY(120px);  /* off-screen to start */
    width: auto;
    /* no transform-origin centering — it's already full-width */
  }
  .savebar.show { transform: translateY(0); }
}
```

If text overflows (long change summary), truncate with ellipsis. Save button stays full size, Reset button can become an icon-only `↺` if space is tight.

### 15.12 Hover → tap translation

Anything that depends on hover must have a non-hover equivalent on mobile.

| Desktop hover affordance | Mobile equivalent |
|---|---|
| Card border deepens, shadow appears | Border is permanently `--line-2`, no hover state needed |
| `+` button reveals between flow nodes | `+` is permanently visible, smaller (24px) |
| Three-dot menu visible only on hover | Always visible at 30% opacity, full opacity when row tapped |
| Tooltip on hover | Long-press to reveal, or convert to inline label |
| Drill-arrow fills on hover | Already-filled at 40% opacity, full ink on tap-press |

Never hide an action behind hover-only on a surface that ships to mobile.

### 15.13 Gesture grammar

The system supports four gestures. No others.

| Gesture | Action |
|---|---|
| **Tap** | Primary action (open, select, drill) |
| **Long-press** (500ms) | Reveal contextual menu (rename, delete, duplicate) |
| **Swipe right** (from left edge) | Pop one drill layer / go back |
| **Swipe down** (on bottom sheet) | Dismiss bottom sheet |

No swipe-to-delete on rows. No pinch-zoom on canvases. No two-finger gestures. Keep it boring.

### 15.14 Mobile-specific motion adjustments

- **Drawer slide duration**: 240ms on desktop, **280ms on mobile** — slightly slower so the gesture feels physical
- **Easing**: keep `cubic-bezier(0.2, 0.8, 0.2, 1)` for slide; keep `ease-out` for tap-release scale
- **Tap feedback**: brief opacity dip to `0.7` for 80ms on tap-down (instead of hover state). Apply via `:active`:
  ```css
  @media (hover: none) {
    .btn:active, .row:active, .w:active { opacity: 0.7; transition: opacity 0.08s; }
  }
  ```
- **Reduce motion**: same `prefers-reduced-motion` rules apply, but additionally suspend the parallax-y layer-push offset — layers just appear, no slide.

### 15.15 Typography on mobile

Slightly larger body text — phones are held closer to the face but viewing angles vary:

| Token | Desktop | Mobile |
|---|---|---|
| `page-h` | 22px | 24px |
| `headline` | 16px | 17px |
| `section-h` | 14px | 14px (unchanged) |
| `body` | 13.5px | **15px** (browser default minimum to avoid zoom on iOS inputs) |
| `caption` | 12px | 13px |
| `micro` (UPPERCASE) | 11px | 11px (unchanged — caps already legible) |

iOS will zoom into any input with font-size below 16px on focus. Set all `<input>` and `<textarea>` to `font-size: 16px` minimum on mobile, even if the visual design wants smaller.

### 15.16 Safe areas (notch / home indicator)

Always pad against the system UI:

```css
.top {
  padding-top: max(14px, env(safe-area-inset-top));
}
.savebar {
  bottom: max(16px, calc(16px + env(safe-area-inset-bottom)));
}
.bottom-sheet {
  padding-bottom: env(safe-area-inset-bottom);
}
```

This handles iOS notches, Dynamic Island, home indicator, and Android gesture bars without per-device tweaking.

### 15.17 Mobile testing checklist

Before shipping any surface to production, verify on a real phone (not just devtools):

- [ ] All tap targets ≥ 44×44px
- [ ] No text below 13px except 11px UPPERCASE eyebrows
- [ ] Inputs all 16px+ font-size (no iOS zoom on focus)
- [ ] Sidebar slide-in works with both tap and swipe
- [ ] Drill layers cover full screen, not partial
- [ ] Floating save bar respects safe area at bottom
- [ ] No hover-dependent affordances (everything visible without hover)
- [ ] Horizontal scroll only on intentional surfaces (data tables marked for it)
- [ ] Long-press reveals context menu where applicable
- [ ] Top bar stays compact — no three-row layouts
- [ ] Swipe-right edge gesture pops one layer
- [ ] Reduced-motion preference disables ambient animations

---

## 16. Anti-patterns

Things that look like the system but break it:

### 16.1 Visual

- ❌ Adding a colored border-left accent stripe to a card. We don't do this.
- ❌ Using `box-shadow: 0 4px 6px rgba(0,0,0,0.1)` on a card. Too heavy. Use the lift system in §6.
- ❌ A "highlighted" row using a `--magic-soft` background. The active state pattern uses white surface + hairline ring + tiny lift, not a tinted bg.
- ❌ Multiple weights of the same status pill on a page (e.g., a soft pill *and* a solid pill for `Live`). Pick one variant.
- ❌ Bold body text inside a paragraph. Bold only appears in headings and inside metric values.

### 16.2 Layout

- ❌ Two competing primary actions on a page. There is one.
- ❌ Right rail + left rail + center content. Pick one rail.
- ❌ Three+ tabs in a tab rail when scope tabs would work better. Tabs imply mode switching; scope tabs imply filtering.
- ❌ Cards inside cards inside cards. Maximum nesting: a card containing rows. Never card → card → row.

### 16.3 Information

- ❌ Showing every available metadata field for an entity. Show 3–5 facts, drill for the rest.
- ❌ Repeating the same sub-line copy across N rows ("Open to aligned introductions and collaborative conversations" × 3). Differentiate or remove.
- ❌ Exposing internal event types (`founder_snapshot · AI enrichment`) in user-facing text.
- ❌ Empty state cards that take up 200px of vertical space to say "nothing here yet."

### 16.4 Motion

- ❌ Spinning loading indicators on buttons by default. Use a subtle opacity reduction + `pointer-events: none`.
- ❌ Animating cards on page load. The page should appear instantly, ready to use.
- ❌ Hover scale transforms (`transform: scale(1.02)`) on cards. We shift borders and shadows, not size.

---

## 17. Page review checklist

Before shipping any new surface, verify:

### Hierarchy

- [ ] One clear primary action per page; only one filled `btn-primary`
- [ ] Page question is obvious in the first 3 seconds of looking
- [ ] Healthy state is invisible; exceptions surface themselves
- [ ] No section repeats information available elsewhere on the page

### Tokens

- [ ] No hardcoded hex colors — all use CSS variables
- [ ] All borders are 0.5px (or 1.5px on active tab underline; 2px focus ring as box-shadow only)
- [ ] All radius values use `--radius` / `--radius-md` / `--radius-lg` tokens
- [ ] Type sizes from the §3.2 scale only — no 17px, no 15.5px

### Color discipline

- [ ] Color is doing semantic work; not decorative
- [ ] At most one tinted callout per viewport
- [ ] Live/active state uses the breathe pattern, not a solid colored fill
- [ ] No purple gradients, no glassmorphism, no neumorphism

### Components

- [ ] All buttons sized 28–30px tall (24px for inline row actions)
- [ ] Icons are 14px in buttons, 12–13px in headers, with stroke-width 1.5–1.6
- [ ] Toggles 28×16px, steppers 26px, segmented controls follow §8.3
- [ ] Avatar initials use one of the seven §4.4 tints — never invented colors

### Motion

- [ ] No entrance animations on page load
- [ ] Hover state is border + shadow shift, never scale/lift transform
- [ ] Live indicators use 2.6s breathe (not 1s)
- [ ] `prefers-reduced-motion` respected

### Writing

- [ ] Sentence case everywhere except 11px UPPERCASE eyebrows
- [ ] No exclamation marks in default UI strings
- [ ] No empty fields shown as `—` or `N/A`
- [ ] All numbers use tabular-nums and are pre-rounded

### Accessibility

- [ ] All interactive elements keyboard-accessible
- [ ] Focus rings visible on every focusable element
- [ ] Icon-only buttons have aria-labels
- [ ] All text/bg combinations pass WCAG AA

### Mobile

- [ ] Tested on a real phone, not just devtools
- [ ] All tap targets ≥ 44×44px
- [ ] No text below 13px (16px minimum for inputs to avoid iOS zoom)
- [ ] Sidebar collapses to slide-in drawer
- [ ] Drill layers go full-screen, not partial
- [ ] Hover-dependent affordances have non-hover equivalents
- [ ] Safe-area insets applied to top bar and bottom-edge elements
- [ ] Horizontal scroll only on intentional surfaces

### Drill-down (if applicable)

- [ ] Every drillable surface has a breadcrumb back to root
- [ ] Esc pops one layer, scrim click pops all
- [ ] Layer offset and dim work correctly at L2 and L3 (desktop)
- [ ] Mobile: layers fully replace, breadcrumb does orientation work
- [ ] Max depth is 3 — anything deeper means the structure is wrong

---

## Appendix A: Quick-reference HTML skeletons

### A.1 Standard page

```html
<div class="app">
  <aside class="side"><!-- sidebar --></aside>
  <main>
    <div class="top">
      <div class="crumbs">
        <span class="partner">U of T</span>
        <span>BFN Incubator</span>
        <span class="sep">/</span>
        <span class="here">Campaigns</span>
      </div>
      <div class="top-actions">
        <button class="btn btn-ghost">Export</button>
        <button class="btn btn-primary">New campaign</button>
      </div>
    </div>
    <section class="page">
      <h1 class="page-h">Campaigns</h1>
      <p class="page-sub">Founder communications.</p>
      <!-- content -->
    </section>
  </main>
</div>
```

### A.2 Settings row

```html
<div class="row">
  <div class="row-l">
    <div class="row-name">Auto-matching</div>
    <div class="row-sub">Suggest mentors when readiness clears.</div>
  </div>
  <div class="row-r">
    <label class="toggle">
      <input type="checkbox" checked />
      <span class="track"></span>
    </label>
  </div>
</div>
```

### A.3 Widget

```html
<div class="w span-3" data-widget="goals">
  <div class="w-head">
    <div class="w-head-l">
      <span class="w-icon"><!-- 13px svg --></span>
      <span class="w-title">Program goals</span>
    </div>
    <button class="w-drill">↗</button>
  </div>
  <div class="w-body">
    <!-- 3-line preview of contents -->
  </div>
</div>
```

### A.4 Drill-down layer

```html
<aside class="layer l1" id="layer-1">
  <div class="l-head">
    <button class="l-back">×</button>
    <div class="l-crumbs">
      <button class="l-crumb">Profile</button>
      <span class="sep">/</span>
      <button class="l-crumb here">Goals</button>
    </div>
  </div>
  <div class="l-body">
    <h2 class="l-title">Program goals</h2>
    <p class="l-sub">Three milestones Amina set with her cohort.</p>
    <div class="l-list">
      <div class="l-row" data-drill="goal-1">
        <div class="l-row-num">1</div>
        <div>
          <div class="l-row-name">Convert pilots to paid</div>
          <div class="l-row-sub">Due June · 60% complete</div>
        </div>
        <span class="l-row-arrow">›</span>
      </div>
    </div>
  </div>
</aside>
```

### A.5 Mobile top bar

```html
<div class="top top-mobile">
  <button class="hamburger" aria-label="Menu">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
      <path d="M3 6h18M3 12h18M3 18h18"/>
    </svg>
  </button>
  <span class="page-title-mobile">Campaigns</span>
  <div class="top-actions">
    <button class="btn btn-primary btn-icon" aria-label="New campaign">
      <svg><!-- + icon --></svg>
    </button>
    <button class="btn btn-ghost btn-icon" aria-label="More" data-overflow>⋯</button>
  </div>
</div>
```

### A.6 Bottom sheet (mobile drill-down option B)

```html
<div class="sheet-scrim"></div>
<aside class="sheet" role="dialog" aria-modal="true">
  <div class="sheet-handle"></div>
  <div class="sheet-head">
    <h2 class="sheet-title">Filter</h2>
    <button class="sheet-close" aria-label="Close">×</button>
  </div>
  <div class="sheet-body">
    <!-- content -->
  </div>
  <div class="sheet-foot">
    <button class="btn btn-ghost">Reset</button>
    <button class="btn btn-primary">Apply</button>
  </div>
</aside>
```

```css
.sheet {
  position: fixed;
  left: 0; right: 0; bottom: 0;
  max-height: 90vh;
  background: var(--bg);
  border-top-left-radius: var(--radius-xl);
  border-top-right-radius: var(--radius-xl);
  border-top: 0.5px solid var(--line-2);
  transform: translateY(100%);
  transition: transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1);
  padding-bottom: env(safe-area-inset-bottom);
  z-index: 101;
}
.sheet.show { transform: translateY(0); }
.sheet-handle {
  width: 40px; height: 4px;
  background: var(--ink-4);
  border-radius: 999px;
  margin: 8px auto;
}
```

---

## Appendix B: When to deviate

This system is opinionated, but not religious. Deviate when:

1. **A user-research finding contradicts a rule.** Document the finding, propose the change to the system itself, then ship the deviation. Don't ship one-off exceptions silently.

2. **A semantic concept needs a new color.** Add it to the tokens, name it by meaning, document it in §4.1. Then use it.

3. **A new motion pattern earns its place.** Define it alongside the breathe/flow/pip patterns in §7. Get one other person to look at it on slow hardware before shipping.

4. **A new surface type emerges (e.g., real-time chat, kanban).** Build it first as a one-off, then extract patterns into this doc once it stabilizes.

The system exists to make consistent decisions cheap, not to make exceptional ideas expensive.
