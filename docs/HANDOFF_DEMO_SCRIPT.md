# Handoff Demo Script

Use this script to prove the handoff path to a new developer.

## 1. Verify The Repo

```bash
npm ci
npm run handoff:verify
npm run typecheck
npm run lint
```

## 2. Start Runtime

```bash
cp .env.example .env.local
docker compose up --build
docker compose --profile workers up --build temporal-worker
```

Open:

- App: `http://localhost:3000`
- Temporal UI: `http://localhost:8233`

## 3. Confirm Superadmin Surfaces

Open:

- `/admin/accelerator/solutions`
- `/admin/accelerator/primitives`

Expected:

- Solutions page loads a tenant-scoped workspace shell.
- Primitive page shows module/run/runtime sections.
- If Supabase is not configured, the UI should fail with a configuration/auth message rather than a blank page.

## 4. Create Or Inspect A Solution Draft

From `/admin/accelerator/solutions`:

1. Choose/create a tenant.
2. Create a solution draft.
3. Open the solution design workspace.
4. Confirm widget/source/contract/release stages are reachable.

Important source files:

- `src/components/dashboard/accelerator/solutions-builder/SuperAdminSolutionsDashboard.tsx`
- `src/app/api/admin/accelerator/solutions/route.ts`
- `src/lib/accelerator/solutions/client-portal-service.ts`

## 5. Prepare Release

In the release review workspace:

1. Create or bind a tenant portal.
2. Prepare signed publish intent.
3. Enter the required confirmation phrase.
4. Publish release.

Expected:

- Publish calls `/api/admin/accelerator/solutions/[solutionSlug]/publish`.
- The API verifies signed intent evidence.
- The API starts Temporal-backed provisioning.
- The response includes release, portal instance, generated app URL, artifact, member access, and sync output summaries when configured.

## 6. Confirm Temporal

In Temporal UI:

1. Open namespace `default`.
2. Filter by task queue `accelerator-primitives`.
3. Confirm the portal-app provisioning workflow ran or failed with a clear external dependency/configuration error.

Important source files:

- `scripts/start-accelerator-temporal-worker.ts`
- `src/lib/accelerator/orchestration/temporal/worker.ts`
- `src/lib/accelerator/orchestration/temporal/workflows.ts`
- `src/lib/accelerator/orchestration/temporal/portal-app-workflow-model.ts`

## 7. Confirm BFN Directory

Open:

- `/bfn-uoft/directory`
- `/bfn-uoft/dashboard/campaigns`
- `/bfn-uoft/dashboard/results`

Expected:

- With demo/dev access, BFN routes render.
- With auth required, routes redirect to login with a correct `next` path.

## 8. Record Result

Update `docs/KNOWN_LIMITATIONS.md` after each demo run:

- Date
- Commit SHA
- Commands run
- Pass/fail status
- Any env/service blocker
