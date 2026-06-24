# Testing Setup

## Automated

### Hospitality Slice

Dedicated Hospitality intake / portal / transcript suite:

```bash
npm run check:hospitality
```

Targeted tests only:

```bash
npm run test:hospitality
```

Watch mode:

```bash
npm run test:hospitality:watch
```

Detailed run list:

- [HOSPITALITY_TEST_RUN_LIST.md](./HOSPITALITY_TEST_RUN_LIST.md)

This includes the `n8n` intake-enrichment callback path, direct Tally intake routing, intake normalization, portal hydration, and Composio transcript ingestion.

### Product Smoke

Fast logic check:

```bash
npm run test:product
```

### Unit and API Tests

Vitest config is scaffolded in:

- [vitest.config.ts](/Users/femiade/my-next-app/vitest.config.ts)

Run:

```bash
npm test
```

Watch mode:

```bash
npm run test:watch
```

Current starter coverage:

- render intent defaults
- render service masking/filtering
- PDF template import inference

### E2E

Playwright config is scaffolded in:

- [playwright.config.ts](/Users/femiade/my-next-app/playwright.config.ts)

Run:

```bash
npm run test:e2e
```

If you already have the app running on another URL:

```bash
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npm run test:e2e
```

## Install Note

The config and tests are scaffolded in the repo. If dependencies are missing locally, install them with:

```bash
npm install
```

## Next Recommended Tests

- API tests for:
  - `/api/templates/import`
  - `/api/engagements/[id]/renders`
  - `/api/engagements/[id]/integrations/[integrationId]/sources`
- E2E tests for:
  - template upload
  - Notion source selection
  - render preview/publish
  - prospect link publishing
