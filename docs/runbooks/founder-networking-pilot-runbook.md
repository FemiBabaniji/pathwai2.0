# Founder Networking Pilot Runbook

Status: Proposed live pilot runbook  
Last Updated: 2026-04-30

## Goal

Run one small founder-facing pilot that exercises the real networking workflow end to end:

- intake or existing founder portal bootstrap
- portal-ready notification
- founder portal visit
- contextualization submission
- AI proposal review
- founder confirmation
- controller mutation
- tenant refresh
- founder matching and operator follow-up visibility

This runbook is for a real usage pilot with:

- `5-10` founders
- `1-2` operators
- one accelerator tenant

Use this alongside:

- [FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md](/Users/femiade/CoArray/docs/FOUNDER_NETWORKING_PORTAL_SYSTEM_SPEC.md:1)
- [ANALYTICS_AND_HEALTH_SCORING.md](/Users/femiade/CoArray/docs/ANALYTICS_AND_HEALTH_SCORING.md:1)
- [SYSTEM_CONNECTION_AND_USER_FLOW.md](/Users/femiade/CoArray/docs/SYSTEM_CONNECTION_AND_USER_FLOW.md:1)
- [OPERATOR_WORKSPACE.md](/Users/femiade/CoArray/docs/OPERATOR_WORKSPACE.md:1)

## Pilot Scope

Use one accelerator tenant with a low-risk cohort and no custom workflow branches during the pilot.

Include founders who:

- have a valid founder email
- can access the portal on desktop or mobile
- are willing to submit at least one real update
- represent a mix of sparse and stronger profiles

Do not include founders who:

- require operator-reviewed high-risk profile changes before publishing
- are missing valid contact access
- are blocked by pending trust or account-claim issues

## Roles

### Primary operator

- owns daily checks
- monitors the operator workspace
- reviews proposal and campaign issues
- records pilot findings

### Backup operator

- covers the afternoon check window
- confirms incidents and founder-impact severity
- helps with same-day founder follow-up

### Founders

Each founder is asked to:

1. open the portal-ready link
2. review the initial networking profile
3. submit at least one `text`, `context`, or `update` input
4. review one AI proposal
5. confirm, edit, or reject at least one proposal
6. revisit matching/discovery after their update

## Pilot Dates

Timezone: `America/Toronto`

| Date | Day | Owner | Required outcome |
| --- | --- | --- | --- |
| `2026-05-04` | Monday | Operator | Freeze cohort list, tenant, and operator coverage |
| `2026-05-05` | Tuesday | Operator | Run pre-pilot smoke checks and confirm rollout flags |
| `2026-05-06` | Wednesday | Operator | Dry-run one internal founder journey end to end |
| `2026-05-07` | Thursday | Operator | Prepare founder messaging and operator issue log |
| `2026-05-08` | Friday | Operator | Final go/no-go review for Wave 1 |
| `2026-05-11` | Monday | Founder + operator | Send Wave 1 portal-ready notifications to first `3-5` founders |
| `2026-05-12` | Tuesday | Founder + operator | Confirm first founder submissions and proposal reviews |
| `2026-05-13` | Wednesday | Founder + operator | Confirm first founder confirmations and tenant refresh visibility |
| `2026-05-14` | Thursday | Operator | Mid-pilot audit and issue triage |
| `2026-05-15` | Friday | Operator | Decide whether Wave 2 is allowed to proceed |
| `2026-05-18` | Monday | Founder + operator | Send Wave 2 portal-ready notifications to remaining `2-5` founders |
| `2026-05-19` | Tuesday | Founder + operator | Confirm second-wave contextualization and proposal activity |
| `2026-05-20` | Wednesday | Founder + operator | Confirm second-wave discovery refresh and operator follow-up |
| `2026-05-21` | Thursday | Operator | Compile findings, metrics, and failure counts |
| `2026-05-22` | Friday | Operator + product/engineering | Final pass/fail readout |

Do not move from Wave 1 to Wave 2 unless the `2026-05-15` gate passes.

## Pre-Pilot Checks

Complete these on `2026-05-05`.

1. Run:

```bash
./node_modules/.bin/tsc --noEmit --incremental false
./node_modules/.bin/vitest run \
  tests/api/founder-intake.route.test.ts \
  tests/api/founder-profile.route.test.ts \
  tests/api/founder-profile-ai-note.route.test.ts \
  tests/api/founder-profile-proposals.route.test.ts \
  tests/api/founder-network.route.test.ts \
  tests/api/founder-journey-smoke.test.ts
```

2. Confirm the pilot tenant has:
   - accelerator product config
   - founder portal template/preset enabled
   - founder-context-agent rollout enabled
   - founder intro recommendations enabled
   - founder AI search enabled if discovery search is in scope

3. Confirm the primary operator can open:
   - accelerator operator workspace
   - campaign studio
   - rollout controls

4. Confirm the founder campaign delivery path is live for the pilot tenant.

5. Confirm the pilot issue log exists with these columns:
   - `reported_at`
   - `founder_or_operator`
   - `portal_id`
   - `severity`
   - `surface`
   - `symptom`
   - `workaround`
   - `owner`
   - `status`

## Founder Script

Send this exact sequence to every pilot founder.

### Step 1: Open the portal

- Open the portal-ready link within `24` hours.
- Confirm the profile looks like a networking portal, not an admin form.

### Step 2: Review the visible profile

- Check founder identity, startup summary, goals, and contact surfaces.
- If something is clearly wrong, report it before submitting new context.

### Step 3: Submit one real update

Submit one of:

- a short founder bio or positioning update
- a new traction or milestone update
- a networking/support request
- a context note that improves matching

### Step 4: Review the AI proposal

- open the proposal review surface
- confirm whether the proposal is accurate
- choose one action:
  - `Confirm`
  - `Edit` then confirm
  - `Reject`

### Step 5: Check discovery after confirmation

- wait for the system refresh
- revisit networking suggestions or founder matches
- report whether the updated profile feels more accurate/useful

### Step 6: Leave feedback

Every founder must answer:

1. Did the profile feel credible on first open?
2. Was it obvious where to add new information?
3. Did the AI proposal feel accurate enough to confirm?
4. Did the updated profile improve networking/discovery quality?

## Operator Script

### Daily check windows

Run the same checks at:

- `10:00` Eastern
- `16:00` Eastern

### What operators must review

1. Founder visit and response progress.
2. Proposal review backlog.
3. AI failure and policy-block signals.
4. Proposal persistence lag.
5. Tenant refresh lag after confirmed updates.
6. Campaign delivery failures and suppressions.

### Required operator actions

1. If a founder has not opened the portal within `24` hours, trigger one follow-up.
2. If a founder is blocked by auth, claiming, or save-to-account issues for more than `4` business hours, escalate to engineering the same day.
3. If proposal persistence or tenant refresh lag exceeds the red threshold below, pause new founder sends until the issue is understood.
4. If AI is budget-blocked or rollout-disabled for a pilot founder, stop that founder flow and log it as a pilot failure unless the block was explicitly planned.

## Daily Schedule

### `2026-05-04` Monday

- Select the pilot tenant.
- Confirm `5-10` founder participants and `1-2` operators.
- Freeze the participant list.

### `2026-05-05` Tuesday

- Run pre-pilot smoke checks.
- Confirm rollout flags and outbound delivery setup.
- Confirm operator access to workspace and campaigns.

### `2026-05-06` Wednesday

- Run one internal founder journey from portal ready through proposal confirm.
- Confirm tenant refresh becomes visible after confirmation.
- Log any blocker as `must-fix before Wave 1`.

### `2026-05-07` Thursday

- Draft founder-facing invite and reminder copy.
- Open the pilot issue log.
- Confirm who owns same-day founder support.

### `2026-05-08` Friday

- Review all unresolved blockers.
- Decide `go` or `no-go` for Wave 1.

### `2026-05-11` Monday

- Send Wave 1 to first `3-5` founders.
- Confirm delivery success by end of day.

### `2026-05-12` Tuesday

- Confirm at least `2` Wave 1 founders submitted context.
- Review early AI proposal accuracy issues.

### `2026-05-13` Wednesday

- Confirm at least `2` Wave 1 founders completed proposal review.
- Confirm tenant refresh becomes visible after each confirm event.

### `2026-05-14` Thursday

- Review all Wave 1 failures.
- Categorize issues into:
  - `pilot blocker`
  - `post-pilot fix`
  - `operator training`

### `2026-05-15` Friday

- Decide whether Wave 2 can proceed.
- Wave 2 only proceeds if all hard-stop criteria remain clear.

### `2026-05-18` Monday

- Send Wave 2 to remaining `2-5` founders.
- Repeat the same operator monitoring pattern.

### `2026-05-19` Tuesday

- Confirm second-wave context submissions.
- Review proposal accuracy and rejection reasons.

### `2026-05-20` Wednesday

- Confirm second-wave proposal confirmations.
- Confirm discovery refresh remains visible and timely.

### `2026-05-21` Thursday

- Compile pilot metrics.
- Count every failure and classify root cause.

### `2026-05-22` Friday

- Run final readout.
- Decide:
  - `pass`
  - `conditional pass`
  - `fail`

## Pass / Fail Criteria

### Hard-stop failures

Any one of these is an automatic pilot fail until fixed:

- founder-visible truth changes without `Confirm`
- a founder sees the wrong portal data
- tenant-wide discovery/matching shows the wrong founder after refresh
- a portal-ready or campaign email is sent to the wrong recipient
- proposal persistence is lost for any confirmed founder proposal
- tenant refresh stays stale for more than `60` minutes after a confirmed founder update

### Pilot scorecard

| Metric | Pass | Warning | Fail |
| --- | --- | --- | --- |
| Portal open rate within `48` hours | `>= 70%` | `50-69%` | `< 50%` |
| Context submission rate | `>= 60%` | `40-59%` | `< 40%` |
| Proposal confirm rate among founders who received proposals | `>= 50%` | `30-49%` | `< 30%` |
| AI proposal failure rate | `< 10%` | `10-19%` | `>= 20%` |
| Budget-blocked AI requests | `0` | n/a | `>= 1` |
| Rollout-disabled founder requests | `0` | n/a | `>= 1` |
| Proposal persistence lag p95 | `<= 5 min` | `> 5 min and <= 15 min` | `> 15 min` |
| Tenant refresh lag p95 | `<= 15 min` | `> 15 min and <= 30 min` | `> 30 min` |
| Campaign delivery failure rate | `< 5%` | `5-15%` | `> 15%` |
| Campaign delivery suppression rate | `< 10%` | `10-20%` | `> 20%` |

### Final decision rule

- `Pass`: no hard-stop failures and at least `8/10` scorecard metrics are in `Pass`
- `Conditional pass`: no hard-stop failures and at least `6/10` scorecard metrics are in `Pass`, with all remaining metrics in `Warning`
- `Fail`: any hard-stop failure, or fewer than `6/10` scorecard metrics in `Pass`

## Evidence To Save

Archive these by `2026-05-22`:

- founder invite/delivery counts
- operator issue log
- proposal failure counts and reasons
- budget-blocked and rollout-disabled request counts
- proposal persistence lag summary
- tenant refresh lag summary
- campaign delivery failure/suppression summary
- final founder feedback notes
- final operator recommendation

## Follow-Up After The Pilot

If the pilot passes:

1. fix all `Warning` issues before broader rollout
2. keep the same metrics active for the next tenant
3. expand only one cohort size step at a time

If the pilot fails:

1. stop new founder sends
2. keep the pilot tenant in limited rollout
3. fix every hard-stop failure before scheduling a second pilot window
