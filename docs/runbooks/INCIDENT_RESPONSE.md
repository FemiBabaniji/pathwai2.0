# Incident Response Runbook

**Owner:** Femi Babaniji with Michael Pereira as business escalation owner
**Applies to:** security incidents, privacy incidents, data-loss incidents, and material production abuse events
**Last updated:** 2026-04-30

## When To Use This Runbook

Use this runbook when any of the following is true:

1. There is suspected unauthorized access to customer, founder, or operator data.
2. There is suspected data exfiltration, credential compromise, or admin-account misuse.
3. A third-party vendor incident may affect CoArray data.
4. A production outage may have corrupted or exposed sensitive data.
5. A regulator, customer, or partner reports a credible privacy or security concern.

For database-loss or restore-specific recovery, also run [DISASTER_RECOVERY.md](./DISASTER_RECOVERY.md).

For attack-volume or edge-abuse events, also run [ddos.md](./ddos.md).

## Roles

- `Incident commander`: Femi Babaniji by default; owns timeline, decisions, and severity.
- `Technical lead`: Femi Babaniji by default; owns containment, investigation, and remediation.
- `Communications lead`: Michael Pereira by default; owns internal and external updates.
- `Evidence scribe`: Femi Babaniji by default; preserves logs, screenshots, identifiers, and decisions.
- `Business owner`: Michael Pereira; approves customer-impacting tradeoffs and major notifications.

One person can hold multiple roles in a small incident, but all roles must be assigned explicitly at declaration time.

## Severity Levels

### Sev 1

Active or likely active breach, confirmed sensitive-data exposure, confirmed admin compromise, or business-critical outage with a security/privacy angle.

- acknowledge within `15 minutes`
- open incident channel immediately
- pause risky automation or outbound messaging if needed
- engage leadership and legal or outside counsel immediately

### Sev 2

Contained or limited-scope security/privacy issue, suspicious privileged action, or high-risk vendor incident without confirmed broad exposure.

- acknowledge within `1 hour`
- assign incident commander and technical lead
- preserve logs and begin scoped investigation

### Sev 3

Low-impact security bug, blocked attack, policy near-miss, or isolated operational issue with no evidence of active compromise.

- acknowledge within `1 business day`
- create investigation ticket
- document findings and corrective action

## Response Steps

### 1. Declare

- Create an incident ID in the format `INC-YYYYMMDD-XX`.
- Assign the five roles above.
- Record detection time, reporter, suspected blast radius, and current severity.

### 2. Contain

- Revoke or rotate compromised credentials.
- Disable impacted workflows, webhooks, campaigns, or connectors if they expand blast radius.
- If the issue involves privileged access, freeze further approvals or operator mutations until scope is understood.
- If needed, put the system into a degraded or read-only mode.

### 3. Preserve Evidence

- Save request IDs, audit event IDs, user IDs, tenant IDs, and timestamps.
- Export relevant logs from Supabase, Vercel, Cloudflare, Sentry, Stripe, Resend, and any involved connector.
- Take screenshots of dashboards before changing state.
- Do not delete suspicious records unless containment requires it; prefer disable, revoke, or isolate first.

### 4. Assess Scope

- What data was touched
- Which tenants or founders were affected
- Whether exposure was internal-only, tenant-limited, or public
- Whether third-party systems are involved
- Whether legal, contractual, or regulatory notification may be required

### 5. Notify Internally

- Update leadership once the initial scope is known.
- Engage the system owner for any third-party vendor involved.
- Engage finance if Stripe or billing data is involved.
- Engage operations if tenant campaigns, invites, or workflows are impacted.

### 6. Notify Externally If Required

- Contact the affected vendor if their system is part of the blast radius.
- Notify affected customers or founders when there is a meaningful data, access, or service impact.
- Engage counsel to determine any statutory or contractual notice deadlines.

This runbook does not set a legal deadline itself. Notification timing must be confirmed case by case.

### 7. Recover

- Remove malicious persistence.
- Restore data or service using the disaster recovery runbook if needed.
- Validate that fixes actually close the root cause.
- Re-enable paused workflows only after the incident commander signs off.

### 8. Close

- Write a short incident summary.
- Capture customer or founder communications sent.
- Record corrective actions with owners and due dates.
- Add or update evidence in `docs/compliance/evidence/`.

## Minimum Notification Matrix

| Scenario | Notify internally | External notice |
| --- | --- | --- |
| confirmed founder or customer data exposure | leadership, engineering, legal/counsel, business owner | affected parties and regulators if counsel determines required |
| admin credential compromise | leadership, engineering, business owner | vendor notice if provider account compromised; customer notice if data impact exists |
| Stripe or billing issue | leadership, engineering, finance | Stripe support and affected customers if billing impact exists |
| Resend or email delivery security issue | leadership, engineering, ops | Resend support and affected customers if message or recipient data is impacted |
| vendor-side incident with unclear blast radius | leadership, engineering, business owner | vendor first, then affected customers if CoArray data is implicated |

## Post-Incident Output

Create a record in `docs/compliance/evidence/` with:

- incident ID
- dates and times
- systems involved
- severity
- root cause
- data affected
- notifications sent
- remediation items

If the issue exposed a control gap, update the relevant compliance document in `docs/compliance/` in the same change set.
