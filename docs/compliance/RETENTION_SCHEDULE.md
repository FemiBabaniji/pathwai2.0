# Retention Schedule

## Scope

This is the v1 retention schedule for the data domains currently visible in the repository.

Important:

- This document describes the target policy, not a guarantee that every deletion path is already automated.
- If a legal hold, dispute, fraud review, tax requirement, or active incident applies, deletion pauses until the hold is released.
- Audit evidence should favor redaction and minimization wherever possible.

## Schedule

| Data type | Data class | Primary location | Retention period | Deletion trigger | Deletion method / expected state | Current state |
| --- | --- | --- | --- | --- | --- | --- |
| Identity and access records | confidential | Supabase Auth and Postgres | while account is active, plus 30 days after deactivation unless tied to billing, legal, or audit obligations | user account closed and no hold applies | deactivate account, revoke sessions, purge unneeded profile data, retain only required audit references | documented target |
| Tenant and workspace configuration | internal | Supabase Postgres | life of tenant plus 12 months after closure | tenant termination and no contract or legal hold | export if required, then soft-delete or purge tenant configuration records | documented target |
| Founder networking profiles | public to sensitive personal data | Supabase Postgres | while founder is active, plus 24 months after last meaningful activity unless deletion is requested earlier and no hold applies | founder leaves program, requests deletion, or tenant offboards | delete or anonymize restricted profile fields first, then remove remaining profile records on schedule | partially implemented through policy gating, deletion automation still needed |
| Client and engagement records | confidential | Supabase Postgres | active engagement plus 24 months after closure unless contract requires longer | engagement closed and retention window expires | archive if needed for delivery history, then purge workspace records | documented target |
| Uploaded files and generated artifacts | confidential | Supabase Storage | active engagement plus 24 months after closure unless legal or contractual retention applies | engagement closure and retention window expires | delete storage objects, remove signed URLs and metadata references | documented target |
| Email content, invites, and deliverability events | confidential | Supabase Postgres and Resend | 24 months from send or last delivery event | retention window expires | purge message metadata and bounce history not needed for audit or fraud controls | documented target |
| AI prompts, raw completions, and usage metadata | confidential or sensitive personal data | runtime plus selected persisted records | 12 months for raw request/response records unless promoted into canonical product records earlier | retention window expires | purge raw AI request/response records; canonical promoted fields follow parent record retention | documented target |
| Raw intake or webhook payloads | confidential or sensitive personal data | vendor system plus app logs and normalized storage | 30 days for raw payloads, then delete if normalized data has been stored successfully | successful normalization and retention window expires | delete raw payload bodies, keep normalized records only | documented target |
| Billing and subscription records | confidential | Stripe plus Supabase mirrors | 7 years after end of customer relationship or fiscal retention window | statutory retention window expires | remove mirrored local billing records when allowed; rely on Stripe records per contract and finance requirements | partially implemented, finance/legal confirmation needed |
| Audit logs and approval history | internal to confidential | Supabase Postgres plus immutable archive storage | 7 years minimum | retention window expires and no investigation hold applies | archive to immutable store, then purge expired hot data if archive is verified | partially implemented, archive job exists with 7-year target |
| Security and operational telemetry | internal | Sentry, Cloudflare, Vercel, Supabase logs | 12 months unless a shorter vendor limit applies or an incident hold extends it | retention window expires | age out in vendor platform or export and delete | documented target, vendor settings must be confirmed |
| Backup copies and PITR snapshots | confidential | Supabase managed backups and any approved external backup target | rolling provider window with PITR enabled for production; quarterly restore evidence kept 2 years | provider retention window expires | expire automatically per provider settings; retain drill evidence separately | partially implemented, see backup expectations and DR runbook |

## Deletion Principles

- Delete the most sensitive fields first when partial deletion is possible.
- Prefer anonymization when a narrow audit reference must remain but the business purpose for the personal data has ended.
- When raw and normalized versions of the same data exist, delete the raw copy first.
- Evidence of deletion should be logged in the audit evidence register when the deletion is material or customer-driven.
