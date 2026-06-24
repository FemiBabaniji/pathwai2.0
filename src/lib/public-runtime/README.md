# Public Runtime

Start with [PUBLIC_RUNTIME_MAP.md](/Users/femiade/CoArray/docs/architecture/PUBLIC_RUNTIME_MAP.md) for the short runtime-boundary contract, then use [PUBLIC_RUNTIME_INDEX.md](/Users/femiade/CoArray/docs/architecture/PUBLIC_RUNTIME_INDEX.md) when the question is “where do I work?” and [runtime-map.ts](/Users/femiade/CoArray/src/lib/public-runtime/runtime-map.ts) when you need the exact handler inventory.

Where does X live?

- Accelerator page, access, loader, and read API: `src/lib/public-runtime/accelerator/`
  Family guide: `src/lib/public-runtime/accelerator/README.md`
- Immigration page, access, loader, and read API: `src/lib/public-runtime/immigration/`
  Family guide: `src/lib/public-runtime/immigration/README.md`
- Shared boundary-only helpers: `src/lib/public-runtime/shared/`
  Route builders live in `src/lib/public-runtime/shared/routes.ts`.
  Error policy lives in `src/lib/public-runtime/shared/error-matrix.ts`.
  Observability helpers and support dashboard registry live in `src/lib/public-runtime/shared/observability.ts` and `src/lib/public-runtime/shared/support-dashboards.ts`.
- Shared runtime contracts: `src/lib/public-runtime/contracts/`
  Explicit contracts for descriptor-adjacent state, published runtime, request lifecycle, participant access, and document policy live here.

What belongs in each family folder?

- `page.tsx` or `mentors-page.tsx`: the canonical server page entrypoint for that family.
- `access-route.ts`: the `/api/.../access` bootstrap handler for that family.
- `read-route.ts`: the canonical public read handler for that family.
- `loader.ts`: the published runtime loader used by that family.
- `mutations.ts`: the list of canonical mutation routes for that family.
- `access.ts`: the family-specific access resolver entrypoint.
- `documents/`: founder-family document journey handlers when the family owns public document access or upload behavior.
- `questionnaire-route.ts`: founder-family questionnaire mutation adapter when the family owns public founder request handling.

Rule of thumb

- If a new public route renders or mutates runtime-specific state, add its handler under the family folder first and make the Next route file a thin re-export.
- If code only resolves family or redirects to canonical paths, keep it under `shared/`.
