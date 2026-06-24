import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  ACCELERATOR_TENANT_RELATIONSHIP_MODEL_VERSION,
  assertTenantSecurityUiComplete,
  buildAcceleratorRelationshipCacheScope,
  buildAcceleratorRelationshipCheckFromTenantSecurityContext,
  buildTenantSecurityContext,
  evaluateTenantAdmission,
  requireTenantCapability,
  resolveTenantSecurityMcpRedactionMode,
} from "@/lib/accelerator/authorization";
import {
  buildAcceleratorPrimitiveActorFromTenantSecurityContext,
  evaluateAcceleratorPrimitivePolicy,
  getAcceleratorPrimitiveContract,
} from "@/lib/accelerator/primitives";
import {
  buildMipadDeveloperBypassSecurityContext,
  buildMipadEndToEndFlow,
  buildMipadMemberTenantSecurityContext,
  buildMipadMcpResourcePayload,
  buildMipadOperatorTenantSecurityContext,
  MIPAD_TENANT_ACCESS_POLICY,
  MIPAD_TENANT_ID,
} from "@/lib/accelerator/mipad";
import type {
  TenantAccessPolicy,
  TenantAdmissionIdentity,
} from "@/lib/accelerator/authorization";

const BASE_POLICY = {
  id: "policy-1",
  tenantId: "tenant-1",
  version: 4,
  mode: "invite_only",
  allowedEmailDomains: ["example.com"],
  blockedEmailDomains: ["blocked.example"],
  defaultRole: "viewer",
  requiresMfa: true,
  requiresSso: false,
  ssoProviderIds: ["okta-main"],
  inviteExpiryHours: 168,
  approvalRequired: false,
  portalAccessRules: [],
  createdBy: "owner-1",
  createdAt: "2026-05-16T00:00:00.000Z",
  publishedAt: "2026-05-16T00:00:00.000Z",
} as const satisfies TenantAccessPolicy;

function identity(overrides: Partial<TenantAdmissionIdentity> = {}): TenantAdmissionIdentity {
  return {
    userId: "user-1",
    email: "person@example.com",
    authProvider: "supabase",
    mfaSatisfied: false,
    requestedSurface: "workspace",
    host: "tenant.example.com",
    ...overrides,
  };
}

describe("accelerator tenant-controlled auth and security", () => {
  it("evaluates tenant access modes without route-specific logic", () => {
    expect(evaluateTenantAdmission({
      policy: BASE_POLICY,
      identity: identity({ email: "honoree@example.com", requestedSurface: "portal" }),
      invitation: {
        invitationId: "invite-1",
        tenantId: "tenant-1",
        email: "honoree@example.com",
        role: "member",
        status: "accepted",
      },
    })).toMatchObject({ allowed: true, source: "invitation", role: "member" });
    expect(evaluateTenantAdmission({
      policy: BASE_POLICY,
      identity: identity({ email: "guest@example.com" }),
    })).toMatchObject({ allowed: false, reason: "invitation_required" });
    expect(evaluateTenantAdmission({
      policy: { ...BASE_POLICY, mode: "domain_allowlist" },
      identity: identity({ email: "staff@example.com" }),
    })).toMatchObject({ allowed: true, source: "domain", role: "viewer" });
    expect(evaluateTenantAdmission({
      policy: { ...BASE_POLICY, mode: "domain_plus_invite" },
      identity: identity({ email: "honoree@outside.test" }),
      invitation: { invitationId: "invite-2", tenantId: "tenant-1", email: "honoree@outside.test", role: "member", status: "accepted" },
    })).toMatchObject({ allowed: false, reason: "domain_not_allowed" });
    expect(evaluateTenantAdmission({
      policy: { ...BASE_POLICY, mode: "sso_required", requiresSso: true },
      identity: identity({ authProvider: "oidc", ssoProviderId: "okta-main" }),
    })).toMatchObject({ allowed: true, source: "sso" });
    expect(evaluateTenantAdmission({
      policy: { ...BASE_POLICY, mode: "approval_required" },
      identity: identity(),
      accessRequest: { requestId: "request-1", tenantId: "tenant-1", email: "person@example.com", status: "pending" },
    })).toMatchObject({ allowed: false, reason: "approval_pending", requiresApproval: true });
  });

  it("allows full developer bypass only outside production", () => {
    const devDecision = evaluateTenantAdmission({
      policy: BASE_POLICY,
      identity: identity({
        developerBypass: {
          enabled: true,
          environmentName: "development",
          developerUserId: "dev-1",
          developerEmail: "dev@example.com",
          reason: "local debug",
          host: "localhost",
        },
      }),
    });
    const prodDecision = evaluateTenantAdmission({
      policy: BASE_POLICY,
      identity: identity({
        developerBypass: {
          enabled: true,
          environmentName: "production",
          developerUserId: "dev-1",
          developerEmail: "dev@example.com",
          reason: "should fail",
          host: "localhost",
        },
      }),
    });

    expect(devDecision).toMatchObject({ allowed: true, role: "owner", source: "developer_bypass", bypassedByDeveloper: true });
    const context = buildTenantSecurityContext({
      tenantSlug: "tenant",
      policy: BASE_POLICY,
      decision: devDecision,
      identity: identity(),
    });
    expect(requireTenantCapability({ context, capability: "security.policy.manage" })).toMatchObject({ allowed: true });
    expect(requireTenantCapability({ context, capability: "super_tenant.provision" })).toMatchObject({ allowed: true });
    expect(prodDecision).toMatchObject({ allowed: false, reason: "developer_bypass_disabled_in_production" });
  });

  it("maps context roles, MFA, relationships, and redaction consistently", () => {
    const member = buildMipadMemberTenantSecurityContext({
      userId: "member-1",
      email: "member@mipad.test",
      portalId: "portal-mipad",
      honoreeId: "honoree_mipad_001",
    });
    expect(requireTenantCapability({
      context: member,
      capability: "portal.own.write",
      resource: { tenantId: MIPAD_TENANT_ID, objectType: "portal_object", objectId: "honoree_mipad_001" },
    })).toMatchObject({ allowed: true });
    expect(requireTenantCapability({
      context: member,
      capability: "portal.own.read",
      resource: { tenantId: MIPAD_TENANT_ID, objectType: "portal_object", objectId: "honoree_mipad_999" },
    })).toMatchObject({ allowed: false, reason: "relationship_denied" });
    expect(resolveTenantSecurityMcpRedactionMode({
      context: member,
      resource: { tenantId: MIPAD_TENANT_ID, objectType: "portal_object", objectId: "honoree_mipad_001" },
      exposesRawDocuments: true,
    })).toBe("redacted");

    expect(() => buildMipadOperatorTenantSecurityContext({
      userId: "admin-1",
      email: "admin@mipad.test",
      role: "admin",
      mfaSatisfied: false,
    })).toThrow(/mfa_required/);
    expect(buildMipadOperatorTenantSecurityContext({
      userId: "admin-1",
      email: "admin@mipad.test",
      role: "admin",
      mfaSatisfied: true,
    })).toMatchObject({ tenantRole: "admin", mfaSatisfied: true });
  });

  it("feeds TenantSecurityContext into primitive policy and OpenFGA cache scopes", () => {
    const context = buildMipadOperatorTenantSecurityContext({
      userId: "operator-1",
      email: "operator@mipad.test",
      role: "admin",
      mfaSatisfied: true,
    });
    const actor = buildAcceleratorPrimitiveActorFromTenantSecurityContext({
      context,
      actorClass: "operator",
    });
    const policy = evaluateAcceleratorPrimitivePolicy({
      actor,
      scope: {
        tenantId: context.tenantId,
        requestedSurface: "worker",
        tenantSecurityContext: context,
      },
      contract: getAcceleratorPrimitiveContract("accelerator.index.document_context"),
    });
    const check = buildAcceleratorRelationshipCheckFromTenantSecurityContext({
      context,
      objectType: "mcp_resource",
      objectId: "mipad/honorees/honoree_mipad_001/documents",
      relation: "can_read",
      requestedSurface: "mcp",
      releaseId: "release-1",
      redactionMode: policy.redactionMode,
    });

    expect(policy).toMatchObject({
      allowed: true,
      redactionMode: "raw",
      authorizationModelVersion: expect.any(String),
    });
    expect(policy.policyVersion).toContain("tenant-policy-1");
    expect(policy.policyVersion).toContain(ACCELERATOR_TENANT_RELATIONSHIP_MODEL_VERSION);
    expect(policy.auditLabels).toEqual(expect.arrayContaining([
      "tenant_policy:1",
      `relationship_model:${ACCELERATOR_TENANT_RELATIONSHIP_MODEL_VERSION}`,
      "mfa:satisfied",
    ]));
    expect(check.scope).toMatchObject({
      accessPolicyVersion: 1,
      relationshipModelVersion: ACCELERATOR_TENANT_RELATIONSHIP_MODEL_VERSION,
      admissionDecisionId: context.admissionDecisionId,
    });
    expect(buildAcceleratorRelationshipCacheScope(check)).toContain(ACCELERATOR_TENANT_RELATIONSHIP_MODEL_VERSION);
  });

  it("enforces MIPAD invite-only member, operator, developer, and MCP security", () => {
    const flow = buildMipadEndToEndFlow();
    const honoree = flow.honorees[0];
    const member = buildMipadMemberTenantSecurityContext({
      userId: "member-1",
      email: "member@mipad.test",
      portalId: flow.portal.portalId,
      honoreeId: honoree.fixture.honoreeId,
    });
    const operator = buildMipadOperatorTenantSecurityContext({
      userId: "operator-1",
      email: "operator@mipad.test",
      role: "admin",
      mfaSatisfied: true,
    });
    const developer = buildMipadDeveloperBypassSecurityContext({
      userId: "dev-1",
      email: "dev@mipad.test",
      environmentName: "development",
    });

    expect(MIPAD_TENANT_ACCESS_POLICY).toMatchObject({ mode: "invite_only", requiresMfa: true, defaultRole: "member" });
    expect(buildMipadMcpResourcePayload({
      uri: `mcp://accelerator/tenants/${flow.portal.tenantId}/portals/${flow.portal.portalId}/honorees/${honoree.fixture.honoreeId}/readiness`,
      flow,
    })).toMatchObject({ kind: "denied", access: { policyDecision: "deny", reason: "tenant_security_context_required" } });
    expect(buildMipadMcpResourcePayload({
      uri: `mcp://accelerator/tenants/${flow.portal.tenantId}/portals/${flow.portal.portalId}/honorees/${honoree.fixture.honoreeId}/documents`,
      flow,
      securityContext: member,
    })).toMatchObject({ access: { policyDecision: "allow", redactionMode: "redacted" }, documents: { redactionMode: "redacted" } });
    expect(buildMipadMcpResourcePayload({
      uri: `mcp://accelerator/tenants/${flow.portal.tenantId}/portals/${flow.portal.portalId}/honorees/honoree_mipad_999/documents`,
      flow,
      securityContext: member,
    })).toMatchObject({ kind: "denied", access: { policyDecision: "deny", reason: "relationship_denied" } });
    expect(buildMipadMcpResourcePayload({
      uri: `mcp://accelerator/tenants/${flow.portal.tenantId}/portals/${flow.portal.portalId}/honorees/${honoree.fixture.honoreeId}/documents`,
      flow,
      securityContext: operator,
    })).toMatchObject({ access: { policyDecision: "allow", redactionMode: "raw" }, serverLoadedContextOnly: false });
    expect(requireTenantCapability({ context: developer, capability: "security.policy.manage" })).toMatchObject({ allowed: true });
  });

  it("declares complete tenant security UI controls without exposing raw internals", () => {
    const controls = assertTenantSecurityUiComplete();
    expect(controls.map((control) => control.action)).toEqual(expect.arrayContaining([
      "choose_access_mode",
      "send_invitation",
      "approve_access_request",
      "revoke_session",
      "view_policy_audit_events",
    ]));
    expect(controls.every((control) => control.usesRawPolicyInternals === false)).toBe(true);
  });

  it("adds RLS-backed tenant security tables and policies", () => {
    const migration = fs.readFileSync(
      path.join(process.cwd(), "supabase/migrations/180_accelerator_tenant_security.sql"),
      "utf8",
    );
    for (const table of [
      "tenant_access_policies",
      "tenant_identity_providers",
      "tenant_member_sessions",
      "tenant_access_requests",
      "tenant_security_events",
      "tenant_relationship_tuples",
    ]) {
      expect(migration).toContain(`CREATE TABLE IF NOT EXISTS public.${table}`);
      expect(migration).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`);
    }
    expect(migration).toContain("public.user_has_tenant_role(tenant_id, ARRAY['owner', 'admin'])");
    expect(migration).toContain("UNIQUE (tenant_id, user_id, relation, object_type, object_id)");
  });

  it("keeps tenant security implementation files under the cleanup line cap", () => {
    const files = [
      "src/lib/accelerator/authorization/tenant-security-types.ts",
      "src/lib/accelerator/authorization/tenant-access-policy.ts",
      "src/lib/accelerator/authorization/tenant-capabilities.ts",
      "src/lib/accelerator/authorization/tenant-security-ui.ts",
      "src/lib/accelerator/mipad/security.ts",
    ];
    const oversized = files
      .map((file) => ({
        file,
        lines: fs.readFileSync(path.join(process.cwd(), file), "utf8").split("\n").length,
      }))
      .filter((entry) => entry.lines > 350);

    expect(oversized).toEqual([]);
  });
});
