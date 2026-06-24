# Evidence Register

This is the starter ledger for compliance evidence.

Update it whenever a new review, sign-off, or incident artifact is created.

| Evidence ID | Period | Control area | Owner | Location | Status | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| EVID-2026-Q2-ACCESS-01 | 2026-Q2 | quarterly access review | Femi Babaniji | `docs/compliance/evidence/2026-Q2/access-review-2026-04-30.md` | available | live Supabase application-access review completed; external vendor-console follow-up still required |
| EVID-2026-Q2-POLICY-01 | 2026-Q2 | trust and permissions policy sign-off | Femi Babaniji | `docs/TRUST_PERMISSIONS_AND_POLICY.md` | available | implementation-backed policy source |
| EVID-2026-Q2-DR-01 | 2026-Q2 | disaster recovery drill | Femi Babaniji | `docs/runbooks/DISASTER_RECOVERY.md` | available | last tested date recorded in runbook as 2026-04-27 |
| EVID-2026-Q2-AUDIT-01 | 2026-Q2 | audit retention and archive control | Femi Babaniji | `src/jobs/audit-archive.ts` and `infrastructure/s3/object-lock-policy.json` | available | 7-year archive target and immutable object policy |
| EVID-2026-Q2-IR-01 | 2026-Q2 | incident response process | Femi Babaniji | `docs/runbooks/INCIDENT_RESPONSE.md` | available | v1 incident response workflow |
