import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const getDemoAdminClientMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

describe("tenant domain verification", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("activates a custom domain only when TXT token and CNAME target both match", async () => {
    const token = "coarray-domain-verification=community-tenant-token";
    const db = createSupabaseMock((state) => {
      if (state.table === "tenant_domains" && state.action === "select") {
        return {
          data: {
            dns_target: "community-tenant.coarray.com",
            hostname: "community.example.com",
            is_primary: true,
            kind: "custom",
            ssl_status: "pending",
            tenant_id: "tenant-1",
            verification_token: token,
            verified_at: null,
          },
        };
      }
      if (state.table === "tenant_domains" && state.action === "update") {
        return {
          data: {
            dns_target: "community-tenant.coarray.com",
            hostname: "community.example.com",
            is_primary: true,
            kind: "custom",
            tenant_id: "tenant-1",
            verification_token: token,
            ...(state.values as Record<string, unknown>),
          },
        };
      }
      return { data: null };
    });
    const { verifyTenantDomainDns } = await import("@/lib/tenant/domain-verification");

    const result = await verifyTenantDomainDns({
      db: db as never,
      hostname: "community.example.com",
      now: "2026-05-20T15:30:00.000Z",
      resolver: {
        resolveCname: async () => ["community-tenant.coarray.com."],
        resolveTxt: async (hostname) => hostname.startsWith("_coarray.") ? [[token]] : [],
      },
      tenantId: "tenant-1",
    });

    expect(result.ready).toBe(true);
    expect(result.domain).toMatchObject({
      hostname: "community.example.com",
      sslStatus: "active",
      verifiedAt: "2026-05-20T15:30:00.000Z",
    });
    const updateQuery = findQuery(db.queries, "tenant_domains", "update", (query) => (
      (query.values as Record<string, unknown>).ssl_status === "active"
        && (query.values as Record<string, unknown>).verified_at === "2026-05-20T15:30:00.000Z"
    ));
    expect(updateQuery).toBeTruthy();
    expect(updateQuery?.filters).toEqual(expect.arrayContaining([
      { op: "eq", column: "tenant_id", value: "tenant-1" },
      { op: "eq", column: "hostname", value: "community.example.com" },
      { op: "eq", column: "verification_token", value: token },
      { op: "eq", column: "dns_target", value: "community-tenant.coarray.com" },
    ]));
  });

  it("keeps a custom domain pending when DNS proof is incomplete", async () => {
    const token = "coarray-domain-verification=community-tenant-token";
    const db = createSupabaseMock((state) => {
      if (state.table === "tenant_domains" && state.action === "select") {
        return {
          data: {
            dns_target: "community-tenant.coarray.com",
            hostname: "community.example.com",
            is_primary: true,
            kind: "custom",
            ssl_status: "pending",
            tenant_id: "tenant-1",
            verification_token: token,
            verified_at: null,
          },
        };
      }
      return { data: null };
    });
    const { verifyTenantDomainDns } = await import("@/lib/tenant/domain-verification");

    const result = await verifyTenantDomainDns({
      db: db as never,
      hostname: "community.example.com",
      resolver: {
        resolveCname: async () => [],
        resolveTxt: async () => [[token]],
      },
      tenantId: "tenant-1",
    });

    expect(result.ready).toBe(false);
    expect(result.checks.checks).toEqual({
      cnameTargetPresent: false,
      txtTokenPresent: true,
    });
    expect(findQuery(db.queries, "tenant_domains", "update")).toBeFalsy();
  });

  it("does not activate a custom domain if the verified token or target changed mid-flight", async () => {
    const token = "coarray-domain-verification=community-tenant-token";
    const db = createSupabaseMock((state) => {
      if (state.table === "tenant_domains" && state.action === "select") {
        return {
          data: {
            dns_target: "community-tenant.coarray.com",
            hostname: "community.example.com",
            is_primary: true,
            kind: "custom",
            ssl_status: "pending",
            tenant_id: "tenant-1",
            verification_token: token,
            verified_at: null,
          },
        };
      }
      if (state.table === "tenant_domains" && state.action === "update") {
        return { data: null };
      }
      return { data: null };
    });
    const { verifyTenantDomainDns } = await import("@/lib/tenant/domain-verification");

    await expect(verifyTenantDomainDns({
      db: db as never,
      hostname: "community.example.com",
      resolver: {
        resolveCname: async () => ["community-tenant.coarray.com."],
        resolveTxt: async () => [[token]],
      },
      tenantId: "tenant-1",
    })).rejects.toThrow(/verification changed/);
  });

  it("does not report active custom domains as ready without a verified timestamp", async () => {
    const token = "coarray-domain-verification=community-tenant-token";
    const db = createSupabaseMock((state) => {
      if (state.table === "tenant_domains" && state.action === "select") {
        return {
          data: {
            dns_target: "community-tenant.coarray.com",
            hostname: "community.example.com",
            is_primary: true,
            kind: "custom",
            ssl_status: "active",
            tenant_id: "tenant-1",
            verification_token: token,
            verified_at: null,
          },
        };
      }
      return { data: null };
    });
    const { verifyTenantDomainDns } = await import("@/lib/tenant/domain-verification");

    const result = await verifyTenantDomainDns({
      db: db as never,
      hostname: "community.example.com",
      resolver: {
        resolveCname: async () => [],
        resolveTxt: async () => [],
      },
      tenantId: "tenant-1",
    });

    expect(result.ready).toBe(false);
    expect(result.domain).toMatchObject({
      hostname: "community.example.com",
      sslStatus: "active",
      verifiedAt: null,
    });
    expect(findQuery(db.queries, "tenant_domains", "update")).toBeFalsy();
  });

  it("does not route traffic for pending custom domain rows", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "tenant_domains" && state.action === "select") {
        return {
          data: [{
            hostname: "pending-community.example.com",
            is_primary: true,
            kind: "custom",
            ssl_status: "pending",
            tenant_id: "tenant-1",
            verified_at: null,
          }],
        };
      }
      if (state.table === "tenants" && state.action === "select") {
        return { data: { id: "tenant-1", slug: "community", name: "Community", status: "active" } };
      }
      return { data: null };
    });
    getDemoAdminClientMock.mockReturnValue(db);
    const { resolveTenantByHostname } = await import("@/lib/tenant/resolve");

    await expect(resolveTenantByHostname("pending-community.example.com")).resolves.toBeNull();
    expect(findQuery(db.queries, "tenants", "select")).toBeFalsy();
  });

  it("routes traffic for active verified custom domain rows", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "tenant_domains" && state.action === "select") {
        return {
          data: [{
            hostname: "active-community.example.com",
            is_primary: true,
            kind: "custom",
            ssl_status: "active",
            tenant_id: "tenant-1",
            verified_at: "2026-05-20T15:30:00.000Z",
          }],
        };
      }
      if (state.table === "tenants" && state.action === "select") {
        return { data: { id: "tenant-1", slug: "community", name: "Community", status: "active" } };
      }
      return { data: null };
    });
    getDemoAdminClientMock.mockReturnValue(db);
    const { resolveTenantByHostname } = await import("@/lib/tenant/resolve");

    await expect(resolveTenantByHostname("active-community.example.com")).resolves.toMatchObject({
      id: "tenant-1",
      slug: "community",
      hostname: "active-community.example.com",
    });
  });

  it("keeps the database contract aligned with routable platform and verified custom domains", () => {
    const provisioningMigration = readFileSync(
      "supabase/migrations/203_tenant_domain_provisioning_contracts.sql",
      "utf8",
    );
    const authorityMigration = readFileSync(
      "supabase/migrations/206_tenant_domain_hostname_authority.sql",
      "utf8",
    );

    expect(provisioningMigration).toContain("tenant_domains_provisioning_contract");
    expect(provisioningMigration).toContain("kind = 'subdomain'");
    expect(provisioningMigration).toContain("ssl_status = 'active'");
    expect(provisioningMigration).toContain("verification_token IS NULL");
    expect(provisioningMigration).toContain("kind = 'custom'");
    expect(provisioningMigration).toContain("verification_token IS NOT NULL");
    expect(provisioningMigration).toContain("(ssl_status = 'active' AND verified_at IS NOT NULL)");
    expect(authorityMigration).toContain("tenant_domains_enforce_hostname_authority");
    expect(authorityMigration).toContain("v_canonical_hostname := lower(v_tenant_slug) || '.coarray.com'");
    expect(authorityMigration).toContain("Tenant platform subdomains must match the tenant canonical hostname.");
    expect(authorityMigration).toContain("CoArray-owned hostnames cannot be provisioned as custom tenant domains.");
    expect(authorityMigration).toContain("Existing tenant domain rows violate hostname authority contract.");
  });
});
