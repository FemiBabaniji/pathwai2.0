# Public Runtime Error Matrix

This document is generated from `src/lib/public-runtime/shared/error-matrix.ts`.
It defines the canonical response class for wrong-family requests, missing portals, and retired public routes.

## Matrix

| Case | Surface | Behavior | Status | Rule |
| --- | --- | --- | --- | --- |
| `wrong_family_page_request` | `page` | `redirect` | `307` | Wrong-family page hits redirect to the canonical page path for the resolved runtime family, preserving slug, subpage suffix, and token/invite params. |
| `wrong_family_api_request` | `api` | `reject` | `409` | Wrong-family API and mutation hits reject before runtime-specific logic runs, with canonical family metadata for the caller. |
| `missing_or_invalid_portal` | `api` | `not_found` | `404` | Missing slugs, invalid share tokens, revoked invites, or unresolved portal resources fail closed as not found unless a more specific auth policy applies. |
| `retired_legacy_route` | `legacy_route` | `gone` | `410` | Intentionally retired public routes fail closed with gone responses when no compatibility redirect remains. |
