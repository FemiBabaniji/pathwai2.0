# Public Runtime Index

Use runtime family as the first navigation axis.

If you need to change one public runtime, start with one row below and stay inside that family unless you are changing shared boundary behavior.

| Family | Pages | APIs | Logic | UI | Family README |
| --- | --- | --- | --- | --- | --- |
| `accelerator` | `src/app/t/portal/...` | `src/app/api/t/portal/...` | `src/lib/public-runtime/accelerator/...` | `src/components/portal/accelerator/...` | `src/lib/public-runtime/accelerator/README.md` |
| `immigration` | `src/app/i/portal/...` | `src/app/api/i/portal/...` | `src/lib/public-runtime/immigration/...` | `src/components/portal/immigration/...` | `src/lib/public-runtime/immigration/README.md` |

## Shared Boundary

Only these places should resolve family, build canonical routes, redirect, or reject wrong-family traffic:

- `src/lib/public-runtime/shared/...`
- `src/lib/portal/runtime-family.ts`
- `src/lib/portal/public-boundary.ts`
- `src/lib/portal/public-route-guard.ts`
- `src/lib/portal/service-role-boundary.ts`

Shared boundary code should not render runtime-specific UI or mutate runtime-specific state.

## Journey Map

When the change is about one user journey, start inside the owning family folder:

- Accelerator founder documents: `src/lib/public-runtime/accelerator/documents/`
- Immigration founder documents: `src/lib/public-runtime/immigration/documents/`

## Thin App Rule

App routes should stay thin:

1. Parse request or params
2. Call one family-owned runtime handler
3. Return response or view

If business logic grows, move it into `src/lib/public-runtime/<family>/...` and keep the route file as a thin re-export or delegator.
