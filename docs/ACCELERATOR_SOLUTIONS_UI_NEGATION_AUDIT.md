# Accelerator Solutions UI Negation Audit

Scope: current Super Admin Solutions page only. This page is the seed surface for the reusable workspace UI token system.

## Pass 1: Scope Lock

Negation agent criticism:
The implementation must not turn this into a whole-app restyle. The current Solutions page is the starting surface; unrelated pages should not be dragged into the work.

Fix applied:
The token pass is limited to the primitives exercised by the Solutions page: shell, topbar, sidebar, page header, actions, badges, toolbar, filters, search, table, notice, and create dialog.

Audit result:
Closed. The Solutions page now composes reusable workspace primitives, while feature files only provide state, models, icons, and backend actions.

## Pass 2: Token Ownership

Negation agent criticism:
If shared primitives still own raw Tailwind strings, colors, and state styles, later pages will fork the look instead of inheriting it.

Fix applied:
Moved current-page visual decisions into `AcceleratorWorkspaceTokens.ts`: layout, topbar, sidebar, header, button, badge, toolbar, table, and dialog class/style tokens.

Audit result:
Closed. Regression coverage now rejects raw local class strings and literal color tokens in the Solutions-seed primitive files.

## Pass 3: Data/UI Separation

Negation agent criticism:
Reusable UI primitives cannot know about Solutions, Super Admin, tenant data, or backend shape. Otherwise they are feature components disguised as primitives.

Fix applied:
The generic index/table surface reads only primitive models from `workspace-index-primitives.ts` and `workspace-table-primitives.ts`. Solutions-specific labels, columns, filters, templates, and draft payload logic stay in `super-admin-solutions-ui-model.ts`.

Audit result:
Closed. Tests enforce that the group primitive is generic and that the feature dashboard does not render table rows or template cards directly.

## Pass 4: Production UI Hygiene

Negation agent criticism:
A Stripe-level admin surface needs disciplined spacing, predictable 36px page actions, compact modal cards, mobile navigation, responsive overflow control, and no mock fallbacks hiding backend failures.

Fix applied:
The page uses tokenized page actions, tokenized content insets, tokenized search/filter/table controls, a compact 640px create dialog, mobile sidebar drawer support, and backend error surfacing through the page notice path.

Audit result:
Closed for UI hygiene. Backend schema availability remains a real environment concern and should not be hidden by mock rows.

## Pass 5: Template Contract Reality

Negation agent criticism:
The New Solution templates were behaving like UI presets. A real starter system must carry a portal kind, object class, widget contract list, source mapping list, and metadata into the draft that later publishes through `accelerator.portal.instantiate_solution`.

Fix applied:
Added a Super Admin template catalog for BFN member portfolio, MIPAD honoree portal, BFN network overview, and blank portal. The catalog validates that every template widget is backed by a portal-builder block for the declared object class. The create-draft request now sends `solutionType`, `objectClass`, source kinds, selected widget IDs, and template metadata. The solution draft service now builds member, client, and network blueprints from those inputs instead of stamping everything as `client_portal/client`.

Audit result:
Closed. Focused tests prove a MIPAD template creates a `member_portal` draft with `honoree_member` source mappings, block data bindings, validation, and an instantiation route plan for `accelerator.portal.instantiate_solution`.

## Pass 6: Widget Primitive Taxonomy

Negation agent criticism:
The builder was treating every portal block as the same visual widget. That hides the difference between a descriptive BFN datapack read model and an action/workflow surface such as documents, requests, approvals, and Temporal-backed activity.

Fix applied:
Portal builder blocks now expose strict contract slices: `uiContract`, `logicContract`, `variationContract`, and `dataMappingContract`. Blocks are typed as `descriptive_read_model` or `action_workflow`; data mapping mode is explicit as `direct` or `ai_enriched`; default/drilldown/workspace behavior is read from the existing founder portal module behavior.

Audit result:
Closed. The builder now carries the taxonomy from backend contracts into the UI DTOs. Existing projection widgets remain render-only and `ownsCanonicalData: false`; workflow widgets surface primitive/action routes instead of pretending to be direct data cards.

## Pass 7: Preview Semantics

Negation agent criticism:
The member preview was showing arbitrary charts and checklist rows. That made the UI look active while failing to explain what fields and workflows the instantiation primitive will bind.

Fix applied:
The preview adapter now builds contract-backed preview blocks from widget runtime semantics. Non-chart widgets show mapping rows without checkbox affordances. The selected widget opens a preview-side drilldown grouped by Experience, Data, and Runtime, so the ordered visible-block list does not reflow.

Audit result:
Closed for this build slice. The preview still uses compact contract summaries instead of the full BFN production renderer, but it no longer invents charts for widgets that are not time-series contracts.

## Pass 8: Contract And Release Runtime Reality

Negation agent criticism:
The contracts and release stages cannot be staging theater. Metric contracts must be durable backend records, editable through the same solution draft API, visible to Temporal, and reflected in the release review from code-level publish and instantiation logic.

Fix applied:
Added `solution_metric_contracts` storage, typed metric-contract normalization, draft metadata persistence, API PATCH support, and Temporal `write_metric_snapshot` activity wiring. The contracts stage now edits explicit `gte/lte` thresholds and writes through `accelerator.solution.define_metrics`. The release stage is a reusable workspace primitive fed by backend solution state, showing readiness checks, release diff rows, `accelerator.solution.publish_release`, `accelerator.release.bind_graph`, and `accelerator.portal.instantiate_solution`.

Audit result:
Closed for the current release slice. Focused unit tests pass, the browser shows editable contract rows without a build error, a threshold edit round-trip is restored to `15m`, and the release stage renders the persisted metric-contract gate plus publish and instantiation primitives. Full repo typecheck is still blocked by unrelated existing workspace errors, so the slice-local type scan was used to confirm no Solutions/Temporal files in this pass remain in the error set.

## Pass 9: Design Preview Instantiation Fidelity

Negation agent criticism:
The design-stage right pane cannot merely look like a portal preview. If it does not carry the same instantiation and runtime-read contract that the member runtime depends on, operators cannot trust block order, viewport styling, or mapping placeholders during solution design.

Fix applied:
The preview pane now renders the reusable runtime portal frame from the `portalPreview` DTO and exposes durable preview evidence: `data-portal-instantiation-primitive`, `data-runtime-snapshot-primitive`, `data-preview-run-id`, `data-blueprint-hash`, `data-sample-object-id`, and `data-preview-viewport`. The preview surface shows `accelerator.portal.instantiate_solution · accelerator.snapshot.read_runtime`, keeps mobile/tablet/desktop controls in the right pane, and renders contract-mapped `{datapack.*}` / `{workflow.*}` values inside the portal grid.

Audit result:
Closed for the design preview slice. Unit coverage asserts the preview is tied to `accelerator.portal.instantiate_solution`, reads through `accelerator.snapshot.read_runtime`, renders the runtime portal shell, and carries the grid contract data. Browser verification confirms the design page loads without a build error and the mobile/tablet/desktop controls update the preview viewport contract.

## Guardrails Added

- `tests/unit/accelerator-operator-solution-workspace-ui.test.ts` verifies decomposition under 350 lines.
- The same test verifies the Solutions page uses `AcceleratorWorkspaceIndexTableSurface`.
- The same test verifies current Solutions-seed primitives import token objects and do not own raw local styling.
- The same test verifies backend-wired feature files remain free of `className`, inline styles, and literal colors.
- The same test verifies real BFN/MIPAD template contracts and rejects widgets that do not support their declared object class.
- The same test verifies block rows and previews are backed by primitive contracts.
- The same test verifies the release review workspace renders backend-derived readiness, metric contracts, and the publish primitive.
- The same test verifies design preview instantiation evidence, runtime snapshot wiring, and portal frame rendering.
- Temporal worker tests verify `write_metric_snapshot` is registered as a source-event activity.
- Portal builder tests verify the block registry continues to cover projection contracts and instantiation.

## Remaining Negation

The token file is intentionally the seed for this page and is below the 350-line ceiling after compaction. The next token expansion should split by domain, for example shell, actions, table, sidebar, and dialog, while preserving `AcceleratorWorkspaceTokens.ts` as the public export.
