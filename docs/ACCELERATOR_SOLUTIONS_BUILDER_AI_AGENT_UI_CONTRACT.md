# Solutions Builder AI Agent UI Contract

## Purpose

This contract exists so a future agent cannot treat the pasted HTML as a design
system. The HTML is source material only. Production UI must be generated from
typed state, approved primitives, and Accelerator workspace visual rules.

## Agent Build Order

1. Read the raw source and decontamination audit.
2. Pick the surface role: index, detail, release, or runtime.
3. Build or extend backend state contracts before writing JSX.
4. Compose with existing workspace primitives.
5. Wrap repeated domain patterns in `SolutionBuilderPrimitives`.
6. Add tests that fail on forbidden raw HTML styling.
7. Run lint, line-count, and focused unit gates.

## Next.js Structure Rules

These rules follow the App Router posture that components are Server Components
by default, while Client Components are used for state, event handlers, browser
APIs, and custom hooks.

- Keep state/model code in `src/lib/accelerator/solutions-builder`.
- Keep reusable UI in `src/components/dashboard/accelerator/solutions-builder`.
- Do not import these primitives into `src/app` until route wiring is explicitly
  requested.
- Use Server Components by default.
- Use `"use client"` only for interactive leaves with local state or form
  handlers.
- Do not put data normalization, state contracts, or source audits inside route
  components.
- Do not create nested feature folders that duplicate the same primitive role.

## Responsive Rules

Base mobile is the default, not an afterthought:

- surfaces stack vertically at base size
- actions wrap and remain visible
- tables use the shared table primitive with explicit `minWidth`
- no primary operation is hidden behind a desktop-only layout

Tablet behavior must be explicit:

- use `md:` only to improve scan density, not to introduce new functionality
- metadata can become two-column at `md`
- controls must remain readable and no wider than the row contract allows

Desktop behavior is additive:

- use `xl:` for split detail/preview and release grids
- do not exceed the `1180px` operational width used by the primitive shell

## Approved Component Shape

Every Solutions Builder component must fit one of these roles:

| Role | Required posture |
| --- | --- |
| Index | table plus shared filter/search toolbar |
| Detail | settings rows plus ordered block table |
| Release | evidence lists, metric contracts, publish readiness |
| Runtime | Temporal run table, installed link, read-only snapshot |

No other surface role is allowed without extending
`SOLUTION_BUILDER_SURFACE_CONTRACTS` and adding a test.

## Forced Philosophy

- Internal operator software, not a landing page.
- Dense enough for repeated work, never cramped.
- Table-first browsing.
- Form-driven editing.
- Evidence-backed release state.
- Tenant runtime is read-only.
- No freeform canvas in version one.
- No custom table, tabs, search, status pill, or card grid.

## Code Enforcement

The source of truth lives in:

```text
src/lib/accelerator/solutions-builder/ui-contract.ts
tests/unit/accelerator-solutions-builder-primitives.test.ts
```

Any agent changing this UI must update the contract first, then the component,
then the test. If a change only edits JSX and not the contract, review should
treat it as suspicious.

## Forbidden Imports And Patterns

Production Solutions Builder components must not contain:

- `ti ti-`
- raw Tabler webfont usage
- `template-card`
- `modal-overlay`
- `preview-canvas`
- `tenant-w`
- custom `<table class="t">`
- custom `filter-bar`
- source HTML hex values like `#FAFAF8`, `#185FA5`, `#534AB7`, `#D85A30`
- radius above `10px`

## Required Review Question

For every new visible element, answer:

```text
Which primitive owns this?
Which durable state or event backs it?
Which surface contract allows it?
What test fails if an agent recreates it as custom UI?
```
