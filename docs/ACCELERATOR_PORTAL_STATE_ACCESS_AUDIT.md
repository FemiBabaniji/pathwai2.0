# Accelerator Portal State Access Audit

Inventory source:

- `rg -l "portal_state|published_runtime_json|current_json" src`
- `rg -l "gated_json" src`

Allowed buckets for the remaining references:

1. Helper-routed engagement snapshot loads

- `src/lib/founder/published-runtime-repository.ts`
- `src/lib/portal/runtime-summary.ts`
- `src/lib/accelerator/update-packet/context.ts`
- `src/lib/tenant/data.ts`
- `src/lib/accelerator/*workspace*.ts`
- `src/app/api/accelerator/discord-agent/portals*.ts`
- `src/app/api/accelerator/gated-mutations/route.ts`
- `src/app/api/accelerator/intake-reviews/[portalId]/route.ts`

These files either call `loadPortalStateForViewer(...)` directly or flow through
`readFounderPublishedRuntimeRecord(...)`, which is the compat wrapper that
normalizes `published_runtime_json` and `portal_state` before downstream use.

2. Documented privileged background/admin jobs

- `src/jobs/accelerator-analytics-health-refresh.ts`
- `src/lib/accelerator/background-jobs/founder-history-projections.ts`
- `src/lib/accelerator/data-quality/bfn-directory-data-quality-operations.ts`

These paths run behind service-role/admin boundaries, intentionally fetch the
raw engagement snapshot columns, and immediately project through
`loadPortalStateForViewer({ viewer: { actorClass: "operator_owner" } })`
before parsing or deriving aggregates.

3. Explicitly scoped founder-bank aggregate storage

- `src/lib/accelerator/records/services/shared.ts`

`current_json` and `gated_json` stay confined to the founder-bank service. The
service returns viewer-projected aggregate snapshots, not raw current rows, and
all route entry points use `getTenantCrudDb()` (service-role) rather than a
browser/session Supabase client.

4. Post-projection context references and write-only mirrors

- `src/lib/accelerator/founder-portal-session.ts`
- `src/lib/portal/accelerator-discord-callback.ts`
- `src/lib/accelerator/update-packet/state-helpers.ts`
- `src/lib/portal/mirror-portal-state-cache.ts`
- `src/lib/accelerator/portfolio/apply-atomic-accelerator-portal-mutation.ts`

These files operate on already-projected `context.portal.portal_state` values or
persist split portal-state writes. They are not raw public reads from the
database surface.
