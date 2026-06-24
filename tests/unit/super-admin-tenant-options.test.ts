import { describe, expect, it } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

describe("super admin tenant options", () => {
  it("carries existing tenant domain verification state into the solution tenant picker", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "tenants" && state.action === "select") {
        return {
          data: [{
            id: "tenant-1",
            metadata: { vertical: "accelerator" },
            name: "Community Tenant",
            settings: {},
            slug: "community",
            status: "active",
          }],
        };
      }
      if (state.table === "tenant_domains" && state.action === "select") {
        return {
          data: [{
            dns_target: "community.coarray.com",
            hostname: "community.example.com",
            is_primary: true,
            kind: "custom",
            ssl_status: "pending",
            tenant_id: "tenant-1",
            verification_token: "coarray-domain-verification=community-token",
            verified_at: null,
          }],
        };
      }
      return { data: null };
    });
    const { listSuperAdminAcceleratorTenantOptions } = await import("@/lib/accelerator/platform/super-admin-tenant-options");

    const options = await listSuperAdminAcceleratorTenantOptions({
      current: {
        domains: [],
        initials: "CT",
        tenantEnvironment: "production",
        tenantId: "tenant-1",
        tenantName: "Community Tenant",
        tenantSlug: "community",
      },
      db: db as never,
    });

    expect(options[0]).toMatchObject({
      tenantSlug: "community",
      domains: [{
        dnsTarget: "community.coarray.com",
        hostname: "community.example.com",
        kind: "custom",
        sslStatus: "pending",
        verificationToken: "coarray-domain-verification=community-token",
      }],
    });
  });
});
