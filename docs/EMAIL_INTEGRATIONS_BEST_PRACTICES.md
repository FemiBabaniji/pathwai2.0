# Email Integrations Best Practices

This document summarizes current best practices for Gmail and Outlook-style email integrations, with a bias toward Artefact's engagement-scoped ingestion model.

It focuses on:

- OAuth and token handling
- mailbox identity resolution
- readiness and lifecycle states
- engagement scoping
- efficient sync patterns
- privacy and trust boundaries

## Executive Summary

For serious email integrations, "connected" is not enough.

A trustworthy system should treat an email source as ready only when all of the following are true:

1. OAuth completed successfully.
2. The mailbox identity is resolved and persisted.
3. The communication scope is explicitly configured.
4. The source is validated as eligible to sync.
5. Incremental sync state is initialized.

The main architectural recommendation is to promote email integrations into a first-class **Email Scope** model rather than scattering scope across generic integration settings.

## Primary Sources

- Google OAuth best practices: <https://developers.google.com/identity/protocols/oauth2/resources/best-practices>
- Google OAuth overview: <https://developers.google.com/identity/protocols/oauth2>
- Google web server OAuth flow and offline access: <https://developers.google.com/identity/protocols/oauth2/web-server>
- Gmail API scopes: <https://developers.google.com/workspace/gmail/api/auth/scopes>
- Gmail profile endpoint: <https://developers.google.com/workspace/gmail/api/reference/rest/v1/users/getProfile>
- Gmail sync guide: <https://developers.google.com/workspace/gmail/api/guides/sync>
- Gmail push notifications: <https://developers.google.com/workspace/gmail/api/guides/push>
- Microsoft Graph permissions overview: <https://learn.microsoft.com/en-us/graph/permissions-overview>
- Microsoft Graph best practices: <https://learn.microsoft.com/en-us/graph/best-practices-concept>
- Microsoft Graph delta query overview: <https://learn.microsoft.com/en-us/graph/delta-query-overview>
- Microsoft Graph list messages: <https://learn.microsoft.com/en-us/graph/api/user-list-messages>
- OAuth 2.0 Security BCP (RFC 9700): <https://www.ietf.org/rfc/rfc9700.html>
- NIST SP 800-63B: <https://pages.nist.gov/800-63-4/sp800-63b.html>

## What This Means for Artefact

For Artefact, email integrations are not a generic "connect Gmail" feature. They are a trust-sensitive ingestion system for engagement evidence.

That changes the quality bar:

- authorization must be durable and explainable
- mailbox identity must be resolved as first-party truth
- engagement communication scope must be explicit
- sync must be incremental and observable
- email-derived changes must cross a review boundary before they become engagement truth

The current product direction is correct, but the architecture should be evaluated as a source-authority system, not a connector gallery.

## 1. OAuth and Token Handling

### Best Practices

- Use Authorization Code flow for server-side apps.
- Store client credentials in secure server-side storage only.
- Store user refresh/access tokens securely at rest.
- Request the minimum scopes needed.
- Handle refresh token invalidation and reconnection as a normal lifecycle event.
- Treat redirect URI validation and state validation as mandatory.

### Why It Matters for Artefact

Artefact is not doing one-shot login. It needs durable delegated access to customer mailboxes for background or repeated sync. That means:

- offline access is required for Gmail-like providers
- token refresh is not optional
- token loss or invalidation must move the source into a degraded state

### Concrete Recommendations

- Keep exact redirect URI matching and state validation strict, per RFC 9700.
- Persist a canonical `auth_completed_at` and `last_token_refresh_at`.
- Persist which auth config or provider app was used to authorize the source.
- Separate `authorized` from `ready_to_sync`.
- On refresh failure, mark the source as degraded and require reconnect.
- Treat revocation and missing scopes as normal lifecycle transitions, not exceptional edge cases.

## 2. Mailbox Identity Resolution

### Best Practices

After OAuth, resolve the mailbox identity from the provider itself and persist it as source truth.

For Gmail, the cleanest mailbox identity source is the Gmail profile endpoint:

- `GET /gmail/v1/users/me/profile`
- returns `emailAddress`

Google's docs support this path directly via `users.getProfile`.

### Why It Matters for Artefact

Artefact currently needs mailbox identity to define engagement scope. If the provider is "connected" but mailbox identity is missing, the system cannot answer:

- whose mailbox was authorized
- whether the connected mailbox is actually part of the engagement
- whether a message belongs to the engagement communication boundary

### Concrete Recommendations

- Make mailbox identity resolution a required post-auth step.
- Persist:
  - `provider_account_email`
  - `provider_account_id` if available
  - `identity_resolved_at`
- Do not allow sync until mailbox identity is resolved.
- Do not rely on callback metadata alone if the provider can supply a first-party identity endpoint.
- Store the raw provider identity payload separately for debugging and future migrations.

### Implication for Outlook

For Microsoft integrations, identity fields can vary by tenant and account type. The system should treat provider account email resolution as an explicit step and store both:

- stable provider user ID
- best available mailbox address

Even if `mail` or `userPrincipalName` behavior varies by environment, the architectural rule remains the same: sync readiness cannot depend on a fuzzy or missing mailbox owner identity.

## 3. Principle of Least Privilege

### Best Practices

Both Google and Microsoft recommend minimum necessary scopes.

- Google recommends incremental authorization and minimum scopes.
- Microsoft Graph explicitly recommends least-privileged permissions.

### Why It Matters for Artefact

Artefact is reading mailbox content for engagement ingestion, not sending mail or acting broadly across unrelated resources.

### Concrete Recommendations

- Request read-only mailbox scopes first.
- Avoid bundling send permissions with read/sync permissions unless there is a separate user-facing feature that requires it.
- Ask for extra scopes in context, not at first connect.
- Display which capabilities are unlocked by which scopes.
- For Gmail, prefer the narrowest scope that still supports the required sync and metadata reads.
- For Outlook, prefer delegated Graph read scopes before broader mailbox permissions.

## 3A. Recommended Provider Capabilities By Stage

The system should not ask for every possible email capability on day one.

Recommended progression:

1. Connect and identify
   - provider login
   - mailbox identity lookup
   - no send permissions

2. Read and triage
   - message metadata
   - thread identifiers
   - limited body access when needed

3. Incremental operation
   - provider-native sync cursors
   - change notifications if needed

4. Advanced workflow
   - optional labels/folders
   - optional send/reply workflows

This keeps the permission story legible and reduces compliance friction during onboarding.

## 4. Canonical Source Lifecycle States

### Best Practices

A serious integration should use explicit backend states rather than loosely inferred UI status.

Recommended lifecycle:

- `draft`
- `awaiting_authorization`
- `authorized`
- `identity_unresolved`
- `scope_incomplete`
- `ready_to_sync`
- `syncing`
- `degraded`
- `revoked`

Recommended additional lifecycle metadata:

- `blocking_reasons[]`
- `last_successful_sync_at`
- `last_failed_sync_at`
- `last_failure_code`
- `last_failure_message`
- `provider_cursor_status`
- `needs_reconsent`

### Why It Matters for Artefact

This would have prevented multiple observed failures:

- draft integrations presenting as syncable
- "connected" integrations missing mailbox identity
- UI showing actions the backend cannot honor

### Concrete Recommendations

- Make the UI render directly from backend lifecycle state.
- Never show `Sync` unless the source is `ready_to_sync`.
- Surface the exact blocking reason in the integrations panel.
- Keep lifecycle transitions append-only in an audit trail for operator debugging.

## 5. Engagement Scope Must Be Explicit

### Best Practices

Email integrations should not be modeled as generic mailbox imports.

For Artefact's use case, scope should be explicit and inspectable:

- mailbox owner
- engagement participants used for communication scope
- start date
- optional end date
- optional sender/domain narrowing
- review/publication policy

### Why It Matters for Artefact

Participant-based scoping is directionally stronger than domain-only scoping, because real engagements often include:

- consultants on non-client domains
- advisors
- agencies
- contractors
- board members

But engagement participants and communication-scope participants are not always identical.

### Concrete Recommendations

- Introduce a first-class `email_scope` object instead of relying only on integration settings.
- Distinguish:
  - engagement members
  - communication-scope members
- Require an explicit start date for sync readiness.
- Allow optional narrowing via:
  - allowed senders
  - allowed domains
- Treat these as narrowing rules, not the primary scope definition.
- Store who configured the scope and when it last changed.

## 5A. Communication Scope Should Be Intentional

A serious system should avoid assuming that every engagement participant belongs in the communication scope.

Better model:

- `engagement_participants`
  - all known humans associated with the engagement
- `communication_scope_participants`
  - the subset whose email presence makes a message eligible

Why this matters:

- some observers should not widen mailbox eligibility
- some stakeholders matter for the engagement but not for inbox sync
- comms scope changes over time and should be reviewed intentionally

Recommended default:

- start from engagement participants as a draft suggestion
- require explicit confirmation for communication-scope participants on first email setup

## 6. Separate Hard Scope From Soft Policy

### Best Practices

Not all filters are equal.

For email ingestion, the system should distinguish:

- hard eligibility rules
- soft narrowing rules
- semantic policy
- review/publication controls

### Recommended Ordering

1. Hard scope:
   - mailbox owner present
   - message includes mailbox owner
   - message includes at least one communication-scope participant
   - message is within engagement time window

2. Optional narrowing:
   - allowed senders
   - allowed domains

3. Semantic policy:
   - room routing
   - block typing
   - object type constraints

4. Review/publication:
   - review required
   - auto-ingest eligibility
   - publication scope

This ordering should be visible in logs and operator tooling. If a message does not enter Artefact, the system should be able to say whether it failed:

- source readiness
- hard scope
- narrowing rules
- semantic policy
- review gating

### Why It Matters for Artefact

This makes the system explainable and debuggable. Users can tell whether something failed because:

- it was not in scope
- it was narrowed out
- it was accepted but queued for review

## 7. Prefer Incremental Sync, Not Re-Fetching Everything

### Best Practices

Both Gmail and Microsoft recommend incremental sync approaches:

- Gmail: full sync, then `history.list` for partial sync
- Microsoft Graph: delta query and optionally webhooks/change notifications

### Why It Matters for Artefact

Email integrations will become expensive and noisy if sync always behaves like a fresh pull.

### Concrete Recommendations

- Gmail:
  - store `historyId`
  - use full sync only for bootstrap or recovery
  - use `history.list` for incremental changes
- Outlook / Microsoft Graph:
  - use delta query for messages
  - use change notifications as a trigger if needed
- Store provider-native sync state, not only a generic `last_sync_at`
- Make bootstrap sync explicitly bounded, for example "from engagement start date" or "last N days" instead of "full mailbox".

## 7A. Use Push As A Trigger, Not As Truth

Provider notifications are useful for reducing polling, but they should not be treated as the canonical source of truth.

Recommended pattern:

- push notification arrives
- mark source as needing sync
- run provider-native incremental sync
- update internal cursor only after successful processing

This avoids missing state when notifications are delayed, duplicated, or dropped.

## 8. Minimize Overfetch

### Best Practices

Provider docs recommend efficient queries and minimal payloads:

- use `$select` in Microsoft Graph
- use minimal message formats or metadata when possible
- prefer thread/message metadata before full body fetch where practical

### Why It Matters for Artefact

Pulling broad mailbox content and constraining later is operationally weaker and worse for privacy than narrowing early.

### Concrete Recommendations

- Query only the fields the system needs for scope and triage first.
- Fetch full bodies only for messages that survive hard scope checks.
- Use provider-side filters where possible before local policy evaluation.
- Bound large mailbox backfills with pagination and checkpointing so retries do not restart from zero.

## 8A. Privacy and Data Retention

Mailbox integrations create privacy obligations immediately.

Recommended minimum standard:

- do not persist full message bodies unless they pass scope checks
- redact or omit unnecessary headers and attachments
- encrypt provider tokens and any sensitive sync state at rest
- define retention for rejected messages, queued items, and raw provider payloads
- separate operational logs from user-visible content

For Artefact specifically:

- "not in scope" messages should fail closed and leave as little residual data as possible
- review queues should clearly indicate derived content versus raw provider content
- operators should be able to inspect why a message was rejected without exposing the full message body unnecessarily

## 9. Review Is a Trust Boundary, Not a UX Decoration

### Best Practices

Email-derived state should be treated as proposed truth until approved, unless a narrow auto-ingest rule explicitly allows otherwise.

### Why It Matters for Artefact

Email contains:

- ambiguity
- social context
- partial decisions
- stale intent
- confidential noise

It should not be allowed to mutate engagement truth casually.

### Concrete Recommendations

- Keep email-derived content as candidate state by default.
- Restrict auto-ingest to low-risk note-like objects.
- Require review for:
  - decisions
  - approvals
  - scope changes
  - recommendations
- Record provenance from provider message or thread ID through queue item to accepted artefact block.

## 10. Make the System Explain Blocking Conditions

### Best Practices

Users should never need to infer why sync is blocked.

### Concrete Recommendations

The integrations panel should expose explicit readiness output such as:

- mailbox connected
- mailbox identity resolved
- engagement scope configured
- participant scope count
- start date set
- token valid
- sync cursor initialized
- ready to sync

If blocked, show one concrete reason at a time or a short checklist of unmet invariants.

Recommended user-facing copy pattern:

- `Authorized, but mailbox identity has not been resolved yet.`
- `Mailbox identified, but engagement communication scope is incomplete.`
- `Ready to sync engagement mail.`
- `Sync degraded: token refresh failed on March 17, 2026. Reconnect required.`

These are much more trustworthy than generic `connected` / `failed` labels.

## 11. Recommended Artefact Architecture

### Proposed Model

Treat email integrations as two linked objects:

1. `integration_source`
   - provider
   - auth state
   - token state
   - provider account identity
   - lifecycle state

2. `email_scope`
   - integration source id
   - engagement id
   - mailbox owner
   - communication-scope participants
   - since date
   - until date
   - narrowing rules
   - readiness result

This is stronger than storing everything in a generic settings blob.

### Suggested Email Scope Fields

- `mailbox_owner_email`
- `mailbox_owner_provider_id`
- `communication_scope_participant_emails[]`
- `engagement_since_date`
- `engagement_until_date`
- `allowed_senders[]`
- `allowed_domains[]`
- `scope_confirmed_by`
- `scope_confirmed_at`
- `readiness_state`
- `readiness_reasons[]`

### Recommended Invariants

- A source cannot sync until mailbox identity is resolved.
- A source cannot sync until engagement communication scope is valid.
- The UI must not show `Sync` unless the backend says `ready_to_sync`.
- Communication scope should be inspectable in the UI.
- Review should remain the default trust boundary for email-derived changes.
- Incremental sync state should use provider-native cursors.
- Source ownership and source scope changes should be auditable.

## 12. Best Next Moves for This Repo

1. Add first-class backend lifecycle states for email readiness.
2. Add a first-class `email_scope` model instead of relying only on settings.
3. Resolve Gmail mailbox identity via `users.getProfile` after OAuth and persist it.
4. Add a comparable Outlook identity-resolution step using Microsoft provider identity data.
5. Move from date-based broad fetches toward provider-native incremental sync:
   - Gmail `history.list`
   - Microsoft delta query
6. Distinguish engagement participants from communication-scope participants.
7. Keep the engagement integrations surface as the one authoritative source UI.

## 13. Implementation Checklist

### Backend

- Persist provider mailbox identity after OAuth before marking the source ready.
- Split `connected` from `ready_to_sync` in the database and API.
- Add explicit readiness evaluation that returns blocking reasons.
- Persist provider-native cursors:
  - Gmail `historyId`
  - Outlook delta token
- Add structured sync outcome logging:
  - messages fetched
  - messages scope-rejected
  - messages queued
  - messages auto-ingested
  - provider failures

### UX

- Show one authoritative engagement email integrations panel.
- Replace generic `connected` labels with readiness-based status.
- Show the mailbox owner, scope participants, and time window together.
- Keep `Sync` disabled until readiness is complete.
- Expose the exact blocker without forcing users into logs.

### Security and Compliance

- Verify least-privilege scopes for both Gmail and Outlook.
- Ensure token storage and rotation handling are encrypted and auditable.
- Define retention rules for rejected messages and raw provider payloads.
- Avoid storing full message bodies before scope admission unless required for provider mechanics.

### Testing

- Test OAuth success with missing identity resolution.
- Test ready source with empty communication scope.
- Test out-of-scope messages that should be rejected.
- Test reconnect after revoked consent.
- Test bootstrap sync followed by incremental sync with provider cursor reuse.

## Notes for Artefact Engineering

This document is intentionally opinionated.

The main lesson from the current system behavior is that email integrations are not "connector features." They are authority systems. Treating them that way leads to cleaner backend states, more trustworthy UX, and safer ingestion behavior.
