# Disaster Recovery Runbook

**Last tested:** 2026-04-27 (initial — see test cadence below)
**Owner:** Femi Babaniji with Michael Pereira as business escalation owner
**RTO target:** 4 hours from declaration to read-only restore
**RPO target:** 1 hour (Supabase point-in-time recovery window)

This runbook is the production playbook for restoring CoArray from a Supabase database loss. It is paired with `scripts/dr/verify-restore.ts`, which is run after every restore to prove the schema and critical tables came back intact.

## When to invoke

Trigger this runbook when **any** of the following is true:

1. Supabase Postgres is unrecoverable on the primary project (region outage, accidental drop, ransomware).
2. Schema-level corruption is detected (missing tables, dropped columns, broken constraints) and rollback to the last good migration is faster than forward-fix.
3. A privacy incident requires a clean restore against a fresh project (e.g., evidence preservation hold).

## Pre-flight (do this once per quarter, even if no incident)

- [ ] Confirm Supabase project has **point-in-time recovery (PITR)** enabled. PITR is paid-tier; default backups are 7d daily, PITR adds minute-level granularity.
- [ ] Confirm at least one team member has access to the Supabase dashboard with `Owner` role for the primary project.
- [ ] Confirm `supabase` CLI version pinned to **2.90.0** (matches CI; see [`.github/workflows/migration-dry-run.yml`](../../.github/workflows/migration-dry-run.yml)).
- [ ] Run [`scripts/dr/verify-restore.ts`](../../scripts/dr/verify-restore.ts) against the local migration set and confirm the schema digest is documented in this runbook (see "Schema digest" below).

## Restore procedure

### 0. Declare incident

- Page Femi Babaniji first; if the shared `oncall@coarray` alias is active, use it as the notification path as well. Start an incident channel.
- Capture incident ID, time of detection, blast radius.
- Communicate to tenants via the status page (TODO: PR 45 covers this) or a fallback static page.

### 1. Assess

```bash
supabase projects list                                       # confirm project still exists
supabase db dump --schema=public --linked --dry-run > /dev/null  # can we read the schema?
```

If the project is reachable but corrupt: PITR rewind is fastest (Step 2A).
If the project is gone: provision a new project and replay (Step 2B).

### 2A. PITR rewind (5–30 minutes)

1. Open Supabase dashboard → Settings → Database → Backups → "Point in time".
2. Pick a timestamp **before** the corruption event (cross-reference with audit logs and `git log` on `main` for the last known good schema migration).
3. Confirm rewind. Supabase rewrites the database to that point.
4. Run `scripts/dr/verify-restore.ts --target=production-rewound` to confirm schema integrity. Compare digest to "Schema digest" below.
5. Re-issue any in-flight customer requests via the queue replay (`scripts/queue/replay-since.ts <timestamp>`).

### 2B. Cold restore to a new project (1.5–4 hours)

1. Create a new Supabase project in the same region as the original.
2. Set environment variables in Vercel pointing at the new project:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Apply the entire migration set:
   ```bash
   supabase link --project-ref <new-project-ref>
   supabase db push                  # applies supabase/migrations/*.sql in order
   ```
4. Restore data from the most recent backup:
   - For PITR: `supabase db remote dump --data-only` from the old project (if reachable) → `psql` into new.
   - For daily backup: download the latest backup file from Supabase dashboard → restore via `pg_restore`.
5. Re-issue object storage:
   - Buckets are recreated by migrations (e.g., `027_engagement_files_bucket.sql`).
   - Object data is **not** automatically restored; if storage is critical for the customer, separately export Supabase storage via `supabase storage cp`.
6. Run `scripts/dr/verify-restore.ts --target=production-cold` and compare digest.
7. Update DNS / CNAME if the project URL changed.
8. Replay queue jobs since incident start.

### 3. Verify

- [ ] `scripts/dr/verify-restore.ts` exits 0 (digest matches).
- [ ] Smoke test: log in as a real tenant; load `/dashboard`; load `/portal/<known-engagement-slug>`. All three render.
- [ ] Spot-check three random tenants — counts of engagements, members, and recent audit events match pre-incident metrics.
- [ ] Stripe webhook → `tenant_subscriptions` row updated end-to-end (live test event from Stripe dashboard).
- [ ] Resend webhook → `email_events` row recorded (live ping from Resend dashboard).

### 4. Communicate

- Status page: incident closed.
- Affected tenants: post-mortem within 5 business days.
- Internal: incident write-up in `docs/incidents/YYYY-MM-DD-<slug>.md` (template TBD).

## Schema digest

After every successful restore (and after every migration merged to main), update this section:

| Date       | `git rev-parse HEAD` | Migration count | Schema digest (sha256 of `verify-restore.ts` output) |
|------------|----------------------|-----------------|------------------------------------------------------|
| 2026-04-27 | (run `scripts/dr/verify-restore.ts` after PR 18 merges) | 94 | (run script + paste here) |

The digest is the cryptographic proof that the restored schema matches the canonical migration set. Drift means the restore is incomplete or the restore source is contaminated.

## Test cadence

DR is not "done" until it has been **practiced**.

- **Quarterly drill** — first Monday of each quarter, Femi Babaniji practices Step 2B end-to-end against a staging-equivalent project. Time the run; update the RTO if it drifts > 30 minutes.
- **After every breaking schema change** — when a migration drops a table, removes a column, or rewrites a constraint, run `scripts/dr/verify-restore.ts` against the previous schema and document the divergence in the migration's PR description.
- **Before every Santiago / customer-acquisition milestone** — add a one-day buffer to the milestone for DR drill if the last drill is > 60 days old.

## Failure modes the runbook does not cover (yet)

These are knowingly out of scope for v1; treat them as a v2 backlog:

- Supabase **storage** ransomware — buckets are recreated, but object data needs an external mirror (S3 cross-region replication TBD).
- Stripe data divergence — Stripe is the source of truth for billing state; if our `tenant_subscriptions` is wiped, replay from Stripe webhooks.
- Search index loss — once PR 26 ships, search has to be reindexed; document the reindex command at that time.
- Multi-region failover — current architecture is single-region (Vercel + Supabase same region). True multi-region is a v2+ project.
