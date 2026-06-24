# Pathwai Handoff

This is the first document a next developer should read.

## Purpose

`pathwai-handoff` is a standalone continuation package for the accelerator/BFN work. It is meant to prove and extend:

- Superadmin solution creation
- Signed release review and publish intent
- Temporal-backed portal/network app provisioning
- Primitive runtime inspection and execution
- BFN directory and founder/member workspace flows

It is not a fresh greenfield app. It is a production-adjacent product snapshot with real migrations, tests, and runtime scaffolding.

## Current Readiness

The core paths exist and are wired, but the repo still needs hardening before external production ownership:

- Local setup must be validated with installed dependencies.
- GitHub Actions have been restored in this standalone repo but should be watched on the first push.
- Database-backed flows require Supabase credentials and migrations.
- Signed publish requires a real platform admin user and publish intent secret.
- Temporal provisioning requires Temporal server plus the accelerator worker.

## First-Day Checklist

1. Install dependencies:

   ```bash
   npm ci
   ```

2. Copy env:

   ```bash
   cp .env.example .env.local
   ```

3. Run structural verification:

   ```bash
   npm run handoff:verify
   npm run handoff:typecheck
   npm run handoff:lint
   npm run handoff:smoke
   ```

4. Run static gates and record results:

   ```bash
   npm run typecheck
   npm run lint
   ```

5. Run focused platform tests:

   ```bash
   npm run test:accelerator:platform
   npm run test:temporal:worker
   ```

6. Start local runtime:

   ```bash
   docker compose up --build
   docker compose --profile workers up --build temporal-worker
   ```

7. Open:

   - App: `http://localhost:3000`
   - Temporal UI: `http://localhost:8233`
   - Superadmin solutions: `/admin/accelerator/solutions`
   - Superadmin primitives: `/admin/accelerator/primitives`
   - BFN directory: `/bfn-uoft/directory`

## Environment Groups

Minimal local shell:

- `NEXT_PUBLIC_APP_URL`
- `USE_SUPABASE=false`
- `TEMPORAL_ADDRESS`
- `TEMPORAL_NAMESPACE`
- `TEMPORAL_TASK_QUEUE`
- `ACCELERATOR_PORTAL_APP_OBJECT_STORE_DIR`
- `BFN_DEMO_ADMIN_DEV_BYPASS=true`

Database-backed accelerator flows:

- `USE_SUPABASE=true`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

Signed production publish:

- Supabase variables above
- platform admin identity in the database
- `ACCELERATOR_CLIENT_PORTAL_PUBLISH_INTENT_SECRET` if required by the publish-intent module
- Temporal server and worker

AI and integration-assisted features:

- `OPENAI_API_KEY`
- `ANTHROPIC_API_KEY`
- `COMPOSIO_API_KEY`
- Discord, Airtable, Resend, and other provider keys as needed

## High-Value Routes

- `/admin/accelerator/solutions`: create and manage solution drafts.
- `/admin/accelerator/solutions/[solutionSlug]`: edit design, contracts, release review.
- `/admin/accelerator/primitives`: inspect primitive modules and runtime connections.
- `/bfn-uoft/directory`: BFN directory entry point.
- `/bfn-uoft/dashboard/*`: tenant workspace surfaces.
- `/api/admin/accelerator/solutions/*`: superadmin solution APIs.

## Handoff Warnings

- The repository still contains non-Pathwai product families, including hospitality and immigration. Do not refactor those during accelerator/BFN work unless a dependency forces it.
- Several files exceed comfortable ownership size. Prefer extracting controllers/models around the accelerator surfaces before adding more behavior.
- Generated temp dependency folders from the source snapshot were intentionally excluded from the standalone repo.
- GitHub workflow files are included now; if pushes fail with workflow-scope errors, use SSH or a token with workflow permissions.
- Full-repo `npm run typecheck` is currently not green after extraction. Treat this as a promotion blocker, not as a blocker to understanding the handoff scope. The first cleanup tranche should either fix the extracted snapshot errors or narrow legacy tests/configuration so the handoff target has a meaningful green gate.
- `npm audit --audit-level=high` is green after package-lock remediation. Plain `npm audit` still reports low/moderate advisories, including a `next`/`postcss` path whose npm-suggested fix is breaking.

## Definition Of Done For 9/10 Handoff

- README, `HANDOFF.md`, and architecture docs stay current.
- `npm run handoff:verify` passes.
- `npm run handoff:typecheck` passes.
- `npm run handoff:lint` passes.
- `npm run handoff:smoke` passes.
- `npm run typecheck` passes.
- `npm run lint` passes.
- `npm run test:accelerator:platform` passes.
- `npm run test:temporal:worker` passes or has a documented external dependency blocker.
- Docker app, Temporal UI, and Temporal worker can start from the documented commands.
- A next developer can reproduce the demo flow in `docs/HANDOFF_DEMO_SCRIPT.md`.
