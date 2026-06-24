# Public Portal Runtime Architecture

This document is generated from the public runtime boundary contract in `src/lib/public-runtime/architecture-doc.ts`.
Runtime family is resolved once at the edge and then passed through the request. Family-specific handlers do not rediscover runtime from `portal_state`, `vertical`, room fields, or snapshot shape.

Boundary fingerprint: `df6c094b994fc265`

## Resolution

- Tenant provisioning and productization resolve `runtimeFamily` in `src/lib/portal/runtime-family.ts`.
- Slug lookup plus descriptor resolution happen once in `src/lib/portal/public-boundary.ts`.
- `src/lib/portal/public-route-guard.ts` and `src/lib/public-runtime/shared/boundary.ts` only guard, redirect, reject, and pass the descriptor forward.

## Namespaces

| Family | Page base | API base | Code root |
| --- | --- | --- | --- |
| `accelerator` | `/t/portal` | `/api/t/portal` | `src/lib/public-runtime/accelerator/` |
| `immigration` | `/i/portal` | `/api/i/portal` | `src/lib/public-runtime/immigration/` |

## Ownership Rules

- Accelerator runtime code lives only under `src/lib/public-runtime/accelerator/`.
- Immigration runtime code lives only under `src/lib/public-runtime/immigration/`.
- Shared boundary code may resolve family, build canonical URLs, log, redirect, reject, and expose the service-role bridge. It may not render, load, or mutate family-specific runtime state.
- `src/app/...` route files stay thin and re-export the handler from the matching family namespace.

## Boundary Files

### accelerator

- Page handlers: `src/lib/public-runtime/accelerator/page.tsx`, `src/lib/public-runtime/accelerator/mentors-page.tsx`, `src/lib/public-runtime/accelerator/room-page.tsx`
- Access entry: `src/lib/public-runtime/accelerator/access-route.ts`
- Read entry: `src/lib/public-runtime/accelerator/read-route.ts`
- Loader: `src/lib/public-runtime/accelerator/loader.ts`
- Mutation index: `src/lib/public-runtime/accelerator/mutations.ts`

### immigration

- Page handlers: `src/lib/public-runtime/immigration/page.tsx`, `src/lib/public-runtime/immigration/mentors-page.tsx`
- Access entry: `src/lib/public-runtime/immigration/access-route.ts`
- Read entry: `src/lib/public-runtime/immigration/read-route.ts`
- Loader: `src/lib/public-runtime/immigration/loader.ts`
- Mutation index: `src/lib/public-runtime/immigration/mutations.ts`

