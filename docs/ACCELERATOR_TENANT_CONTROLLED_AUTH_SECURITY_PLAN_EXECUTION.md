# Accelerator Tenant-Controlled Auth Security Plan Execution

Date: 2026-05-16

## Gate 1: Contract And Policy Layer

Implemented:

- Added versioned tenant security contracts:
  - `TenantSecurityContext`
  - `TenantAccessPolicy`
  - `TenantAdmissionDecision`
  - tenant relationship tuples
- Added tenant admission evaluator for:
  - `invite_only`
  - `domain_allowlist`
  - `domain_plus_invite`
  - `sso_required`
  - `approval_required`
  - `public_application`
- Added explicit developer bypass logic that grants full capabilities only
  outside production.

Audit:

- Engineer criticism: A developer bypass that can activate in production is a
  latent privilege-escalation bug.
- Response: Production bypass attempts return
  `developer_bypass_disabled_in_production`; dev/test bypasses become audited
  `TenantSecurityContext` values with `developerBypass.active = true`.
- Result: Passed.

## Gate 2: Database And RLS

Implemented:

- Added migration `180_accelerator_tenant_security.sql`.
- Added RLS-backed tables:
  - `tenant_access_policies`
  - `tenant_identity_providers`
  - `tenant_member_sessions`
  - `tenant_access_requests`
  - `tenant_security_events`
  - `tenant_relationship_tuples`

Audit:

- Engineer criticism: A policy evaluator without durable policy/session/event
  tables would remain an in-memory convention.
- Response: The security data model is now durable and RLS-enabled; static tests
  assert each table is created and has RLS enabled.
- Result: Passed.

## Gate 3: Workspace Security UI Contract

Implemented:

- Added a UI control contract for:
  - access policy
  - members
  - invitations
  - access requests
  - identity providers
  - sessions
  - audit log

Audit:

- Engineer criticism: Tenant admins should operate security controls, not raw
  RLS/OpenFGA/primitive policy internals.
- Response: `TENANT_SECURITY_UI_CONTROLS` maps controls to capabilities and
  asserts no control exposes raw policy internals.
- Result: Passed.

## Gate 4: Runtime, Primitive, OpenFGA, MCP Integration

Implemented:

- Primitive actors can now be built from `TenantSecurityContext`.
- Primitive policy decisions include:
  - membership id
  - tenant access policy version
  - relationship model version
  - MFA state
  - risk level
  - admission decision id
  - security event id
- OpenFGA relationship checks and cache scopes include tenant policy and
  relationship model dimensions.
- MCP redaction uses the same tenant capability and relationship checks.

Audit:

- Engineer criticism: The MCP server registered MIPAD resources without passing
  caller security context, while the payload builder allowed anonymous reads.
  That would turn a small default into a serious cross-tenant security gap.
- Response: MIPAD MCP payloads now fail closed with
  `tenant_security_context_required` unless a `TenantSecurityContext` is passed.
  The MCP server resource handler resolves and passes caller context. Local/test
  runs may use explicit `ACCELERATOR_MCP_DEV_BYPASS=1`; production cannot.
- Result: Passed.

## Gate 5: MIPAD Pilot

Implemented:

- Added MIPAD `invite_only` tenant access policy.
- Added MIPAD honoree invitation and relationship tuple helpers.
- Added MIPAD member/operator/developer security contexts.
- MIPAD security helpers accept the actual database-backed tenant id, so
  provisioned tenant ids do not mismatch the security context.
- Validated:
  - honoree member can access only own object context
  - operator/admin requires MFA for raw document access
  - anonymous/no-context MIPAD MCP reads deny
  - developer bypass can access all features only in dev/test mode

Audit:

- Engineer criticism: MIPAD-specific access-control code must not drift away
  from the reusable tenant security model.
- Response: MIPAD security now composes the shared tenant admission evaluator,
  capability checks, relationship tuples, primitive policy, and MCP redaction.
- Result: Passed.

## Verification

Passed:

- `npx eslint src/lib/accelerator/authorization src/lib/accelerator/primitives/policy.ts src/lib/accelerator/primitives/cache.ts src/lib/accelerator/block-pocket-mcp-primitives.ts src/lib/accelerator/mipad/security.ts src/lib/accelerator/mipad/mcp.ts scripts/accelerator-block-pocket-mcp-server.ts scripts/render-accelerator-mipad-first-client.ts tests/unit/accelerator-tenant-controlled-auth-security.test.ts tests/unit/accelerator-mipad-first-client.test.ts tests/unit/block-pocket-mcp-server-harness.test.ts`
- `npm test -- tests/unit/accelerator-tenant-controlled-auth-security.test.ts tests/unit/accelerator-mipad-first-client.test.ts tests/unit/block-pocket-mcp-server-harness.test.ts`
- `npm run test:accelerator:platform`
- `npm run ci:migration-dry-run`
- `PLAYWRIGHT_BASE_URL=http://127.0.0.1:9 npm run test:e2e:accelerator-mipad`

Typecheck audit:

- `npm run typecheck` still exits with existing repo-wide `.next/dev` and
  unrelated component/workspace errors.
- Filtered scan for this security surface found no diagnostics matching
  `tenant-security`, `tenant-access-policy`, `tenant-capabilities`,
  `tenant-security-ui`, `mipad/security`, `mipad/mcp`,
  `block-pocket-mcp-primitives`, `accelerator-block-pocket-mcp-server`,
  `primitives/policy`, `primitives/cache`, or `authorization/openfga`.

## Residual Risk

- Existing production route handlers still need to be migrated one-by-one from
  ad hoc membership checks to `TenantSecurityContext`. The reusable contract and
  tests now exist, but this pass did not rewrite every route.
- SSO provider connection secrets are represented by `config_ref`; actual OIDC
  or SAML provider setup remains an integration task.
