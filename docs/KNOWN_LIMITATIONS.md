# Known Limitations

This file tracks the difference between "good handoff snapshot" and "fully production-ready."

## Current Limitations

- The standalone repo was created from a CoArray snapshot. Identity has been cleaned up in primary handoff files, but some source-level `coarray` naming remains where it is part of existing runtime conventions.
- The app has multiple product families. Accelerator/BFN is the handoff target; immigration/hospitality code remains for dependency continuity.
- Database-backed flows require Supabase credentials and migrated schema.
- Signed production publish requires a real platform admin user and publish intent secret.
- Temporal-backed publish requires Temporal server and the accelerator worker.
- Generated Python dependency folders and large temporary immigration form artifacts were excluded from the standalone repository.
- Local validation has to be rerun after `npm ci`; fresh clones do not include `node_modules`.
- Full-repo `npm run typecheck` currently fails with extracted-snapshot TypeScript errors across accelerator, immigration, hospitality, and legacy tests.
- Full-repo `npm run lint` currently fails with extracted-snapshot lint errors, especially legacy/dev pages and broad max-lines warnings.
- `npm audit --audit-level=high` is currently green after package-lock remediation. A plain `npm audit` still reports low/moderate advisories, including `esbuild` and `next`/`postcss`; the `next` remediation path reported by npm requires a breaking change and needs separate review.
- Local shell Node is `v20.16.0`; the project should use Node 22 or at least Node `>=20.19.0` to satisfy dependency engine requirements.

## Demo-Ready With Minimal Env

- Structural handoff verification.
- Next.js app startup.
- Static route import checks.
- Non-database UI surfaces and tests that use mocks/fakes.

## Requires Supabase

- Tenant provisioning and real tenant lookup.
- Superadmin solution persistence.
- BFN directory data backed by database rows.
- Primitive run persistence.
- Signed production publish audit/claim state.

## Requires Temporal

- Portal-app provisioning workflow execution.
- Worker activity execution.
- Temporal UI workflow inspection.

## Requires External Providers

- AI-assisted suggestions or generation: OpenAI/Anthropic keys.
- Airtable intake automation: Airtable credentials.
- Email: Resend credentials.
- Discord agent features: Discord credentials.
- MCP remote clients: public MCP URL and scope auth secret.

## Validation Log

Add entries here after handoff demo runs.

| Date | Commit | Commands | Result | Notes |
| --- | --- | --- | --- | --- |
| 2026-06-24 | local dirty | `npm ci` | pass with warnings | Installed 1006 packages. Engine warnings on local Node `v20.16.0`; use Node 22 for handoff work. |
| 2026-06-24 | local dirty | `npm run handoff:verify` | pass | Checked 25 paths, 10 scripts, and 11 env keys. |
| 2026-06-24 | local dirty | `npm run typecheck` | fail | Full extracted snapshot has many TypeScript errors; first visible failures include document-layer review route, `DocumentLayerWorkbench`, duplicate props, missing legacy modules, and cross-product type drift. |
| 2026-06-24 | local dirty | `npm run lint` | fail | 1057 problems: 54 errors, 1003 warnings. First visible errors include raw `<a>` navigation in dev/landing pages and unescaped entities. |
| 2026-06-24 | local dirty | `npm audit --audit-level=high` | fail | 24 advisories: 2 low, 15 moderate, 6 high, 1 critical. |
| 2026-06-24 | local dirty | `npm audit fix --package-lock-only --audit-level=high` | pass | Reduced audit exposure to 5 advisories: 1 low, 4 moderate. |
| 2026-06-24 | local dirty | `npm audit --audit-level=high` | pass | High/critical audit gate is green; remaining low/moderate advisories require separate dependency review. |
