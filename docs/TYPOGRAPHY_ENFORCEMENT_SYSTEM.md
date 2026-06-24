# Typography Enforcement System

## Purpose

This document defines the new typography enforcement model for CoArray.

The goal is not to "clean up fonts" cosmetically. The goal is to make typography a locked system so product pages, dashboards, portals, and marketing surfaces stop drifting into local one-off type decisions.

This system is intentionally strict:

- raw typography values should not be authored in product code
- components should consume named text roles, not ad hoc font props
- marketing and application surfaces may have different roles, but both must resolve through the same token architecture
- enforcement must happen in code review, linting, and CI, not just in design docs

## Why This Exists

The repo currently has typography drift in three layers:

1. Global font ownership is shallow.

[`src/app/globals.css`](../src/app/globals.css) currently exposes `--font-sans` and `--font-mono`, but not a real type scale, line-height scale, tracking scale, or semantic text roles.

2. Theme styling mixes runtime injection with local type decisions.

[`src/context/ThemeProvider.tsx`](../src/context/ThemeProvider.tsx) injects Google font imports and editor typography rules directly into a runtime `<style>` tag. That works for bootstrapping, but it is not a durable foundation for a strict design system.

3. Pages and components regularly hardcode typography inline.

The current codebase contains many instances of inline `fontSize`, `lineHeight`, `fontWeight`, `letterSpacing`, and direct `fontFamily` usage, including in [`src/app/pathwai/page.tsx`](../src/app/pathwai/page.tsx), [`src/app/page.tsx`](../src/app/page.tsx), [`src/app/workspace/page.tsx`](../src/app/workspace/page.tsx), and several admin/dashboard surfaces.

This produces predictable problems:

- hierarchy changes page by page
- uppercase utility text multiplies without rules
- body copy rhythm changes by component
- marketing pages and app screens invent local patterns
- font swaps become expensive because values are scattered across the tree

## System Principles

The typography system will follow five principles.

### 1. Typography is a tokenized system, not scattered CSS

Typography decisions must be expressed as tokens with names and relationships, not arbitrary literal values.

### 2. Text styles are composite

A text style is not just a font size.

Each approved text style is a composite of:

- font family
- font size
- font weight
- line height
- letter spacing

### 3. Roles beat raw values

Engineers should choose from named roles such as `body-md` or `section-title-lg`, not decide `18px / 1.15 / -0.03em` at point of use.

### 4. Components own typography

`Text`, `Heading`, and a small number of typography-aware shell components must own typography application. Business components should not self-style text unless they are defining a reusable slot token.

### 5. Enforcement must be mechanical

If the system can be bypassed with inline style props, it will be bypassed.

The design system is only real once the repo can reject violations automatically.

## Target Architecture

This architecture combines the strictest parts of modern token systems:

- DTCG-style token layering
- Material-style hierarchy
- Polaris-style semantic text tokens
- Spectrum-style composite typography tokens
- Atlassian-style usage governance

The stack is:

1. Reference tokens
2. Composite typography tokens
3. Semantic text tokens
4. Component slot tokens
5. Locked component APIs

### Layer 1: Reference tokens

Reference tokens are the only place raw values live.

Examples:

- `font.family.sans`
- `font.family.display`
- `font.family.mono`
- `font.size.300`
- `font.size.400`
- `font.weight.regular`
- `font.weight.medium`
- `font.weight.semibold`
- `font.lineHeight.400`
- `font.lineHeight.500`
- `font.tracking.normal`
- `font.tracking.tight`

Rules:

- no page or component can consume these directly
- only typography token definitions may reference them

### Layer 2: Composite typography tokens

Composite tokens define approved type recipes.

Examples:

- `type.display.xl`
- `type.display.lg`
- `type.heading.lg`
- `type.heading.md`
- `type.body.lg`
- `type.body.md`
- `type.body.sm`
- `type.label.md`
- `type.label.sm`
- `type.code.sm`

Each composite token includes:

- `fontFamily`
- `fontSize`
- `fontWeight`
- `lineHeight`
- `letterSpacing`

These tokens are the true foundation of the type system.

### Layer 3: Semantic text tokens

Semantic text tokens map the type recipes to meaning.

Examples:

- `text.marketing.hero`
- `text.marketing.sectionTitle`
- `text.marketing.eyebrow`
- `text.marketing.body`
- `text.app.pageTitle`
- `text.app.sectionTitle`
- `text.app.cardTitle`
- `text.app.body`
- `text.app.meta`
- `text.app.buttonLabel`
- `text.app.inputValue`

Rules:

- semantic tokens may alias composite tokens
- semantic tokens must be finite
- new semantic tokens require design-system review

### Layer 4: Component slot tokens

Component slot tokens bind semantic text roles to real UI slots.

Examples:

- `slot.hero.title`
- `slot.hero.eyebrow`
- `slot.nav.label`
- `slot.card.title`
- `slot.card.meta`
- `slot.modal.title`
- `slot.button.label`
- `slot.table.cell`

Rules:

- slot tokens are the only typography tokens components should know about
- if the same text slot appears in many components, promote it to a shared semantic token

### Layer 5: Locked component APIs

Typography reaches product code through components, not direct CSS.

Approved primitives:

- `<Text variant="body-md" tone="default" />`
- `<Text variant="meta-sm" tone="muted" />`
- `<Heading variant="section-lg" as="h2" />`
- `<Eyebrow variant="marketing-eyebrow" />`

Forbidden:

- `<div style={{ fontSize: 18, lineHeight: 1.1 }}>`
- `<span className="text-[13px] tracking-[0.08em]">`
- CSS modules that declare local `font-size` for generic body text

## Proposed Repo Shape

This is the target file layout for the typography system.

```text
src/
  lib/
    design-system/
      typography/
        reference-tokens.ts
        composite-tokens.ts
        semantic-tokens.ts
        slot-tokens.ts
        token-types.ts
        token-runtime.ts
  components/
    ui/
      typography/
        Text.tsx
        Heading.tsx
        Eyebrow.tsx
        typography.css
scripts/
  check-typography-enforcement.ts
docs/
  TYPOGRAPHY_ENFORCEMENT_SYSTEM.md
```

This file layout matters because ownership needs to be obvious:

- `reference-tokens.ts` owns raw values
- `composite-tokens.ts` owns type recipes
- `semantic-tokens.ts` owns usage roles
- `slot-tokens.ts` owns component slot mappings
- `Text.tsx` and `Heading.tsx` become the public entry points

## Enforcement Rules

The following rules are non-negotiable once the system is active.

### Rule 1: No raw typography in JSX styles

Disallow these props in `style={{ ... }}` outside design-system files:

- `fontSize`
- `fontWeight`
- `fontFamily`
- `lineHeight`
- `letterSpacing`
- `textTransform`

Exception:

- token-definition files
- isolated migration shims explicitly marked with `TODO(typography-migration)`

### Rule 2: No raw typography classes in product code

Disallow:

- arbitrary Tailwind font-size values
- arbitrary tracking values
- arbitrary leading values
- ad hoc font-family utilities

Allowed:

- design-system classes generated from approved tokens

### Rule 3: No direct font-family usage outside typography primitives

`DM Sans`, `DM Mono`, or any future font family must not be named directly in pages and feature components.

All font-family decisions must come from typography tokens.

### Rule 4: Body text must resolve through `Text`

Any paragraph, descriptive copy, helper text, label, or metadata text should use the typography primitives unless the component is itself a typography primitive.

### Rule 5: Heading hierarchy must be semantic and visual

All headings must declare:

- HTML level with `as`
- visual role with `variant`

This prevents cases where every large bold title is visually similar but semantically inconsistent.

### Rule 6: Marketing and app roles are separate namespaces

Marketing surfaces and product surfaces may share primitives, but they must not share one undifferentiated role set.

Use:

- `text.marketing.*`
- `text.app.*`

This gives brand work room to be expressive without destabilizing dense operator surfaces.

### Rule 7: Minimum readable body size is locked

For normal paragraph reading, default body text must not fall below `16px`.

Smaller sizes may only be used for:

- metadata
- fine print
- badges
- captions
- dense dashboard utility text

### Rule 8: Letter spacing is a token, not a judgment call

Tracking must come from approved tokens only.

No local `-.03em`, `.08em`, or `.12em` values in feature code.

This is especially important because the current repo uses many hand-tuned tracking values.

## Tooling Enforcement

The repo currently has ESLint but no stylelint. The enforcement path should use what already exists, then add one targeted CI check.

### ESLint

Extend [`eslint.config.mjs`](../eslint.config.mjs) with custom restrictions that:

- block inline typography style props in `src/**/*.{ts,tsx}`
- block direct font family string literals
- optionally block `textTransform: "uppercase"` outside approved primitives

### CI typography audit script

Add:

- [`scripts/check-typography-enforcement.ts`](../scripts/check-typography-enforcement.ts)

This script should scan:

- TSX inline style objects
- CSS files
- CSS-in-JS strings

It should fail CI when it detects:

- raw font size declarations
- raw tracking declarations
- direct font family declarations
- typography declarations outside approved system files

### PR gate

CI should eventually require:

```bash
npm run lint
node --import tsx scripts/check-typography-enforcement.ts
```

## Allowed vs Forbidden

### Forbidden

```tsx
<div style={{ fontSize: 22, lineHeight: 1.1, letterSpacing: "-0.03em", fontWeight: 600 }}>
  Live network
</div>
```

```tsx
<span style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, letterSpacing: ".12em" }}>
  Updated
</span>
```

### Allowed

```tsx
<Heading as="h2" variant="section-lg">
  Live network
</Heading>
```

```tsx
<Text variant="meta-sm" tone="mutedMono">
  Updated
</Text>
```

## Initial Typography Role Set

To stay strict, the first release should be small.

### Marketing roles

- `hero-xl`
- `hero-lg`
- `section-lg`
- `section-md`
- `body-lg`
- `body-md`
- `eyebrow-sm`
- `caption-sm`

### App roles

- `page-title-lg`
- `section-title-md`
- `card-title-sm`
- `body-md`
- `body-sm`
- `label-sm`
- `meta-sm`
- `code-sm`

This is enough to cover current needs without reopening the system to uncontrolled growth.

## Migration Strategy

This should roll out in four phases.

### Phase 0: Freeze new drift

Start by blocking new inline typography values in changed files.

Even before full migration, the rule is:

- no new raw type values in new work

### Phase 1: Establish the typography primitives

Build:

- reference tokens
- composite typography tokens
- semantic role map
- `Text`
- `Heading`
- `Eyebrow`

No broad page migration yet.

### Phase 2: Migrate the highest-visibility surfaces

Start with:

- [`src/app/pathwai/page.tsx`](../src/app/pathwai/page.tsx)
- [`src/app/page.tsx`](../src/app/page.tsx)
- any public marketing or launch surface

Reason:

- these pages define external brand perception
- they currently contain many local type decisions
- they are easier to normalize than deeper operational dashboards

### Phase 3: Migrate system surfaces

Then move through:

- workspace shells
- dashboard shells
- admin consoles
- portal previews

Promote repeated patterns into slot tokens as they appear.

### Phase 4: Remove migration exceptions

Delete any temporary escape hatches.

By the end of this phase:

- typography primitives are mandatory
- raw values are CI failures

## Review Checklist

Any PR touching text-heavy UI should be checked against this list.

- Does the change use `Text` or `Heading` instead of local type styling?
- Did the author introduce a new raw `fontSize`, `lineHeight`, `letterSpacing`, `fontWeight`, or `fontFamily`?
- Is the text role semantic, or is it a local visual guess?
- If a new role was added, could an existing role have been reused?
- Is paragraph text at or above the minimum readable default?
- Is uppercase utility text actually needed?
- Is the heading level semantically correct?
- Does the change improve convergence toward shared roles instead of inventing a one-off?

## Decision Summary

The new enforcement model is:

- raw values only in reference tokens
- approved type recipes only in composite tokens
- meaning only through semantic tokens
- components only through slot tokens or typography primitives
- no direct typography styling in feature code
- CI must reject violations

This is how CoArray gets from "font choices scattered across pages" to "a real type system that can survive scale, redesigns, and multiple product surfaces."
