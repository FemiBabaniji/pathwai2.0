# Solutions Builder HTML Decontamination Audit

## Audit Table

| HTML region | Keep as structure? | Reject styling? | Target primitive |
| --- | --- | --- | --- |
| Walkthrough shell | Partial | Yes | Documentation only, not product UI |
| Superadmin topbar/sidebar | Partial | Yes | `SolutionBuilderPageShell` later |
| Solutions table | Yes | Yes | `AcceleratorWorkspaceTable` |
| Filter tabs/search | Yes | Yes | `AcceleratorWorkspaceTableControls` |
| Status pills | Yes | Yes | `AcceleratorWorkspaceStatusPill` |
| Create modal | Partial | Yes | Settings/detail surface, no route wiring |
| Template cards | Partial | Yes | table/list rows, not card grid |
| Builder split preview | Partial | Yes | settings groups + block table |
| Drag handles | No for v1 | Yes | up/down icon buttons |
| Metric contracts | Yes | Yes | readiness/contract list primitive |
| Release grid | Yes | Yes | release panel + evidence drawer model |
| Temporal activity list | Yes | Yes | runs table |
| Installed banner | Partial | Yes | status row/evidence notice |
| Tenant widget grid | Partial | Yes | tenant runtime status rows |
| Inline SVG chart | No | Yes | discard until chart primitive exists |
| Tabler icons | No | Yes | `lucide-react` |
| Raw CSS variables | No | Yes | Accelerator tokens only |

## Token Translation Ledger

| HTML value | Replacement | Reason |
| --- | --- | --- |
| `max-width: 1280px` | `max-w-[1120px]` or table min width | page ceiling is `1240px`; normal content is `1120px` |
| `--r-card: 20px` | `8px` to `10px` | production cards above `10px` are forbidden |
| custom `.tabs` | `AcceleratorWorkspaceTableFilterTabs` | shared primitive required |
| custom `.search` | `AcceleratorWorkspaceTableSearchField` | shared primitive required |
| custom `<table>` | `AcceleratorWorkspaceTable` | shared primitive required |
| `.pill.published/running/degraded` | allowed state labels + workspace pill tones | status must map to evidence |
| `Instantiating` | `publishing` | allowed state language |
| `Degraded` | `warning` | allowed state language |
| `Installed` | `instantiated` | allowed state language |
| modal | drawer/detail surface | release/builder work should use operational surfaces |
| widget card grid | runtime-only rows/preview summary | no card grid for builder v1 |
| drag handles | up/down controls | drag deferred until persisted order/undo exists |
| Tabler icons | lucide icons | approved icon system |

## Surface Mapping

- Step 1 becomes internal Solutions table.
- Step 2 becomes draft creation detail model, not a route modal yet.
- Step 3 becomes solution detail groups plus Blocks editor table.
- Step 4 becomes metric contract list.
- Step 5 becomes release readiness/diff/approval panel.
- Step 6 becomes run steps table.
- Step 7 becomes instantiated solution row and evidence notice.
- Step 8 becomes tenant installed-runtime status summary.

## Rejections

- Do not keep the walkthrough browser chrome.
- Do not keep the custom CSS token system.
- Do not keep the card-like iOS widget builder as authoring UI.
- Do not keep "live", "installed", "degraded", "passed", or "healthy" labels.
- Do not keep inline SVG charting.
- Do not keep custom tables, custom pills, custom search, or custom tabs.

