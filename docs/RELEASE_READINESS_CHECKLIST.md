# Release Readiness Checklist

Use this checklist before claiming the handoff is ready for a new developer, demo owner, or production-adjacent release candidate.

## 1. Repository Hygiene

- [ ] `main` is clean: `git status --short --branch`
- [ ] Dependencies install with the pinned Node version: `nvm use && npm ci`
- [ ] `package.json`, `package-lock.json`, `.nvmrc`, `.env.example`, `compose.yml`, and `.github/workflows/handoff-ci.yml` are in sync.
- [ ] No required handoff artifact lives only on one developer's machine.
- [ ] Large generated files and temp artifacts remain excluded unless intentionally product-owned.

## 2. Required Green Gate

```bash
npm run handoff:verify
npm run handoff:typecheck
npm run handoff:lint
npm run handoff:smoke
npm run handoff:status
```

- [ ] `handoff:verify` passes.
- [ ] `handoff:typecheck` passes.
- [ ] `handoff:lint` passes.
- [ ] `handoff:smoke` passes.
- [ ] `docs/HANDOFF_STATUS.md` is refreshed after meaningful changes.
- [ ] Any new blocker is recorded in `docs/KNOWN_LIMITATIONS.md`.

## 3. Promotion Gates

These gates are required before calling the repo production-adjacent rather than handoff-adjacent.

```bash
npm run typecheck
npm run lint
npm run test:accelerator:platform
npm run test:temporal:worker
npm audit --audit-level=high
```

- [ ] TypeScript is green or every remaining failure has an accepted, dated risk note.
- [ ] Lint is green or warnings are explicitly waived with an owner.
- [ ] Accelerator platform tests are green.
- [ ] Temporal worker tests are green, or a real external-service blocker is documented.
- [ ] High/critical dependency advisories are resolved or accepted with owner and expiry.

## 4. Superadmin App-Creation Flow

- [ ] `/admin/accelerator/solutions` loads.
- [ ] Tenant selector shows the expected tenant options.
- [ ] Demo tenant creation works in local/demo mode.
- [ ] Domain verification state is visible and understandable.
- [ ] Create solution produces a draft and routes into the design workspace.
- [ ] Design workspace can save object class, widgets, source setup, metric contracts, and access settings.
- [ ] Create portal binds a portal id to the draft.
- [ ] Prepare signed publish intent produces evidence and confirmation phrase.
- [ ] Publish rejects stale, expired, or mismatched evidence.
- [ ] Publish succeeds only with a valid signed intent and expected operator identity.

## 5. Temporal And Primitive Runtime

- [ ] Temporal server starts locally.
- [ ] Temporal UI is reachable.
- [ ] Accelerator worker starts on the documented task queue.
- [ ] Publish/provisioning workflows are visible in Temporal UI.
- [ ] Primitive runtime page shows module and connection state.
- [ ] Primitive execution/audit records are inspectable where persistence is configured.
- [ ] Object-store artifact path is configured and writable.

## 6. BFN In-Code Accelerator

- [ ] `bfn_networking` preset still declares the intended pages, shell, widget set, source mapping, and RBAC.
- [ ] `/bfn-uoft/directory` resolves tenant, access, directory data, filters, and profile details.
- [ ] `/bfn-uoft/dashboard/*` pages respect enabled-page and role checks.
- [ ] Demo admin bypass remains local/demo-only.
- [ ] Seed scripts for BFN demo founders are documented and safe to run intentionally.
- [ ] BFN-specific behavior is either intentionally preset-specific or moved into shared accelerator modules.

## 7. Handoff Evidence

- [ ] README explains Superadmin app creation, Temporal provisioning, primitive runtime, and BFN.
- [ ] `HANDOFF.md` first-day checklist is current.
- [ ] `ARCHITECTURE.md` names the critical runtime boundaries.
- [ ] `docs/NEXT_DEVELOPER_MAP.md` tells a new developer where to start.
- [ ] `docs/HANDOFF_DEMO_SCRIPT.md` can be followed without hidden context.
- [ ] `docs/QUALITY_GATES.md` matches package scripts and CI.
- [ ] PRs use `.github/PULL_REQUEST_TEMPLATE.md`.
- [ ] Bugs and readiness gaps use the issue templates.

## 8. Release Decision

Do not promote if any unchecked item above is a core runtime, security, or ownership risk.

When promoting, record:

- commit SHA;
- Node version;
- commands run;
- Supabase/Temporal/provider requirements used;
- known accepted risks;
- owner for the next remediation tranche.
