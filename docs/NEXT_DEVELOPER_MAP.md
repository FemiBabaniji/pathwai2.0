# Next Developer Map

This repo is broad. For Pathwai handoff work, treat the following as the working map.

## Start Here

- `README.md`
- `HANDOFF.md`
- `ARCHITECTURE.md`
- `docs/HANDOFF_DEMO_SCRIPT.md`
- `.env.example`
- `compose.yml`

## Product Scope To Focus On

Accelerator/BFN:

- `src/app/admin/accelerator`
- `src/app/api/admin/accelerator`
- `src/app/api/accelerator`
- `src/app/[tenantSlug]/directory`
- `src/app/[tenantSlug]/dashboard/(accelerator-workspace)`
- `src/components/dashboard/accelerator`
- `src/components/accelerator`
- `src/lib/accelerator`
- `scripts/seed-bfn-*`
- `scripts/start-accelerator-temporal-worker.ts`

## Product Scope To Avoid Unless Needed

These areas are real but not the primary handoff target:

- `src/lib/immigration`
- `src/components/immigration`
- `src/components/portal/immigration`
- `src/lib/pms`
- older hospitality room/workspace flows
- browser extension code

## Highest-Value Refactors

1. Extract a controller hook from `SolutionReleaseReviewWorkspace.tsx`.
2. Extract mutation clients from superadmin solution components.
3. Add tests around signed intent blocking and publish button states.
4. Reduce the largest accelerator files before adding new behavior.
5. Add more focused docs around Supabase seed/migration setup.

## Quality Gates

Use this order:

```bash
npm run handoff:verify
npm run typecheck
npm run lint
npm run test:accelerator:platform
npm run test:temporal:worker
```

`npm run handoff:verify` is the current green structural gate. The full static/test gates are promotion gates and currently need cleanup after the standalone extraction. Only run the full `npm run test` once dependencies and env are stable; it covers many product families beyond the handoff target.

## Common Failure Modes

- Missing `node_modules`: run `npm ci`.
- Unsupported engine warnings: use Node 22, or at least Node `>=20.19.0`.
- Supabase not configured: use `USE_SUPABASE=false` for limited local mode, or provide Supabase env values for real tenant flows.
- Temporal publish fails immediately: confirm `docker compose up` and worker profile are running.
- Signed publish rejected: confirm platform admin identity and publish intent secret.
- GitHub workflow push rejected: use SSH or a token with workflow scope.
