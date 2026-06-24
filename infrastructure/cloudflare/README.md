# Cloudflare Edge Protection Template

This folder captures the deploy-side half of PR 48:

- Cloudflare proxies public CoArray traffic before it reaches Vercel
- Cloudflare injects a shared origin-trust header that `src/middleware.ts` verifies
- Cloudflare blocks obvious exploit probes, rate-limits abusive clients, and challenges likely bots on public portal/login/intake routes

## Placeholders

Replace these values before applying anything:

- `ZONE_ID`
- `APP_HOSTNAME`
- `PORTAL_HOSTNAME`
- `TENANT_WILDCARD_HOSTNAME`
- `VERCEL_ORIGIN_HOSTNAME`
- `EDGE_TRUST_HEADER_VALUE`

`EDGE_TRUST_HEADER_VALUE` must also be set in the app as `CF_EDGE_TRUST_HEADER_VALUE`. The default header name expected by middleware is `x-coarray-edge-auth`; override with `CF_EDGE_TRUST_HEADER_NAME` only if Cloudflare uses a different name.

`src/middleware.ts` enforces the trust header automatically in production. For preview or staging smoke tests, set `CF_EDGE_TRUST_ENFORCED=true` to force the same check outside production.

## Files

- [origin-route.ruleset.json](/Users/femiade/CoArray/infrastructure/cloudflare/origin-route.ruleset.json): route protected public traffic to the Vercel origin.
- [request-transform.ruleset.json](/Users/femiade/CoArray/infrastructure/cloudflare/request-transform.ruleset.json): inject the shared trust header before Cloudflare forwards the request.
- [security.ruleset.json](/Users/femiade/CoArray/infrastructure/cloudflare/security.ruleset.json): custom WAF blocks, rate limits, and bot challenges.

## Rollout

1. Proxy the public app/portal hostnames through Cloudflare.
2. Apply the request-transform ruleset so protected routes always carry the shared trust header.
3. Apply the origin route and security rulesets.
4. Set `CF_EDGE_TRUST_HEADER_VALUE` in the app environment.
5. Run synthetic checks through Cloudflare against:
   - `/portal/<known-slug>`
   - `/auth/login`
   - `/intake/owner`
   - `/api/portal/<known-slug>`
6. Confirm direct-to-origin requests return `403` with `x-coarray-edge-block: edge-trust`.
