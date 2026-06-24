# BFN UofT Launch Runbook

Status: Production hardening and release verification for the BFN/UofT accelerator tenant  
Last Updated: 2026-05-04

## Goal

Run BFN as an explicit accelerator product preset with:

- preset `bfn_networking`
- shell preset `bfn_networking_shell`
- public route style `default_host`
- directory access policy `member_or_portal_holder`

The public intake and directory must resolve from the tenant hostname, unknown intake requests must fail closed, and release sign-off must include the seeded founder journey plus background-job scheduler verification.

## Preconditions

- Platform admin access is available.
- The target operator user already exists in Auth.
- Supabase service-role credentials are available for scripted verification.
- Database migrations through `134_bfn_accelerator_runtime_hardening.sql` are applied.
- A tenant domain exists for the BFN validation host.

## Tenant Configuration

1. Confirm the tenant exists with:
   - name `BFN Incubator UofT`
   - slug `bfn-uoft`
   - vertical `accelerator`
2. Confirm the primary hostname resolves to the BFN tenant.
3. Confirm both `tenants.metadata.accelerator.product` and `tenants.settings.accelerator.product` resolve to:
   - `presetKey = "bfn_networking"`
   - `overrides.shellPresetKey = "bfn_networking_shell"`
   - `overrides.publicRouteStyle = "default_host"`
   - `overrides.directoryAccessPolicy = "member_or_portal_holder"`
   - `overrides.brandName = "BFN Incubator UofT"`
4. Confirm the tenant has:
   - a published `startup_portfolio` template
   - the seeded `portfolio` fleet
   - at least one valid tenant reviewer or primary user

## Host Routing Checks

Verify these routes on the real BFN host:

1. `GET /founder-intake`
   - renders the founder intake page
   - does not redirect to a hospitality or generic workspace
2. `POST /api/intake/founder`
   - resolves the tenant from hostname when no `tenantSlug` is supplied
   - returns `404 tenant_not_found` for an unknown host or unresolved slug
3. `GET /directory`
   - allows a signed-in tenant member
   - allows a valid founder portal holder with `portal` plus `token` or `invite`
4. `GET /dashboard`
   - is reachable on the tenant host
   - redirects into the tenant-scoped accelerator workspace

## Founder Journey Release Gate

Required env for the seeded browser gate:

- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `PLAYWRIGHT_BASE_URL`
- optional `ACCELERATOR_RELEASE_TENANT_ORIGIN`
- optional `ACCELERATOR_RELEASE_TENANT_HOST` or `ACCELERATOR_RELEASE_TENANT_HOSTNAME`
- optional `ACCELERATOR_RELEASE_TENANT_SLUG` when deriving a local or subdomain origin

Run before sign-off:

```bash
npm run typecheck
npx vitest run \
  tests/unit/accelerator-productization.test.ts \
  tests/unit/accelerator-published-snapshot.test.ts \
  tests/unit/accelerator-directory-access.test.ts \
  tests/api/founder-intake.route.test.ts \
  tests/api/accelerator-network-directory-infer.route.test.ts \
  tests/api/founder-journey-smoke.test.ts
npm run test:e2e:accelerator-release
```

The Playwright release gate must cover:

1. public founder intake
2. portal creation response
3. published founder portal render
4. founder edit affordance on the live portal
5. directory access through founder portal credentials
6. operator preview and founder-preview toggle

## Operational Cutover

Keep both schedulers active during rollout:

1. Confirm the DB cron migration is applied.
2. Run the DB cron configuration step if needed:

```bash
npm run cron:configure:db
```

3. Keep the hosting-layer scheduler active for the first rollout window.
4. Verify queue health:
   - background jobs are being claimed
   - duplicate-safe jobs remain idempotent
   - accelerator tenant index refreshes complete successfully
   - analytics health refresh jobs complete successfully
5. After one healthy rollout window, remove the hosting-layer scheduler and keep DB cron as the single scheduler of record.

## Release Checklist

- Tenant hostname resolves to the intended BFN tenant.
- BFN product config is explicit and matches the values above.
- Unknown public intake requests fail closed with `404 tenant_not_found`.
- `GET /founder-intake` and `GET /directory` work on the tenant host.
- A seeded founder intake creates a published portal with explicit `template.productConfig`.
- Legacy BFN snapshots without embedded product config still render the BFN shell.
- `npm run test:e2e:accelerator-release` passes.
- DB cron is healthy and the hosting-layer scheduler has been removed after verification.

## Rollback Notes

- If host routing fails, do not reintroduce a default tenant fallback. Fix the tenant domain or product config instead.
- If public founder portals render with the wrong shell, inspect the published snapshot for missing `template.productConfig` and republish after fixing tenant config.
- If the DB cron rollout misbehaves, leave hosting-layer cron in place while queue health is investigated, then retry the cutover once duplicate-safe behavior is confirmed.
