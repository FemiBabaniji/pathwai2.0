# PR 6 — Visual Alignment Guide

**Reference doc:** [HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_EXACT_REFERENCE.md](./HOSPITALITY_CLIENT_OPERATOR_WORKSPACE_EXACT_REFERENCE.md)
**Reference images:** [`docs/references/hospitality-portal-surface-system/`](./references/hospitality-portal-surface-system/)

This guide is the engineer-and-designer handoff for visual polish work on the hospitality workspaces. PR 6 landed the **infrastructure** to do this work safely; the actual polish proceeds incrementally per the discipline below.

## What PR 6 shipped

- [`src/components/dashboard/hospitality/client-workspace/`](../src/components/dashboard/hospitality/client-workspace/) — directory + boundary README for future client-side subcomponents (presentational only; no data fetching; no seeded fallback)
- [`tests/unit/hospitality-workspace-rendering.test.ts`](../tests/unit/hospitality-workspace-rendering.test.ts) — module-shape regression suite that fails when:
  - workspace entry points lose their public exports
  - the client-workspace boundary contract drifts (missing PR 5 seeded-fallback prohibition, missing reference link)
  - the canonical reference images disappear from the repo
  - the visual-regression playwright spec stops gating on the env var
- [`tests/e2e/visual-regression-workspaces.spec.ts`](../tests/e2e/visual-regression-workspaces.spec.ts) — Playwright spec that captures full-page screenshots of the operator + client workspaces against a seeded dev server, gated by `PLAYWRIGHT_VISUAL_REGRESSION=1` so it does not run in default CI

## How to do a visual polish pass

1. **Pick one region.** Welcome card, property summary, progress rail, decision-package panel, etc. Open the corresponding section of `client-workspace-reference.png` or `operator-workspace-reference.png` side-by-side with the current portal.
2. **Seed Fife locally.** The visual regression spec needs a real portal slug + engagement id (`VR_PORTAL_SLUG`, `VR_ENGAGEMENT_ID`). Use the demo seed scripts under `scripts/`.
3. **Capture the baseline.**
   ```bash
   PLAYWRIGHT_VISUAL_REGRESSION=1 \
   VR_PORTAL_SLUG=fife-test \
   VR_ENGAGEMENT_ID=<uuid> \
   npx playwright test tests/e2e/visual-regression-workspaces.spec.ts --update-snapshots
   ```
4. **Make styling changes.** Stay inside the spec's allowed file set:
   - `src/components/dashboard/hospitality/CorporateBlockTree.tsx`
   - `src/components/dashboard/hospitality/operator-workspace/*`
   - new presentational subcomponents under `client-workspace/*` or `operator-workspace/*`
5. **Re-run the visual regression** without `--update-snapshots` and review the diff. Land the change only if the diff matches the reference direction.
6. **Update this guide** — add a row to the alignment status table below.

## Hard constraints (PR 6 spec)

- **Do not** add new data fetches for styling convenience.
- **Do not** introduce cross-surface conditionals when a subcomponent would be cleaner.
- **Do not** add mock placeholder content to make screens feel fuller (re-introducing seeded fallback violates PR 5).
- **Do not** widen renderer responsibility (the existing 6,400-line `CorporateBlockTree.tsx` is in maintenance mode; new logic goes in subcomponents).

## Alignment status

| Region | Reference | Status | Notes |
|---|---|---|---|
| Top rail | `client-workspace-reference.png` (top) | 🟡 needs polish | Calm tone, single-line meta |
| Welcome card | `client-workspace-reference.png` (top-left) | 🟡 needs polish | Greet by owner name; "your property" header |
| Property summary | `client-workspace-reference.png` (left column) | 🟡 needs polish | Single property only — Fife demo |
| Progress rail | `client-workspace-reference.png` (top center) | 🟡 needs polish | Dot+label per stage; current stage emphasized |
| Proposal panel | `client-workspace-reference.png` (right column) | 🟡 needs polish | Estimated revenue + key metrics card |
| Operator overview tab | `operator-workspace-reference.png` (top) | 🟡 needs polish | Recommendation card + KPI strip |
| Operator KPI cards | `operator-workspace-reference.png` (right column) | 🟡 needs polish | Estimated annual revenue + secondary metrics |

🟢 = aligned, 🟡 = needs polish, 🔴 = blocking demo readiness.

Update this table as work lands. PR title pattern: `polish(client-workspace): align <region> to reference`.

## Designer handoff

When asking a designer for a review pass, point them at:

1. This guide
2. The two reference images
3. A live demo URL (Vercel preview deployment of the latest main)
4. A list of regions in the table above currently marked 🟡

Designer feedback should land as either a) a PR comment with annotated screenshots or b) a Figma link with a diff overlay. Either way, the engineer translates the feedback into PRs that respect the constraints above.
