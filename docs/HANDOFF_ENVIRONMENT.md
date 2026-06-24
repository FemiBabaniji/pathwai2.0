# Handoff Environment

This guide explains the environment modes a next developer should use.

## Node

Use Node 22:

```bash
nvm use
node --version
```

The project may install on older Node 20 versions, but several dependencies require Node `>=20.19.0`. Node 22 is the handoff default.

## Minimal Local Mode

Use this for structural verification and basic app startup:

```text
NEXT_PUBLIC_APP_URL=http://localhost:3000
USE_SUPABASE=false
BFN_DEMO_ADMIN_DEV_BYPASS=true
BFN_DEMO_ADMIN_TENANT_SLUG=bfn-uoft
```

Commands:

```bash
npm ci
npm run handoff:verify
npm run dev
```

## Temporal Mode

Use this to verify workflow plumbing:

```text
TEMPORAL_ADDRESS=localhost:7233
TEMPORAL_NAMESPACE=default
TEMPORAL_TASK_QUEUE=accelerator-primitives
TEMPORAL_WORKER_IDENTITY=accelerator-temporal-worker-local
ACCELERATOR_PORTAL_APP_OBJECT_STORE_DIR=.data/accelerator-portal-app-artifacts
```

Commands:

```bash
docker compose up --build
docker compose --profile workers up --build temporal-worker
```

Open Temporal UI at `http://localhost:8233`.

## Supabase Mode

Use this for real tenant data, BFN directory data, solution persistence, primitive runs, and signed publish:

```text
USE_SUPABASE=true
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
```

Before testing publish or directory flows, apply migrations and seed/configure the relevant tenant.

## Signed Publish Mode

Signed publish requires:

- Supabase mode
- Temporal mode
- platform admin database identity
- publish intent secret expected by the client portal publish-intent module
- portal bound to the solution draft
- connector bindings ready or intentionally disabled

The publish API rejects old boolean confirmation and requires signed evidence plus confirmation phrase.

## Optional Provider Mode

Only configure these when testing the related surface:

- `OPENAI_API_KEY`
- `ANTHROPIC_API_KEY`
- `COMPOSIO_API_KEY`
- `DISCORD_*`
- `AIRTABLE_*`
- `RESEND_API_KEY`
- `ACCELERATOR_MCP_SCOPE_AUTH_SECRET`

Provider-backed features should fail with explicit configuration errors when keys are absent.
