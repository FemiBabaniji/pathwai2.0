# CoArray

CoArray is a private product preview for consulting teams that want live engagement visibility.

## Development

Install dependencies and start the Turbopack dev server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

## Docker

Local Docker development uses `compose.yml` and runs the Next.js dev server inside a container with live file watching enabled.

1. Copy the example env file:

```bash
cp .env.example .env
```

2. Start the app:

```bash
docker compose up --build
```

3. Open [http://localhost:3000](http://localhost:3000).

Useful commands:

```bash
docker compose down
docker compose logs -f app
docker compose exec app sh
```

The compose setup bind-mounts the repo into the container and keeps `node_modules` in a Docker volume so host and container dependencies do not conflict.

For a production-style local image:

```bash
docker build --target runner -t coarray:local .
docker run --rm -p 3000:3000 --env-file .env coarray:local
```

## Scripts

- `npm run dev` starts Next.js in development mode with Turbopack.
- `npm run dev:turbo` starts the same Turbopack dev server explicitly.
- `npm run dev:webpack` starts the webpack dev server as a fallback.
- `npm run build` builds the production bundle.
- `npm run start` runs the production server.
- `npm run lint` runs ESLint.
- `npm run test` runs the Vitest suite.
- `npm run jobs:process` runs the background job processor locally against your configured Supabase project.
- `npm run cron:configure:db` configures the database-native `/api/cron/process-jobs` scheduler. See [docs/PROCESS_JOBS_DB_CRON_SETUP.md](/Users/femiade/CoArray/docs/PROCESS_JOBS_DB_CRON_SETUP.md).
- `npm run simulate:bfn-tenant-intake-webhook` posts a local Airtable tenant intake webhook. See [docs/BFN_AIRTABLE_TENANT_INTAKE.md](/Users/femiade/CoArray/docs/BFN_AIRTABLE_TENANT_INTAKE.md).
