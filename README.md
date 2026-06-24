# Pathwai Handoff

Pathwai Handoff is a standalone project snapshot for continuing the accelerator/BFN product work without needing the original CoArray workspace. It contains the Superadmin solution builder, Temporal-backed portal-app provisioning, primitive runtime surfaces, BFN directory experience, Supabase migrations, and a focused test suite for the accelerator platform.

## What This Repo Can Demo

- Superadmin solution creation at `/admin/accelerator/solutions`
- Superadmin primitive inspection and execution surfaces at `/admin/accelerator/primitives`
- BFN tenant workspace and directory routes such as `/bfn-uoft/directory`
- Temporal-backed publish flow for generated portal/network apps
- BFN demo founder seed data and directory quality tooling
- Local Docker composition for Next.js, Temporal, Temporal UI, and the accelerator Temporal worker

## First Run

```bash
npm ci
cp .env.example .env.local
npm run handoff:verify
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The default `.env.example` keeps `USE_SUPABASE=false`, which is enough for static/runtime import checks and many UI surfaces. Database-backed publish, tenant, and directory flows require Supabase credentials and migrations.

## Temporal Local Runtime

Start the app and Temporal services:

```bash
docker compose up --build
```

Start the Temporal worker profile:

```bash
docker compose --profile workers up --build temporal-worker
```

Useful URLs:

- App: [http://localhost:3000](http://localhost:3000)
- Temporal UI: [http://localhost:8233](http://localhost:8233)

The worker uses `TEMPORAL_TASK_QUEUE=accelerator-primitives` and stores generated portal-app artifacts in `ACCELERATOR_PORTAL_APP_OBJECT_STORE_DIR`.

## Validation

Run the handoff structural verifier first:

```bash
npm run handoff:verify
```

Then run the normal quality gates:

```bash
npm run typecheck
npm run lint
npm run test:accelerator:platform
npm run test:temporal:worker
```

At the current handoff point, `npm run handoff:verify` is expected to pass. Full typecheck/lint/test gates are tracked as promotion gates in [docs/KNOWN_LIMITATIONS.md](./docs/KNOWN_LIMITATIONS.md) until the extracted snapshot errors are cleaned up.

For a full local app smoke, use:

```bash
npm run smoke:local-dev
```

## Important Files

- [HANDOFF.md](./HANDOFF.md): first document for the next developer
- [ARCHITECTURE.md](./ARCHITECTURE.md): system map for the handoff scope
- [docs/HANDOFF_DEMO_SCRIPT.md](./docs/HANDOFF_DEMO_SCRIPT.md): demo walkthrough
- [docs/NEXT_DEVELOPER_MAP.md](./docs/NEXT_DEVELOPER_MAP.md): file ownership and where to start
- [docs/KNOWN_LIMITATIONS.md](./docs/KNOWN_LIMITATIONS.md): current gaps and dependencies
- [compose.yml](./compose.yml): local app plus Temporal services

## GitHub Repository

Standalone repo: [FemiBabaniji/pathwai-handoff](https://github.com/FemiBabaniji/pathwai-handoff)

This repo intentionally excludes generated Python dependency folders and large temporary immigration form artifacts from the original snapshot. Those are not required for the Pathwai accelerator/BFN handoff path.
