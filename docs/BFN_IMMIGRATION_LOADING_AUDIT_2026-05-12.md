# BFN Community And Immigration Workspace Loading Audit

Date: 2026-05-12

## Scope

This audit focused on the two loading paths that match the reported slowdown:

- BFN community directory:
  - `src/app/(accelerator-shell)/bfn-uoft/(workspace)/directory/page.tsx`
  - `src/app/[tenantSlug]/directory/page.tsx`
  - `src/lib/accelerator/network-directory/*`
  - `src/components/accelerator/network/*`
- Immigration workspace:
  - founder-facing page: `src/lib/public-runtime/immigration/page.tsx`
  - founder client runtime: `src/components/portal/immigration/ImmigrationPortalPageClient.tsx`
  - founder workspace canvas: `src/components/portal/immigration/ImmigrationWorkspaceCanvas.tsx`
  - operator preview route: `src/app/dashboard/portal-preview/[engagementId]/page.tsx`
  - operator workspace load path: `src/lib/immigration/workspace/service.ts`
  - operator controls: `src/components/dashboard/immigration/operator-workspace/ImmigrationOperatorWorkspaceControls.tsx`

## Executive Summary

The BFN directory and immigration workspace do not have the same problem.

- The BFN directory is already partly optimized for SSR payload size. It sends a slim initial payload and avoids shipping the full profile set on first render.
- The BFN directory is still slower than it should be because every meaningful search interaction goes back through a heavyweight server API, and AI search can run on the critical path of typing.
- The immigration workspace is the bigger architectural problem. The founder page is not actually rendered from server data even though it lives in the App Router. It renders a client shell first, then fetches the full workspace after hydration.
- The immigration operator route duplicates expensive matter queries inside the same request and then uses full page reloads after mutations, which guarantees repeated slow loads.

## Findings

### 1. Critical: the founder-facing immigration workspace is not using SSR for the actual workspace data

Evidence:

- `src/lib/public-runtime/immigration/page.tsx:17-49` resolves headers, cookies, auth, and access, then returns `<ImmigrationPortalPageClient slug={slug} ... />`.
- `src/components/portal/immigration/ImmigrationPortalPageClient.tsx:282-328` fetches the real workspace data on mount with `fetch(apiPath(), { cache: "no-store" })`.
- Until that client fetch completes, the user only sees the client loader at `src/components/portal/immigration/ImmigrationPortalPageClient.tsx:341-352`.

Why this hurts:

- The server already has enough context to render the workspace, but it sends a client shell instead.
- First content depends on hydration plus an extra API round trip.
- This is the opposite of what the App Router is good at for data-heavy initial views.

Impact:

- Higher TTFB-to-usable-content gap.
- Worse performance on slower devices and networks.
- More work duplicated between server page and client fetch route.

### 2. Critical: the immigration read API rebuilds the full workspace snapshot on every client load

Evidence:

- `src/lib/immigration/public-api.ts:43-101` resolves portal boundary and access, loads published runtime, then calls `loadImmigrationWorkspacePublicSnapshot`.
- `src/lib/immigration/public-api.ts:103-161` also loads events, tenant lookup, and writes `portal_views` before returning the response.
- `src/lib/immigration/workspace/service.ts:2454-2600` shows `loadImmigrationWorkspacePublicSnapshot` loading the matter row and then issuing 12 parallel table reads, plus canonical answer resolution.

Why this hurts:

- Every founder page load rebuilds a large matter snapshot from many tables.
- The founder page is already client-fetched, so the route pays this full cost after hydration.
- The access page also calls `loadImmigrationWorkspacePublicSnapshot` again for copy/context at `src/lib/immigration/public-api.ts:217-225`.

Impact:

- Slow initial page load even when the page UI code is cached.
- Repeated database fan-out for simple refreshes.

### 3. Critical: immigration operator preview duplicates expensive matter work inside one request

Evidence:

- `src/app/dashboard/portal-preview/[engagementId]/page.tsx:880-891` loads `loadImmigrationWorkspacePublicSnapshot(...)`.
- In operator mode, the same route then loads `loadImmigrationOperatorWorkspaceSnapshot(...)`.
- `src/lib/immigration/workspace/service.ts:4095-4188` shows `loadImmigrationOperatorWorkspaceSnapshot` calling `loadImmigrationWorkspacePublicSnapshot(...)` again for the selected portal.
- It then calls `loadImmigrationCaseCanonicalData(...)` at `src/lib/immigration/workspace/service.ts:4161-4165`.
- `src/lib/immigration/workspace/service.ts:3534-3600` shows `loadImmigrationCaseCanonicalData` re-querying many of the same tables already read by `loadImmigrationWorkspacePublicSnapshot`.

Why this hurts:

- Operator preview can fetch the same matter state multiple times in the same request.
- Public snapshot and canonical data overlap heavily in requests, request groups, documents, appointments, review tasks, widget ledger, and render artifacts.

Impact:

- Slow operator preview loads.
- Unnecessary database pressure.
- Poor scalability as matter complexity grows.

### 4. High: immigration operator queue uses an N+1 query pattern

Evidence:

- `src/lib/immigration/workspace/service.ts:4107-4119` loads the matter queue list.
- `src/lib/immigration/workspace/service.ts:4131-4144` then runs `Promise.all` per matter to fetch request count, review count, and current stage label.

Why this hurts:

- Queue load cost grows linearly with matter count.
- A tenant with 40 matters causes 120 extra queries just to decorate the queue.

Impact:

- Slow tenant directory/operator shell loads.
- Increasing latency as adoption grows.

### 5. High: immigration operator mutations force full page reloads instead of local state refresh

Evidence:

- `src/components/dashboard/immigration/operator-workspace/ImmigrationOperatorWorkspaceControls.tsx:194-198` defines `reloadWorkspace()` as `window.location.reload()`.
- That reload is called after Smart Intake actions, request creation, note creation, document upload, and document review at:
  - `src/components/dashboard/immigration/operator-workspace/ImmigrationOperatorWorkspaceControls.tsx:486`
  - `src/components/dashboard/immigration/operator-workspace/ImmigrationOperatorWorkspaceControls.tsx:576`
  - `src/components/dashboard/immigration/operator-workspace/ImmigrationOperatorWorkspaceControls.tsx:610`
  - `src/components/dashboard/immigration/operator-workspace/ImmigrationOperatorWorkspaceControls.tsx:653`
  - `src/components/dashboard/immigration/operator-workspace/ImmigrationOperatorWorkspaceControls.tsx:735`

Why this hurts:

- Every mutation throws away the entire React tree.
- The app then re-runs the slow server load path instead of updating affected slices.
- This defeats React’s state model and makes the app feel slower than the backend alone would require.

Impact:

- High user-visible latency after every write.
- Jarring UX and unnecessary bandwidth/database churn.

### 6. High: the founder immigration page does a second client fetch for unauthorized access cases

Evidence:

- `src/components/portal/immigration/ImmigrationPortalPageClient.tsx:289-315` fetches the main portal route.
- When status is `401` or `403`, it then immediately fetches `apiPath("access")` at `src/components/portal/immigration/ImmigrationPortalPageClient.tsx:303-308`.

Why this hurts:

- Unauthorized and invited users pay two client-side round trips before seeing the access gate.
- The server page already resolved boundary information in `src/lib/public-runtime/immigration/page.tsx:22-47`.

Impact:

- Slower invite/access flows.
- More unnecessary API traffic on a sensitive user path.

### 7. High: BFN directory search interactions go through a heavy server path on every meaningful state change

Evidence:

- `src/components/accelerator/network/useBfnNetworkDirectoryState.ts:239-360` fetches `/api/accelerator/network-directory/infer` whenever query, scope, page, page size, or search mode changes.
- `src/app/api/accelerator/network-directory/infer/route.ts:96-153` re-resolves tenant, product config, access, and directory context.
- `src/app/api/accelerator/network-directory/infer/route.ts:220-248` hydrates profiles, builds rule matches, and may run AI inference.

Why this hurts:

- The initial page is slim, but post-load interactions still pay a large server cost.
- Paging and scope changes are not local operations; they re-enter auth/config/context loading.

Impact:

- Search feels network-bound instead of UI-bound.
- Latency spikes under repeated filtering.

### 8. High: BFN AI search is on the typing path

Evidence:

- `src/components/accelerator/network/useBfnNetworkDirectoryState.ts:258-274` debounces query changes by only 280ms before calling the infer route.
- `src/app/api/accelerator/network-directory/infer/route.ts:217-248` runs `inferAcceleratorNetworkDirectoryMatches` when `searchMode === "ai"` and `query.length > 0`.
- `src/lib/accelerator/network-directory/inference.ts:273-344` calls `generateJsonCompletion(...)` against an LLM for ranking.

Why this hurts:

- An LLM-backed search request is too expensive for normal typing cadence.
- Even with a debounce, users can trigger repeated model calls while refining a query.
- The UI falls back to rules if AI fails, but the latency cost still sits on the request path.

Impact:

- Slow perceived search.
- Higher operational cost and load variability.

### 9. Medium: BFN directory is dynamic even for the stable BFN alias route

Evidence:

- `src/app/(accelerator-shell)/bfn-uoft/(workspace)/directory/page.tsx:3` sets `export const dynamic = "force-dynamic"`.
- The route stack also relies on `headers()` and `cookies()` in `src/lib/accelerator/network-directory/route-dispatch.ts:41-48`, which keeps the route request-bound.

Why this hurts:

- It prevents stronger caching and reuse on a route whose tenant slug is fixed.
- Even if member auth keeps the page dynamic, this route is locked into per-request rendering by design.

Impact:

- Higher server cost for a frequently visited workspace path.

### 10. Medium: the immigration client boundaries are too large

Evidence:

- `src/components/portal/immigration/ImmigrationWorkspaceCanvas.tsx` is 3,426 lines.
- `src/components/dashboard/immigration/operator-workspace/ImmigrationOperatorWorkspaceControls.tsx` is 1,523 lines.
- `src/app/dashboard/portal-preview/[engagementId]/page.tsx` is 2,057 lines.

Why this hurts:

- Large client islands increase hydration cost and make updates harder to localize.
- The code mixes rendering, fetching, action handling, drill state, browser extension setup, and document-generation controls in single components.

Impact:

- Slower hydration.
- Higher regression risk.
- Harder to introduce streaming or partial data refresh.

## What Is Actually Good In The Current BFN Directory

The BFN directory is not a total SSR failure.

- `src/lib/accelerator/network-directory/directory-page-data.ts:40-49` projects slim client payloads and avoids sending the full profile list initially.
- `src/lib/accelerator/network-directory/client-payload.ts:76-91` drops profile arrays from the initial payload when `includeProfiles` is false.
- `src/lib/accelerator/network-directory/directory-page-data.ts:17-24` loads the directory context in `lazy` mode for the initial route.

That means the BFN route is directionally better than the immigration workspace. The main problems are interaction-time API cost and AI-on-search behavior, not the initial payload shape.

## Root Cause Summary By Surface

### BFN Community Directory

Primary bottlenecks:

- Dynamic route and request-bound auth/config resolution.
- Search API doing too much work per interaction.
- AI inference on the critical query path.

Not the primary issue:

- Shipping the whole directory as initial JSON. The current code explicitly avoids that.

### Immigration Workspace

Primary bottlenecks:

- Client-fetch-first architecture instead of SSR/RSC delivery of the workspace.
- Rebuilding large matter snapshots from many tables per load.
- Duplicate matter reads in operator preview mode.
- Full page reloads after writes.
- Large client components with many responsibilities.

## Recommended Fix Order

### 1. Move the founder immigration workspace to server-rendered data

Target:

- Replace the `ImmigrationPortalPageClient` first-load fetch pattern with a server-loaded snapshot passed into a smaller client boundary.

Expected win:

- Biggest improvement to first meaningful paint and perceived responsiveness.

### 2. Stop full reloads in operator controls

Target:

- Replace `window.location.reload()` flows with targeted state refreshes or server actions that revalidate only the affected slices.

Expected win:

- Immediate UX improvement after every operator mutation.

### 3. Collapse duplicate immigration snapshot/canonical queries

Target:

- Build one shared server loader for operator preview that returns queue summary plus selected matter detail without re-reading the same tables.

Expected win:

- Lower server latency and database load.

### 4. Remove the immigration queue N+1 pattern

Target:

- Replace per-matter count queries with grouped aggregates or precomputed counters.

Expected win:

- Better scaling with tenant size.

### 5. Change BFN AI search from type-ahead to explicit submit or staged search

Target:

- Use local/rule search during typing and only run AI ranking on submit, idle, or a secondary “Refine with AI” action.

Expected win:

- Faster search and lower variance/cost.

### 6. Make BFN directory interactions cheaper server-side

Target:

- Reuse more context in the infer route, or separate cheap browse/filter/pagination from expensive AI ranking.

Expected win:

- Lower latency for page changes and filters.

## Verification Notes

I attempted `npm run build` to capture production route output, but the build did not complete within the audit window and never produced a route summary. The conclusions above are therefore based on concrete code-path inspection rather than compiled route-size metrics.

## Bottom Line

The user suspicion is correct for the immigration workspace: it is not following good App Router SSR/RSC practice on first load, and it pays for that with a client-fetch-first architecture plus duplicated server work.

The BFN directory is a different story. Its initial payload strategy is reasonable, but it still gets slow because search interactions repeatedly traverse a heavy server path and can invoke AI ranking while the user is still typing.
