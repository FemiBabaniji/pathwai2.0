# Quarterly Access Review

**Period:** 2026 Q2
**Review date:** 2026-04-30
**Status:** Completed for repo-accessible systems; external vendor-console review follow-up required
**Review owner:** Femi Babaniji
**Approver:** Michael Pereira

## Systems In Scope

- application tenant roles
- accelerator operator access
- Supabase
- Vercel
- Cloudflare
- Stripe
- Resend
- Sentry
- optional workflow vendors enabled in production

## Evidence Reviewed

- Live Supabase service-role review of:
  - `auth.users`
  - `platform_admins`
  - `tenants`
  - `tenant_members`
  - `tenant_invitations`
- Local credential inventory from `.env.local` to determine which external systems were reviewable from this workspace

## Summary

- `3` auth users exist in the current Supabase project.
- `1` platform admin exists.
- `4` tenant owner assignments exist across `4` active tenants.
- `3` elevated `tenant_members` rows exist, all with role `owner`.
- `0` `admin` memberships exist.
- `0` `editor` memberships exist.
- `0` pending elevated invitations exist for role `admin` or `editor`.
- No removals or downgrades were required based on repo-accessible evidence.

## Findings

### Platform Admin Access

| Access path | User | Last sign-in | Decision | Notes |
| --- | --- | --- | --- | --- |
| `platform_admins` | Femi Babaniji (`of********@gm***.com`) | 2026-04-29 | keep | Bootstrap platform admin. No additional platform admins found. |

### Tenant Owner Assignments

| Tenant | Vertical | Owner | Last sign-in | Decision | Notes |
| --- | --- | --- | --- | --- | --- |
| `bfn-uoft` | accelerator | Femi Babaniji (`of********@gm***.com`) | 2026-04-29 | keep | Active accelerator tenant owner. |
| `ofbabaniji-6316e9d2` | n/a | Femi Babaniji (`of********@gm***.com`) | 2026-04-29 | keep | Personal/default tenant owner. |
| `ofbabaniji-accelerator-demo` | accelerator | Femi Babaniji (`of********@gm***.com`) | 2026-04-29 | keep | Demo accelerator tenant owner. |
| `thehospitalitybrand` | hospitality | Femi Babaniji (`of********@gm***.com`) | 2026-04-29 | keep | Active hospitality tenant owner. |

### Elevated Tenant Memberships

| Tenant | Vertical | Role | User | Joined | Decision | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `bfn-uoft` | accelerator | owner | Femi Babaniji (`of********@gm***.com`) | 2026-04-29 | keep | Active accelerator operator ownership. |
| `ofbabaniji-6316e9d2` | n/a | owner | Femi Babaniji (`of********@gm***.com`) | 2026-04-16 | keep | Personal/default tenant ownership. |
| `ofbabaniji-accelerator-demo` | accelerator | owner | Femi Babaniji (`of********@gm***.com`) | 2026-04-29 | keep | Active demo accelerator ownership. |

### Pending Elevated Invitations

No pending invitations were found for elevated roles (`admin` or `editor`).

## Systems Not Fully Reviewable From This Workspace

The following systems still require manual dashboard or off-repo review because a privileged-user roster could not be verified from repo-local evidence:

| System | Review status | Why |
| --- | --- | --- |
| Supabase dashboard project owners | pending manual review | database service-role access does not expose dashboard-member roster |
| Vercel | pending manual review | no Vercel admin credential or roster export path present in repo |
| Cloudflare | pending manual review | no Cloudflare admin credential or roster export path present in repo |
| Stripe dashboard admins | pending manual review | Stripe secret key is present, but dashboard-user roster is not verified from repo-local evidence |
| Resend dashboard admins | pending manual review | API key is present, but dashboard-user roster is not verified from repo-local evidence |
| Sentry | pending manual review | no Sentry admin credential or roster export path present in repo |
| n8n | pending manual review | API key is present, but hosting model and admin roster still need manual confirmation |
| Tally | pending manual review | API key is present, but workspace-member roster is not verified from repo-local evidence |
| Composio | pending manual review | API key is present, but org-member roster is not verified from repo-local evidence |
| Twilio | not enabled from current local env | no Twilio admin credential present in `.env.local` for this review |

## Changes Made

- None.

## Removal Or Downgrade Tickets

- None required from repo-accessible evidence.

## Final Sign-Off Note

- Engineering review completed by Femi Babaniji on 2026-04-30.
- Michael Pereira approval is still needed after the external vendor-console review is completed.
