# Accelerator Solutions Builder HTML Page Research

Source: `docs/ACCELERATOR_SOLUTIONS_BUILDER_INCOMING_WALKTHROUGH_RAW.html`

Purpose: inventory every page/state in the supplied HTML so implementation work
does not invent a separate UI.

## Page Inventory

| Step | HTML page/state | URL shown in reference | Primary UI | Product obligation |
| --- | --- | --- | --- | --- |
| 1 | Open the Solutions table | `internal.accelerator/solutions` | Superadmin shell, left nav, tab/search toolbar, solutions table | `accelerator.solution.list` reads templates, tenant bindings, releases, and instantiation runs. |
| 2 | Create the solution draft | `internal.accelerator/solutions · new` | Focused `New solution` modal with name, template cards, tenant, member class | `accelerator.solution.create_draft` writes `solution_drafts`, links tenant binding, clones template blocks. |
| 3 | Design the portal blocks | `internal.accelerator/solutions/sol_cedar_draft_4f · design` | Builder split view with audience fields, source bindings, ordered blocks, member preview | `accelerator.solution.bind_connector`, `accelerator.portal.blueprint_update`, and `accelerator.snapshot.read_runtime`. |
| 4 | Define metric contracts | `internal.accelerator/solutions/sol_cedar_draft_4f · contracts` | Metric contract list with threshold rows | `accelerator.solution.define_metrics` writes `solution_metric_contracts` for Temporal/runtime health. |
| 5 | Review the release | `internal.accelerator/solutions/sol_cedar_draft_4f · release` | Release readiness, diff summary, approval panel | `accelerator.solution.publish_release`, `accelerator.release.bind_graph`, and Temporal enqueue. |
| 6 | Temporal instantiates the runtime | `internal.accelerator/solution-runs/run_2k9x` | Run progress header plus activity list | `accelerator.workflow.solution_instantiation` writes run events and exposes replay signal on failure. |
| 7 | Solution installed and share link | `internal.accelerator/solutions` | Installed banner plus highlighted solutions row | `accelerator.portal.instantiate_solution` returns `portal_instance_id`; public URL comes from `solution_tenant_bindings.public_url`. |
| 8 | Member opens the portal | `cedar-trust.accelerator.app/portal/member` | Tenant runtime shell with widgets and no builder chrome | Tenant route reads via `accelerator.snapshot.read_runtime`; it must not mutate `solution_drafts`. |

## Build Decision

The dev route at `/dev/dynamic-portal-builder` uses the supplied HTML as the
visual authority, but the body is no longer pasted through
`dangerouslySetInnerHTML`. The route now loads only the reference `<style>` and
renders the eight pages from React components under
`src/components/dashboard/accelerator/solutions-builder/html-walkthrough`.

Shared primitives are intentionally extracted for future stages:

- Walkthrough framing: `WalkthroughChrome`, `WalkthroughStep`, `StepFrame`.
- App shell primitives: `AppShell`, `Topbar`, `Scope`, `UserChip`.
- UI atoms: `Button`, `Pill`, `Tag`, `Field`, `WidgetIcon`, `WIcon`.
- Runtime/widget primitives: `LineChart`, `TaskListRow`, `DocumentListRow`.
- Page-level reusable parts: solution tables, template cards, source binding
  rows, block rows, contract rows, release cards, checklist rows, diff rows,
  activity rows, tenant widgets.

## Negation Audit By Page

| Step | Engineer objection | Decomposition response | Status |
| --- | --- | --- | --- |
| 1 | “The index can’t be a one-off table because the installed state needs it too.” | `SolutionsTable`, `SolutionsTopbar`, `SolutionsSidebar`, and `NavGroup` are reused by the opening table and installed/share-link state. | Closed |
| 2 | “Template selection will be rebuilt later if cards stay inline.” | `TemplateCard` and `SelectField` isolate the repeated template and selector structure from the modal shell. | Closed |
| 3 | “The builder page is the product surface; block rows and preview widgets must become reusable primitives.” | `SourceBindingRow`, `BlockRow`, `PreviewStat`, `PreviewChart`, `PreviewTasks`, and `PreviewDocuments` break the builder into reusable surfaces tied to portal blueprint primitives. | Closed |
| 4 | “Metric gates cannot be fake text blocks.” | `ContractRow` renders each threshold from contract data and keeps operator/threshold explicit. | Closed |
| 5 | “Release review needs durable reusable audit pieces, not layout paste.” | `ReleaseCard`, `ChecklistRow`, and `DiffRow` model readiness, diff, approval, and publish-state UI separately. | Closed |
| 6 | “Temporal progress must be a reusable activity stream.” | `ActivityRow` renders done, active, and pending states from activity data matching the workflow event model. | Closed |
| 7 | “Installed state should prove reuse from the index, not duplicate another table.” | `InstalledSolutionScreen` reuses `SolutionsTable` with highlighted first-row state and compact tenant tags. | Closed |
| 8 | “Tenant runtime widgets must not import builder-only concepts.” | `TenantStat`, `TenantChart`, `TenantListWidget`, plus shared `LineChart`, `TaskListRow`, and `DocumentListRow` render runtime blocks without builder chrome. | Closed |

## Remaining Verification Gate

Evidence required: all eight step titles, shown URLs, and primitive annotations
must be present in the rendered route, and the in-app browser must load
`http://lvh.me:3000/dev/dynamic-portal-builder` without falling back to a local
HTML file.
