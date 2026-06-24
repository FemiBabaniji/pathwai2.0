# Accelerator Tenant-Controlled Auth And Security Plan

## Purpose

This plan defines production authentication and security for Accelerator portals
where each tenant controls who can log in, which role they receive, and what
tenant objects they can access.

It follows:

- `ACCELERATOR_FULL_TECH_STACK_INTRODUCTION_PLAN.md`
- `ACCELERATOR_OPERATOR_PRODUCTION_SOLUTION_BUILDER_PLAN.md`
- `ACCELERATOR_UI_WORKFLOW_BACKEND_MCP_VALIDATION_PLAN.md`
- `ACCELERATOR_MIPAD_FIRST_CLIENT_IMPLEMENTATION_PLAN.md`

The goal is a reusable security layer for MIPAD and future tenants, not a
custom login gate per client.

```text
identity provider session
  -> tenant access policy
  -> membership or invitation decision
  -> tenant role and object relationships
  -> RLS, OpenFGA, primitive policy, MCP policy
  -> audited portal/workspace access
```

## Research Anchors

- Next.js separates authentication, sessions, and authorization, and recommends
  production auth providers: https://nextjs.org/docs/app/guides/authentication
- Supabase SSR auth uses cookie-backed browser/server clients and server-side
  claims validation: https://supabase.com/docs/guides/auth/server-side/creating-a-client
- Supabase warns authenticated session-refresh routes must avoid ISR/shared
  caching: https://supabase.com/docs/guides/auth/server-side/advanced-guide
- Supabase RLS must be enabled on exposed tables and policies act like implicit
  query filters: https://supabase.com/docs/guides/database/postgres/row-level-security
- OWASP treats session identifiers as active credentials and recommends
  risk-based reauthentication:
  https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html
  https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- OpenFGA recommends business-specific authorization models and organization
  context checks for multi-tenant systems:
  https://openfga.dev/docs/best-practices/modeling
  https://openfga.dev/docs/modeling/organization-context-authorization

## Current Repo Reality

The repo already has important pieces:

- `src/lib/tenant/auth.ts` resolves tenant membership and gates routes by role.
- `src/lib/tenant/invitations.ts` supports hashed tokens, hierarchy guards,
  expiry, revocation, acceptance, and membership audit events.
- RLS tests prove gated JSON is hidden from tenant members.
- `authorization/openfga.ts`, primitive policy, tenant-boundaries, middleware
  protection, and rate-limit tests already cover parts of the enforcement chain.

Main gaps: tenant login policy is not first-class, admission rules are not yet
versioned data, route auth/RLS/OpenFGA/MCP/cache are not tied to one
`TenantSecurityContext`, tenant admins lack UI controls for domains/invites/SSO
/MFA/sessions, and service-role paths need stricter boundaries and tests.

## Security Thesis

Authentication proves identity. It does not prove tenant access.

Every protected request should resolve:

```text
user identity
  -> active tenant
  -> tenant access policy version
  -> membership or invite grant
  -> tenant role
  -> object relationships
  -> requested surface
  -> authorization decision
```

The tenant controls admission. Accelerator controls enforcement.

## Tenant Access Modes

Add a versioned `tenant_access_policy` contract.

| Mode | Meaning | Example |
| --- | --- | --- |
| `invite_only` | Only accepted tenant invitations can enter. | Private MIPAD honoree dashboard. |
| `domain_allowlist` | Email domain can request or join with tenant-defined default role. | Organization staff. |
| `domain_plus_invite` | Domain must match and invitation must exist. | High-trust client room. |
| `sso_required` | Login must come through configured SSO/OIDC provider. | Enterprise tenant. |
| `approval_required` | User can request access; tenant owner/admin approves. | Community member portal. |
| `public_application` | Public intake allowed, dashboard access requires approval. | Nomination or intake flow. |

Do not encode these modes in route code. Route code should ask the access
policy evaluator for a decision.

## Roles And Capabilities

Keep simple tenant roles, then map them to capabilities.

| Role | Tenant-controlled use | Baseline capabilities |
| --- | --- | --- |
| `owner` | Accountable tenant owner. | billing, security policy, member admin, all data. |
| `admin` | Tenant operator. | invite members, manage roles below admin, configure portals. |
| `editor` | Day-to-day staff. | edit records, manage requests, run approved primitives. |
| `viewer` | Read-only stakeholder. | view allowed dashboards and exports. |
| `member` | Portal subject, honoree, founder, or client. | edit own profile and respond to requests. |
| `external` | Guest, sponsor, applicant, reviewer. | scoped room or intake access only. |

Implementation detail: existing `TenantRole` can remain for workspace roles,
but portal-object access should add relationship tuples for `member` and
`external` rather than overloading workspace roles.

## New Contracts

### `TenantSecurityContext`

```text
tenantId, tenantSlug, host, routeFamily, userId, email, authProvider,
sessionId, tenantRole, membershipId, accessPolicyId, accessPolicyVersion,
relationshipModelVersion, authTime, sessionIssuedAt, sessionExpiresAt,
riskLevel, mfaSatisfied
```

Pass this context to route handlers, server actions, primitive runtime, OpenFGA
checks, MCP tools/resources, workers, cache tag builders, and audit logging.

### `TenantAccessPolicy`

```text
id, tenantId, version, mode, allowedEmailDomains, blockedEmailDomains,
defaultRole, requiresMfa, requiresSso, ssoProviderIds, inviteExpiryHours,
approvalRequired, portalAccessRules, createdBy, createdAt, publishedAt
```

### `TenantAdmissionDecision`

```text
allowed, reason, tenantId, userId, email, role,
source: membership | invitation | domain | sso | approval | public_intake,
requiresMfa, requiresApproval, requiresReauth, auditLabels
```

## Data Model Additions

Add or formalize tables:

| Table | Purpose |
| --- | --- |
| `tenant_access_policies` | Versioned tenant login/admission policy. |
| `tenant_identity_providers` | SSO/OIDC/SAML configuration metadata. |
| `tenant_member_sessions` | Tenant-scoped session audit and risk state. |
| `tenant_access_requests` | Approval queue for people requesting access. |
| `tenant_security_events` | Immutable audit events for login, denial, role change, policy change. |
| `tenant_relationship_tuples` | Optional local outbox/mirror for OpenFGA tuples. |

All tables in exposed schemas must have RLS enabled. Policies should explicitly
check authenticated users and tenant membership, not rely on UI filtering.

## Request Flow

### Login

```text
/auth/login
  -> identity provider authenticates user
  -> callback validates token/claims
  -> resolve requested tenant from host, slug, or next path
  -> evaluate tenant access policy
  -> create or update membership/session if policy allows
  -> record tenant_security_event
  -> redirect to tenant dashboard or approval state
```

### Protected Workspace Route

```text
server page/route
  -> loadServerUserContext
  -> resolve active tenant
  -> build TenantSecurityContext
  -> requireTenantCapability(capability)
  -> OpenFGA object check when object-specific
  -> read data through RLS-safe client or approved service boundary
```

### Portal Member Route

```text
portal route
  -> resolve user session
  -> resolve portal object and tenant
  -> evaluate relationship: member can_read/can_write own object
  -> build primitive actor with tenant and portal scope
  -> route writes through source events, never direct dashboard mutation
```

### MCP Tool Or Resource

```text
MCP request
  -> authenticate tool caller
  -> map caller to tenant/security context
  -> check tenant policy and OpenFGA relationship
  -> run primitive policy
  -> return redacted or raw context based on decision
```

## UI Controls For Tenants

Add a Security area inside current Accelerator workspace styling:

```text
Settings
  -> Security
  -> Access policy
  -> Members
  -> Invitations
  -> Access requests
  -> Identity providers
  -> Sessions
  -> Audit log
```

Required controls: choose access mode, manage allowed domains, require invite
/approval/MFA/SSO, set default roles, send/revoke/resend/expire invitations,
approve access requests, change roles with hierarchy guards, remove members,
revoke sessions, and view policy/audit events.

Tenant admins should control admission settings. They should not edit raw RLS,
OpenFGA models, or primitive policy code.

## Cache And Session Rules

- Authenticated routes are dynamic and must not use ISR.
- Responses that refresh sessions must be `private, no-store`.
- Cache tags must include tenant id, policy version, relationship model version,
  and redaction mode when user-specific data is projected.
- Membership cache TTL should stay short; security policy changes must
  invalidate membership, route, primitive, MCP, and widget projection caches.
- Do not trust client-provided tenant slug alone. Always resolve tenant from
  host/slug and compare to membership.

## Primitive And MCP Integration

Primitive actors should be built from `TenantSecurityContext`.

Required changes:

- Extend primitive actor metadata with `membershipId`, `accessPolicyVersion`,
  `relationshipModelVersion`, `mfaSatisfied`, and `riskLevel`.
- Require tenant security context for `operator`, `founder`, `member`, `mcp`,
  and `ai` surfaces.
- Deny raw document context when relationship check or MFA requirement fails.
- Include admission decision id and security event id in primitive run metadata.
- Make MCP resources tenant-scoped, relationship-checked, release-aware, and
  redaction-aware.

## MIPAD First-Client Application

For MIPAD, start with:

```text
mode: invite_only
requiresMfa: true for owner/admin
requiresApproval: false for invited honorees
defaultRole: member for honoree invitations
owner/admin: MIPAD operators
member: honoree dashboard user
external: speaker bureau guest or sponsor room guest
```

MIPAD security proof:

- MIPAD owner invites an honoree.
- Honoree accepts and can only view/edit their own portal object.
- MIPAD admin can view all honoree readiness dashboards.
- Sponsor guest can only view sponsor room resources.
- MCP resource for honoree context redacts raw documents unless relationship and
  MFA requirements are satisfied.

## Implementation Phases

### Phase 1: Contract And Policy Layer

Add security context, access policy, admission decision, evaluator, fixtures,
and access-mode tests. Split all new files under 350 lines.

### Phase 2: Database And RLS

Add migrations for policies, identity providers, access requests, sessions,
relationship tuple outbox, and security events. Enable RLS, cross-tenant denial
tests, and no-service-role route authorization tests.

### Phase 3: Workspace Security UI

Add Security settings routes using existing workspace primitives, universal
tables, filter tabs, search bars, drawers, action menus, and audit views.

### Phase 4: Runtime Integration

Replace ad hoc membership checks with `requireTenantCapability`, feed
`TenantSecurityContext` into primitive/OpenFGA checks, invalidate security-aware
caches, and add primitive/MCP redaction tests.

### Phase 5: MIPAD Pilot

Configure MIPAD as `invite_only`, invite honorees, add member relationship
tuples, and validate owner/admin/honoree/external browser plus MCP flows.

## Test Gates

- Unit: access policy evaluator, role hierarchy, domain rules, invitations,
  risk flags, MFA requirement decisions.
- Unit: OpenFGA relationship check builders and cache scopes.
- Unit: primitive policy receives tenant security context.
- Unit: middleware edge protection, rate limits, redirect safety, cookie
  options, tenant host boundaries.
- Integration: RLS cross-tenant denial for every new table.
- Integration: invite accept creates membership and audit event exactly once.
- E2E: tenant owner configures policy, invites member, member logs in, denied
  user cannot enter, object-scoped portal access works.
- MCP harness: caller cannot fetch another tenant's resources and raw document
  context redacts unless policy permits.

## Production Acceptance Gates

- Tenant controls login mode, allowed domains, invitations, SSO/MFA settings,
  access requests, members, roles, sessions, and revocation.
- Every protected route resolves `TenantSecurityContext`.
- Every canonical table has RLS and cross-tenant denial tests.
- Every object-specific action has an OpenFGA or equivalent relationship check.
- Every mutation runs through primitives or approved tenant service boundaries.
- Every login, denial, invitation, role change, session revoke, and policy
  change emits a security audit event.
- Authenticated routes are never statically cached.
- Service-role clients are only used behind explicit server boundaries and
  never as a substitute for user authorization.
- MCP and AI context use the same tenant policy and relationship gates as UI.
