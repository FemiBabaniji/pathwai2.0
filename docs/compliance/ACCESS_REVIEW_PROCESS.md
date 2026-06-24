# Quarterly Access Review Process

## Goal

Review privileged access every quarter so that only the people who still need admin or operator permissions keep them.

## Cadence

- Run during the first business week of `January`, `April`, `July`, and `October`.
- Complete removals or downgrades within `5 business days` of the review.

## Scope

Review all of the following:

- application tenant roles with elevated access, especially `owner`, `admin`, and `editor`
- accelerator and operator workflow access
- support and platform-admin routes
- Supabase project access, including service-role handling and dashboard owners
- Vercel project admin access
- Cloudflare admin and WAF access
- Stripe admin and support access
- Resend admin and domain access
- Sentry admin access
- n8n, Tally, Composio, and Twilio admin access when those systems are enabled

## Roles

- `Review owner`: Femi Babaniji
- `System owner`: Femi Babaniji for platform systems; Michael Pereira for business-operated workflow systems
- `Approver`: Michael Pereira
- `Evidence owner`: Femi Babaniji

## Procedure

1. Export the current list of privileged users from each in-scope system.
2. Compare each person against the active team roster and their current job need.
3. Mark each access grant as `keep`, `downgrade`, or `remove`.
4. Revoke stale or excessive access within 5 business days.
5. Record the result in the audit evidence register.
6. Capture final approver sign-off.

## Minimum Evidence

Store the following for each quarterly cycle:

- review date
- reviewer and approver names
- systems reviewed
- exported user lists or screenshots
- list of changes made
- ticket or task ID for each removal or downgrade
- final sign-off note

## Review Checklist

| System | What to verify | Evidence |
| --- | --- | --- |
| Application roles | no former team members retain `owner`, `admin`, `editor`, support, or platform access | export or screenshot of role assignments |
| Supabase | only current engineering owners have project-level access | dashboard export or screenshot |
| Vercel | admin access is limited to active deploy owners | dashboard export or screenshot |
| Cloudflare | only current infra owners can modify WAF, DNS, or routing | dashboard export or screenshot |
| Stripe | only finance and delegated support admins can view or change subscriptions | dashboard export or screenshot |
| Resend | sending domains and API access limited to active operators | dashboard export or screenshot |
| Sentry | only current on-call or engineering leads have admin control | dashboard export or screenshot |
| Optional workflow tools | access only exists for tenants and workflows that still use them | dashboard export or screenshot |

## Output

Create one evidence entry per quarter in [evidence/EVIDENCE_REGISTER.md](./evidence/EVIDENCE_REGISTER.md) and store any sanitized exports in [evidence/](./evidence/README.md).
