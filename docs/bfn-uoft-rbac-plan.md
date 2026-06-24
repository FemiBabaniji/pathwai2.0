# BFN UofT RBAC Plan

## Goal

Enforce a BFN-specific access model for workspace pages and founder portals without breaking the shared accelerator tenant model.

Target personas:

- `superadmin`: can see every portal, edit every portal, and do all operator actions.
- `operator`: can see every portal, use Ask AI, review requests, and manage workspace connections/settings needed for operations.
- `portal_owner`: can only access their own portal and the directory page.

## Important current-state findings

The current codebase already has good building blocks, but they do not line up with the BFN rules yet.

- Generic tenant roles are still `owner | admin | editor | viewer` in [src/lib/tenant/auth.ts](/Users/femiade/CoArray/src/lib/tenant/auth.ts).
- Accelerator read access currently treats `viewer` like a broad workspace member in [src/lib/accelerator/access.ts](/Users/femiade/CoArray/src/lib/accelerator/access.ts).
- BFN workspace pages inherit that generic behavior through [src/lib/accelerator/workspace-frame-props.ts](/Users/femiade/CoArray/src/lib/accelerator/workspace-frame-props.ts) and the `src/app/[tenantSlug]/dashboard/*` routes.
- Directory access already has a second access mode for a portal holder in [src/lib/accelerator/directory-access.ts](/Users/femiade/CoArray/src/lib/accelerator/directory-access.ts), but today it depends on a live token or invite in the URL.
- Founder portal editing already exists in [src/lib/accelerator/founder-portal-session.ts](/Users/femiade/CoArray/src/lib/accelerator/founder-portal-session.ts) and [src/components/accelerator/shell/FounderPortalEditingContext.tsx](/Users/femiade/CoArray/src/components/accelerator/shell/FounderPortalEditingContext.tsx), but the BFN UI still leans on widget drilldowns/toolbars rather than true inline editing.
- `platform_admins` is global. It should not be used for a BFN-only superadmin unless we intentionally want that user to have cross-tenant access everywhere.

## Assumption

For this plan, `portal_owner` means the authenticated founder account tied to a portal through the existing claim and participant model:

- claimed founder account
- `engagement_participants.role = client_contact`
- access to exactly the portals attached to that account

If BFN wants staff-like accounts that own a portal but are not founders, we should formalize that as a later extension.

## Recommended role model

Keep the shared tenant roles in the database for now, but add a BFN-specific persona resolver on top of them.

Derived personas:

- `superadmin`
  - BFN-scoped only
  - sourced from a BFN tenant config list
  - initial seed includes `ofbabaniji@gmail.com`
- `operator`
  - sourced from `tenant_members`
  - maps from `owner | admin | editor`
- `portal_owner`
  - sourced from claimed founder/participant access for that portal
  - not treated as a tenant member

This is safer than changing the shared `tenant_member_role_enum` immediately.

## Capability matrix

| Capability | Superadmin | Operator | Portal owner |
| --- | --- | --- | --- |
| View directory | yes | yes | yes |
| View all portals | yes | yes | no |
| View own portal | yes | yes | yes |
| Edit any portal | yes | yes | no |
| Edit own portal | yes | yes | yes |
| Ask AI | yes | yes | no |
| Requests workspace | yes | yes | no |
| Results workspace | yes | yes | no |
| Fleet workspace | yes | yes | no |
| Campaigns | yes | optional, likely yes for lead operators only | no |
| Questionnaires | yes | yes | no |
| Configure integrations/connections | yes | yes | no |
| Change workspace settings | yes | limited to lead operators if desired | no |
| Manage role assignments | yes | no by default | no |

Recommended default:

- `superadmin` maps to everything.
- `operator` gets all day-to-day workspace tools.
- `portal_owner` gets `directory` plus their own portal only.

## Source of truth

### 1. BFN persona config

Add a BFN-only config object under tenant settings or metadata, not in hardcoded app logic.

Suggested shape:

```ts
accelerator: {
  rbac: {
    superAdminEmails: ["ofbabaniji@gmail.com"],
    operatorRoleKeys: ["owner", "admin", "editor"],
  }
}
```

Best home:

- tenant `settings` or `metadata`
- loaded beside the existing BFN product config in [src/lib/accelerator/productization/bfn-tenant-config.ts](/Users/femiade/CoArray/src/lib/accelerator/productization/bfn-tenant-config.ts)

### 2. Portal-owner resolution

Resolve `portal_owner` from existing portal identity data instead of a new tenant role:

- claimed portal account
- current user is attached to `engagement_participants`
- participant role is `client_contact`

This uses the same access foundation already implemented in:

- [src/lib/portal/access-core.ts](/Users/femiade/CoArray/src/lib/portal/access-core.ts)
- [src/lib/portal/accelerator-access.ts](/Users/femiade/CoArray/src/lib/portal/accelerator-access.ts)
- [src/lib/accelerator/founder-portal-session.ts](/Users/femiade/CoArray/src/lib/accelerator/founder-portal-session.ts)

## Implementation plan

### Phase 1: Centralize BFN access resolution

Add a new BFN-specific resolver, for example:

- `src/lib/accelerator/bfn/rbac.ts`

It should return:

- resolved persona
- allowed capabilities
- accessible portal ids/slugs for portal owners
- primary portal slug for workspace redirects

Do not keep scattering `["owner", "admin", "editor", "viewer"]` arrays through BFN pages after this step.

### Phase 2: Tighten BFN page and API guards

Replace role-array checks on BFN routes with capability checks.

Primary files:

- [src/lib/accelerator/workspace-frame-props.ts](/Users/femiade/CoArray/src/lib/accelerator/workspace-frame-props.ts)
- [src/app/[tenantSlug]/dashboard/(accelerator-workspace)/ask/page.tsx](/Users/femiade/CoArray/src/app/[tenantSlug]/dashboard/(accelerator-workspace)/ask/page.tsx)
- [src/app/[tenantSlug]/dashboard/(accelerator-workspace)/fleet/page.tsx](/Users/femiade/CoArray/src/app/[tenantSlug]/dashboard/(accelerator-workspace)/fleet/page.tsx)
- [src/app/[tenantSlug]/dashboard/(accelerator-workspace)/results/page.tsx](/Users/femiade/CoArray/src/app/[tenantSlug]/dashboard/(accelerator-workspace)/results/page.tsx)
- [src/app/[tenantSlug]/dashboard/(accelerator-workspace)/requests/page.tsx](/Users/femiade/CoArray/src/app/[tenantSlug]/dashboard/(accelerator-workspace)/requests/page.tsx)
- [src/app/[tenantSlug]/dashboard/questionnaires/page.tsx](/Users/femiade/CoArray/src/app/[tenantSlug]/dashboard/questionnaires/page.tsx)
- [src/app/[tenantSlug]/dashboard/(accelerator-workspace)/settings/page.tsx](/Users/femiade/CoArray/src/app/[tenantSlug]/dashboard/(accelerator-workspace)/settings/page.tsx)
- [src/app/api/accelerator/ask/query/route.ts](/Users/femiade/CoArray/src/app/api/accelerator/ask/query/route.ts)
- [src/app/api/accelerator/ask/query/stream/route.ts](/Users/femiade/CoArray/src/app/api/accelerator/ask/query/stream/route.ts)
- related BFN-facing tenant APIs that currently allow `viewer`

Target behavior:

- `superadmin` and `operator` can open workspace pages.
- `portal_owner` is blocked from operator pages.
- `portal_owner` is allowed on directory and their own portal only.

### Phase 3: Fix the portal-owner workspace experience

Add a BFN-specific signed-in flow for portal owners.

Required behavior:

- if a portal owner hits `/{tenantSlug}/dashboard`, redirect to their primary portal or to `/{tenantSlug}/directory?from={portalSlug}`
- allow `/{tenantSlug}/directory` without requiring token-bearing URL params when the user is a verified portal owner
- keep directory links aware of the current founder portal so "back to my portal" always works

Primary files:

- [src/lib/accelerator/network-directory/render-page.tsx](/Users/femiade/CoArray/src/lib/accelerator/network-directory/render-page.tsx)
- [src/lib/accelerator/directory-access.ts](/Users/femiade/CoArray/src/lib/accelerator/directory-access.ts)
- [src/app/[tenantSlug]/dashboard/page.tsx](/Users/femiade/CoArray/src/app/[tenantSlug]/dashboard/page.tsx)
- [src/components/dashboard/accelerator/sidebar/BfnAcceleratorSidebar.tsx](/Users/femiade/CoArray/src/components/dashboard/accelerator/sidebar/BfnAcceleratorSidebar.tsx)

### Phase 4: Make BFN founder editing truly inline

Current founder editing works, but the experience is mostly "open editor state" rather than "edit directly on the card."

Desired BFN behavior:

- click a visible field and edit in place
- save through the existing founder mutation pipeline
- keep operator review/history intact
- keep complex content in drawers or drilldowns only where inline editing would be clumsy

Start with the highest-value fields:

- founder name and role
- founder headline / summary
- venture summary
- open-to
- contact details
- top metrics

Recommended implementation:

- keep `FounderPortalEditingContext` as the mutation layer
- add accelerator-specific inline field primitives instead of reusing only the old hospitality `InlineEditableText`
- use optimistic updates and a light save state
- allow founders to edit only fields already supported by `saveWidget`

Likely files:

- [src/components/accelerator/shell/BfnStartupPortfolioShell.tsx](/Users/femiade/CoArray/src/components/accelerator/shell/BfnStartupPortfolioShell.tsx)
- [src/components/accelerator/shell/FounderIdentityWidget.tsx](/Users/femiade/CoArray/src/components/accelerator/shell/FounderIdentityWidget.tsx)
- [src/components/accelerator/shell/VentureWidget.tsx](/Users/femiade/CoArray/src/components/accelerator/shell/VentureWidget.tsx)
- [src/components/accelerator/shell/OpenToWidget.tsx](/Users/femiade/CoArray/src/components/accelerator/shell/OpenToWidget.tsx)
- [src/components/accelerator/shell/ContactWidget.tsx](/Users/femiade/CoArray/src/components/accelerator/shell/ContactWidget.tsx)
- [src/components/accelerator/shell/MetricStripWidget.tsx](/Users/femiade/CoArray/src/components/accelerator/shell/MetricStripWidget.tsx)
- [src/components/accelerator/shell/FounderPortalEditingContext.tsx](/Users/femiade/CoArray/src/components/accelerator/shell/FounderPortalEditingContext.tsx)

### Phase 5: Seed and migrate safely

Do not hardcode the BFN superadmin email in app logic.

Recommended rollout:

1. Add config support for BFN RBAC overrides.
2. Seed `ofbabaniji@gmail.com` into the BFN tenant config.
3. Backfill any founders who already claimed portals so their directory access works without shared-link params.
4. Keep old viewer behavior for non-BFN tenants until BFN is stable.

## Test plan

Add or extend coverage for:

- BFN persona resolution
- portal-owner access to directory without token query params
- portal-owner denial on Ask, Requests, Results, Settings, and connections pages
- operator access to all workspace pages
- superadmin override for all portals
- inline editing success path on at least one BFN widget
- founder session editing denial when the signed-in user is not the claimed owner

Useful existing suites:

- [tests/unit/bfn-page-auth.test.ts](/Users/femiade/CoArray/tests/unit/bfn-page-auth.test.ts)
- [tests/unit/founder-portal-session.test.ts](/Users/femiade/CoArray/tests/unit/founder-portal-session.test.ts)
- [tests/unit/bfn-directory-access.test.ts](/Users/femiade/CoArray/tests/unit/bfn-directory-access.test.ts)
- [tests/api/tenant-context.route.test.ts](/Users/femiade/CoArray/tests/api/tenant-context.route.test.ts)
- [tests/api/accelerator-ask-query.route.test.ts](/Users/femiade/CoArray/tests/api/accelerator-ask-query.route.test.ts)

## Recommended order of implementation

1. Add the BFN persona resolver and capability map.
2. Lock down BFN workspace routes and BFN-relevant APIs.
3. Give portal owners first-class signed-in access to directory plus their own portal.
4. Update sidebar and redirects so each persona lands in the right place.
5. Roll out inline editing on the BFN founder widgets.
6. Add regression tests for all three personas.

## Recommendation on the named superadmin

Use a BFN tenant-scoped superadmin config for `ofbabaniji@gmail.com`.

Do not use `platform_admins` unless the intent is:

- cross-tenant access across the whole product
- support/admin powers outside BFN

For the request as stated, tenant-scoped superadmin is the safer fit.
