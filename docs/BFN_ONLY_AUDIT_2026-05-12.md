# BFN Audit - May 12, 2026

## Scope

- BFN directory and BFN accelerator workspace routes only
- Sidebar routing for `campaigns`, `questionnaires`, `results`, `ask`, and related accelerator nav items
- Load-path review focused on why these pages feel slow or inconsistent

## Executive Summary

The BFN workspace sidebar itself is mostly correct. On tenant-scoped workspace routes, it builds canonical links like `/bfn-uoft/dashboard/campaigns` and `/bfn-uoft/dashboard/results` through `buildAcceleratorWorkspacePaths`.

The routing inconsistency comes from the generic accelerator sidebar fallback path used outside the tenant workspace shell. When that nav does not yet have a tenant base path, it falls back to `/dashboard/accelerator/*`. `campaigns`, `questionnaires`, and `ask` do have host redirect pages, so they eventually land on the right tenant page but pay for an extra server redirect. `results` and `requests` were worse: the sidebar linked to `/dashboard/accelerator/results` and `/dashboard/accelerator/requests`, but those routes did not exist.

That means there were two separate user-visible problems:

1. Direct broken fallback links for `results` and `requests`.
2. Perceived slowness for `campaigns`, `questionnaires`, and `ask` because some sidebar navigations take an unnecessary host redirect hop before the real tenant route renders.

## Sidebar Findings

### 1. The BFN workspace sidebar is not the main bug

Files:

- `src/components/dashboard/accelerator/sidebar/AcceleratorWorkspaceShell.tsx`
- `src/components/dashboard/accelerator/sidebar/BfnAcceleratorSidebar.tsx`
- `src/lib/accelerator/workspace-routes.ts`

The tenant workspace shell uses `buildAcceleratorWorkspacePaths(tenantSlug)` and passes those paths into `buildAcceleratorWorkspaceSidebarPrimaryItems`. For BFN, that produces:

- `/bfn-uoft/directory`
- `/bfn-uoft/dashboard/campaigns`
- `/bfn-uoft/dashboard/questionnaires`
- `/bfn-uoft/dashboard/results`
- `/bfn-uoft/dashboard/ask`

Those routes exist and are wired correctly.

### 2. The generic accelerator sidebar has fallback hrefs that are only partially implemented

Files:

- `src/components/dashboard/sidebar/navigation.ts`
- `src/components/dashboard/Sidebar.tsx`

When the generic sidebar is in accelerator mode and does not yet have a tenant base path, it builds fallback links such as:

- `/dashboard/accelerator/campaigns`
- `/dashboard/accelerator/questionnaires`
- `/dashboard/accelerator/results`
- `/dashboard/accelerator/ask`
- `/dashboard/accelerator/requests`

Before this patch:

- `campaigns`, `questionnaires`, and `ask` existed only as redirect routes
- `results` and `requests` had no route files at all

This is the concrete reason some sidebar items did not link to the right page.

### 3. The accelerator `Dashboard` label is semantically misleading

Files:

- `src/components/dashboard/sidebar/navigation.ts`
- `src/app/[tenantSlug]/dashboard/page.tsx`

The generic accelerator nav exposes `/{tenant}/dashboard` as `Dashboard`, but that page immediately redirects to `/{tenant}/directory`. So there is no distinct BFN dashboard landing page behind that item.

That is separate from the `campaigns` / `questionnaires` / `results` / `ask` issue, but it contributes to the feeling that sidebar navigation is not canonical.

## Why These Pages Feel Slow

### 1. Campaigns is a heavy server route

Files:

- `src/app/[tenantSlug]/dashboard/(accelerator-workspace)/campaigns/page.tsx`
- `src/lib/accelerator/campaign-studio.ts`

The page loads:

- tenant portfolio index
- accelerator admin settings
- stale profile signals
- tenant product config
- campaign templates
- recent run summaries
- all non-archived portal delivery metadata

That seed is cached for only 15 seconds in the in-process runtime cache.

### 2. Questionnaires is also a heavy server route

Files:

- `src/app/[tenantSlug]/dashboard/questionnaires/page.tsx`
- `src/lib/accelerator/questionnaire-workspace.ts`

The workspace loader pulls together:

- questionnaire templates
- intake reviews
- founder campaign records
- all active portals and portal state

It then joins and reshapes that data into response rows per template.

### 3. Results builds an operator feed from multiple workspaces

Files:

- `src/app/[tenantSlug]/dashboard/(accelerator-workspace)/results/page.tsx`
- `src/lib/accelerator/results-workspace.ts`

The results route loads:

- request workspace
- campaign records
- campaign deliveries
- engagement events

This is a server-computed aggregate feed, not a lightweight page.

### 4. Ask is split between SSR and follow-up client fetches

Files:

- `src/app/[tenantSlug]/dashboard/(accelerator-workspace)/ask/page.tsx`
- `src/components/dashboard/accelerator/ask/AcceleratorAskPage.tsx`
- `src/lib/accelerator/ask/persistence.ts`

The page server-renders the thread list, then the client fetches thread detail and streams query results through API routes after mount. So even when the route transition succeeds, the screen can still feel incomplete for a moment.

### 5. Redirect hops amplify the perception of slowness

Files:

- `src/app/dashboard/accelerator/campaigns/page.tsx`
- `src/app/dashboard/accelerator/questionnaires/page.tsx`
- `src/app/dashboard/accelerator/ask/page.tsx`
- `src/app/dashboard/accelerator/results/page.tsx`
- `src/app/dashboard/accelerator/requests/page.tsx`

If a user reaches these pages through the generic fallback sidebar instead of a tenant-scoped href, the app does:

1. host accelerator route
2. auth and tenant resolution
3. vertical check
4. redirect to tenant route
5. real page load

That extra hop is avoidable once the tenant slug is known.

## Fix Applied

Added the missing host accelerator redirect routes:

- `src/app/dashboard/accelerator/results/page.tsx`
- `src/app/dashboard/accelerator/requests/page.tsx`

That makes the generic accelerator fallback nav internally consistent. It does not remove the extra redirect hop for `campaigns`, `questionnaires`, `ask`, `results`, or `requests`, but it does eliminate the direct broken-link case.

## Recommended Next Steps

1. Keep tenant-scoped BFN links canonical everywhere possible and prefer `/{tenant}/dashboard/...` or `/{tenant}/directory` over `/dashboard/accelerator/...`.
2. Remove or rename the generic accelerator `Dashboard` item if it is intentionally just a redirect to Directory.
3. Pass resolved tenant context into the generic sidebar on accelerator-aware pages instead of making the sidebar rediscover it client-side.
4. Move the heaviest BFN route seeds toward longer-lived or server-native caching if these routes remain navigation bottlenecks.
