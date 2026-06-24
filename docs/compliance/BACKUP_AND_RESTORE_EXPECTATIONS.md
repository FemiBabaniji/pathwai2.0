# Backup And Restore Expectations

## Purpose

This document defines the expected ownership, cadence, and restore targets for the main CoArray data systems.

It should be read together with:

- [../runbooks/DISASTER_RECOVERY.md](../runbooks/DISASTER_RECOVERY.md)
- [../runbooks/INCIDENT_RESPONSE.md](../runbooks/INCIDENT_RESPONSE.md)

## Targets

- `RTO`: 4 hours from disaster declaration to read-only restore
- `RPO`: 1 hour for the primary database
- `Restore drill cadence`: at least quarterly

These targets mirror the existing disaster recovery runbook and should be revised only when the runbook is revised.

## Ownership And Frequency

| Asset | System of record | Owner | Backup / recovery expectation | Restore expectation | Current state |
| --- | --- | --- | --- | --- | --- |
| Primary relational data | Supabase Postgres | Femi Babaniji | production must have provider backups enabled and PITR enabled where available | quarterly restore drill plus post-migration verification for breaking schema changes | documented in DR runbook |
| Authentication and tenant membership data | Supabase Auth plus Postgres | Femi Babaniji | covered by database backup and PITR strategy | validate login, tenant membership, and access-control behavior during restore drill | documented target |
| Uploaded files | Supabase Storage | Femi Babaniji | bucket backup or mirror strategy must exist for production data | sample file restore should be part of quarterly drill | known gap called out in DR runbook |
| Audit archive data | immutable archive target such as approved S3 bucket | Femi Babaniji | archive job runs with 7-year retention target and object lock policy | verify archived evidence can be read and matched to hot records | partially implemented |
| Billing state | Stripe plus Supabase mirrors | Michael Pereira and Femi Babaniji | Stripe remains source of truth; mirrored data should be rebuildable from provider events or exports | confirm a subscription can be reconciled after restore | documented target |
| Email event history | Resend plus Supabase mirrors | Michael Pereira and Femi Babaniji | retain provider-side and mirrored event history long enough to investigate delivery issues | confirm at least one delivery event can be reconciled after restore | documented target |
| Deployment and app code | Git repository and deployment platform | Femi Babaniji | source-controlled application code plus deployment history retained in Git and hosting platform | redeploy latest known-good commit during incident if needed | in place |
| Secrets and environment configuration | Vercel, Supabase, Cloudflare, optional vendors | Femi Babaniji | maintain a secure inventory of production secrets and rotation owners outside the public repo | recover service access without depending on a single person | documented target, inventory still needed |

## Minimum Restore Checks

Every quarterly restore drill should verify at least:

- core schema restored successfully
- tenant login works
- at least one portal or founder profile loads
- at least one upload reference is still valid or its recovery gap is documented
- billing mirror data still reconciles to Stripe
- recent audit events are present and chain verification still works

## Known Gaps

- Supabase Storage object recovery needs a production-grade mirror or backup strategy.
- Secret inventory and break-glass access should be documented in a separate secure location.
- Vendor-side retention settings for Cloudflare, Sentry, Resend, and Stripe still need to be confirmed during the next ops review.
