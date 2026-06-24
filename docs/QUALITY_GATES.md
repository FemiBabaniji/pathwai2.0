# Quality Gates

This document defines how the repo moves from extracted snapshot to production-adjacent handoff for the Pathwai Superadmin, Temporal, primitive, and BFN directory surfaces.

## Gate Levels

| Gate | Purpose | Current Role |
| --- | --- | --- |
| `npm run handoff:verify` | Confirms the handoff package has the expected docs, scripts, env keys, and critical source files. | Required green gate. |
| `npm run handoff:typecheck` | Typechecks the focused handoff smoke surface using `tsconfig.handoff-smoke.json`. | Required green gate. |
| `npm run handoff:lint` | Lints focused handoff scripts, smoke tests, and control-plane contract files with `--max-warnings=0`. | Required green gate. |
| `npm run handoff:smoke` | Runs focused BFN preset/config, signed publish guard, tenant preset, and Temporal worker contract tests. | Required green gate. |
| `npm run handoff:quality` | Runs required handoff verification plus the focused smoke suite. | Required green gate. |
| `npm run handoff:status` | Writes `docs/HANDOFF_STATUS.md` with current repo and validation status. | Required after meaningful handoff changes. |
| `npm run typecheck` | Full TypeScript correctness across app, tests, scripts, and product families. | Promotion gate. |
| `npm run lint` | Next.js, TypeScript, import boundary, and maintainability linting. | Promotion gate. |
| `npm run test:accelerator:platform` | Focused accelerator platform unit/API safety net. | Promotion gate. |
| `npm run test:temporal:worker` | Temporal worker and activity contract safety net. | Promotion gate. |
| `npm audit --audit-level=high` | Dependency security posture. | Promotion gate. |

## Ownership Gates

These are not substitutes for tests, but they make the project easier to own:

- PRs should use `.github/PULL_REQUEST_TEMPLATE.md`.
- Reproducible bugs should use `.github/ISSUE_TEMPLATE/bug_report.yml`.
- Readiness gaps should use `.github/ISSUE_TEMPLATE/readiness_gap.yml`.
- Release candidates should be checked against `docs/RELEASE_READINESS_CHECKLIST.md`.

## Current Policy

The standalone repository must keep `handoff:verify`, `handoff:typecheck`, `handoff:lint`, and `handoff:smoke` green on every push. Full typecheck, full lint, broad accelerator platform tests, full Temporal worker tests, and audit gates are not yet enforced in CI because the extracted snapshot has known failures. Those failures are documented in `docs/KNOWN_LIMITATIONS.md`.

The repo reaches a 9/10 handoff quality bar when:

- `handoff:verify` is green.
- `handoff:typecheck` is green.
- `handoff:lint` is green.
- `handoff:smoke` is green.
- `handoff:status` has been refreshed on the current commit.
- `typecheck` is green.
- `lint` is green or warnings are explicitly waived.
- `test:accelerator:platform` is green.
- `test:temporal:worker` is green or blocked only by a documented external service requirement.
- `npm audit --audit-level=high` is green or remaining advisories have accepted risk notes.
- Docker app plus Temporal worker startup has been verified.
- PR, issue, and release-readiness templates are present and current.

## Triage Order For Failing Gates

1. Fix missing files, stale names, broken docs, and env drift until `handoff:verify` passes.
2. Fix TypeScript errors inside the accelerator/BFN handoff path.
3. Scope or repair legacy tests that reference modules excluded from the standalone repo.
4. Fix Next.js lint errors before max-lines warnings.
5. Run accelerator platform tests.
6. Run Temporal worker tests with Temporal available.
7. Address dependency advisories with non-breaking updates first.

## Recording Evidence

After a validation pass:

```bash
npm run handoff:status
```

Then update `docs/KNOWN_LIMITATIONS.md` only when the status reveals a new blocker or a blocker is resolved.
