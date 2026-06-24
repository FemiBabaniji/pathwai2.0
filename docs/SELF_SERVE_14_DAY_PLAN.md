# Self-Serve 14-Day Build Plan

Goal: make the product viable for first self-serve consultants by fixing the trust path first: signup -> connect sources -> create engagement -> publish portal -> return later and still see the same state.

## Week 1

### Day 1: Persist portal state

Ship backend persistence for portal editor state: `widgets`, `currentStage`, `paymentState`, and draft/published payloads. Remove `localStorage` as the system of record.

### Day 2: Wire dashboard + preview to persisted state

Make `/dashboard` and portal preview load the saved state consistently across devices and sessions. Add save/reload/error behavior.

### Day 3: Add publish model

Introduce explicit draft vs published portal state, publish action, publish metadata, and rollback to last published state.

### Day 4: Add audit trail

Record portal edits, stage transitions, publish actions, source connects, and engagement creation in a usable event log.

### Day 5: Replace fake workspace setup

Create a real workspace/account settings model and remove the current setup-engagement workaround from onboarding.

### Day 6: Harden onboarding

Make first-run flow resumable and deterministic: sign up, create workspace, connect source, create first engagement, land in dashboard.

### Day 7: Source connection recovery

Tighten OAuth/connect flows with proper pending, success, failure, reconnect, and retry states inside the product.

## Week 2

### Day 8: Billing foundation

Integrate Stripe for trial, checkout, subscription state, and customer portal.

### Day 9: Plan enforcement

Enforce limits in product and API: workspaces, engagements, connectors, teammates, and gated upgrade prompts.

### Day 10: Permissions

Add minimal self-serve roles: workspace owner, teammate/editor, client viewer. Enforce in routes and UI.

### Day 11: Operational visibility

Add monitoring and failure surfacing for background sync, jobs, ingestion, and portal publish failures.

### Day 12: Support/admin tools

Add a lightweight admin/support surface for inspecting stuck onboarding, failed syncs, billing status, and portal publish state.

### Day 13: Product copy + empty states

Rewrite onboarding, dashboard, and setup copy so a new consultant can onboard without operator help. Remove prototype/demo language.

### Day 14: End-to-end hardening

Run full self-serve QA on the core path: signup, onboarding, connect source, create engagement, edit portal, publish, logout/login, second-device check, billing edge cases. Fix only launch blockers.

## Definition Of Done By Day 14

- No browser-local portal source of truth
- Real onboarding and workspace state
- Publishable and recoverable client portals
- Billing live
- Roles enforced
- Core support visibility
- Self-serve funnel tested end-to-end
