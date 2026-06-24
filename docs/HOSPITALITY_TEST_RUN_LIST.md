# Hospitality Test Run List

Status: Active  
Owner: Product Engineering  
Last Updated: 2026-04-19

Primary references:

- [package.json](../package.json)
- [src/lib/hospitality/intake-context.ts](../src/lib/hospitality/intake-context.ts)
- [src/lib/hospitality/intake-enrichments.ts](../src/lib/hospitality/intake-enrichments.ts)
- [src/lib/hospitality/create-portal.ts](../src/lib/hospitality/create-portal.ts)
- [src/lib/hospitality/tally.ts](../src/lib/hospitality/tally.ts)
- [src/lib/hospitality/context-loaders.ts](../src/lib/hospitality/context-loaders.ts)
- [src/lib/hospitality/automation-room.ts](../src/lib/hospitality/automation-room.ts)

## Purpose

This is the command list for the Hospitality intake-context, loader, and transcript-ingestion slice.

Use this when changing:

- intake normalization
- portal hydration from `seedData`
- direct Tally intake routing
- Hospitality room provisioning
- Composio meeting ingestion
- `n8n` enrichment request metadata
- `n8n` enrichment callback updates
- context-loader contracts

## 1. Primary Suite

Run the full Hospitality check bundle:

```bash
npm run check:hospitality
```

This runs, in order:

- the targeted Hospitality Vitest suite
- targeted eslint for the Hospitality slice
- filtered typecheck that fails only on Hospitality-slice TypeScript errors

Run the full Hospitality targeted suite:

```bash
npm run test:hospitality
```

Watch mode:

```bash
npm run test:hospitality:watch
```

Current coverage in that suite:

- `tests/unit/hospitality-intake-context.test.ts`
- `tests/unit/hospitality-context-loaders.test.ts`
- `tests/unit/hospitality-portal-state.test.ts`
- `tests/unit/hospitality-room-hydration.test.ts`
- `tests/unit/hospitality-intake-enrichments.test.ts`
- `tests/unit/hospitality-tally.test.ts`
- `tests/api/automation-rooms-hospitality.route.test.ts`
- `tests/api/automation-room-intake-enrichments.route.test.ts`
- `tests/api/hospitality-portals.route.test.ts`
- `tests/api/tally-intake.route.test.ts`
- `tests/api/composio-webhook.route.test.ts`

## 2. Direct Vitest Command

If you want the raw one-liner instead of the script:

```bash
npm test -- tests/unit/hospitality-intake-context.test.ts tests/unit/hospitality-context-loaders.test.ts tests/unit/hospitality-portal-state.test.ts tests/unit/hospitality-room-hydration.test.ts tests/unit/hospitality-intake-enrichments.test.ts tests/unit/hospitality-tally.test.ts tests/api/automation-rooms-hospitality.route.test.ts tests/api/automation-room-intake-enrichments.route.test.ts tests/api/hospitality-portals.route.test.ts tests/api/tally-intake.route.test.ts tests/api/composio-webhook.route.test.ts
```

## 3. Focused Commands

Run only unit coverage for intake + portal shaping:

```bash
npm test -- tests/unit/hospitality-intake-context.test.ts tests/unit/hospitality-context-loaders.test.ts tests/unit/hospitality-portal-state.test.ts tests/unit/hospitality-room-hydration.test.ts tests/unit/hospitality-intake-enrichments.test.ts tests/unit/hospitality-tally.test.ts
```

Run only API coverage for room creation + webhook ingestion:

```bash
npm test -- tests/api/automation-rooms-hospitality.route.test.ts tests/api/automation-room-intake-enrichments.route.test.ts tests/api/hospitality-portals.route.test.ts tests/api/tally-intake.route.test.ts tests/api/composio-webhook.route.test.ts
```

Run only transcript-ingestion checks:

```bash
npm test -- tests/api/composio-webhook.route.test.ts
```

## 4. Targeted Lint

Run lint on the Hospitality runtime and its focused tests:

```bash
npm exec eslint -- 'src/lib/hospitality/intake-context.ts' 'src/lib/hospitality/intake-enrichments.ts' 'src/lib/hospitality/create-portal.ts' 'src/lib/hospitality/tally.ts' 'src/lib/hospitality/context-loaders.ts' 'src/lib/hospitality/automation-room.ts' 'src/app/api/automation/v1/rooms/[roomId]/intake-enrichments/route.ts' 'src/app/api/intake/tally/route.ts' 'tests/unit/hospitality-intake-context.test.ts' 'tests/unit/hospitality-context-loaders.test.ts' 'tests/unit/hospitality-portal-state.test.ts' 'tests/unit/hospitality-room-hydration.test.ts' 'tests/unit/hospitality-intake-enrichments.test.ts' 'tests/unit/hospitality-tally.test.ts' 'tests/api/automation-rooms-hospitality.route.test.ts' 'tests/api/automation-room-intake-enrichments.route.test.ts' 'tests/api/hospitality-portals.route.test.ts' 'tests/api/tally-intake.route.test.ts' 'tests/api/composio-webhook.route.test.ts' 'tests/helpers/supabase.ts'
```

## 5. Targeted Typecheck

Run a filtered typecheck for this slice:

```bash
bash -lc "npm exec tsc -- --noEmit --pretty false 2>&1 | rg 'src/lib/hospitality/intake-context.ts|src/lib/hospitality/intake-enrichments.ts|src/lib/hospitality/create-portal.ts|src/lib/hospitality/tally.ts|src/lib/hospitality/context-loaders.ts|src/lib/hospitality/automation-room.ts|src/app/api/automation/v1/rooms/\\[roomId\\]/intake-enrichments/route.ts|src/app/api/intake/tally/route.ts|tests/unit/hospitality-intake-context.test.ts|tests/unit/hospitality-context-loaders.test.ts|tests/unit/hospitality-portal-state.test.ts|tests/unit/hospitality-room-hydration.test.ts|tests/unit/hospitality-intake-enrichments.test.ts|tests/unit/hospitality-tally.test.ts|tests/api/automation-rooms-hospitality.route.test.ts|tests/api/automation-room-intake-enrichments.route.test.ts|tests/api/hospitality-portals.route.test.ts|tests/api/tally-intake.route.test.ts|tests/api/composio-webhook.route.test.ts|tests/helpers/supabase.ts'"
```

Expected result:

- no output from `rg`
- exit code `1` from the `rg` step means no matching type errors were found

## 6. Related Smoke Checks

These are not Hospitality-only, but they are useful after runtime changes:

Automation auth smoke:

```bash
npm run smoke:automation-auth
```

Live deal room smoke:

```bash
npm run test:live-deal-room-smoke
```

## 7. Minimum Run Policy

When changing Hospitality intake or transcript code, run at least:

1. `npm run check:hospitality`

If the change touches automation auth, room creation, or observation processing more broadly, also run:

1. `npm run smoke:automation-auth`
2. `npm run test:live-deal-room-smoke`
