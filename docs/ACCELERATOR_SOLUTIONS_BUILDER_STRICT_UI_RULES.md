# Accelerator Solutions Builder Strict UI Rules

## Role Of This Pack

This file is the entry point for the Solutions Builder UI rule pack. The pack
is intentionally split into multiple small contracts so implementation reviews
can enforce exact visual, structural, component, and QA rules.

The quality bar is a Stripe-level internal product: quiet, precise, dense,
tokenized, accessible, and obviously part of the existing Accelerator
workspace. It should feel designed by one system, not assembled from local
experiments.

## Files

- `ACCELERATOR_SOLUTIONS_BUILDER_UI_VISUAL_SYSTEM.md`
  Defines allowed width, spacing, typography, color, radius, shadow, density,
  and icon rules.

- `ACCELERATOR_SOLUTIONS_BUILDER_UI_SURFACE_CONTRACTS.md`
  Defines exact screen structures for the internal Solutions table, detail
  surface, blocks editor, release panel, runs table, and tenant runtime.

- `ACCELERATOR_SOLUTIONS_BUILDER_UI_COMPONENT_CONTRACTS.md`
  Defines required primitives, forbidden custom UI, and reusable component
  contracts the next coder must use.

- `ACCELERATOR_SOLUTIONS_BUILDER_UI_STATE_AND_QA_GATES.md`
  Defines state language, evidence requirements, accessibility, browser checks,
  and merge gates.

- `ACCELERATOR_SOLUTIONS_BUILDER_UI_ENFORCEMENT_MATRIX.md`
  Defines hard import rules, file budgets, forbidden utilities, class-value
  restrictions, route boundaries, and commands reviewers should run.

## Absolute Boundary

The tenant Solutions mock is not a reference. It is a negative example.

Do not copy:

- tenant-owned builder placement
- green/static builder canvas
- fixture proof panels
- fake release center
- fake "passed" gates
- separate visual language
- non-persisted builder controls

The real builder belongs in the internal superadmin workspace:

```text
/internal/accelerator/solutions
/internal/accelerator/solutions/[solutionId]
/internal/accelerator/solution-runs/[runId]
```

Tenant runtime is read/operate only:

```text
/[tenantSlug]/dashboard/solutions
```

Tenant runtime may show installed solutions, portal links, open requests,
freshness, health, and support/debug status. It must not show blueprint
editing, connector authoring, release authoring, or Temporal replay controls.

## Reference Lock

Use current Accelerator workspace source as the binding local reference:

- `src/components/dashboard/accelerator/ui/AcceleratorWorkspaceTable.tsx`
- `src/components/dashboard/accelerator/ui/AcceleratorWorkspaceTableToolbar.tsx`
- `src/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives.tsx`
- `src/components/dashboard/accelerator/results/ResultsWorkspaceBrowsePane.tsx`
- `src/components/dashboard/accelerator/results/ResultsWorkspaceResultsTable.tsx`
- `src/components/dashboard/accelerator/settings/settings-ui-shared.ts`
- `src/components/dashboard/accelerator/settings/settings-ui-layout.tsx`
- `src/lib/accelerator/workspace-table-primitives.ts`
- `src/lib/design-system/typography/tokens.ts`
- `src/lib/design-system/pathwai/style.ts`

Use official product references for design posture:

- Stripe Apps design: https://docs.stripe.com/stripe-apps/design
- Stripe UI components: https://docs.stripe.com/stripe-apps/components
- Stripe style tokens: https://docs.stripe.com/stripe-apps/style
- Airtable Interface Designer:
  https://support.airtable.com/docs/getting-started-with-airtable-interface-designer
- Airtable layouts:
  https://support.airtable.com/docs/adding-layouts-to-interfaces
- Airtable permissions:
  https://support.airtable.com/v1/docs/interface-designer-permissions
- Airtable record detail:
  https://support.airtable.com/docs/airtable-interface-layout-record-detail
- Refero public category page:
  https://refero.design/p/best-of-web-design/

Refero MCP returned `NO_SUBSCRIPTION` in this run, so direct Refero screenshots
were unavailable. Until direct references are available, stay locked to the
existing Accelerator UI plus Stripe/Airtable platform constraints.

## Review Standard

A Solutions Builder UI PR is not acceptable if it says “close enough.” It must
prove:

- every file stays under 350 lines
- every table uses the shared table primitive
- every filter/search surface uses shared toolbar primitives
- every visual token is allowed by the visual-system contract
- every screen follows the surface contract
- every status has persisted evidence or says `unknown`, `not configured`, or
  `not run`
- every browser screenshot matches the required density and hierarchy
- every implementation change passes the enforcement matrix
