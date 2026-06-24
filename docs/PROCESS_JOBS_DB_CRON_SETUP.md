# Process Jobs DB Cron

This repo now includes a database-native cron path for `/api/cron/process-jobs`.

## What it does

- stores the cron target configuration in a private `internal` schema
- schedules a `pg_cron` job named `coarray-process-jobs`
- invokes the app route through `pg_net`
- keeps the queue sweep cadence in the database instead of only in `vercel.json`

The database helpers are created in [supabase/migrations/132_process_jobs_db_cron.sql](/Users/femiade/CoArray/supabase/migrations/132_process_jobs_db_cron.sql).

Apply that migration before using the helper script.

## Configure it

Set these env vars locally if you want to use the helper script:

```bash
DB_CRON_TARGET_URL=https://your-app.example.com
DB_CRON_SCHEDULE='* * * * *'
DB_CRON_MAX_JOBS=20
DB_CRON_TIMEOUT_MS=10000
DB_CRON_ENABLED=true
CRON_SECRET=your-bearer-secret-if-the-route-requires-one
```

Then run:

```bash
npm run cron:configure:db
```

To inspect the saved DB status:

```bash
npm run cron:configure:db -- --status
```

## Important caveat

Hosted databases cannot reach `localhost`, `127.0.0.1`, `lvh.me`, or `*.lvh.me` on your laptop.

That means:

- remote Supabase DB + local Next dev server: use a public tunnel or a deployed app URL
- local Supabase DB + local Next dev server: local targets are fine

The helper script refuses to point a hosted database at a local-only URL unless you explicitly set `DB_CRON_ALLOW_LOCAL_TARGET=true`.

## Local development alternative

If your app is local and your database is remote, use the local runner instead of DB cron:

```bash
npm run jobs:process
```

Useful flags:

```bash
npm run jobs:process -- --max-jobs=5
npm run jobs:process -- --worker-id=my-local-run
npm run jobs:process -- --no-seed-crons
npm run jobs:process -- --no-release-stale
```

## Current rollout note

This change is additive. The existing `vercel.json` cron entry for `/api/cron/process-jobs` is still present so current deployments do not lose queue processing before the DB cron is configured.

After you confirm the DB cron is healthy, you can remove the hosting-layer cron if you want a single scheduler of record.
