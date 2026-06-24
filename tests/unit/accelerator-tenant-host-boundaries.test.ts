import { describe, expect, it } from "vitest";
import {
  assertPrimitiveTenantHostCookieBoundary,
  buildPrimitiveDbContextAuditRecord,
  buildPrimitiveTenantHostScope,
  createPrimitiveDbContext,
  evaluateAcceleratorPrimitivePolicy,
  getAcceleratorPrimitiveContract,
} from "@/lib/accelerator/primitives";

describe("accelerator tenant host and cookie boundaries", () => {
  it("normalizes host, portal slug, invite token, and cookie partition scope", () => {
    const scope = buildPrimitiveTenantHostScope({
      tenantId: "tenant-1",
      host: "https://Tenant.Example.COM:443/portal/sora",
      routeFamily: "portal",
      portalSlug: "Sora",
      inviteToken: " invite-secret ",
    });

    expect(scope).toMatchObject({
      tenantId: "tenant-1",
      host: "tenant.example.com",
      routeFamily: "portal",
      portalSlug: "sora",
      inviteTokenHash: expect.stringContaining("invite:"),
      cookiePartitionKey: "primitive-cookie:tenant.example.com:tenant-1:sora",
    });
  });

  it("denies cross-tenant host and cookie scope reuse", () => {
    const expected = buildPrimitiveTenantHostScope({
      tenantId: "tenant-1",
      host: "tenant-a.example.com",
      routeFamily: "portal",
      portalSlug: "sora",
      inviteToken: "invite-a",
    });
    const wrongHost = buildPrimitiveTenantHostScope({
      tenantId: "tenant-1",
      host: "tenant-b.example.com",
      routeFamily: "portal",
      portalSlug: "sora",
      inviteToken: "invite-a",
    });
    const wrongTenant = buildPrimitiveTenantHostScope({
      tenantId: "tenant-2",
      host: "tenant-a.example.com",
      routeFamily: "portal",
      portalSlug: "sora",
      inviteToken: "invite-a",
    });

    expect(assertPrimitiveTenantHostCookieBoundary({ expected, actual: wrongHost }))
      .toEqual({ allowed: false, reason: "host_mismatch" });
    expect(assertPrimitiveTenantHostCookieBoundary({ expected, actual: wrongTenant }))
      .toEqual({ allowed: false, reason: "tenant_mismatch" });
    expect(assertPrimitiveTenantHostCookieBoundary({ expected, actual: expected }))
      .toEqual({ allowed: true, reason: null });
  });

  it("persists host-derived context in primitive policy and DB audit records", () => {
    const hostScope = buildPrimitiveTenantHostScope({
      tenantId: "tenant-1",
      host: "tenant.example.com",
      routeFamily: "portal",
      portalSlug: "sora",
      inviteToken: "invite-a",
    });
    const scope = {
      tenantId: hostScope.tenantId,
      portalId: "portal-1",
      requestedSurface: "portal" as const,
      host: hostScope.host,
      routeFamily: hostScope.routeFamily,
      portalSlug: hostScope.portalSlug,
      inviteTokenHash: hostScope.inviteTokenHash,
    };
    const actor = {
      actorId: "founder-1",
      actorClass: "founder" as const,
      tenantId: "tenant-1",
      portalId: "portal-1",
    };
    const policy = evaluateAcceleratorPrimitivePolicy({
      actor,
      scope,
      contract: getAcceleratorPrimitiveContract("accelerator.ingest.document_upload"),
    });
    const dbContext = createPrimitiveDbContext({
      actor,
      scope,
      routeFamily: "portal",
      host: "TENANT.example.com:443",
      policy,
    });

    expect(policy.auditLabels).toEqual(expect.arrayContaining([
      "host:tenant.example.com",
      "route:portal",
      "portal_slug:sora",
    ]));
    expect(buildPrimitiveDbContextAuditRecord(dbContext)).toMatchObject({
      host: "tenant.example.com",
      routeFamily: "portal",
      portalSlug: "sora",
      inviteTokenHash: hostScope.inviteTokenHash,
      policyDecisionId: policy.decisionId,
    });
  });
});
