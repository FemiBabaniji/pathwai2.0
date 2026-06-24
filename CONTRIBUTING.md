# Contributing

This repository is a handoff package for the Pathwai accelerator/BFN Superadmin and Temporal runtime surfaces. The first job of every contribution is to make the project more understandable, reproducible, and safe for the next developer.

## Working Agreement

- Keep the accelerator/BFN handoff path primary.
- Avoid broad refactors in hospitality, immigration, or browser-extension code unless a failing handoff gate proves they are in the dependency path.
- Prefer small, named commits that improve one dimension: setup, docs, validation, runtime, or a focused product surface.
- Update handoff docs whenever behavior, env, commands, or readiness changes.
- Keep `npm run handoff:verify` green.

## Before Editing

```bash
nvm use
npm ci
npm run handoff:verify
npm run handoff:typecheck
npm run handoff:lint
npm run handoff:smoke
npm run handoff:status
```

Read:

1. `HANDOFF.md`
2. `ARCHITECTURE.md`
3. `docs/NEXT_DEVELOPER_MAP.md`
4. `docs/QUALITY_GATES.md`
5. `docs/KNOWN_LIMITATIONS.md`

## Commit Standards

Use terse, concrete messages:

- `Document Pathwai runtime setup`
- `Fix handoff verifier env checks`
- `Extract solution release controller`
- `Repair accelerator typecheck gate`

Do not mix unrelated cleanup with product changes. If a file is already large or cross-product, leave a note in `docs/KNOWN_LIMITATIONS.md` rather than hiding risk inside a drive-by refactor.

## Required Checks

Always run:

```bash
npm run handoff:verify
npm run handoff:typecheck
npm run handoff:lint
npm run handoff:smoke
```

When touching app/runtime code, also run the narrowest relevant gate:

```bash
npm run typecheck
npm run lint
npm run test:accelerator:platform
npm run test:temporal:worker
```

If a gate is known to fail before your change, capture the current failure in `docs/KNOWN_LIMITATIONS.md` or `docs/HANDOFF_STATUS.md` and avoid making it worse.

## Pull Request Shape

Every PR should include:

- What changed
- Why it improves handoff readiness
- Commands run
- Any known failing gate that remains
- Whether Supabase, Temporal, or external providers were required

Use `.github/PULL_REQUEST_TEMPLATE.md` for every pull request. It intentionally asks for handoff impact, commands run, promotion-gate status, runtime dependencies, and remaining risk.

## Issue Shape

Use the GitHub issue templates instead of free-form issues when possible:

- `.github/ISSUE_TEMPLATE/bug_report.yml` for reproducible broken behavior.
- `.github/ISSUE_TEMPLATE/readiness_gap.yml` for work that moves code quality, component quality, operational readiness, or handoff readiness toward the 9/10 bar.

Before opening a readiness issue, identify the evidence that proves the gap exists and the evidence that would prove it is resolved. This keeps the project from collecting vague cleanup work that nobody can finish.

## Release Readiness

Use `docs/RELEASE_READINESS_CHECKLIST.md` before claiming a release candidate or handoff milestone is ready. The checklist covers repository hygiene, required gates, Superadmin app creation, Temporal/primitive runtime, BFN, and handoff evidence.

## What Not To Do

- Do not remove tests just to make a broad command pass.
- Do not rename runtime keys or database concepts just to polish branding.
- Do not claim production readiness from `handoff:verify`; it is a structural gate.
- Do not add new provider dependencies without documenting env requirements.
