# DDoS / WAF Runbook

**Owner:** Femi Babaniji with Michael Pereira as business escalation owner

## Scope

This runbook covers public CoArray traffic protected by Cloudflare before it reaches Vercel:

- `/portal/*`
- `/portal/owner/*`
- `/t/portal/*`
- `/auth/login`
- `/intake/owner`
- `/api/portal/*`
- `/api/intake/owner`
- `/api/intake/tally`
- `/api/webhooks/*`

## Who Pages Who

- Primary: Femi Babaniji
- Secondary: Michael Pereira for customer-impact coordination and business escalation
- Escalate immediately if:
  - attack traffic is causing customer-visible errors
  - Cloudflare rules are disabled or bypassed
  - direct-to-origin traffic is reaching Vercel without `x-coarray-edge-auth`

## First 15 Minutes

1. Confirm Cloudflare is proxying the affected hostname.
2. Check whether blocked requests carry `x-coarray-edge-block`.
3. If direct-to-origin traffic is landing, validate:
   - Cloudflare request-transform rule is still injecting the trust header
   - app env `CF_EDGE_TRUST_HEADER_VALUE` still matches Cloudflare
4. Review Cloudflare firewall analytics for the top offending IPs, ASNs, countries, and URIs.
5. Verify legitimate synthetic checks still pass through Cloudflare on:
   - `/portal/<known-slug>`
   - `/auth/login`
   - `/intake/owner`
   - `/api/portal/<known-slug>`

## Mitigations

- Layer 1: keep custom WAF rules in block mode for obvious SQLi, XSS, and path traversal probes.
- Layer 2: increase Cloudflare rate-limit aggressiveness on `/api/webhooks/*` if floods are infrastructure-only and not vendor-originated.
- Layer 3: raise bot challenge sensitivity on `/portal/*`, `/auth/login`, and `/intake/owner` if scraping is the main issue.
- Layer 4: temporarily country-block or ASN-block only when a clear attack concentration exists and legitimate traffic impact is understood.

## Validation

- Through Cloudflare: protected routes return normal 2xx/3xx responses for synthetic monitors.
- Direct to origin: protected routes return `403` and `x-coarray-edge-block: edge-trust`.
- Exploit probes: protected routes return `403` and `x-coarray-edge-block: waf`.

## Rollback Rules

- Do not disable the origin trust check in the app to restore traffic; fix the Cloudflare header injection instead.
- Do not turn off all bot challenges globally; narrow exceptions to specific paths or verified bots.
- If a rule is causing false positives, move from `block` to `managed_challenge` only for the affected path while keeping the broader origin trust gate in place.
